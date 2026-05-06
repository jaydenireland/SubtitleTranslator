import * as detect from './parsers/detect.js';
import * as vttParser from './parsers/vtt.js';
import * as srtParser from './parsers/srt.js';
import * as ttmlParser from './parsers/ttml.js';
import {
  translateBatch,
  detectLanguage,
  isTranslatorAvailable
} from './translator.js';

const PARSERS = {
  vtt: vttParser,
  srt: srtParser,
  ttml: ttmlParser
};

let settings = { enabled: true, targetLanguage: 'en', sourceLanguage: 'auto', learningMode: false };
let settingsReady;
const settingsReadyPromise = new Promise((resolve) => {
  settingsReady = resolve;
});

window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  const data = event.data;
  if (!data || data.__subtitleTranslator !== true) return;
  if (data.type === 'settings' && data.settings) {
    settings = data.settings;
    settingsReady();
  }
});

window.postMessage({ __subtitleTranslator: true, type: 'request-settings' }, '*');

function postProgress(value) {
  window.postMessage({ __subtitleTranslator: true, type: 'progress', value }, '*');
}

function postStatus(status, detail) {
  window.postMessage({ __subtitleTranslator: true, type: 'status', status, detail }, '*');
}

function postCueProgress(done, total, sourceLanguage, targetLanguage) {
  window.postMessage(
    { __subtitleTranslator: true, type: 'cueProgress', done, total, sourceLanguage, targetLanguage },
    '*'
  );
}

if (!isTranslatorAvailable()) {
  postStatus('unavailable', 'Translator API not present in this browser.');
}

const originalFetch = window.fetch.bind(window);

window.fetch = async function patchedFetch(input, init) {
  const response = await originalFetch(input, init);
  try {
    const url = typeof input === 'string'
      ? input
      : input instanceof Request ? input.url : input?.url || '';
    if (!shouldAttempt(url, response)) return response;
    return await maybeTranslateResponse(response, url);
  } catch (err) {
    console.warn('[SubtitleTranslator] fetch hook error', err);
    return response;
  }
};

function shouldAttempt(url, response) {
  if (!settings.enabled) return false;
  if (!isTranslatorAvailable()) return false;
  if (response.status === 206) return false;
  if (!response.ok) return false;
  const ct = response.headers.get('content-type');
  if (detect.classifyByContentType(ct)) return true;
  return detect.urlLooksLikeSubtitle(url);
}

async function maybeTranslateResponse(response, url) {
  await Promise.race([
    settingsReadyPromise,
    new Promise((r) => setTimeout(r, 100))
  ]);
  if (!settings.enabled) return response;

  const cloned = response.clone();
  const text = await cloned.text();
  const ct = response.headers.get('content-type');
  const format = detect.classify(url, ct, text);
  if (!format || !PARSERS[format]) return response;

  const translated = await translateDocument(text, format);
  if (translated == null) return response;

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(translated, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

async function translateDocument(text, format) {
  const parser = PARSERS[format];
  const parsed = parser.extractCues(text);
  if (!parsed.cues || parsed.cues.length === 0) return null;

  const cueTexts = parsed.cues.map((c) => c.text);
  const sample = cueTexts.slice(0, 10).join('\n').slice(0, 1000);

  let sourceLanguage = settings.sourceLanguage;
  if (sourceLanguage === 'auto') {
    if (parsed.lang) {
      sourceLanguage = normalizeLang(parsed.lang);
    } else {
      try {
        sourceLanguage = await detectLanguage(sample);
      } catch (err) {
        sourceLanguage = null;
      }
    }
  }
  if (!sourceLanguage) {
    postStatus('error', 'Could not detect subtitle language.');
    return null;
  }
  const targetLanguage = settings.targetLanguage;
  if (sourceLanguage === targetLanguage) return null;

  postStatus('translating', `${sourceLanguage} → ${targetLanguage}`);
  postCueProgress(0, cueTexts.length, sourceLanguage, targetLanguage);
  let lastPosted = 0;
  const step = Math.max(1, Math.floor(cueTexts.length / 20));
  let translations;
  try {
    translations = await translateBatch(cueTexts, sourceLanguage, targetLanguage, {
      onProgress: postProgress,
      onCueProgress: (d, t) => {
        if (d === t || d - lastPosted >= step) {
          lastPosted = d;
          postCueProgress(d, t, sourceLanguage, targetLanguage);
        }
      },
      concurrency: 4
    });
  } catch (err) {
    postStatus('error', err.message || String(err));
    return null;
  }
  postStatus('done', `${cueTexts.length} cues translated`);
  return parser.applyTranslations(parsed, translations, { learningMode: settings.learningMode });
}

function normalizeLang(tag) {
  if (!tag) return null;
  return tag.toLowerCase().split(/[-_]/)[0];
}
