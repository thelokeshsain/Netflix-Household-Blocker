# Security Audit & Threat Model

**Standard Baseline:** November 2026  
**Auditor:** Application Security Engineer & Principal Architect  
**Project:** Netflix Custom Playback Controls Extension  
**Environment:** Chrome Manifest V3, WebExtensions Security Architecture

---

## 1. Threat Model & Security Boundaries

A Chrome extension executing on a commercial streaming platform like Netflix operates across multiple trust boundaries:

```
+-------------------------------------------------------------------------+
| UNTRUSTED EXTERNAL PAGE / SCRIPTS                                      |
| - Third-party analytics, advertisements, trackers, DOM scripts          |
+-------------------------------------------------------------------------+
                                    | (Shared Execution Environment)
                                    v
+-------------------------------------------------------------------------+
| MAIN WORLD BRIDGE (`page-bridge.js`)                                    |
| - Runs at document_start in window context                              |
| - Must inspect and manipulate Netflix internal Cadmium player           |
| - Boundary Rule: Cannot trust global window state or assume secrecy     |
+-------------------------------------------------------------------------+
                                    | (MessageChannel + Point-to-Point Ports)
                                    v
+-------------------------------------------------------------------------+
| ISOLATED CONTENT SCRIPT WORLD (`content-script.js`, `config.js`)       |
| - Runs at document_idle in isolated JavaScript heap                     |
| - Manages Closed Shadow DOM HUD                                         |
| - Boundary Rule: Never executes untrusted HTML or code                  |
+-------------------------------------------------------------------------+
                                    | (chrome.runtime / chrome.tabs messaging)
                                    v
+-------------------------------------------------------------------------+
| EXTENSION POPUP CONTEXT (`popup.js`, `popup.html`)                      |
| - Runs with standard extension privileges                               |
| - Boundary Rule: Re-verifies all input from background/content scripts  |
+-------------------------------------------------------------------------+
```

### Key Security Realities in Manifest V3
1. **The Main World is NOT a Trusted Boundary:** A content script configured with `"world": "MAIN"` shares the execution environment with all page scripts running on `https://www.netflix.com`. Page scripts can observe properties, wrap native methods, and intercept `window.postMessage`. Therefore:
   - Tokens stored in the Main World cannot act as secret authentication keys.
   - Nonces are used purely as **correlation identifiers** to prevent cross-frame/cross-tab message confusion.
   - Capabilities exposed through the bridge must be strictly minimized.
2. **The Isolated World protects Extension APIs:** Scripts in `"world": "ISOLATED"` have a private JavaScript execution heap, preventing page scripts from accessing extension APIs or tampering with extension variables.
3. **Point-to-Point Port Isolation:** Communication between the Isolated World and Main World utilizes HTML5 `MessageChannel`. Once a `MessagePort` is transferred during the initial handshake, message traffic traverses private port channels rather than the public `window.postMessage` broadcast bus.

---

## 2. Manifest V3 Security & Permissions Review

### A. Permission Justification

| Permission | Scope | Justification | Least-Privilege Assessment |
|---|---|---|---|
| `activeTab` | Temporary access to active tab upon user invocation | Enables the extension popup to query the current active Netflix tab and dispatch commands without requiring persistent `tabs` permissions. | **PASS.** Complies with Chrome Web Store least-privilege principles. |
| `scripting` | Programmatic script injection | Allows the extension popup to inject content scripts when opened on a pre-existing Netflix tab where the extension was not present at load time. | **PASS.** Scoped to active tabs only. |
| `host_permissions` | `https://www.netflix.com/*` | Restricts content script execution strictly to Netflix's primary domain. | **PASS.** No broad match patterns (e.g., `*://*/*` or `<all_urls>`). |

### B. Code Execution Security
- **Remotely Hosted Code:** None. All scripts are packaged locally within the extension bundle.
- **Dynamic Code Execution:** Zero instances of `eval()`, `new Function()`, `setTimeout(string)`, or `document.write()`.
- **Content Security Policy (CSP):** Operates under Chrome Manifest V3 default CSP:
  `script-src 'self'; object-src 'self'`.

---

## 3. Vulnerability Findings & Hardening Implementations

### Finding 1: Insecure Token Generation in Main World (SEC-03)
- **Vulnerability:** `page-bridge.js` previously generated its session identifier using `Math.random().toString(36).slice(2, 9)`. `Math.random()` is cryptographically weak, predictable, and only provided ~7 alphanumeric characters of entropy.
- **Remediation:** Replaced with `crypto.getRandomValues(new Uint8Array(16))` generating a 32-character hexadecimal nonce.
- **Clarification:** Documented that this nonce serves as a correlation identifier between the content script and bridge, preventing race conditions during session transitions. It is not represented as an impenetrable cryptographic barrier against host page scripts.

### Finding 2: Unsafe HTML Injection via `innerHTML` (SEC-04)
- **Vulnerability:** `content-script.js` used `innerHTML` string templates when rendering subtitle and audio menu items (`refs.subtitlesList` and `refs.audioList`).
- **Remediation:** Refactored track item generation to use safe DOM manipulation:
  - Container emptied via `textContent = ""`.
  - Checkmark spans created with `document.createElement("span")`.
  - Dynamic track labels assigned strictly via `textContent = track.displayName`.
  - Audio Description badges created with `document.createElement("span")` and `textContent = "AD"`.
  - This completely neutralizes DOM XSS risks even if Cadmium or HTML5 text tracks return malicious or unexpected character sequences.

### Finding 3: Target Origin Wildcard in `postMessage` (SEC-05)
- **Vulnerability:** Bridge discovery and command messages used `window.postMessage(payload, "*")`.
- **Remediation:** Updated all `window.postMessage` calls to specify target origin matching `window.location.origin` (e.g., `https://www.netflix.com`). Added origin validation in the `message` event handler:
  ```javascript
  if (event.source !== window) return;
  if (event.origin && window.location.origin && event.origin !== window.location.origin) return;
  ```

### Finding 4: Bridge Action Allowlisting and Schema Validation (SEC-06)
- **Vulnerability:** `page-bridge.js` lacked strict action allowlisting and payload type checking.
- **Remediation:** Implemented an immutable `ALLOWED_ACTIONS` set:
  ```javascript
  const ALLOWED_ACTIONS = new Set([
    "getState",
    "getTracks",
    "setSubtitle",
    "setAudio",
    "play",
    "pause",
    "seekBy",
    "seekTo",
    "setVolume",
    "setMuted",
    "toggleMuted"
  ]);
  ```
  Commands with unrecognized actions or malformed parameters are rejected immediately with descriptive errors. Payloads are subjected to size bounds and numeric validation.

### Finding 5: Global Namespace Pollution (SEC-07)
- **Vulnerability:** `page-bridge.js` exported `window.HouseholdOverlayShieldPlayer` to the global page object.
- **Remediation:** Removed all global window player properties. Player interaction is routed strictly through internal closures and private `MessageChannel` ports.

---

## 4. Privacy & Data Handling Assessment

The extension adheres strictly to the **Chrome Web Store User Data Policy**:

1. **Data Collection:** Zero. The extension does not collect, record, track, or profile user browsing activity, viewing history, account data, or personal information.
2. **Data Storage:** Zero. The extension uses no persistent storage (`chrome.storage.local`, `chrome.storage.sync`, `IndexedDB`, or cookies). All operational state is held in ephemeral memory and discarded when the tab is closed or navigated.
3. **Data Transmission:** Zero. The extension makes no external network requests (`fetch()`, `XMLHttpRequest`, or WebSockets). No analytics, telemetry, or remote crash reporters are integrated.
4. **Third-Party Services:** None.

A dedicated user-facing privacy policy is provided in `PRIVACY.md`.

---

## 5. Residual Risk Disclosure

1. **Host-Page Co-existence & Main World Observability:** Because `page-bridge.js` executes in the Main World to interoperate with Cadmium, any script running on `netflix.com` (whether native Netflix scripts or potential XSS vectors) can observe `window.postMessage` broadcasts and read `Symbol.for("_hb_sid")`. Same-origin checks prevent external cross-origin framing, but cannot prevent same-origin page scripts from inspecting or replaying commands.
   - *Mitigation & True Boundary:* `page-bridge.js` has zero access to extension APIs (`chrome.tabs`, `chrome.storage`, `chrome.cookies`, etc.). It can only control video playback and track properties that any script on the page already has direct access to. The bridge exposes no privilege escalation.
2. **Cadmium API Changes:** Netflix's Cadmium playback engine is proprietary and undocumented. Structural changes by Netflix may break player discovery or track switching. The extension mitigates this via defensive checks and graceful fallback to native HTML5 `<video>` controls.
3. **Accessibility Scope:** The current UI implements visible focus outlines, high-contrast badges, and reduced motion preferences, but does not provide complete WCAG 2.2 AA coverage (e.g., dynamic ARIA live regions for playback updates and formal contrast guarantees over dynamic bright video backgrounds are not yet implemented).
