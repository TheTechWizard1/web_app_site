document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth()) return;

  const openBtn    = document.getElementById('openCatModalBtn');
  const closeBtn   = document.getElementById('closeCatModalBtn');
  const form       = document.getElementById('categoryForm');
  const editIdEl   = document.getElementById('catEditId');
  const nameEl     = document.getElementById('catName');
  const typeEl     = document.getElementById('catType');
  const emojiEl    = document.getElementById('catEmoji');
  const limitEl    = document.getElementById('catLimit');
  const submitBtn  = document.getElementById('catSubmitBtn');
  const titleEl    = document.getElementById('catModalTitle');

  buildEmojiPicker('emojiPicker', 'catEmoji');

  openBtn.addEventListener('click', () => {
    resetForm();
    openModal('catModalOverlay');
  });

  closeBtn.addEventListener('click', () => closeModal('catModalOverlay'));

  function resetForm() {
    form.reset();
    editIdEl.value = '';
    emojiEl.value  = '🏷️';
    document.querySelectorAll('#emojiPicker .emoji-option').forEach(b => {
      b.classList.toggle('selected', b.textContent === '🏷️');
    });
    submitBtn.textContent = 'Создать';
    titleEl.textContent   = 'Новая категория';
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name  = nameEl.value.trim();
    const type  = typeEl.value;
    const emoji = emojiEl.value || '🏷️';
    const limit = parseFloat(limitEl.value) || 0;

    if (!name) return;

    const editId = editIdEl.value;
    if (editId) {
      DB.updateCategory(editId, { name, type, emoji, limit });
      showToast('Категория обновлена');
    } else {
      DB.addCategory({ name, type, emoji, limit });
      showToast('Категория создана');
    }

    closeModal('catModalOverlay');
    resetForm();
    renderGrids();
  });

  // Confirm delete
  let pendingDeleteId = null;

  document.getElementById('confirmDelete').addEventListener('click', () => {
    if (pendingDeleteId) {
      DB.deleteCategory(pendingDeleteId);
      pendingDeleteId = null;
      closeModal('confirmOverlay');
      renderGrids();
      showToast('Категория удалена');
    }
  });

  document.getElementById('cancelDelete').addEventListener('click', () => {
    pendingDeleteId = null;
    closeModal('confirmOverlay');
  });

  window.editCategory = function(id) {
    const cat = DB.getCategoryById(id);
    if (!cat) return;
    resetForm();
    editIdEl.value = id;
    nameEl.value   = cat.name;
    typeEl.value   = cat.type;
    emojiEl.value  = cat.emoji;
    limitEl.value  = cat.limit || '';
    document.querySelectorAll('#emojiPicker .emoji-option').forEach(b => {
      b.classList.toggle('selected', b.textContent === cat.emoji);
    });
    submitBtn.textContent = 'Сохранить';
    titleEl.textContent   = 'Редактировать категорию';
    openModal('catModalOverlay');
  };

  window.deleteCategory = function(id) {
    pendingDeleteId = id;
    openModal('confirmOverlay');
  };

  renderGrids();

  function renderGrids() {
    const cats   = DB.getCategories();
    const catMap = DB.calcCategoryExpenses('month');

    renderGrid('expenseCategoriesGrid', cats.filter(c => c.type === 'expense'), catMap);
    renderGrid('incomeCategoriesGrid',  cats.filter(c => c.type === 'income'),  {});
  }

  function renderGrid(gridId, cats, catMap) {
    const grid = document.getElementById(gridId);
    if (!grid) return;

    if (cats.length === 0) {
      grid.innerHTML = `<div class="empty-state"><span class="empty-icon">🏷️</span><p>Нет категорий</p></div>`;
      return;
    }

    grid.innerHTML = cats.map(cat => {
      const spent = catMap[cat.id] || 0;
      const hasLimit = cat.limit > 0;
      const pct = hasLimit ? Math.min(Math.round((spent / cat.limit) * 100), 100) : 0;
      const cls = pct >= 100 ? 'danger' : pct >= 75 ? 'warn' : '';

      return `
        <div class="cat-card">
          <div class="cat-top">
            <span class="cat-emoji">${cat.emoji}</span>
            <span class="cat-name">${cat.name}</span>
          </div>
          ${hasLimit ? `
            <div class="cat-limit">Лимит: <strong>${formatMoney(cat.limit)}</strong></div>
            <div class="cat-spent">Потрачено: ${formatMoney(spent)}</div>
            <div class="progress-bar">
              <div class="progress-fill ${cls}" style="width:${pct}%"></div>
            </div>
            <div class="budget-percent">${pct}% использовано</div>
          ` : `<div class="cat-limit" style="color:var(--text-secondary)">Без лимита</div>`}
          <div class="cat-actions">
            <button class="btn btn-ghost" onclick="editCategory('${cat.id}')">✏️ Изменить</button>
            <button class="btn btn-icon" onclick="deleteCategory('${cat.id}')" title="Удалить">🗑️</button>
          </div>
        </div>`;
    }).join('');
  }

});
