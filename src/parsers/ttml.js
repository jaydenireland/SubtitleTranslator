export function extractCues(source) {
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  if (doc.querySelector('parsererror')) {
    return { doc, cues: [], error: true };
  }
  const ps = Array.from(doc.getElementsByTagName('p'));
  const cues = ps.map((p) => {
    const textNodes = collectTextNodes(p);
    const text = textNodes.map((n) => n.nodeValue).join('').trim();
    return { p, textNodes, text };
  }).filter((c) => c.text.length > 0);
  const lang = doc.documentElement?.getAttribute('xml:lang') || null;
  return { doc, cues, lang };
}

function collectTextNodes(node) {
  const out = [];
  const walk = (n) => {
    for (const child of Array.from(n.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (child.nodeValue && child.nodeValue.trim()) out.push(child);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    }
  };
  walk(node);
  return out;
}

export function applyTranslations(parsed, translations, options = {}) {
  const { doc, cues } = parsed;
  const learningMode = !!options.learningMode;
  for (let c = 0; c < cues.length; c++) {
    const cue = cues[c];
    const translated = translations[c];
    if (translated == null) continue;
    const originalText = cue.text;
    if (cue.textNodes.length === 1) {
      cue.textNodes[0].nodeValue = translated;
    } else {
      cue.textNodes[0].nodeValue = translated;
      for (let k = 1; k < cue.textNodes.length; k++) {
        cue.textNodes[k].nodeValue = '';
      }
    }
    if (learningMode && translated.trim() !== originalText.trim()) {
      const ns = cue.p.namespaceURI;
      const br = ns ? doc.createElementNS(ns, 'br') : doc.createElement('br');
      const span = ns ? doc.createElementNS(ns, 'span') : doc.createElement('span');
      span.setAttribute('tts:fontStyle', 'italic');
      span.setAttribute('tts:fontSize', '80%');
      span.appendChild(doc.createTextNode(originalText));
      cue.p.appendChild(br);
      cue.p.appendChild(span);
    }
  }
  return new XMLSerializer().serializeToString(doc);
}
