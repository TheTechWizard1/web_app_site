document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth()) return;

  let pendingAction = null;

  // Подсвечиваем sidebar-user как активный на странице профиля
  document.querySelector('.sidebar-user')?.classList.add('is-active');

  // ===== INIT =====
  renderProfile();
  renderStats();
  initColorPicker();
  initForms();
  initDangerZone();
  initPasswordToggles();

  function renderProfile() {
    const user = Auth.getUser();
    if (!user) return;

    // Big avatar
    const avatarEl = document.getElementById('profileAvatar');
    if (avatarEl) {
      avatarEl.textContent       = Auth.getInitials(user.name);
      avatarEl.style.background  = user.avatarColor;
    }

    document.getElementById('profileName').textContent  = user.name;
    document.getElementById('profileEmail').textContent = user.email;

    const since = new Date(user.createdAt);
    document.getElementById('profileSince').innerHTML =
      `📅 В системе с ${since.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}`;

    // Pre-fill edit form
    document.getElementById('editName').value  = user.name;
    document.getElementById('editEmail').value = user.email;
    document.getElementById('selectedColor').value = user.avatarColor;
  }

  function renderStats() {
    const txs    = DB.getTransactions();
    const stats  = DB.calcMonthStats();
    const balance = DB.calcBalance();

    document.getElementById('statTxCount').textContent     = txs.length;
    document.getElementById('statBalance').textContent     = formatMoney(balance);
    document.getElementById('statMonthIncome').textContent = formatMoney(stats.income);
    document.getElementById('statMonthExpense').textContent = formatMoney(stats.expense);
  }

  // ===== COLOR PICKER =====
  function initColorPicker() {
    const picker   = document.getElementById('colorPicker');
    const hidden   = document.getElementById('selectedColor');
    const user     = Auth.getUser();
    if (!picker) return;

    AVATAR_COLORS.forEach(color => {
      const swatch = document.createElement('div');
      swatch.className   = 'color-swatch';
      swatch.style.background = color;
      if (color === user?.avatarColor) swatch.classList.add('selected');

      swatch.addEventListener('click', () => {
        picker.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
        swatch.classList.add('selected');
        hidden.value = color;

        // Live preview on profile avatar
        const pa = document.getElementById('profileAvatar');
        if (pa) pa.style.background = color;
        const sa = document.getElementById('userAvatar');
        if (sa) sa.style.background = color;
      });

      picker.appendChild(swatch);
    });
  }

  // ===== EDIT PROFILE FORM =====
  function initForms() {
    document.getElementById('editProfileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name  = document.getElementById('editName').value.trim();
      const email = document.getElementById('editEmail').value.trim();
      const color = document.getElementById('selectedColor').value;

      if (!name || !email) return;

      const result = Auth.updateProfile({ name, email, avatarColor: color });
      if (result.error) { showToast(result.error, 'error'); return; }

      showToast('Профиль обновлён');
      renderProfile();
      initSidebarUser();
    });

    // Change password form
    document.getElementById('changePasswordForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const current = document.getElementById('currentPassword').value;
      const newPass = document.getElementById('newPassword').value;
      const newPass2 = document.getElementById('newPassword2').value;

      if (newPass.length < 6) {
        showToast('Новый пароль — минимум 6 символов', 'error');
        return;
      }
      if (newPass !== newPass2) {
        showToast('Новые пароли не совпадают', 'error');
        return;
      }

      const result = Auth.changePassword(current, newPass);
      if (result.error) { showToast(result.error, 'error'); return; }

      showToast('Пароль изменён');
      document.getElementById('changePasswordForm').reset();
    });
  }

  // ===== PASSWORD TOGGLES =====
  function initPasswordToggles() {
    document.querySelectorAll('.password-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        if (!input) return;
        const isPass = input.type === 'password';
        input.type      = isPass ? 'text' : 'password';
        btn.textContent = isPass ? '🙈' : '👁';
      });
    });
  }

  // ===== DANGER ZONE =====
  function initDangerZone() {
    document.getElementById('dangerExportBtn').addEventListener('click', () => {
      const txs = DB.getTransactions();
      if (txs.length === 0) { showToast('Нет данных для экспорта', 'error'); return; }

      const rows = [['ID','Дата','Тип','Категория','Сумма','Комментарий','Повторяющийся']];
      txs.forEach(tx => {
        const cat = DB.getCategoryById(tx.categoryId);
        rows.push([tx.id, tx.date,
          tx.type === 'income' ? 'Доход' : 'Расход',
          cat?.name || '', tx.amount, tx.note || '',
          tx.recurring ? 'Да' : 'Нет']);
      });
      const csv  = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
      const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
      const a    = document.createElement('a');
      a.href     = URL.createObjectURL(blob);
      a.download = `budget_all_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast(`Экспортировано ${txs.length} транзакций`);
    });

    document.getElementById('clearTxBtn').addEventListener('click', () => {
      pendingAction = () => {
        DB.saveTransactions([]);
        renderStats();
        showToast('Все транзакции удалены');
      };
      showConfirm('Очистить транзакции?', 'Все транзакции будут удалены без возможности восстановления.');
    });

    document.getElementById('deleteAccountBtn').addEventListener('click', () => {
      pendingAction = () => {
        localStorage.removeItem('bp_user');
        localStorage.removeItem('bp_logged_in');
        localStorage.removeItem('bp_transactions');
        localStorage.removeItem('bp_categories');
        localStorage.removeItem('bp_goals');
        window.location.replace('login.html');
      };
      showConfirm('Удалить аккаунт?', 'Все данные (транзакции, категории, цели) будут удалены навсегда.');
    });

    document.getElementById('confirmAction').addEventListener('click', () => {
      if (pendingAction) { pendingAction(); pendingAction = null; }
      closeModal('confirmOverlay');
    });

    document.getElementById('cancelAction').addEventListener('click', () => {
      pendingAction = null;
      closeModal('confirmOverlay');
    });
  }

  function showConfirm(title, text) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmText').textContent  = text;
    openModal('confirmOverlay');
  }
});
