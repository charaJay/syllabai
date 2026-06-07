let activeTopic = null;
let conversationHistory = [];
let allConversations = {};
let allChecklists = {};
let notebookColor = '#4a90d9';

const sidebar = document.getElementById('sidebar');
const topicList = document.getElementById('topic-list');
const chatPanel = document.getElementById('chat-panel');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const chatSendBtn = document.getElementById('chat-send-btn');
const chatTopicLabel = document.getElementById('chat-topic-label');
const checklistBar = document.getElementById('checklist-bar');
const progressFill = document.getElementById('progress-bar-fill');
const progressLabel = document.getElementById('progress-label');
const notebookTitle = document.getElementById('notebook-title');

function renderTopics(topics, conversations = {}, checklists = {}, notebook = {}) {
  allConversations = conversations;
  allChecklists = checklists;
  notebookColor = notebook.color || '#4a90d9';

  if (notebookTitle) notebookTitle.textContent = notebook.name || '';
  if (progressFill) progressFill.style.backgroundColor = notebookColor;

  topicList.innerHTML = '';
  sidebar.classList.add('visible');
  chatPanel.classList.add('visible');

  const uploadContainer = document.getElementById('upload-container');
  if (uploadContainer) uploadContainer.style.display = 'none';

  topics.forEach(topic => {
    const li = document.createElement('li');
    li.className = 'topic-item';
    li.textContent = topic;
    li.addEventListener('click', () => selectTopic(topic, li));
    topicList.appendChild(li);
  });

  updateProgress();
}

function selectTopic(topic, element) {
  document.querySelectorAll('.topic-item').forEach(el => el.classList.remove('active'));
  element.classList.add('active');

  activeTopic = topic;
  chatTopicLabel.textContent = topic;
  chatMessages.innerHTML = '';

  renderChecklist(topic);

  const existing = allConversations[topic];
  if (existing && existing.length > 0) {
    conversationHistory = existing;
    existing.forEach(msg => appendMessage(msg.role, msg.content));
  } else {
    conversationHistory = [];
    const div = document.createElement('div');
    div.className = 'chat-message assistant';
    div.textContent = `Ask me anything about "${topic}".`;
    chatMessages.appendChild(div);
  }
}

function renderChecklist(topic) {
  checklistBar.innerHTML = '';
  const items = allChecklists[topic] || [];

  items.forEach((item, index) => {
    const el = document.createElement('div');
    el.className = 'checklist-item' + (item.done ? ' done' : '');
    el.innerHTML = `
      <span class="check-icon">${item.done ? '✓' : ''}</span>
      <span>${item.text}</span>
    `;
    el.addEventListener('click', () => toggleChecklistItem(topic, index, el, item));
    checklistBar.appendChild(el);
  });
}

async function toggleChecklistItem(topic, index, el, item) {
  const newDone = !item.done;
  item.done = newDone;

  el.classList.toggle('done', newDone);
  el.querySelector('.check-icon').textContent = newDone ? '✓' : '';

  updateProgress();

  await apiFetch(`/notebooks/${NOTEBOOK_ID}/checklist`, {
    method: 'PATCH',
    body: JSON.stringify({ topic, index, done: newDone })
  });
}

function updateProgress() {
  const allItems = Object.values(allChecklists).flat();
  if (allItems.length === 0) {
    if (progressFill) progressFill.style.width = '0%';
    if (progressLabel) progressLabel.textContent = '0%';
    return;
  }
  const done = allItems.filter(i => i.done).length;
  const percent = Math.round((done / allItems.length) * 100);
  if (progressFill) progressFill.style.width = `${percent}%`;
  if (progressLabel) progressLabel.textContent = `${percent}%`;
}

function appendMessage(role, text) {
  const div = document.createElement('div');
  div.className = `chat-message ${role}`;
  if (role === 'assistant') {
    div.innerHTML = marked.parse(text);
  } else {
    div.textContent = text;
  }
  chatMessages.appendChild(div);
  chatMessages.parentElement.scrollTop = chatMessages.parentElement.scrollHeight;
  return div;
}

async function sendMessage(text) {
  if (!activeTopic) return;

  const userText = text || chatInput.value.trim();
  if (!userText) return;

  chatInput.value = '';
  chatSendBtn.disabled = true;

  if (!text) {
    appendMessage('user', userText);
    conversationHistory.push({ role: 'user', content: userText });
  }

  const assistantDiv = appendMessage('assistant', '');
  assistantDiv.classList.add('streaming');

  try {
    const token = getToken();
    const response = await fetch('http://localhost:8000/chat/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        notebook_id: NOTEBOOK_ID,
        topic: activeTopic,
        message: userText,
        history: conversationHistory
      })
    });

    if (!response.ok) throw new Error('Chat request failed.');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      fullResponse += chunk;
      assistantDiv.innerHTML = marked.parse(fullResponse);
      chatMessages.parentElement.scrollTop = chatMessages.parentElement.scrollHeight;
    }

    assistantDiv.classList.remove('streaming');

    if (!text) {
      conversationHistory.push({ role: 'assistant', content: fullResponse });
    } else {
      conversationHistory.push({ role: 'user', content: userText });
      conversationHistory.push({ role: 'assistant', content: fullResponse });
    }

    allConversations[activeTopic] = conversationHistory;

  } catch (err) {
    assistantDiv.textContent = 'Something went wrong. Please try again.';
    assistantDiv.classList.remove('streaming');
  } finally {
    chatSendBtn.disabled = false;
    chatInput.focus();
  }
}

chatSendBtn.addEventListener('click', () => sendMessage());
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});