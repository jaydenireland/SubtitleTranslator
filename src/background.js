const DEFAULTS = {
  enabled: true,
  targetLanguage: 'en',
  sourceLanguage: 'auto',
  learningMode: false
};

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.sync.get(Object.keys(DEFAULTS));
  const merged = { ...DEFAULTS, ...current };
  await chrome.storage.sync.set(merged);
});
