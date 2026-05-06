# Subtitle Translator

> Automatically translate video subtitles using Chrome's built-in on-device Translator API. No accounts, no servers, nothing leaves your device.

![Subtitle Translator translating Dutch captions to English](store/screenshot-1280x800.png)

Subtitle Translator is a Chrome extension that intercepts subtitle file responses (`.vtt`, `.srt`, `.ttml`/`.dfxp`, YouTube `timedtext`) as they're fetched by a video player, runs each cue through Chrome's built-in [Translator API](https://developer.chrome.com/docs/ai/translator-api) (Gemini Nano, on-device), and hands the rewritten file back to the player. Captions appear in your target language without any cloud round-trip.

## Features

- 🌐 **Translate any video's subtitles** — works on streaming sites, YouTube, raw `.vtt` URLs, and any page that fetches a recognized subtitle format.
- 🧠 **On-device translation** — uses Chrome's bundled Gemini Nano model. Free, private, offline-capable after first model download.
- 🪄 **Auto language detection** — picks up the source language from subtitle metadata or detects it from the cue text.
- 📚 **Learning mode** — show the original subtitle line in italic underneath the translation for vocabulary study.
- 🔔 **Live progress toast** — non-intrusive overlay shows model download progress and per-cue translation progress.
- 🚫 **Respects sprite/thumbnail VTT files** — won't accidentally rewrite scrubber preview tracks.

## Install

### From the Chrome Web Store

_Listing pending review._

### Unpacked (development)

1. Clone this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the repo root.
4. Open the popup, pick a target language, and toggle on.

## Requirements

- **Chrome 138 or newer** with the [Translator API](https://developer.chrome.com/docs/ai/translator-api) available. Visit `chrome://on-device-internals` to confirm the translation model is downloadable.
- The first translation per language pair triggers a one-time model download (~30 MB), shown as a toast on the page.

## How it works

```
content.js (isolated world) ─► <script type=module src=injected.js> (MAIN world)
        ▲                                     │
        │ chrome.storage settings              │ patches window.fetch
        │                                     ▼
   chrome.storage  ◄──postMessage──   subtitle response intercepted
                                      │
                                      ├─► detect format (vtt / srt / ttml)
                                      ├─► extract cues
                                      ├─► LanguageDetector (if source=auto)
                                      ├─► Translator.create({ src, tgt })
                                      ├─► translate each cue (concurrency=4)
                                      └─► reassemble & return new Response
```

The page-world script is required so it can replace the `fetch` the player actually calls, and because the `Translator` global is only exposed in the page context.

Settings changes (target language, learning mode toggle) take effect on the **next** subtitle fetch — refresh the video page after changing them.

## Privacy

Nothing leaves your device. The extension makes no network requests of its own and ships with no analytics, telemetry, or third-party SDKs. See [PRIVACY.md](PRIVACY.md) for the full policy.

## Project layout

```
manifest.json
src/
  background.js          # default settings on install
  content.js             # injects page-world script, bridges chrome.storage, renders toast
  injected.js            # MAIN-world fetch patch + translation orchestrator
  translator.js          # Translator/LanguageDetector wrappers + LRU cache
  parsers/
    detect.js            # URL + content-type + content sniffing
    vtt.js               # WebVTT cue extraction & reassembly
    srt.js               # SubRip cue extraction & reassembly
    ttml.js              # TTML/DFXP via DOMParser
  popup/                 # extension popup UI
icons/                   # 16/32/48/128 PNGs (+ source SVG)
store/                   # store screenshots & promo tile
```

## Building a release zip

```bash
zip -r subtitle-translator-$(jq -r .version manifest.json).zip \
  manifest.json src icons LICENSE PRIVACY.md \
  -x "*.DS_Store"
```

Upload the resulting zip to the [Chrome Web Store dev console](https://chrome.google.com/webstore/devconsole).

## Limitations

- Only patches `fetch`. Players that load subtitles via `XMLHttpRequest` are not handled.
- HTTP 206 (Range) responses are skipped to avoid corrupting byte offsets.
- Inline VTT styling tags are stripped before translation; multi-line cues that collapse to one line during translation lose their line breaks.
- The Translator API supports a limited set of language pairs; unsupported pairs fall back to the original text.

## License

MIT — see [LICENSE](LICENSE).
