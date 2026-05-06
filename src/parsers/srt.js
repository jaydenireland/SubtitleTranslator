const TIMING_RE = /\d{2}:\d{2}:\d{2},\d{3}\s+-->\s+\d{2}:\d{2}:\d{2},\d{3}/;
const INLINE_TAG_RE = /<\/?(?:[ibu]|font[^>]*)>/gi;
const THIN_SPACE = ' ';

export function extractCues(source) {
  const lines = source.replace(/^﻿/, '').split(/\r?\n/);
  const cues = [];
  let i = 0;
  while (i < lines.length) {
    if (TIMING_RE.test(lines[i])) {
      const startLine = i + 1;
      let end = startLine;
      while (end < lines.length && lines[end] !== '') end++;
      const cueLines = lines.slice(startLine, end).map((l) => ({
        original: l,
        plain: l.replace(INLINE_TAG_RE, '')
      }));
      const joined = cueLines.map((c) => c.plain).join('\n').trim();
      if (joined) {
        cues.push({ startLine, endLine: end, lines: cueLines, text: joined });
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
      out.push(...buildCueBody(cue, translated, learningMode));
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
    const pieces = translated.split('\n');
    const result = [];
    let p = 0;
    for (const l of cue.lines) {
      if (l.plain.trim() === '') {
        result.push(l.original);
      } else if (p < pieces.length) {
        result.push(pieces[p]);
        p++;
      } else {
        result.push('');
      }
    }
    return result;
  }
  const translatedLines = translated
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (translatedLines.length === 0) translatedLines.push(translated);
  if (translated.trim() === cue.text.trim()) return translatedLines;
  const originalLines = cue.lines
    .filter((l) => l.plain.trim() !== '')
    .map((l) => `<i>${l.plain}</i>`);
  return [...translatedLines, ...originalLines];
}
