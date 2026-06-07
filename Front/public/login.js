if (isLoggedIn()) {
  window.location.href = '/index.html';
}

const submitBtn = document.getElementById('submit-btn');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const errorMsg = document.getElementById('error-msg');

submitBtn.addEventListener('click', async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();

  if (!username || !password) {
    errorMsg.textContent = 'Please fill in all fields.';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Logging in...';
  errorMsg.textContent = '';

  try {
    await login(username, password);
    window.location.href = '/notebooks.html';
  } catch (err) {
    errorMsg.textContent = err.message;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Log in';
  }
});

// Allow submitting with Enter key
passwordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitBtn.click();
});