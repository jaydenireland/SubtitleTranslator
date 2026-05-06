# Privacy Policy

**Effective date:** 2026-05-06
**Extension:** Subtitle Translator
**Contact:** jayden@jaydenireland.com

## Summary

Subtitle Translator does not collect, transmit, store, or sell any personal data. All translation happens on your device using Chrome's built-in Translator API. The extension makes no network requests of its own.

## What the extension does

The extension intercepts subtitle file responses (`.vtt`, `.srt`, `.ttml`, `.dfxp`, and similar) that the page you are visiting has already requested, runs each subtitle cue through Chrome's on-device [Translator API](https://developer.chrome.com/docs/ai/translator-api), and returns the translated file to the page's video player.

## Data we collect

**None.** Specifically:

- We do not collect personal identifiers (name, email, IP address, device IDs).
- We do not collect browsing history, page contents, video URLs, or subtitle text.
- We do not use analytics, telemetry, crash reporting, or third-party SDKs.
- We do not have a server. The extension has no backend.

## Data the extension processes locally

The extension processes the following data **only on your device**, only in memory, and only for the duration needed to translate the subtitles you are currently watching:

| Data | Why | Where it goes |
| --- | --- | --- |
| Subtitle file contents (text of cues) | To translate them into your selected language | Passed to Chrome's on-device Translator API; never leaves your device |
| URL of the subtitle file | To detect that the response is a subtitle file | Read in memory only; not stored, logged, or transmitted |
| Source/target language, on/off toggle, learning mode | Your preferences | Stored locally via `chrome.storage.sync` (synced across your own Chrome profile by Google if you have sync enabled — see Google's privacy policy for sync behavior) |
| A short-lived translation cache | To avoid re-translating identical phrases within a session | Held in memory only; cleared when the tab closes |

## Permissions explained

- **`storage`** — saves your preferences (target language, learning mode, on/off).
- **`host_permissions: <all_urls>`** — required so the extension's content script can run on any site where you watch videos and intercept subtitle responses. The extension only acts on responses that match subtitle file patterns; all other traffic is ignored.

The extension never reads page content beyond the subtitle responses it intercepts, and it never sends data to any remote server.

## Chrome's Translator API

Chrome's Translator API runs entirely on your device. The translation model is downloaded by Chrome itself (not by this extension) the first time you use a language pair. Anthropic, the extension author, and any third party have no visibility into what you translate. See Chrome's documentation for details on how the on-device model works.

## Children

The extension is not directed at children and does not knowingly process data from children.

## Changes to this policy

If this policy changes, the new version will be committed to the public source repository with a new effective date. Significant changes will be noted in the extension's release notes.

## Open source

This extension is open source. You can review every line of code at the project's public repository.

## Contact

Questions, concerns, or requests: **jayden@jaydenireland.com**
