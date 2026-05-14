// ===== DEFAULT DATA =====

const DEFAULT_CATEGORIES = [
  // РАСХОДЫ
  { id: 'c1',  name: 'Продукты',      emoji: '🛒', type: 'expense', limit: 0 },
  { id: 'c2',  name: 'Кафе и рестораны', emoji: '☕', type: 'expense', limit: 0 },
  { id: 'c3',  name: 'Транспорт',     emoji: '🚗', type: 'expense', limit: 0 },
  { id: 'c4',  name: 'Жильё/ЖКХ',    emoji: '🏠', type: 'expense', limit: 0 },
  { id: 'c5',  name: 'Здоровье',      emoji: '💊', type: 'expense', limit: 0 },
  { id: 'c6',  name: 'Одежда',        emoji: '👗', type: 'expense', limit: 0 },
  { id: 'c7',  name: 'Развлечения',   emoji: '🎮', type: 'expense', limit: 0 },
  { id: 'c8',  name: 'Связь/Интернет',emoji: '📱', type: 'expense', limit: 0 },
  { id: 'c9',  name: 'Спорт',         emoji: '🏋️', type: 'expense', limit: 0 },
  { id: 'c10', name: 'Образование',   emoji: '📚', type: 'expense', limit: 0 },
  { id: 'c11', name: 'Прочее',        emoji: '📦', type: 'expense', limit: 0 },
  // ДОХОДЫ
  { id: 'c20', name: 'Зарплата',      emoji: '💼', type: 'income',  limit: 0 },
  { id: 'c21', name: 'Фриланс',       emoji: '💻', type: 'income',  limit: 0 },
  { id: 'c22', name: 'Инвестиции',    emoji: '📈', type: 'income',  limit: 0 },
  { id: 'c23', name: 'Подарок',       emoji: '🎁', type: 'income',  limit: 0 },
  { id: 'c24', name: 'Прочее',        emoji: '💰', type: 'income',  limit: 0 },
];

const EMOJI_LIST = [
  '🛒','☕','🚗','🏠','💊','👗','🎮','📱','🏋️','📚',
  '✈️','🎵','🍕','🏖️','💄','🎯','🎁','💼','💻','📈',
  '🏦','🌿','🐾','🎨','🔧','🏥','🚌','⚽','🎬','📦',
  '💰','💳','🏪','🌟','🔑','🎓','🏡','🛻','🍔','🧴',
];

// ===== STORAGE =====

const Storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

// ===== DATA LAYER =====

const DB = {
  // TRANSACTIONS
  getTransactions() {
    return Storage.get('bp_transactions', []);
  },
  saveTransactions(list) {
    Storage.set('bp_transactions', list);
  },
  addTransaction(tx) {
    const list = this.getTransactions();
    tx.id = 'tx_' + Date.now();
    tx.createdAt = new Date().toISOString();
    list.unshift(tx);
    this.saveTransactions(list);
    return tx;
  },
  updateTransaction(id, data) {
    const list = this.getTransactions();
    const idx = list.findIndex(t => t.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...data };
      this.saveTransactions(list);
      return list[idx];
    }
    return null;
  },
  deleteTransaction(id) {
    const list = this.getTransactions().filter(t => t.id !== id);
    this.saveTransactions(list);
  },

  // CATEGORIES
  getCategories() {
    const saved = Storage.get('bp_categories', null);
    if (!saved) {
      Storage.set('bp_categories', DEFAULT_CATEGORIES);
      return DEFAULT_CATEGORIES;
    }
    return saved;
  },
  saveCategories(list) {
    Storage.set('bp_categories', list);
  },
  addCategory(cat) {
    const list = this.getCategories();
    cat.id = 'cat_' + Date.now();
    list.push(cat);
    this.saveCategories(list);
    return cat;
  },
  updateCategory(id, data) {
    const list = this.getCategories();
    const idx = list.findIndex(c => c.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...data };
      this.saveCategories(list);
    }
  },
  deleteCategory(id) {
    const list = this.getCategories().filter(c => c.id !== id);
    this.saveCategories(list);
    // Nullify category in transactions
    const txList = this.getTransactions().map(t =>
      t.categoryId === id ? { ...t, categoryId: null } : t
    );
    this.saveTransactions(txList);
  },
  getCategoryById(id) {
    return this.getCategories().find(c => c.id === id) || null;
  },

  // GOALS
  getGoals() {
    return Storage.get('bp_goals', []);
  },
  saveGoals(list) {
    Storage.set('bp_goals', list);
  },
  addGoal(goal) {
    const list = this.getGoals();
    goal.id = 'goal_' + Date.now();
    goal.createdAt = new Date().toISOString();
    list.push(goal);
    this.saveGoals(list);
    return goal;
  },
  updateGoal(id, data) {
    const list = this.getGoals();
    const idx = list.findIndex(g => g.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...data };
      this.saveGoals(list);
      return list[idx];
    }
    return null;
  },
  deleteGoal(id) {
    const list = this.getGoals().filter(g => g.id !== id);
    this.saveGoals(list);
  },

  // STATS
  calcBalance() {
    return this.getTransactions().reduce((sum, t) => {
      return t.type === 'income' ? sum + t.amount : sum - t.amount;
    }, 0);
  },
  calcMonthStats(date) {
    const d = date || new Date();
    const month = d.getMonth();
    const year = d.getFullYear();
    const txs = this.getTransactions().filter(t => {
      const td = new Date(t.date);
      return td.getMonth() === month && td.getFullYear() === year;
    });
    const income  = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, savings: income - expense };
  },
  calcCategoryExpenses(period) {
    let txs = this.getTransactions().filter(t => t.type === 'expense');
    if (period === 'month') {
      const now = new Date();
      txs = txs.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    }
    const map = {};
    txs.forEach(t => {
      const key = t.categoryId || 'other';
      map[key] = (map[key] || 0) + t.amount;
    });
    return map;
  },
};
