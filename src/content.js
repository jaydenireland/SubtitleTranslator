const INJECTED_URL = chrome.runtime.getURL('src/injected.js');

const script = document.createElement('script');
script.type = 'module';
script.src = INJECTED_URL;
script.dataset.subtitleTranslator = 'injector';
(document.head || document.documentElement).prepend(script);
script.remove();

function injectCueStyles() {
  if (document.getElementById('__subtitle-translator-cue-style')) return;
  const style = document.createElement('style');
  style.id = '__subtitle-translator-cue-style';
  style.textContent = `
    ::cue(.st-original) {
      font-size: 85%;
      opacity: 0.7;
    }
    ::cue(c.st-original) {
      font-size: 85%;
      opacity: 0.7;
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}
if (document.head || document.documentElement) injectCueStyles();
else document.addEventListener('DOMContentLoaded', injectCueStyles, { once: true });

const STORAGE_KEYS = ['enabled', 'targetLanguage', 'sourceLanguage', 'learningMode'];

async function readSettings() {
  const s = await chrome.storage.sync.get(STORAGE_KEYS);
  return {
    enabled: s.enabled ?? true,
    targetLanguage: s.targetLanguage ?? 'en',
    sourceLanguage: s.sourceLanguage ?? 'auto',
    learningMode: s.learningMode ?? false
  };
}

function postSettings(settings) {
  window.postMessage(
    { __subtitleTranslator: true, type: 'settings', settings },
    '*'
  );
}

window.addEventListener('message', async (event) => {
  if (event.source !== window) return;
  const data = event.data;
  if (!data || data.__subtitleTranslator !== true) return;
  if (data.type === 'request-settings') {
    postSettings(await readSettings());
  } else if (data.type === 'progress') {
    chrome.runtime.sendMessage({ type: 'progress', value: data.value }).catch(() => {});
    showToast(`Downloading model: ${(data.value * 100).toFixed(0)}%`);
  } else if (data.type === 'status') {
    chrome.runtime.sendMessage({ type: 'status', status: data.status, detail: data.detail }).catch(() => {});
    if (data.status === 'error') {
      showToast(`Error: ${data.detail}`, { kind: 'error', autoDismissMs: 5000 });
    } else if (data.status === 'done') {
      showToast(data.detail || 'Translation complete', { kind: 'ok', autoDismissMs: 1500 });
    } else if (data.status === 'unavailable') {
      showToast(data.detail || 'Translator API unavailable', { kind: 'error', autoDismissMs: 4000 });
    }
  } else if (data.type === 'cueProgress') {
    const pct = data.total > 0 ? Math.round((data.done / data.total) * 100) : 0;
    showToast(
      `Translating ${data.sourceLanguage} → ${data.targetLanguage}: ${data.done}/${data.total}`,
      { progress: pct }
    );
  }
});

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync') return;
  if (STORAGE_KEYS.some((k) => k in changes)) {
    postSettings(await readSettings());
  }
});

readSettings().then(postSettings);

let toastState = null;
let toastTimer = null;

function ensureToast() {
  if (toastState) return toastState;
  const host = document.createElement('div');
  host.id = '__subtitle-translator-toast-host';
  host.style.cssText = [
    'all: initial',
    'position: fixed',
    'right: 16px',
    'bottom: 16px',
    'z-index: 2147483647',
    'pointer-events: none'
  ].join(';');
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `
    .toast {
      font: 12px/1.4 -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
      color: #fff;
      background: rgba(20, 20, 22, 0.92);
      backdrop-filter: blur(8px);
      border-radius: 8px;
      padding: 10px 12px;
      min-width: 220px;
      max-width: 360px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.3);
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 150ms ease, transform 150ms ease;
    }
    .toast.show { opacity: 1; transform: translateY(0); }
    .toast.error { background: rgba(120, 30, 30, 0.95); }
    .toast.ok { background: rgba(30, 90, 50, 0.95); }
    .text { display: block; }
    .bar {
      margin-top: 6px;
      height: 3px;
      background: rgba(255,255,255,0.18);
      border-radius: 2px;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      background: #4ea1ff;
      width: 0%;
      transition: width 120ms linear;
    }
    .bar.hidden { display: none; }
  `;
  const toast = document.createElement('div');
  toast.className = 'toast';
  const text = document.createElement('span');
  text.className = 'text';
  const bar = document.createElement('div');
  bar.className = 'bar hidden';
  const barFill = document.createElement('div');
  barFill.className = 'bar-fill';
  bar.appendChild(barFill);
  toast.append(text, bar);
  shadow.append(style, toast);
  (document.body || document.documentElement).appendChild(host);
  toastState = { host, toast, text, bar, barFill };
  return toastState;
}

function showToast(message, opts = {}) {
  const target = document.body || document.documentElement;
  if (!target) {
    document.addEventListener('DOMContentLoaded', () => showToast(message, opts), { once: true });
    return;
  }
  const s = ensureToast();
  s.text.textContent = message;
  s.toast.classList.remove('error', 'ok');
  if (opts.kind) s.toast.classList.add(opts.kind);
  if (typeof opts.progress === 'number') {
    s.bar.classList.remove('hidden');
    s.barFill.style.width = `${Math.max(0, Math.min(100, opts.progress))}%`;
  } else {
    s.bar.classList.add('hidden');
  }
  requestAnimationFrame(() => s.toast.classList.add('show'));
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (opts.autoDismissMs) {
    toastTimer = setTimeout(hideToast, opts.autoDismissMs);
  }
}

function hideToast() {
  if (!toastState) return;
  toastState.toast.classList.remove('show');
  toastTimer = setTimeout(() => {
    if (toastState && toastState.host.parentNode) {
      toastState.host.parentNode.removeChild(toastState.host);
    }
    toastState = null;
    toastTimer = null;
  }, 200);
}
