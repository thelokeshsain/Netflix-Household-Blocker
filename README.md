# Netflix Custom Playback Controls

<p align="center">
  <img src="icons/icon128.png" width="96" height="96" alt="Netflix Custom Playback Controls Logo">
</p>

<p align="center">
  <strong>A lightweight, high-performance Chrome Manifest V3 extension providing custom playback controls, quick seeking, and unified subtitle and audio track management for Netflix.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#installation">Installation</a> •
  <a href="#keyboard-shortcuts">Keyboard Shortcuts</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#privacy">Privacy</a> •
  <a href="#documentation">Documentation</a> •
  <a href="#license">License</a>
</p>

---

## 1. Project Overview

**Netflix Custom Playback Controls** enhances your Netflix viewing experience on desktop browsers. Designed from the ground up for Chrome Manifest V3, the extension attaches a lightweight, closed Shadow DOM overlay directly to the active Netflix video player.

It provides precise seek intervals (±20s and ±60s), granular volume scrubbing, accessible keyboard hotkeys, and an advanced track deduplication pipeline that eliminates duplicate subtitle and audio entries while preserving critical distinctions like 5.1 Surround and Audio Description (AD).

---

## 2. Accurate Feature List

- **Custom Closed Shadow DOM HUD:** Clean, non-intrusive on-screen display isolated from host page styles.
- **Granular Seeking:** Dedicated ±20-second quick seek buttons and ±60-second jump hotkeys.
- **Unified Track Deduplication:** Intelligent normalization pipeline that collapses redundant stream variants while strictly preserving 5.1 Surround vs Stereo 2.0 and Audio Description (AD).
- **Single Active Checkmark Guarantee:** Real-time synchronization ensuring exactly one subtitle track and one audio track show active checkmarks.
- **Humanized Playback Integration:** Deep bridge interop with Netflix's internal Cadmium playback engine (`window.netflix.appContext`) with automatic fallback to native HTML5 `<video>` controls.
- **Active Session Scoring Heuristic:** Sophisticated scoring algorithm that distinguishes the main feature video session from background preview trailers.
- **Accessible Keyboard Shortcuts:** Comprehensive hotkeys for playback, seeking, volume, mute, and fullscreen, with automatic suppression when typing in text fields.
- **60 FPS Performance Engine:** Frame-budgeted `requestAnimationFrame` scheduler preventing layout thrashing and CPU spikes during high-bitrate streaming.
- **Toolbar Status Dashboard:** Browser action popup showing real-time player attachment status, track counts, and manual attach/refresh triggers.

---

## 3. Screenshots

| Custom Playback HUD Overlay | Subtitle & Audio Track Selection |
| :---: | :---: |
| *(On-screen playback controls with scrubber, seek buttons, and volume)* | *(Clean, deduplicated track selection with AD badges and 5.1 labels)* |

---

## 4. Architecture Overview

The extension operates across three distinct Chrome execution contexts to balance capability, isolation, and security:

```
+--------------------------------------------------------------------------+
| MAIN WORLD (`page-bridge.js` @ document_start)                          |
| - Interoperates directly with Netflix's internal Cadmium playback engine |
| - Resolves active player sessions using multi-factor scoring             |
| - Communicates via private MessageChannel ports                          |
+--------------------------------------------------------------------------+
                                     ^
                                     | MessagePort Nonce Handshake
                                     v
+--------------------------------------------------------------------------+
| ISOLATED CONTENT SCRIPT WORLD (`content-script.js` @ document_idle)      |
| - Constructs closed Shadow DOM HUD attached to video container           |
| - Throttles UI updates via requestAnimationFrame                         |
| - Manages keyboard shortcuts and DOM mutation lifecycle                  |
+--------------------------------------------------------------------------+
                                     ^
                                     | chrome.runtime / chrome.tabs messaging
                                     v
+--------------------------------------------------------------------------+
| EXTENSION POPUP (`popup.html` / `popup.js`)                              |
| - Diagnostics dashboard displaying player state and track counts         |
| - Programmatic script injection fallback via chrome.scripting            |
+--------------------------------------------------------------------------+
```

For complete technical specifications, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## 5. System Requirements

- **Browser:** Google Chrome 120+, Brave, Microsoft Edge, or any modern Chromium-based browser supporting Manifest V3 and `document_start` Main World content scripts.
- **Operating System:** Windows 10/11, macOS, Linux, or ChromeOS.
- **Platform:** Active Netflix subscription and modern web player interface.

---

## 6. Installation

### Option A: From GitHub Release (Recommended)
1. Download the latest `netflix-custom-playback-controls-v1.0.0.zip` from [Releases](https://github.com/thelokeshsain/Netflix-Household-Blocker/releases).
2. Unzip the downloaded archive into a folder on your computer.
3. Open Chrome and navigate to `chrome://extensions/`.
4. Enable **Developer mode** via the toggle switch in the top right corner.
5. Click **Load unpacked** in the top left and select the unzipped directory.
6. Navigate to [netflix.com](https://www.netflix.com) and start watching any title.

### Option B: From Source
```bash
git clone https://github.com/thelokeshsain/Netflix-Household-Blocker.git
cd Netflix-Household-Blocker
npm run check:syntax
npm test
```
Then load the repository directory unpacked in `chrome://extensions/`.

For detailed instructions, see [docs/INSTALLATION.md](docs/INSTALLATION.md).

---

## 7. Development Setup

The project is built with **zero external runtime dependencies** (pure vanilla JavaScript ES6+):
- **Node.js:** 18.x, 20.x, or 22.x (required only for testing and packaging).
- **Scripts:**
  - `npm test` — Executes the 36-test automated regression suite.
  - `npm run check:syntax` — Runs syntax verification across all scripts.
  - `npm run build:zip` — Builds a clean, production-ready release ZIP with SHA-256 checksum.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines and standards.

---

## 8. Testing Instructions

The repository includes a comprehensive regression and security suite:
```bash
npm test
```
The test suite validates:
- Track normalization and deduplication invariants.
- Single active checkmark guarantees.
- Session scoring and trailer exclusion.
- Bridge token preservation and origin filtering.
- DOM XSS prevention.
- MutationObserver and listener teardown lifecycle.

Detailed testing procedures are documented in [docs/TESTING.md](docs/TESTING.md).

---

## 9. Keyboard Shortcuts

| Shortcut | Action | Description |
|---|---|---|
| `Space` | Play / Pause | Toggles video playback. |
| `Left Arrow` | Seek Backward | Rewinds playback by 20 seconds. |
| `Right Arrow` | Seek Forward | Advances playback by 20 seconds. |
| `Shift + Left Arrow` | Large Rewind | Rewinds playback by 60 seconds. |
| `Shift + Right Arrow` | Large Forward | Advances playback by 60 seconds. |
| `Up Arrow` | Volume Up | Increases audio volume by 10%. |
| `Down Arrow` | Volume Down | Decreases audio volume by 10%. |
| `M` | Mute Toggle | Toggles audio mute on/off. |
| `F` | Fullscreen | Toggles browser fullscreen mode. |

*Note: All shortcuts are automatically suppressed when focusing native input fields, textareas, or search boxes.*

See [docs/KEYBOARD_SHORTCUTS.md](docs/KEYBOARD_SHORTCUTS.md) for full hotkey reference.

---

## 10. Permissions Explanation

| Permission | Scope | Justification |
|---|---|---|
| `host_permissions: ["https://www.netflix.com/*"]` | Strict URL Match | Limits content script execution strictly to Netflix's web player. |
| `activeTab` | User-Invoked Action | Allows the popup dashboard to read player state when clicked, without broad browsing history access. |
| `scripting` | Fallback Injection | Injects scripts when the extension is loaded on an already-open Netflix tab. |

---

## 11. Privacy Statement

We adhere to a strict **zero data collection** policy:
- **No Personal Data:** We do not collect names, emails, credentials, or viewing histories.
- **No Outbound Network Calls:** The extension makes **zero** network requests (`fetch`, `XMLHttpRequest`, or WebSockets).
- **No Local Storage:** No cookies, `chrome.storage`, or `localStorage` are used; all state is ephemeral in RAM.
- **No Telemetry:** Zero analytics or tracking libraries.

Read our complete [PRIVACY.md](PRIVACY.md) policy.

---

## 12. Compatibility Limitations

- **Desktop Browsers Only:** Mobile browsers and Chrome on Android/iOS do not support Chrome Extension Manifest V3 content script APIs.
- **Proprietary Cadmium APIs:** The extension interfaces with Netflix's internal Cadmium player engine. If Netflix alters its internal API structure, track discovery gracefully degrades to native HTML5 video tracks.
- **External Modals / DRM:** The extension does not alter DRM protection, payment processing, or subscription restrictions.

See [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md) for details.

---

## 13. Known Issues

- **Background Audio Desync during Extreme Seeking:** Rapidly issuing dozens of seek commands within milliseconds may cause a brief 200ms audio resync delay while Netflix buffers.
- **Safari / Firefox:** Not currently supported due to differences in Manifest V3 Main World execution support.

---

## 14. Troubleshooting

If controls do not appear:
1. Ensure the video is actively playing on `https://www.netflix.com`.
2. Click the extension toolbar icon and click **Attach controls**.
3. If issues persist, check [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) or open an issue.

---

## 15. Contributing

Contributions are warmly welcomed! Please read our [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before submitting pull requests.

---

## 16. Security Reporting

To report security vulnerabilities responsibly, please review our [SECURITY.md](SECURITY.md) policy and use GitHub Private Vulnerability Reporting.

---

## 17. License

This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for details.

---

## 18. Third-Party Notices & Legal Disclaimer

**Disclaimer:** This project is an independent open-source tool and is **NOT affiliated with, endorsed by, sponsored by, or associated with Netflix, Inc.** or any of its subsidiaries.

"Netflix" and the Netflix logo are registered trademarks of Netflix, Inc. All trademarks, service marks, and company names mentioned are the property of their respective owners.

This extension does not bypass DRM, subscription restrictions, account verification, or paywalls. It is provided strictly for personal accessibility and playback customization.
