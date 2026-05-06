const URL_PATTERNS = [
  /\.vtt(\?|#|$)/i,
  /\.srt(\?|#|$)/i,
  /\.ttml(\?|#|$)/i,
  /\.dfxp(\?|#|$)/i,
  /\/timedtext\b/i,
  /[?&](fmt|format)=(vtt|srv3|ttml|srt)/i
];

const URL_EXCLUDE_PATTERNS = [
  /sprites?\b/i,
  /thumb(nails?)?\b/i,
  /storyboard/i,
  /preview/i,
  /scrub/i,
  /chapters?\b/i
];

const CONTENT_TYPES = {
  'text/vtt': 'vtt',
  'application/x-subrip': 'srt',
  'text/srt': 'srt',
  'application/ttml+xml': 'ttml',
  'application/dfxp+xml': 'ttml'
};

export function classifyByUrl(url) {
  if (!url) return null;
  if (URL_EXCLUDE_PATTERNS.some((re) => re.test(url))) return false;
  return URL_PATTERNS.some((re) => re.test(url));
}

export function classifyByContentType(contentType) {
  if (!contentType) return null;
  const base = contentType.split(';')[0].trim().toLowerCase();
  return CONTENT_TYPES[base] || null;
}

export function classifyByContent(text) {
  if (!text) return null;
  const head = text.slice(0, 512).trimStart();
  if (head.startsWith('WEBVTT')) return 'vtt';
  if (/^<\?xml/i.test(head) || /<tt[\s>]/i.test(head)) {
    if (/xmlns="http:\/\/www\.w3\.org\/ns\/ttml"/.test(head) || /<tt[\s>]/i.test(head)) {
      return 'ttml';
    }
  }
  if (/^\d+\s*\r?\n\d{2}:\d{2}:\d{2},\d{3}\s+-->/m.test(text.slice(0, 2048))) {
    return 'srt';
  }
  return null;
}

export function classify(url, contentType, sampleText) {
  const byCt = classifyByContentType(contentType);
  if (byCt) return byCt;
  const byContent = classifyByContent(sampleText);
  if (byContent) return byContent;
  if (classifyByUrl(url)) {
    if (sampleText) {
      return classifyByContent(sampleText) || guessFromUrl(url);
    }
    return guessFromUrl(url);
  }
  return null;
}

function guessFromUrl(url) {
  const u = url.toLowerCase();
  if (u.includes('.vtt')) return 'vtt';
  if (u.includes('.srt')) return 'srt';
  if (u.includes('.ttml') || u.includes('.dfxp')) return 'ttml';
  if (u.includes('timedtext')) return 'vtt';
  return null;
}

export function urlLooksLikeSubtitle(url) {
  return classifyByUrl(url) === true;
}
