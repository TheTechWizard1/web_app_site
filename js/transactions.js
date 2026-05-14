document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth()) return;

  initTransactionModal({ onAdd: renderTable, onEdit: renderTable });

  // Fill category filter
  const filterCat = document.getElementById('filterCategory');
  DB.getCategories().forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.emoji} ${c.name}`;
    filterCat.appendChild(opt);
  });

  // ===== SORT STATE =====
  let sortCol = 'date';
  let sortDir = 'desc';

  // Mark initial sort column
  updateSortHeaders();

  document.querySelectorAll('.tx-table th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (sortCol === col) {
        sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        sortCol = col;
        sortDir = 'asc';
      }
      updateSortHeaders();
      renderTable();
    });
  });

  function updateSortHeaders() {
    document.querySelectorAll('.tx-table th.sortable').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (th.dataset.col === sortCol) th.classList.add(`sort-${sortDir}`);
    });
  }

  // ===== CONFIRM DELETE =====
  let pendingDeleteId = null;

  document.getElementById('confirmDelete').addEventListener('click', () => {
    if (pendingDeleteId) {
      DB.deleteTransaction(pendingDeleteId);
      pendingDeleteId = null;
      closeModal('confirmOverlay');
      renderTable();
      showToast('Транзакция удалена');
    }
  });

  document.getElementById('cancelDelete').addEventListener('click', () => {
    pendingDeleteId = null;
    closeModal('confirmOverlay');
  });

  // ===== CSV EXPORT =====
  document.getElementById('exportBtn')?.addEventListener('click', exportCSV);

  function exportCSV() {
    const txs = DB.getTransactions();
    if (txs.length === 0) { showToast('Нет данных для экспорта', 'error'); return; }

    const rows = [['ID', 'Дата', 'Тип', 'Категория', 'Сумма', 'Комментарий', 'Повторяющийся']];
    txs.forEach(tx => {
      const cat = DB.getCategoryById(tx.categoryId);
      rows.push([
        tx.id,
        tx.date,
        tx.type === 'income' ? 'Доход' : 'Расход',
        cat?.name || '',
        tx.amount,
        tx.note || '',
        tx.recurring ? 'Да' : 'Нет',
      ]);
    });

    const csv  = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = `budget_${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast(`Экспортировано ${txs.length} транзакций`);
  }

  // ===== CSV IMPORT =====
  document.getElementById('importBtn')?.addEventListener('click', () => {
    document.getElementById('csvFileInput')?.click();
  });

  document.getElementById('csvFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    importCSV(file);
    e.target.value = ''; // reset so same file can be re-imported
  });

  function importCSV(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text  = e.target.result.replace(/^﻿/, '');
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) { showToast('Файл пустой или неверный формат', 'error'); return; }

      const cats     = DB.getCategories();
      let imported   = 0;
      let skipped    = 0;

      for (let i = 1; i < lines.length; i++) {
        // Parse quoted CSV
        const cols = [];
        let cur = '', inQ = false;
        for (const ch of lines[i]) {
          if (ch === '"') { inQ = !inQ; continue; }
          if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ''; }
          else cur += ch;
        }
        cols.push(cur.trim());

        // Expected: ID, Дата, Тип, Категория, Сумма, Комментарий, Повторяющийся
        const [, date, typeStr, catName, amountStr, note, recurringStr] = cols;
        const amount = parseFloat(amountStr);

        if (!date || isNaN(amount) || amount <= 0) { skipped++; continue; }

        const type = typeStr?.includes('Доход') ? 'income' : 'expense';
        const cat  = cats.find(c => c.name === catName && c.type === type);

        DB.addTransaction({
          date:       date.replace(/"/g, '').trim(),
          type,
          categoryId: cat?.id || null,
          amount,
          note:       note || '',
          recurring:  recurringStr === 'Да',
        });
        imported++;
      }

      showToast(`Импортировано: ${imported}${skipped > 0 ? `, пропущено: ${skipped}` : ''}`);
      renderTable();
    };
    reader.readAsText(file, 'UTF-8');
  }

  // ===== FILTERS =====
  ['searchInput', 'filterType', 'filterCategory', 'filterPeriod',
   'filterAmountMin', 'filterAmountMax'].forEach(id => {
    document.getElementById(id)?.addEventListener('input',  renderTable);
    document.getElementById(id)?.addEventListener('change', renderTable);
  });

  document.getElementById('clearFilters')?.addEventListener('click', () => {
    document.getElementById('searchInput').value    = '';
    document.getElementById('filterType').value     = 'all';
    document.getElementById('filterCategory').value = 'all';
    document.getElementById('filterPeriod').value   = 'all';
    document.getElementById('filterAmountMin').value = '';
    document.getElementById('filterAmountMax').value = '';
    renderTable();
  });

  renderTable();

  // ===== FILTER + SORT LOGIC =====
  function getFiltered() {
    const search    = document.getElementById('searchInput').value.trim().toLowerCase();
    const type      = document.getElementById('filterType').value;
    const catId     = document.getElementById('filterCategory').value;
    const period    = document.getElementById('filterPeriod').value;
    const amountMin = parseFloat(document.getElementById('filterAmountMin').value) || 0;
    const amountMax = parseFloat(document.getElementById('filterAmountMax').value) || Infinity;
    const now       = new Date();

    let result = DB.getTransactions().filter(tx => {
      if (search && !tx.note?.toLowerCase().includes(search)) return false;
      if (type !== 'all' && tx.type !== type) return false;
      if (catId !== 'all' && tx.categoryId !== catId) return false;
      if (tx.amount < amountMin || tx.amount > amountMax) return false;
      if (period !== 'all') {
        const d = new Date(tx.date);
        if (period === 'today') {
          if (d.toDateString() !== now.toDateString()) return false;
        } else if (period === 'week') {
          const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
          if (d < weekAgo) return false;
        } else if (period === 'month') {
          if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
        } else if (period === 'year') {
          if (d.getFullYear() !== now.getFullYear()) return false;
        }
      }
      return true;
    });

    // Sort
    result.sort((a, b) => {
      let va, vb;
      if (sortCol === 'amount') { va = a.amount; vb = b.amount; }
      else                      { va = a.date;   vb = b.date;   }
      if (va < vb) return sortDir === 'asc' ? -1 :  1;
      if (va > vb) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });

    return result;
  }

  // ===== RENDER TABLE =====
  function renderTable() {
    const filtered = getFiltered();
    const tbody    = document.getElementById('txTableBody');
    const empty    = document.getElementById('txEmpty');
    const countEl  = document.getElementById('txCount');

    if (countEl) countEl.textContent = `${filtered.length} записей`;

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      empty.style.display = 'flex';
    } else {
      empty.style.display = 'none';
      tbody.innerHTML = filtered.map(tx => {
        const cat      = DB.getCategoryById(tx.categoryId);
        const isIncome = tx.type === 'income';
        return `
          <tr>
            <td class="cell-date">${formatDate(tx.date)}</td>
            <td>
              <div class="cell-category">
                <span class="cell-emoji">${cat ? cat.emoji : '📦'}</span>
                <span>${cat ? cat.name : 'Без категории'}</span>
                ${tx.recurring ? '<span class="recurring-badge">🔁 Повторяется</span>' : ''}
              </div>
            </td>
            <td class="cell-note">${tx.note || '—'}</td>
            <td>
              <span class="badge ${isIncome ? 'badge-income' : 'badge-expense'}">
                ${isIncome ? 'Доход' : 'Расход'}
              </span>
            </td>
            <td class="cell-amount">
              <span class="amount-pill ${tx.type}">${isIncome ? '+' : '−'}${formatMoney(tx.amount)}</span>
            </td>
            <td>
              <div class="cell-actions">
                <button class="btn btn-icon" onclick="_openEditTransaction('${tx.id}')" title="Редактировать">✏️</button>
                <button class="btn btn-icon" onclick="askDelete('${tx.id}')" title="Удалить">🗑️</button>
              </div>
            </td>
          </tr>`;
      }).join('');
    }

    // Footer totals
    const income  = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net     = income - expense;

    document.getElementById('filterIncome').textContent  = formatMoney(income);
    document.getElementById('filterExpense').textContent = formatMoney(expense);
    const netEl = document.getElementById('filterNet');
    netEl.textContent = formatMoney(net);
    netEl.style.color = net >= 0 ? 'var(--income-color)' : 'var(--expense-color)';
  }

  window.askDelete = function(id) {
    pendingDeleteId = id;
    openModal('confirmOverlay');
  };

});
