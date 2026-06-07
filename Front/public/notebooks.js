requireAuth();
updateLoginButton();

const grid = document.getElementById('notebook-grid');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const modalSubmit = document.getElementById('modal-submit');
const modalClose = document.getElementById('modal-close');
const modalError = document.getElementById('modal-error');
const nameInput = document.getElementById('notebook-name');
const colorInput = document.getElementById('notebook-color');
const colorPreview = document.getElementById('color-preview');
const syllabusField = document.getElementById('syllabus-field');
const syllabusInput = document.getElementById('syllabus-input');
const fileSelected = document.getElementById('file-selected');
const modalDropZone = document.getElementById('modal-drop-zone');

let editingNotebookId = null;
let selectedFile = null;

// --- Load notebooks ---
async function loadNotebooks() {
  const response = await apiFetch('/notebooks/');
  if (!response) return;
  const data = await response.json();
  renderGrid(data.notebooks);
}

function renderGrid(notebooks) {
  grid.innerHTML = '';

  notebooks.forEach(nb => {
    const card = document.createElement('div');
    card.className = 'notebook-card';
    card.innerHTML = `
      <div class="notebook-color-bar" style="background-color: ${nb.color}"></div>
      <p class="notebook-name">${nb.name}</p>
      <p class="notebook-meta">${nb.topics.length} topic${nb.topics.length !== 1 ? 's' : ''}</p>
      <div class="notebook-actions">
        <button class="notebook-action-btn edit" title="Edit">✎</button>
        <button class="notebook-action-btn delete" title="Delete">✕</button>
      </div>
    `;

    // open notebook
    card.addEventListener('click', () => {
      window.location.href = `/index.html?notebook=${nb.id}`;
    });

    // edit
    card.querySelector('.edit').addEventListener('click', (e) => {
      e.stopPropagation();
      openEditModal(nb);
    });

    // delete
    card.querySelector('.delete').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteNotebook(nb.id, nb.name);
    });

    grid.appendChild(card);
  });

  // new notebook card
  const newCard = document.createElement('div');
  newCard.className = 'notebook-card new-card';
  newCard.innerHTML = `
    <span class="new-card-icon">+</span>
    <span>New notebook</span>
  `;
  newCard.addEventListener('click', openCreateModal);
  grid.appendChild(newCard);
}

// --- Modal ---
function openCreateModal() {
  editingNotebookId = null;
  modalTitle.textContent = 'New notebook';
  modalSubmit.textContent = 'Create notebook';
  nameInput.value = '';
  colorInput.value = '#4a90d9';
  colorPreview.style.backgroundColor = '#4a90d9';
  syllabusField.style.display = 'flex';
  selectedFile = null;
  fileSelected.textContent = '';
  modalError.textContent = '';
  modalOverlay.classList.add('visible');
  nameInput.focus();
}

function openEditModal(notebook) {
  editingNotebookId = notebook.id;
  modalTitle.textContent = 'Edit notebook';
  modalSubmit.textContent = 'Save changes';
  nameInput.value = notebook.name;
  colorInput.value = notebook.color;
  colorPreview.style.backgroundColor = notebook.color;
  syllabusField.style.display = 'none'; // no re-upload when editing
  modalError.textContent = '';
  modalOverlay.classList.add('visible');
  nameInput.focus();
}

function closeModal() {
  modalOverlay.classList.remove('visible');
  editingNotebookId = null;
  selectedFile = null;
}

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// --- Color picker ---
colorInput.addEventListener('input', () => {
  colorPreview.style.backgroundColor = colorInput.value;
});

// --- File selection ---
modalDropZone.addEventListener('click', () => syllabusInput.click());

modalDropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  modalDropZone.style.borderColor = '#888';
});

modalDropZone.addEventListener('dragleave', () => {
  modalDropZone.style.borderColor = '';
});

modalDropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  modalDropZone.style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (file) handleFileSelect(file);
});

syllabusInput.addEventListener('change', () => {
  if (syllabusInput.files[0]) handleFileSelect(syllabusInput.files[0]);
});

function handleFileSelect(file) {
  if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
    modalError.textContent = 'Only PDF files are accepted.';
    return;
  }
  selectedFile = file;
  fileSelected.textContent = `${file.name} · ${(file.size / 1024).toFixed(0)} KB`;
  modalError.textContent = '';
}

// --- Submit ---
modalSubmit.addEventListener('click', async () => {
  const name = nameInput.value.trim();
  const color = colorInput.value;

  if (!name) {
    modalError.textContent = 'Please enter a name.';
    return;
  }

  modalSubmit.disabled = true;
  modalError.textContent = '';

  try {
    if (editingNotebookId) {
      // edit existing
      const response = await apiFetch(`/notebooks/${editingNotebookId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name, color })
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to update notebook.');
      }
      closeModal();
      loadNotebooks();

    } else {
      // create new
      if (!selectedFile) {
        modalError.textContent = 'Please upload a syllabus PDF.';
        modalSubmit.disabled = false;
        return;
      }

      modalSubmit.textContent = 'Creating...';

      // step 1 — create notebook
      const createResponse = await apiFetch('/notebooks/', {
        method: 'POST',
        body: JSON.stringify({ name, color })
      });
      if (!createResponse.ok) {
        const data = await createResponse.json();
        throw new Error(data.detail || 'Failed to create notebook.');
      }
      const notebook = await createResponse.json();

      // step 2 — upload syllabus
      modalSubmit.textContent = 'Uploading syllabus...';
      const formData = new FormData();
      formData.append('file', selectedFile);

      const uploadResponse = await fetch(
        `http://localhost:8000/syllabus/${notebook.id}/upload`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${getToken()}` },
          body: formData
        }
      );
      if (!uploadResponse.ok) {
        const data = await uploadResponse.json();
        throw new Error(data.detail || 'Failed to upload syllabus.');
      }

      // step 3 — go straight to the notebook
      window.location.href = `/index.html?notebook=${notebook.id}`;
    }

  } catch (err) {
    modalError.textContent = err.message;
    modalSubmit.disabled = false;
    modalSubmit.textContent = editingNotebookId ? 'Save changes' : 'Create notebook';
  }
});

// --- Delete ---
async function deleteNotebook(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;

  const response = await apiFetch(`/notebooks/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    alert('Failed to delete notebook.');
    return;
  }
  loadNotebooks();
}

// --- Keyboard shortcut ---
nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') modalSubmit.click();
});

// --- Init ---
loadNotebooks();