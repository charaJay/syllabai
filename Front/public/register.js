if (isLoggedIn()) {
  window.location.href = '/index.html';
}

const submitBtn = document.getElementById('submit-btn');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirm-password');
const errorMsg = document.getElementById('error-msg');

submitBtn.addEventListener('click', async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  const confirmPassword = confirmPasswordInput.value.trim();

  if (!username || !password || !confirmPassword) {
    errorMsg.textContent = 'Please fill in all fields.';
    return;
  }

  if (password !== confirmPassword) {
    errorMsg.textContent = 'Passwords do not match.';
    return;
  }

  if (password.length < 8) {
    errorMsg.textContent = 'Password must be at least 8 characters.';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating account...';
  errorMsg.textContent = '';

  try {
    await register(username, password);
    await login(username, password);
    window.location.href = '/notebooks.html';
  } catch (err) {
    errorMsg.textContent = err.message;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create account';
  }
});

confirmPasswordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitBtn.click();
});