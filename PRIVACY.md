# Privacy Policy

**Effective Date:** November 2026  
**Project:** Netflix Custom Playback Controls Extension

This Privacy Policy explains how the **Netflix Custom Playback Controls** Chrome Extension ("the extension") handles user information and data.

---

## 1. Core Commitment: Zero Data Collection

The extension is designed with a strict privacy-first architecture. It functions solely as a client-side user interface enhancement for the Netflix web player.

- **No Personal Information:** We do not collect names, email addresses, billing information, Netflix login credentials, account details, or profile data.
- **No Browsing History:** We do not record, track, or monitor your viewing history, watch lists, browsing habits, search queries, or video interactions.
- **No Telemetry or Analytics:** We do not use Google Analytics, Sentry, Mixpanel, or any other telemetry, tracking, or error-reporting services.
- **No External Network Calls:** The extension makes **zero** outbound network requests (`fetch`, `XMLHttpRequest`, or WebSockets). No data ever leaves your local browser.

---

## 2. Permissions & Data Access

The extension requests only the minimum Chrome permissions required for local user interface customization:

| Permission | Purpose | Data Handled |
|---|---|---|
| `host_permissions: ["https://www.netflix.com/*"]` | Allows the extension to attach custom player controls and manage subtitle/audio selections on Netflix. | Operates strictly within local DOM memory on `netflix.com`. No data is captured or saved. |
| `activeTab` | Allows the toolbar popup to query the active tab's playback status (playing/paused, time, tracks) when clicked. | Ephemeral playback metrics displayed only in the popup UI while open. |
| `scripting` | Enables fallback injection of control scripts when opened on pre-loaded Netflix tabs. | Injects local JavaScript files. No remote code is executed. |

---

## 3. Local Storage

The extension does **not** store persistent data on your device:
- No cookies are created or read.
- `chrome.storage.local` and `chrome.storage.sync` are not requested or used.
- `localStorage`, `sessionStorage`, and `IndexedDB` are not utilized by the extension.
- All playback and UI states exist purely in ephemeral memory and are destroyed immediately when the tab is closed or navigated.

---

## 4. Third-Party Sharing

Because no data is collected or transmitted, no user data is ever sold, leased, traded, or shared with third parties, advertisers, or affiliates.

---

## 5. Security & Verification

The extension is 100% open source. You can inspect the complete source code and verify our privacy and security posture directly in the project repository.

---

## 6. Contact & Inquiries

For questions or security concerns regarding this policy, please open an issue in the official GitHub repository.
