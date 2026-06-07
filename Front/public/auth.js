const API_BASE = 'http://localhost:8000';

// --- Token management ---
function saveToken(token) {
  localStorage.setItem('token', token);
}

function getToken() {
  return localStorage.getItem('token');
}

function clearToken() {
  localStorage.removeItem('token');
}

function isLoggedIn() {
  return !!getToken();
}

// --- Authenticated fetch wrapper ---
async function apiFetch(path, options = {}) {
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(API_BASE + path, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearToken();
    window.location.href = '/login.html';
    return;
  }

  return response;
}

// --- Auth actions ---
async function login(username, password) {
  const response = await fetch(API_BASE + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.detail || 'Login failed.');
  }

  const data = await response.json();
  saveToken(data.access_token);
}

async function register(username, password) {
  const response = await fetch(API_BASE + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.detail || 'Registration failed.');
  }
}

function logout() {
  clearToken();
  window.location.href = '/login.html';
}

// --- Route guard ---
// Call this at the top of any page that requires login
function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = '/login.html';
  }
}

// --- Update login button in top bar ---
function updateLoginButton() {
  const btn = document.getElementById('login-btn');
  if (!btn) return;

  if (isLoggedIn()) {
    btn.textContent = 'Log out';
    btn.addEventListener('click', logout);
  } else {
    btn.textContent = 'Log in';
    btn.addEventListener('click', () => {
      window.location.href = '/login.html';
    });
  }
}