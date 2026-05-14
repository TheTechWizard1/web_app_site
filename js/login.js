document.addEventListener('DOMContentLoaded', () => {

  // If already logged in → go to dashboard
  if (Auth.isLoggedIn()) {
    window.location.replace('index.html');
    return;
  }

  const formError      = document.getElementById('formError');
  const loginForm      = document.getElementById('loginForm');
  const registerForm   = document.getElementById('registerForm');
  const loginWelcome   = document.getElementById('loginWelcome');
  const registerWelcome = document.getElementById('registerWelcome');
  const switchToLogin  = document.getElementById('switchToLogin');
  const switchToReg    = document.getElementById('switchToRegister');
  const tabLogin       = document.getElementById('tabLogin');
  const tabRegister    = document.getElementById('tabRegister');

  // Tab switching
  tabLogin.addEventListener('click', () => switchTab('login'));
  tabRegister.addEventListener('click', () => switchTab('register'));

  window.switchTab = function(tab) {
    clearError();
    if (tab === 'register') {
      loginForm.style.display     = 'none';
      registerForm.style.display  = 'flex';
      loginWelcome.style.display  = 'none';
      registerWelcome.style.display = 'block';
      switchToLogin.style.display = 'block';
      switchToReg.style.display   = 'none';
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
    } else {
      loginForm.style.display     = 'flex';
      registerForm.style.display  = 'none';
      loginWelcome.style.display  = 'block';
      registerWelcome.style.display = 'none';
      switchToLogin.style.display = 'none';
      switchToReg.style.display   = 'block';
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
    }
  };

  function showError(msg) {
    formError.textContent = msg;
    formError.classList.add('visible');
  }

  function clearError() {
    formError.classList.remove('visible');
  }

  // ===== LOGIN =====
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();
    const email    = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    const result = Auth.login(email, password);
    if (result.error) {
      showError(result.error);
      shakForm(loginForm);
    } else {
      window.location.replace('index.html');
    }
  });

  // ===== REGISTER =====
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();
    const name  = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value;
    const pass1 = document.getElementById('regPassword').value;
    const pass2 = document.getElementById('regPassword2').value;

    if (!name) { showError('Введите имя.'); return; }
    if (pass1.length < 6) { showError('Пароль должен быть не менее 6 символов.'); return; }
    if (pass1 !== pass2) { showError('Пароли не совпадают.'); shakForm(registerForm); return; }

    const result = Auth.register(name, email, pass1);
    if (result.error) {
      showError(result.error);
      shakForm(registerForm);
    } else {
      window.location.replace('index.html');
    }
  });

  // ===== PASSWORD VISIBILITY TOGGLE =====
  document.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isPass = input.type === 'password';
      input.type   = isPass ? 'text' : 'password';
      btn.textContent = isPass ? '🙈' : '👁';
    });
  });

  function shakForm(form) {
    form.classList.add('shake');
    setTimeout(() => form.classList.remove('shake'), 400);
  }

  // ===== DEMO LOGIN =====
  document.getElementById('demoBtn')?.addEventListener('click', () => {
    seedDemoData();
  });

  // Apply saved theme
  const theme = localStorage.getItem('bp_theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
});
