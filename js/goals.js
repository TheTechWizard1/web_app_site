document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth()) return;

  const openBtn    = document.getElementById('openGoalModalBtn');
  const closeBtn   = document.getElementById('closeGoalModalBtn');
  const form       = document.getElementById('goalForm');
  const editIdEl   = document.getElementById('goalEditId');
  const nameEl     = document.getElementById('goalName');
  const emojiEl    = document.getElementById('goalEmoji');
  const targetEl   = document.getElementById('goalTarget');
  const currentEl  = document.getElementById('goalCurrent');
  const deadlineEl = document.getElementById('goalDeadline');
  const submitBtn  = document.getElementById('goalSubmitBtn');
  const titleEl    = document.getElementById('goalModalTitle');

  buildEmojiPicker('goalEmojiPicker', 'goalEmoji');

  openBtn.addEventListener('click', () => {
    resetGoalForm();
    openModal('goalModalOverlay');
  });

  closeBtn.addEventListener('click', () => closeModal('goalModalOverlay'));
  document.getElementById('closeDepositModalBtn').addEventListener('click', () => closeModal('depositModalOverlay'));

  function resetGoalForm() {
    form.reset();
    editIdEl.value = '';
    emojiEl.value  = '🎯';
    document.querySelectorAll('#goalEmojiPicker .emoji-option').forEach(b => {
      b.classList.toggle('selected', b.textContent === '🎯');
    });
    submitBtn.textContent = 'Создать';
    titleEl.textContent   = 'Новая цель';
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name    = nameEl.value.trim();
    const emoji   = emojiEl.value || '🎯';
    const target  = parseFloat(targetEl.value);
    const current = parseFloat(currentEl.value) || 0;
    const deadline = deadlineEl.value || null;

    if (!name || !target || target <= 0) return;

    const editId = editIdEl.value;
    if (editId) {
      DB.updateGoal(editId, { name, emoji, target, current, deadline });
      showToast('Цель обновлена');
    } else {
      DB.addGoal({ name, emoji, target, current, deadline, completed: current >= target });
      showToast('Цель создана');
    }

    closeModal('goalModalOverlay');
    resetGoalForm();
    renderGoals();
  });

  // Deposit form
  document.getElementById('depositForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const goalId = document.getElementById('depositGoalId').value;
    const amount = parseFloat(document.getElementById('depositAmount').value);
    if (!goalId || !amount || amount <= 0) return;

    const goal = DB.getGoals().find(g => g.id === goalId);
    if (!goal) return;

    const newCurrent   = Math.min((goal.current || 0) + amount, goal.target);
    const isCompleted  = newCurrent >= goal.target;
    DB.updateGoal(goalId, { current: newCurrent, completed: isCompleted });

    closeModal('depositModalOverlay');
    document.getElementById('depositForm').reset();
    renderGoals();
    if (isCompleted) {
      showToast('🎉 Цель достигнута!', 'success');
    } else {
      showToast(`+${formatMoney(amount)} добавлено к цели`);
    }
  });

  // Confirm delete
  let pendingDeleteId = null;

  document.getElementById('confirmDelete').addEventListener('click', () => {
    if (pendingDeleteId) {
      DB.deleteGoal(pendingDeleteId);
      pendingDeleteId = null;
      closeModal('confirmOverlay');
      renderGoals();
      showToast('Цель удалена');
    }
  });

  document.getElementById('cancelDelete').addEventListener('click', () => {
    pendingDeleteId = null;
    closeModal('confirmOverlay');
  });

  window.openDepositModal = function(id) {
    document.getElementById('depositGoalId').value = id;
    document.getElementById('depositAmount').value = '';
    openModal('depositModalOverlay');
  };

  window.editGoal = function(id) {
    const goal = DB.getGoals().find(g => g.id === id);
    if (!goal) return;
    resetGoalForm();
    editIdEl.value   = id;
    nameEl.value     = goal.name;
    emojiEl.value    = goal.emoji;
    targetEl.value   = goal.target;
    currentEl.value  = goal.current || 0;
    deadlineEl.value = goal.deadline || '';
    document.querySelectorAll('#goalEmojiPicker .emoji-option').forEach(b => {
      b.classList.toggle('selected', b.textContent === goal.emoji);
    });
    submitBtn.textContent = 'Сохранить';
    titleEl.textContent   = 'Редактировать цель';
    openModal('goalModalOverlay');
  };

  window.deleteGoal = function(id) {
    pendingDeleteId = id;
    openModal('confirmOverlay');
  };

  renderGoals();

  function renderGoals() {
    const goals    = DB.getGoals();
    const active   = goals.filter(g => !g.completed);
    const done     = goals.filter(g =>  g.completed);

    renderGoalGrid('activeGoalsGrid', active, false);
    renderGoalGrid('completedGoalsGrid', done, true);

    const completedSection = document.getElementById('completedSection');
    if (completedSection) {
      completedSection.style.display = done.length > 0 ? 'block' : 'none';
    }
  }

  function renderGoalGrid(gridId, goals, isCompleted) {
    const grid = document.getElementById(gridId);
    if (!grid) return;

    if (goals.length === 0 && !isCompleted) {
      grid.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">🎯</span>
          <p>Целей пока нет.<br>Добавьте свою первую цель!</p>
        </div>`;
      return;
    }

    grid.innerHTML = goals.map(goal => {
      const current = goal.current || 0;
      const pct     = Math.min(Math.round((current / goal.target) * 100), 100);
      const remaining = goal.target - current;

      let deadlineStr = '';
      if (goal.deadline && !isCompleted) {
        const dl   = new Date(goal.deadline);
        const diff = Math.ceil((dl - new Date()) / 86400000);
        deadlineStr = diff > 0
          ? `Осталось ${diff} дн.`
          : (diff === 0 ? 'Дедлайн сегодня!' : `Просрочено на ${-diff} дн.`);
      }

      return `
        <div class="goal-card ${isCompleted ? 'completed' : ''}">
          <div class="goal-top">
            <div class="goal-info">
              <span class="goal-emoji">${goal.emoji}</span>
              <div>
                <div class="goal-name">${goal.name}</div>
                ${deadlineStr ? `<div class="goal-deadline">🗓 ${deadlineStr}</div>` : ''}
              </div>
            </div>
            ${!isCompleted ? `
              <div class="goal-actions">
                <button class="btn btn-icon" onclick="editGoal('${goal.id}')" title="Редактировать">✏️</button>
                <button class="btn btn-icon" onclick="deleteGoal('${goal.id}')" title="Удалить">🗑️</button>
              </div>
            ` : ''}
          </div>

          <div class="goal-amounts">
            <span class="goal-current">${formatMoney(current)}</span>
            <div class="goal-target">из <strong>${formatMoney(goal.target)}</strong></div>
          </div>

          <div>
            <div class="goal-bar">
              <div class="goal-bar-fill" style="width:${pct}%"></div>
            </div>
            <div class="goal-percent">
              <strong>${pct}%</strong> накоплено
              ${!isCompleted ? `· осталось ${formatMoney(remaining)}` : ''}
            </div>
          </div>

          ${isCompleted
            ? `<div class="goal-done-badge">✅ Цель достигнута!</div>`
            : `<button class="goal-add-btn" onclick="openDepositModal('${goal.id}')">+ Пополнить</button>`
          }
        </div>`;
    }).join('');
  }

});
