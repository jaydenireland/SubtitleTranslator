const KEYS = ['enabled', 'targetLanguage', 'sourceLanguage', 'learningMode'];

const els = {
  enabled: document.getElementById('enabled'),
  learningMode: document.getElementById('learningMode'),
  targetLanguage: document.getElementById('targetLanguage'),
  sourceLanguage: document.getElementById('sourceLanguage'),
  status: document.getElementById('status')
};

function setStatus(text, kind = '') {
  els.status.textContent = text;
  els.status.className = 'status' + (kind ? ' ' + kind : '');
}

async function load() {
  const s = await chrome.storage.sync.get(KEYS);
  els.enabled.checked = s.enabled ?? true;
  els.learningMode.checked = s.learningMode ?? false;
  els.targetLanguage.value = s.targetLanguage ?? 'en';
  els.sourceLanguage.value = s.sourceLanguage ?? 'auto';
}

async function save(patch) {
  await chrome.storage.sync.set(patch);
}

els.enabled.addEventListener('change', () => save({ enabled: els.enabled.checked }));
els.learningMode.addEventListener('change', () => save({ learningMode: els.learningMode.checked }));
els.targetLanguage.addEventListener('change', () =>
  save({ targetLanguage: els.targetLanguage.value })
);
els.sourceLanguage.addEventListener('change', () =>
  save({ sourceLanguage: els.sourceLanguage.value })
);

chrome.runtime.onMessage.addListener((msg) => {
  if (!msg) return;
  if (msg.type === 'progress') {
    setStatus(`Downloading model: ${(msg.value * 100).toFixed(0)}%`);
  } else if (msg.type === 'status') {
    const kind = msg.status === 'error'
      ? 'error'
      : msg.status === 'done' ? 'ok' : '';
    setStatus(msg.detail || msg.status, kind);
  }
});

load();
