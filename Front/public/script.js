requireAuth();
updateLoginButton();

const params = new URLSearchParams(window.location.search);
const NOTEBOOK_ID = params.get('notebook');

if (!NOTEBOOK_ID) {
  window.location.href = '/notebooks.html';
}

async function loadNotebook() {
  const response = await apiFetch(`/notebooks/${NOTEBOOK_ID}`);
  if (!response || !response.ok) {
    window.location.href = '/notebooks.html';
    return;
  }

  const notebook = await response.json();
  renderTopics(
    notebook.topics,
    notebook.conversations,
    notebook.checklists || {},
    notebook
  );
}

loadNotebook();