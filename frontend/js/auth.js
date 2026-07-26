/**
 * auth.js — Login and Registration page logic
 */

'use strict';

// Redirect if already logged in
if (Auth.isLoggedIn()) {
  const redirect = new URLSearchParams(window.location.search).get('redirect') || '/';
  window.location.href = redirect;
}

function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.add('hidden'));
  document.getElementById(`tab-${tab}`).classList.add('active');
  document.getElementById(`form-${tab}`).classList.remove('hidden');
  document.getElementById('auth-alert').innerHTML = '';
}

function showAlert(msg, type='error') {
  const el = document.getElementById('auth-alert');
  el.innerHTML = `<div class="alert alert-${type}">${type==='success'?'✅':'❌'} ${msg}</div>`;
}

async function handleLogin(e) {
  e.preventDefault();
  const form = e.target;
  const email    = form.querySelector('[name="email"]').value.trim();
  const password = form.querySelector('[name="password"]').value;

  if (!email || !password) { showAlert('Please fill in all fields'); return; }

  const btn = form.querySelector('button[type="submit"]');
  btn.innerHTML = '⏳ Signing in…'; btn.disabled = true;

  const { ok, data } = await POST('/auth/login', { email, password });

  if (ok) {
    Auth.setSession(data.token, data.user);
    showAlert(`Welcome back, ${data.user.first_name || data.user.username}! 🎉`, 'success');
    const redirect = new URLSearchParams(window.location.search).get('redirect') || '/';
    setTimeout(() => window.location.href = redirect, 800);
  } else {
    btn.innerHTML = 'Sign In'; btn.disabled = false;
    showAlert(data.error || 'Login failed');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const form = e.target;
  const first_name = form.querySelector('[name="first_name"]').value.trim();
  const last_name  = form.querySelector('[name="last_name"]').value.trim();
  const email      = form.querySelector('[name="email"]').value.trim();
  const username   = form.querySelector('[name="username"]').value.trim();
  const password   = form.querySelector('[name="password"]').value;
  const confirm    = form.querySelector('[name="confirm_password"]').value;

  if (!email || !username || !password) { showAlert('Please fill in all required fields'); return; }
  if (password.length < 6) { showAlert('Password must be at least 6 characters'); return; }
  if (password !== confirm) { showAlert('Passwords do not match'); return; }

  const btn = form.querySelector('button[type="submit"]');
  btn.innerHTML = '⏳ Creating account…'; btn.disabled = true;

  const { ok, data } = await POST('/auth/register', { email, username, password, first_name, last_name });

  if (ok) {
    Auth.setSession(data.token, data.user);
    showAlert(`Account created! Welcome, ${data.user.first_name || data.user.username}! 🎉`, 'success');
    setTimeout(() => window.location.href = '/', 800);
  } else {
    btn.innerHTML = 'Create Account'; btn.disabled = false;
    showAlert(data.error || 'Registration failed');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Check hash for auto-switching to register tab
  if (window.location.hash === '#register') {
    switchTab('register');
  }

  document.getElementById('tab-login')?.addEventListener('click', () => switchTab('login'));
  document.getElementById('tab-register')?.addEventListener('click', () => switchTab('register'));

  document.getElementById('form-login')?.addEventListener('submit', handleLogin);
  document.getElementById('form-register')?.addEventListener('submit', handleRegister);

  // Toggle password visibility
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling;
      if (input.type === 'password') { input.type = 'text'; btn.textContent = '🙈'; }
      else { input.type = 'password'; btn.textContent = '👁'; }
    });
  });
});

window.switchTab = switchTab;
