document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth()) return;

  // Date header
  const dateEl = document.getElementById('currentDate');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('ru-RU', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  const todayLabel = document.getElementById('todayDateLabel');
  if (todayLabel) {
    todayLabel.textContent = new Date().toLocaleDateString('ru-RU', {
      day: 'numeric', month: 'long'
    });
  }

  initTransactionModal({ onAdd: renderAll, onEdit: renderAll });

  // Brief skeleton delay for visual effect
  setTimeout(renderAll, 300);

  function renderAll() {
    renderCards();
    renderTodayWidget();
    renderChart();
    renderBarChart();
    renderRecentList();
    renderBudgetGrid();
  }

  // ===== CARDS WITH COUNTER ANIMATION + TRENDS =====
  function renderCards() {
    const now     = new Date();
    const balance = DB.calcBalance();
    const stats   = DB.calcMonthStats();
    const prev    = DB.calcMonthStats(new Date(now.getFullYear(), now.getMonth() - 1, 1));

    animateCounter(document.getElementById('totalBalance'),  balance);
    animateCounter(document.getElementById('monthIncome'),   stats.income);
    animateCounter(document.getElementById('monthExpense'),  stats.expense);
    animateCounter(document.getElementById('monthSavings'),  stats.savings);

    const pct = stats.income > 0 ? Math.round((stats.savings / stats.income) * 100) : 0;
    document.getElementById('savingsPercent').textContent = `${pct}% от доходов`;

    // Тренды
    const balTrendEl = document.getElementById('balanceTrend');
    const incTrendEl = document.getElementById('incomeTrend');
    const expTrendEl = document.getElementById('expenseTrend');

    if (balTrendEl) balTrendEl.innerHTML = trendBadge(
      stats.income - stats.expense, prev.income - prev.expense, false);
    if (incTrendEl) incTrendEl.innerHTML = trendBadge(stats.income,  prev.income,  false);
    if (expTrendEl) expTrendEl.innerHTML = trendBadge(stats.expense, prev.expense, true);
  }

  function trendBadge(current, previous, invertColor) {
    if (previous === 0) return '';
    const pct = Math.round(((current - previous) / previous) * 100);
    if (pct === 0) return `<span class="trend-neutral">→ без изменений</span>`;
    const up   = pct > 0;
    const good = invertColor ? !up : up;
    const cls  = good ? 'trend-up' : 'trend-down';
    return `<span class="${cls}">${up ? '↑' : '↓'} ${Math.abs(pct)}% к пр. месяцу</span>`;
  }

  // ===== TODAY WIDGET =====
  function renderTodayWidget() {
    const today    = todayISO();
    const todayTxs = DB.getTransactions().filter(t => t.date === today);
    const income   = todayTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense  = todayTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net      = income - expense;

    document.getElementById('todayExpense').textContent = formatMoney(expense);
    document.getElementById('todayIncome').textContent  = formatMoney(income);

    const netEl = document.getElementById('todayNet');
    netEl.textContent = formatMoney(net);
    netEl.className   = `today-value ${net >= 0 ? 'income' : 'expense'}`;

    const expCount = todayTxs.filter(t => t.type === 'expense').length;
    const incCount = todayTxs.filter(t => t.type === 'income').length;
    document.getElementById('todayExpenseCount').textContent = `${expCount} операций`;
    document.getElementById('todayIncomeCount').textContent  = `${incCount} операций`;
    document.getElementById('todayTotal').textContent        = `${todayTxs.length} операций`;
  }

  // ===== DONUT CHART =====
  function renderChart() {
    const period = document.getElementById('chartPeriod')?.value || 'month';
    const catMap = DB.calcCategoryExpenses(period);
    const canvas = document.getElementById('donutChart');
    const legend = document.getElementById('chartLegend');
    const noData = document.getElementById('chartNoData');
    if (!canvas) return;

    const ctx   = canvas.getContext('2d');
    const total = Object.values(catMap).reduce((s, v) => s + v, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    legend.innerHTML = '';

    if (total === 0) {
      noData.style.display = 'block';
      canvas.style.display = 'none';
      legend.style.display = 'none';
      return;
    }

    noData.style.display = 'none';
    canvas.style.display = 'block';
    legend.style.display = 'flex';

    const COLORS = [
      '#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6',
      '#06b6d4','#f97316','#14b8a6','#ec4899','#84cc16',
    ];

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r  = 72;
    const ri = 44;
    let angle    = -Math.PI / 2;
    let colorIdx = 0;

    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

    entries.forEach(([catId, amount]) => {
      const cat   = DB.getCategoryById(catId);
      const slice = (amount / total) * Math.PI * 2;
      const color = COLORS[colorIdx % COLORS.length];

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, ri, 0, Math.PI * 2);
      ctx.fillStyle = getComputedStyle(document.documentElement)
        .getPropertyValue('--bg-panel').trim() || '#fff';
      ctx.fill();

      const item = document.createElement('div');
      item.className = 'legend-item';
      item.innerHTML = `
        <span class="legend-dot" style="background:${color}"></span>
        <span class="legend-label">${cat ? cat.emoji + ' ' + cat.name : 'Прочее'}</span>
        <span class="legend-value">${formatMoney(amount)}</span>`;
      legend.appendChild(item);

      angle += slice;
      colorIdx++;
    });

    // Center label
    const textColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--text-secondary').trim() || '#6b7280';
    const primaryColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--text-primary').trim() || '#1e2535';

    ctx.fillStyle = textColor;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Расходы', cx, cy - 8);
    ctx.fillStyle = primaryColor;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(formatMoney(total).replace(' ₽', '₽'), cx, cy + 9);
  }

  document.getElementById('chartPeriod')?.addEventListener('change', renderChart);

  // ===== BAR CHART: 6 months =====
  function renderBarChart() {
    const canvas = document.getElementById('barChart');
    const noData = document.getElementById('barChartNoData');
    if (!canvas) return;

    // Build last 6 months data
    const now    = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ year: d.getFullYear(), month: d.getMonth() });
    }

    const data = months.map(({ year, month }) => {
      const txs = DB.getTransactions().filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === year && d.getMonth() === month;
      });
      return {
        label:   new Date(year, month, 1).toLocaleDateString('ru-RU', { month: 'short' }),
        income:  txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      };
    });

    const hasData = data.some(d => d.income > 0 || d.expense > 0);

    if (!hasData) {
      noData.style.display = 'block';
      canvas.style.display = 'none';
      return;
    }

    noData.style.display = 'none';
    canvas.style.display = 'block';

    const W = canvas.parentElement.offsetWidth || 600;
    canvas.width  = W;
    canvas.height = 220;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    const padTop    = 24;
    const padBottom = 32;
    const padLeft   = 10;
    const padRight  = 10;
    const chartH    = H - padTop - padBottom;
    const chartW    = W - padLeft - padRight;

    const maxVal  = Math.max(...data.flatMap(d => [d.income, d.expense]), 1);
    const groupW  = chartW / data.length;
    const barW    = Math.min(groupW * 0.28, 28);
    const barGap  = 4;

    const incomeColor  = '#10b981';
    const expenseColor = '#ef4444';
    const labelColor   = getComputedStyle(document.documentElement)
      .getPropertyValue('--text-secondary').trim() || '#6b7280';

    // Grid lines
    ctx.strokeStyle = getComputedStyle(document.documentElement)
      .getPropertyValue('--border').trim() || '#e5e7eb';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const y = padTop + (chartH / 4) * g;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(W - padRight, y);
      ctx.stroke();
    }

    data.forEach((d, i) => {
      const cx   = padLeft + i * groupW + groupW / 2;
      const incX = cx - barW - barGap / 2;
      const expX = cx + barGap / 2;

      // Income bar
      const incH = (d.income / maxVal) * chartH;
      ctx.fillStyle = incomeColor;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(incX, padTop + chartH - incH, barW, incH, [3, 3, 0, 0]);
      } else {
        ctx.rect(incX, padTop + chartH - incH, barW, incH);
      }
      ctx.fill();

      // Expense bar
      const expH = (d.expense / maxVal) * chartH;
      ctx.fillStyle = expenseColor;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(expX, padTop + chartH - expH, barW, expH, [3, 3, 0, 0]);
      } else {
        ctx.rect(expX, padTop + chartH - expH, barW, expH);
      }
      ctx.fill();

      // Month label
      ctx.fillStyle = labelColor;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, cx, H - 8);
    });
  }

  // ===== RECENT TRANSACTIONS =====
  function renderRecentList() {
    const list = DB.getTransactions().slice(0, 8);
    const el   = document.getElementById('recentList');
    if (!el) return;

    if (list.length === 0) {
      el.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">📭</span>
          <p>Транзакций пока нет.<br>Добавьте первую!</p>
        </div>`;
      return;
    }

    el.innerHTML = list.map(tx => {
      const cat      = DB.getCategoryById(tx.categoryId);
      const isIncome = tx.type === 'income';
      return `
        <div class="tx-item">
          <div class="tx-icon ${isIncome ? 'income-icon' : 'expense-icon'}">
            ${cat ? cat.emoji : (isIncome ? '💰' : '📦')}
          </div>
          <div class="tx-info">
            <div class="tx-category">
              ${cat ? cat.name : 'Без категории'}
              ${tx.recurring ? '<span class="recurring-badge">🔁</span>' : ''}
            </div>
            <div class="tx-note">${tx.note || formatDate(tx.date)}</div>
          </div>
          <div class="tx-date">${formatDate(tx.date)}</div>
          <div class="tx-amount ${tx.type}">
            ${isIncome ? '+' : '−'}${formatMoney(tx.amount)}
          </div>
        </div>`;
    }).join('');
  }

  // ===== BUDGET GRID =====
  function renderBudgetGrid() {
    const grid   = document.getElementById('budgetGrid');
    if (!grid) return;
    const cats   = DB.getCategories().filter(c => c.type === 'expense' && c.limit > 0);
    const catMap = DB.calcCategoryExpenses('month');

    if (cats.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">🎯</span>
          <p>Лимиты не заданы.<br>Настройте в разделе «Категории».</p>
        </div>`;
      return;
    }

    grid.innerHTML = cats.map(cat => {
      const spent = catMap[cat.id] || 0;
      const pct   = Math.min(Math.round((spent / cat.limit) * 100), 100);
      const cls   = pct >= 100 ? 'danger' : pct >= 75 ? 'warn' : '';
      return `
        <div class="budget-item">
          <div class="budget-top">
            <div class="budget-cat">${cat.emoji} ${cat.name}</div>
            <div class="budget-amounts">
              <span>${formatMoney(spent)}</span> / ${formatMoney(cat.limit)}
            </div>
          </div>
          <div class="progress-bar">
            <div class="progress-fill ${cls}" style="width:${pct}%"></div>
          </div>
          <div class="budget-percent">${pct}%</div>
        </div>`;
    }).join('');
  }

});
