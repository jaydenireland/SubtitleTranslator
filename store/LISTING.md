# Chrome Web Store listing copy

Paste-ready text for each field in the Chrome Web Store dev console.

---

## Name (45 char max)
```
Subtitle Translator
```

## Summary / short description (132 char max)
```
Translate any video's subtitles on-the-fly using Chrome's built-in on-device Translator API. Private, offline, free.
```

## Detailed description

```
Subtitle Translator automatically translates the captions on any video you watch — without ever sending a single word to a remote server.

It works by intercepting subtitle files (.vtt, .srt, .ttml/.dfxp, YouTube timedtext) as they're fetched by the video player, running each cue through Chrome's built-in on-device Translator API (Gemini Nano), and handing the rewritten file back to the player. The captions you see are in your chosen language. The original audio and video are untouched.

WHY YOU MIGHT WANT IT
• Watching foreign-language streaming services (RTL Play, ARTE, NHK, etc.) and you want captions in your language
• Following a tutorial or news clip whose translated track doesn't exist
• Learning a language — turn on "Learning mode" to see the original line in italic beneath the translation

KEY FEATURES
• Translates .vtt, .srt, .ttml, .dfxp subtitle files automatically
• Auto-detects source language from subtitle metadata or content
• Learning mode: show original subtitles below the translation
• Per-page progress toast with model download and translation status
• Smart filtering: ignores sprite/thumbnail .vtt files used for scrubber previews
• 100% on-device — no servers, no analytics, no account, no data collection

PRIVACY
This extension makes zero network requests of its own. All translation happens locally using Chrome's bundled Gemini Nano model. We don't collect, store, or transmit any data. Full policy: [https://github.com/jaydenireland/SubtitleTranslator/blob/main/PRIVACY.md](https://github.com/jaydenireland/SubtitleTranslator/blob/main/PRIVACY.md)

REQUIREMENTS
Chrome 138 or newer with the Translator API available. Check chrome://on-device-internals to confirm the translation model is ready. The first translation per language pair triggers a one-time on-device model download.

OPEN SOURCE
Every line of code is on GitHub: [https://github.com/jaydenireland/SubtitleTranslator](https://github.com/jaydenireland/SubtitleTranslator)

SUPPORTED FORMATS
• WebVTT (.vtt)
• SubRip (.srt)
• TTML (.ttml)
• DFXP (.dfxp)
• YouTube timedtext (json3, srv3, vtt)

NOT YET SUPPORTED
• Players that load subtitles via XMLHttpRequest (most modern players use fetch)
• Embedded subtitle tracks inside MP4/WebM containers
```

## Category
Productivity (primary) — Accessibility (alternate if Productivity is too crowded).

## Language
English (United States)

## Justifications

### `host_permissions: <all_urls>` justification
```
Required to intercept subtitle file responses on any video site. The extension's content script runs on each page so it can patch window.fetch in the page context and rewrite subtitle responses (.vtt, .srt, .ttml) before they reach the video player. Subtitle URLs vary widely across streaming services and CDNs, so a narrower host pattern would exclude legitimate use cases. The extension only acts on responses that match recognized subtitle formats; all other network traffic is ignored and never read.
```

### `storage` permission justification
```
Used to persist the user's preferences (target language, source language, on/off toggle, learning mode toggle) via chrome.storage.sync.
```

### Single purpose statement
```
Translate subtitle files served to video players into the user's chosen language using Chrome's on-device Translator API.
```

### Remote code use
```
No. The extension does not load or execute any remote code. All scripts are bundled in the extension package.
```

## Privacy policy URL
```
<paste the public URL to PRIVACY.md once the repo is public, e.g.>
https://github.com/<user>/SubtitleTranslator/blob/main/PRIVACY.md
```

## Visibility
Start as **Unlisted** while you collect early feedback, then flip to **Public** once stable.
