# Frequently Asked Questions (FAQ)

**Project:** Netflix Custom Playback Controls Extension  
**Standard Baseline:** November 2026

---

### Q1: Does this extension block Netflix advertisements?
**No.** The extension contains **zero ad-blocking functionality**. While early experimental prototypes historically used misleading titles, this public release is strictly focused on playback UI customization, enhanced seek controls, and subtitle/audio track deduplication.

---

### Q2: Does this extension bypass Netflix Household restrictions or account sharing verification?
**No.** The extension does **not** bypass household restrictions, account verification dialogs, subscription checks, or geoblocks. All legacy modal-removal routines were completely removed prior to public open-source release to ensure strict compliance with third-party platform policies and terms of service.

---

### Q3: Does the extension collect, track, or share my Netflix viewing activity?
**No.** The extension operates under a strict **zero-data-collection** policy:
- No viewing history is logged.
- No network requests are made.
- No cookies or local storage are utilized.
- No third-party analytics or telemetry libraries are embedded.

---

### Q4: Why does the extension require the `scripting` permission?
The `scripting` permission is used solely by the browser action popup as a **fallback injection mechanism**. If you install or reload the extension while a Netflix tab is already open, clicking the popup uses `chrome.scripting.executeScript` to inject the player bridge without forcing you to reload your video stream.

---

### Q5: Does this extension work on YouTube, Prime Video, or Disney+?
**No.** The extension is custom-tailored to Netflix's proprietary `Cadmium` streaming engine and web player DOM architecture. It is strictly scoped to `https://www.netflix.com/*`.

---

### Q6: Can this extension download or rip Netflix videos?
**No.** The extension has no capability to decrypt, capture, or download media streams. All video decoding remains securely handled inside Google's Widevine Content Decryption Module (CDM).

---

### Q7: Why are some subtitle tracks listed as "Forced"?
"Forced" subtitles (or narrative subtitles) only display text when characters speak in a foreign language or dialect differing from the audio language. Unlike complete subtitles, they remain silent during normal dialogue. The extension preserves forced tracks as distinct, selectable options.

---

### Q8: What should I do if the controls don't appear after an episode changes?
The extension's background observer automatically detects episode transitions and re-attaches the HUD. If an unusually fast transition delays attachment, click the extension toolbar icon and click **Attach controls**.
