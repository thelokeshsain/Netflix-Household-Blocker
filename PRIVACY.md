# Privacy Policy

_Effective 2026-12-12 — Household Overlay Shield v1.0.1_

**The extension collects no data.** There is no server, analytics, telemetry or crash reporting.

- **No network requests.** The code contains no `fetch`, `XMLHttpRequest`, WebSocket or beacon calls (enforced by a CI check), and loads no remote scripts.
- **No storage.** It does not use cookies, `localStorage`, `chrome.storage` or IndexedDB. State lives in memory and disappears when the tab closes.
- **No access to credentials.** It does not read your Netflix login, profile, billing data or viewing history.

## Permissions
| Permission | Why |
|---|---|
| `host_permissions: https://www.netflix.com/*` | Run the content scripts on Netflix pages only. |
| `activeTab` | Let the popup read the current tab's state when you click it. |
| `scripting` | Inject the bundled local scripts into a Netflix tab opened before install. |

The extension runs a script in the page's own context (`page-bridge.js`) so it can call Netflix's built-in player; that script only talks to the extension's content script on the same page.

## Changes
Any change to this policy will appear in `CHANGELOG.md`.
