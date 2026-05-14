// ===== SIMPLE HASH (demo only — not cryptographically secure) =====
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString(36);
}

const AVATAR_COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316','#ec4899'];

const Auth = {
  getUser() {
    return Storage.get('bp_user', null);
  },

  isLoggedIn() {
    return !!Storage.get('bp_logged_in', false);
  },

  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.replace('login.html');
      return false;
    }
    return true;
  },

  register(name, email, password) {
    const existing = this.getUser();
    if (existing && existing.email === email.trim().toLowerCase()) {
      return { error: 'Этот email уже используется. Войдите в аккаунт.' };
    }
    const user = {
      name:         name.trim(),
      email:        email.trim().toLowerCase(),
      passwordHash: simpleHash(password),
      avatarColor:  AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      createdAt:    new Date().toISOString(),
    };
    Storage.set('bp_user', user);
    Storage.set('bp_logged_in', true);
    return { success: true };
  },

  login(email, password) {
    const user = this.getUser();
    if (!user) {
      return { error: 'Аккаунт не найден. Сначала зарегистрируйтесь.' };
    }
    if (user.email !== email.trim().toLowerCase()) {
      return { error: 'Неверный email или пароль.' };
    }
    if (user.passwordHash !== simpleHash(password)) {
      return { error: 'Неверный email или пароль.' };
    }
    Storage.set('bp_logged_in', true);
    return { success: true };
  },

  logout() {
    Storage.set('bp_logged_in', false);
    window.location.replace('login.html');
  },

  updateProfile(data) {
    const user = this.getUser();
    if (!user) return { error: 'Не авторизован' };
    Storage.set('bp_user', { ...user, ...data });
    return { success: true };
  },

  changePassword(currentPassword, newPassword) {
    const user = this.getUser();
    if (!user) return { error: 'Не авторизован' };
    if (user.passwordHash !== simpleHash(currentPassword)) {
      return { error: 'Неверный текущий пароль.' };
    }
    Storage.set('bp_user', { ...user, passwordHash: simpleHash(newPassword) });
    return { success: true };
  },

  getInitials(name) {
    if (!name) return '?';
    return name.trim().split(/\s+/).map(w => w[0] || '').join('').toUpperCase().slice(0, 2);
  },
};
