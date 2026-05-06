const TIMING_RE = /\d{1,2}:\d{2}(?::\d{2})?\.\d{3}\s+-->\s+\d{1,2}:\d{2}(?::\d{2})?\.\d{3}/;
const INLINE_TAG_RE = /<\/?(?:[cibuv]|lang|ruby|rt|\d{2}:\d{2}:\d{2}\.\d{3})[^>]*>/g;
const SPRITE_CUE_RE = /\.(jpe?g|png|webp|gif|avif)(\?[^#\s]*)?#xywh=/i;

export function extractCues(source) {
  const text = source.replace(/^﻿/, '');
  const lines = text.split(/\r?\n/);
  const cues = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (TIMING_RE.test(line)) {
      const startLine = i + 1;
      let end = startLine;
      while (end < lines.length && lines[end] !== '') end++;
      const cueLines = lines.slice(startLine, end);
      const stripped = cueLines.map((l) => ({
        original: l,
        plain: l.replace(INLINE_TAG_RE, '')
      }));
      const joinedPlain = stripped.map((s) => s.plain).join('\n').trim();
      if (joinedPlain && !SPRITE_CUE_RE.test(joinedPlain)) {
        cues.push({
          startLine,
          endLine: end,
          lines: stripped,
          text: joinedPlain
        });
      }
      i = end;
    } else {
      i++;
    }
  }
  return { lines, cues };
}

export function applyTranslations(parsed, translations, options = {}) {
  const { lines, cues } = parsed;
  const learningMode = !!options.learningMode;
  const cueByStart = new Map(cues.map((c, i) => [c.startLine, { cue: c, idx: i }]));
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const entry = cueByStart.get(i);
    if (entry) {
      const { cue, idx } = entry;
      const translated = translations[idx];
      const body = buildCueBody(cue, translated, learningMode);
      out.push(...body);
      i = cue.endLine;
    } else {
      out.push(lines[i]);
      i++;
    }
  }
  return out.join('\n');
}

function buildCueBody(cue, translated, learningMode) {
  if (translated == null) {
    return cue.lines.map((l) => l.original);
  }
  if (!learningMode) {
    return splitTranslatedAcrossLines(cue.lines, translated);
  }
  const translatedLines = translated
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (translatedLines.length === 0) translatedLines.push(translated);
  const originalIsSame = translated.trim() === cue.text.trim();
  if (originalIsSame) return translatedLines;
  const originalLines = cue.lines
    .filter((l) => l.plain.trim() !== '')
    .map((l) => `<c.st-original><i>${escapeForCueTag(l.plain)}</i></c>`);
  return [...translatedLines, ...originalLines];
}

function escapeForCueTag(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function splitTranslatedAcrossLines(originalLines, translatedText) {
  const nonEmpty = originalLines.filter((l) => l.plain.trim() !== '');
  if (nonEmpty.length <= 1) {
    const result = originalLines.map((l) => (l.plain.trim() === '' ? l.original : ''));
    const idx = originalLines.findIndex((l) => l.plain.trim() !== '');
    if (idx >= 0) result[idx] = translatedText;
    return result;
  }
  const pieces = translatedText.split('\n');
  const result = [];
  let p = 0;
  let placed = false;
  for (const l of originalLines) {
    if (l.plain.trim() === '') {
      result.push(l.original);
    } else if (p < pieces.length) {
      result.push(pieces[p]);
      p++;
      placed = true;
    } else {
      result.push('');
    }
  }
  if (!placed && result.length > 0) {
    const firstNonEmpty = originalLines.findIndex((l) => l.plain.trim() !== '');
    if (firstNonEmpty >= 0) result[firstNonEmpty] = translatedText;
  }
  return result;
}
