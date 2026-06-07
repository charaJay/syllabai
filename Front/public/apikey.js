requireAuth();
updateLoginButton();

const submitBtn = document.getElementById('submit-btn');
const deleteBtn = document.getElementById('delete-btn');
const apiKeyInput = document.getElementById('api-key');
const errorMsg = document.getElementById('error-msg');
const hintText = document.getElementById('hint-text');

// --- Check if user already has a key on page load ---
async function checkExistingKey() {
  const response = await apiFetch('/user/me');
  if (!response) return;

  const data = await response.json();

  if (data.has_api_key) {
    hintText.textContent = 'You already have an API key saved. Saving a new one will replace it.';
    deleteBtn.disabled = false;
  } else {
    hintText.textContent = 'No API key saved yet.';
    deleteBtn.disabled = true;
  }
}

// --- Save ---
submitBtn.addEventListener('click', async () => {
  const apiKey = apiKeyInput.value.trim();

  if (!apiKey) {
    errorMsg.textContent = 'Please enter an API key.';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';
  errorMsg.textContent = '';

  try {
    const response = await apiFetch('/user/api-key', {
      method: 'POST',
      body: JSON.stringify({ api_key: apiKey }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.detail || 'Failed to save API key.');
    }

    apiKeyInput.value = '';
    hintText.textContent = 'API key saved successfully.';
    deleteBtn.disabled = false;
  } catch (err) {
    errorMsg.textContent = err.message;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save API key';
  }
});

// --- Delete ---
deleteBtn.addEventListener('click', async () => {
  deleteBtn.disabled = true;
  deleteBtn.textContent = 'Removing...';
  errorMsg.textContent = '';

  try {
    const response = await apiFetch('/user/api-key', {
      method: 'DELETE',
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.detail || 'Failed to remove API key.');
    }

    hintText.textContent = 'No API key saved yet.';
    apiKeyInput.value = '';
  } catch (err) {
    errorMsg.textContent = err.message;
    deleteBtn.disabled = false;
  } finally {
    deleteBtn.textContent = 'Remove API key';
  }
});

checkExistingKey();