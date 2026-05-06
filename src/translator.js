const translatorCache = new Map();
let detectorPromise = null;

const TRANSLATION_CACHE = new Map();
const TRANSLATION_CACHE_MAX = 2000;

function cacheKey(src, tgt, text) {
  return `${src}|${tgt}|${text}`;
}

function cacheGet(key) {
  if (!TRANSLATION_CACHE.has(key)) return undefined;
  const value = TRANSLATION_CACHE.get(key);
  TRANSLATION_CACHE.delete(key);
  TRANSLATION_CACHE.set(key, value);
  return value;
}

function cacheSet(key, value) {
  if (TRANSLATION_CACHE.has(key)) TRANSLATION_CACHE.delete(key);
  TRANSLATION_CACHE.set(key, value);
  if (TRANSLATION_CACHE.size > TRANSLATION_CACHE_MAX) {
    const firstKey = TRANSLATION_CACHE.keys().next().value;
    TRANSLATION_CACHE.delete(firstKey);
  }
}

export function isTranslatorAvailable() {
  return typeof self !== 'undefined' && 'Translator' in self;
}

export function isLanguageDetectorAvailable() {
  return typeof self !== 'undefined' && 'LanguageDetector' in self;
}

export async function getTranslator(sourceLanguage, targetLanguage, onProgress) {
  const key = `${sourceLanguage}->${targetLanguage}`;
  if (translatorCache.has(key)) return translatorCache.get(key);
  if (!isTranslatorAvailable()) {
    throw new Error('Translator API not available in this browser.');
  }
  const promise = (async () => {
    const availability = await self.Translator.availability({ sourceLanguage, targetLanguage });
    if (availability === 'unavailable') {
      throw new Error(`Translation ${sourceLanguage} → ${targetLanguage} is not supported.`);
    }
    return self.Translator.create({
      sourceLanguage,
      targetLanguage,
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          if (typeof onProgress === 'function') onProgress(e.loaded);
        });
      }
    });
  })();
  translatorCache.set(key, promise);
  try {
    return await promise;
  } catch (err) {
    translatorCache.delete(key);
    throw err;
  }
}

async function getDetector() {
  if (!isLanguageDetectorAvailable()) return null;
  if (detectorPromise) return detectorPromise;
  detectorPromise = self.LanguageDetector.create().catch((err) => {
    detectorPromise = null;
    throw err;
  });
  return detectorPromise;
}

export async function detectLanguage(sampleText) {
  const detector = await getDetector();
  if (!detector) return null;
  const results = await detector.detect(sampleText);
  if (!results || results.length === 0) return null;
  const top = results[0];
  if (top.confidence < 0.5) return null;
  return top.detectedLanguage;
}

export async function translateBatch(texts, sourceLanguage, targetLanguage, options = {}) {
  if (texts.length === 0) return [];
  if (sourceLanguage === targetLanguage) return texts.slice();

  const translator = await getTranslator(sourceLanguage, targetLanguage, options.onProgress);
  const concurrency = options.concurrency ?? 4;
  const results = new Array(texts.length);
  let next = 0;
  let done = 0;
  const total = texts.length;
  const onCueProgress = options.onCueProgress;

  const worker = async () => {
    while (true) {
      const idx = next++;
      if (idx >= texts.length) return;
      const text = texts[idx];
      const key = cacheKey(sourceLanguage, targetLanguage, text);
      const cached = cacheGet(key);
      if (cached !== undefined) {
        results[idx] = cached;
      } else {
        try {
          const translated = await translator.translate(text);
          cacheSet(key, translated);
          results[idx] = translated;
        } catch (err) {
          results[idx] = text;
        }
      }
      done++;
      if (onCueProgress) onCueProgress(done, total);
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, texts.length) }, worker);
  await Promise.all(workers);
  return results;
}
