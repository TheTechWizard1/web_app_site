// ===== THEME =====

function initTheme() {
  const saved = localStorage.getItem('bp_theme') || 'light';
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('bp_theme', theme);
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  if (theme === 'dark') {
    btn.querySelector('.theme-icon').textContent = '☀️';
    btn.querySelector('.theme-text').textContent = 'Светлая тема';
  } else {
    btn.querySelector('.theme-icon').textContent = '🌙';
    btn.querySelector('.theme-text').textContent = 'Тёмная тема';
  }
}

// ===== TOAST =====

function showToast(msg, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

// ===== FORMAT =====

function formatMoney(amount) {
  return new Intl.NumberFormat('ru-RU', { style: 'decimal', maximumFractionDigits: 2 }).format(amount) + ' ₽';
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

// ===== COUNTER ANIMATION =====

function animateCounter(el, target, duration = 650) {
  if (typeof target !== 'number' || isNaN(target)) {
    el.textContent = formatMoney(0);
    return;
  }
  const isNeg    = target < 0;
  const absTarget = Math.abs(target);
  const startTime = performance.now();

  function tick(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current  = absTarget * eased;
    el.textContent = (isNeg ? '-' : '') + formatMoney(current);
    if (progress < 1) requestAnimationFrame(tick);
    else el.textContent = formatMoney(target);
  }
  requestAnimationFrame(tick);
}

// ===== MODAL HELPERS =====

function openModal(overlayId) {
  const el = document.getElementById(overlayId);
  if (el) el.classList.add('open');
}

function closeModal(overlayId) {
  const el = document.getElementById(overlayId);
  if (el) el.classList.remove('open');
}

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

// ===== KEYBOARD SHORTCUTS =====

document.addEventListener('keydown', (e) => {
  const tag     = document.activeElement?.tagName;
  const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);
  const anyOpen = document.querySelector('.modal-overlay.open');

  // N — новая транзакция (только если нет открытых модалок и не в поле ввода)
  if ((e.key === 'n' || e.key === 'N') && !inInput && !anyOpen) {
    document.getElementById('openModalBtn')?.click();
  }

  // Escape — закрыть верхнюю открытую модалку
  if (e.key === 'Escape' && anyOpen) {
    anyOpen.classList.remove('open');
  }
});

// ===== MOBILE MENU =====

function initFab() {
  const fab = document.getElementById('fabBtn');
  if (!fab) return;
  fab.addEventListener('click', () => {
    document.getElementById('openModalBtn')?.click();
  });
}

function initMobileMenu() {
  const btn     = document.getElementById('mobileMenuBtn');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  if (!btn || !sidebar) return;

  btn.addEventListener('click', () => {
    sidebar.classList.toggle('mobile-open');
    overlay?.classList.toggle('active');
  });

  overlay?.addEventListener('click', () => {
    sidebar.classList.remove('mobile-open');
    overlay.classList.remove('active');
  });
}

// ===== TRANSACTION MODAL (shared) =====

function initTransactionModal({ onAdd, onEdit } = {}) {
  const overlay     = document.getElementById('modalOverlay');
  const openBtn     = document.getElementById('openModalBtn');
  const closeBtn    = document.getElementById('closeModalBtn');
  const form        = document.getElementById('transactionForm');
  const typeInput   = document.getElementById('txType');
  const categoryEl  = document.getElementById('txCategory');
  const dateEl      = document.getElementById('txDate');
  const amountEl    = document.getElementById('txAmount');
  const noteEl      = document.getElementById('txNote');
  const editIdEl    = document.getElementById('txEditId');
  const recurringEl = document.getElementById('txRecurring');
  const tabs        = document.querySelectorAll('.tab-btn');
  const submitBtn   = document.getElementById('submitBtn');

  if (!overlay) return;

  if (dateEl) dateEl.value = todayISO();

  // Dirty form tracking
  let isDirty = false;

  function markDirty() { isDirty = true; }

  [amountEl, categoryEl, dateEl, noteEl, recurringEl].forEach(el => {
    el?.addEventListener('change', markDirty);
    el?.addEventListener('input',  markDirty);
  });

  function fillCategories(type) {
    if (!categoryEl) return;
    categoryEl.innerHTML = '';
    DB.getCategories()
      .filter(c => c.type === type)
      .forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.emoji} ${c.name}`;
        categoryEl.appendChild(opt);
      });
  }

  fillCategories('expense');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      typeInput.value = tab.dataset.type;
      fillCategories(tab.dataset.type);
    });
  });

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      resetForm();
      openModal('modalOverlay');
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      if (isDirty && !confirm('Есть несохранённые данные. Закрыть?')) return;
      closeModal('modalOverlay');
      resetForm();
    });
  }

  function resetForm() {
    form.reset();
    isDirty = false;
    if (dateEl)     dateEl.value     = todayISO();
    if (editIdEl)   editIdEl.value   = '';
    if (recurringEl) recurringEl.checked = false;
    tabs.forEach(t => t.classList.remove('active'));
    tabs[0]?.classList.add('active');
    typeInput.value = 'expense';
    fillCategories('expense');
    if (submitBtn) submitBtn.textContent = 'Добавить';
    const title = document.getElementById('modalTitle');
    if (title) title.textContent = 'Добавить транзакцию';
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat(amountEl.value);
    if (!amount || amount <= 0) {
      showToast('Введите корректную сумму', 'error');
      return;
    }
    const data = {
      amount,
      type:       typeInput.value,
      categoryId: categoryEl?.value || null,
      date:       dateEl.value,
      note:       noteEl?.value?.trim() || '',
      recurring:  recurringEl?.checked || false,
    };
    const editId = editIdEl?.value;
    isDirty = false;
    if (editId) {
      DB.updateTransaction(editId, data);
      showToast('Транзакция обновлена');
      onEdit && onEdit();
    } else {
      DB.addTransaction(data);
      showToast('Транзакция добавлена');
      onAdd && onAdd();
    }
    closeModal('modalOverlay');
    resetForm();
  });

  window._openEditTransaction = function(id) {
    const tx = DB.getTransactions().find(t => t.id === id);
    if (!tx) return;
    resetForm();
    typeInput.value = tx.type;
    tabs.forEach(t => t.classList.remove('active'));
    const activeTab = [...tabs].find(t => t.dataset.type === tx.type);
    if (activeTab) activeTab.classList.add('active');
    fillCategories(tx.type);
    if (amountEl)    amountEl.value     = tx.amount;
    if (categoryEl)  categoryEl.value   = tx.categoryId;
    if (dateEl)      dateEl.value       = tx.date;
    if (noteEl)      noteEl.value       = tx.note || '';
    if (editIdEl)    editIdEl.value     = id;
    if (recurringEl) recurringEl.checked = tx.recurring || false;
    if (submitBtn)   submitBtn.textContent = 'Сохранить';
    const title = document.getElementById('modalTitle');
    if (title) title.textContent = 'Редактировать';
    isDirty = false;
    openModal('modalOverlay');
  };
}

// ===== EMOJI PICKER HELPER =====

function buildEmojiPicker(containerId, hiddenId) {
  const container = document.getElementById(containerId);
  const hidden    = document.getElementById(hiddenId);
  if (!container || !hidden) return;

  EMOJI_LIST.forEach(emoji => {
    const btn = document.createElement('span');
    btn.className = 'emoji-option';
    btn.textContent = emoji;
    if (emoji === hidden.value) btn.classList.add('selected');
    btn.addEventListener('click', () => {
      container.querySelectorAll('.emoji-option').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      hidden.value = emoji;
    });
    container.appendChild(btn);
  });
}

// ===== SIDEBAR USER =====

function initSidebarUser() {
  if (typeof Auth === 'undefined') return;
  const user = Auth.getUser();
  if (!user) return;

  const avatarEl = document.getElementById('userAvatar');
  const nameEl   = document.getElementById('sidebarUserName');
  const emailEl  = document.getElementById('sidebarUserEmail');

  if (avatarEl) {
    avatarEl.textContent      = Auth.getInitials(user.name);
    avatarEl.style.background = user.avatarColor;
  }
  if (nameEl)  nameEl.textContent  = user.name;
  if (emailEl) emailEl.textContent = user.email;

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => Auth.logout());
  }
}

// ===== INIT =====

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initMobileMenu();
  initSidebarUser();
  initFab();

  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }
});
