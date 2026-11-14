# Project Audit: Netflix Playback Controls Extension

**Audit Date:** November 2026  
**Auditor:** Principal Software Architect & Chrome Extension Security Engineer  
**Repository Baseline:** Manifest V3, Pure Vanilla JavaScript (ES6+), Chrome 120+  
**Target Release:** Public Open-Source Release (GitHub)

---

## 1. Executive Summary

This audit evaluates the codebase of the Netflix Chrome Extension, originally titled *"Netflix Household Fix & Ad Blocker"*, prior to public open-source release on GitHub. 

The extension provides a custom closed Shadow DOM Heads-Up Display (HUD) overlay for Netflix playback, featuring enhanced playback controls (±20s/±60s seek, volume scrubbing, fullscreen toggle, keyboard shortcuts) and robust subtitle/audio track discovery and selection that interfaces with Netflix's internal Cadmium playback engine.

However, the initial inspection revealed **three release-blocking defects**:
1. **Third-Party Platform Policy & Legal Compliance Violation:** The codebase contained an account/household verification modal-removal subsystem targeting Netflix's household enforcement dialogs (`config.js` CSS selectors, `removeConfiguredElements()`, popup "Remove now" action).
2. **Deceptive and Inaccurate Metadata:** The extension was named *"Netflix Household Fix & Ad Blocker"* and claimed to be an *"ultimate Netflix ad blocker"*. The codebase contains **zero** ad-blocking logic.
3. **Security Vulnerabilities at Execution Boundaries:** 
   - Weak bridge session token (`Math.random().toString(36).slice(2, 9)`) incorrectly treated as a security boundary in the MAIN world.
   - `innerHTML` usage with string concatenation for dynamic subtitle and audio track labels in `content-script.js`.
   - Wildcard target origin (`"*"`) in `window.postMessage` bridge communications.
   - Global namespace pollution exposing `window.HouseholdOverlayShieldPlayer` to untrusted page scripts.
   - Lack of strict action allowlisting and payload schema validation on the bridge interface.

All release blockers must be addressed before public release.

---

## 2. Architecture & Subsystems Analysis

### A. Architectural Overview

The extension operates across three distinct Chrome execution contexts:
1. **Main World (`page-bridge.js`):** Injected at `document_start` into the host webpage's execution context (`world: "MAIN"`). Directly accesses Netflix's internal window objects (`window.netflix.appContext.state.playerApp.getAPI().videoPlayer`), resolves active player sessions, normalizes tracks, and manages playback states.
2. **Isolated Content Script World (`config.js`, `content-script.js`):** Injected at `document_idle` into the standard Chrome extension isolated context. Constructs a closed Shadow DOM HUD attached to the video container, throttles updates via `requestAnimationFrame`, manages keyboard events, and communicates with the Main World via HTML5 `MessageChannel` ports over `window.postMessage`.
3. **Extension Action Popup (`popup.html`, `popup.js`, `popup.css`):** Provides user controls, playback status diagnostics, and fallback script injection via `chrome.scripting`.

```mermaid
flowchart TD
    subgraph BrowserContext["Chrome Browser (netflix.com)"]
        subgraph MainWorld["Page Execution Context (MAIN World)"]
            Cadmium["Netflix Cadmium Player Engine<br/>window.netflix.appContext"]
            Bridge["page-bridge.js<br/>(Bridge Token, API Interop, Track Extraction)"]
            Cadmium <-->|Direct API calls| Bridge
        end

        subgraph IsolatedWorld["Extension Isolated Context (Content Script)"]
            Config["config.js<br/>(Immutable Configuration)"]
            ContentScript["content-script.js<br/>(ListenerRegistry, rAF Performance Engine)"]
            ShadowDOM["Closed Shadow DOM HUD<br/>(Custom Controls, Subtitle/Audio Menus)"]
            ContentScript --> ShadowDOM
            Config --> ContentScript
        end

        Bridge <-->|"MessageChannel Ports & Nonce Validation"| ContentScript
    end

    subgraph ExtensionPopupContext["Browser Action Context"]
        Popup["popup.html / popup.js<br/>(Status Monitor, Diagnostics)"]
        Popup <-->|"chrome.tabs.sendMessage"| ContentScript
        Popup -.->|"chrome.scripting.executeScript (Fallback)"| MainWorld
    end
```

### B. Subsystem Evaluation

| Subsystem | File(s) | Implementation Status | Quality Assessment |
|---|---|---|---|
| **Player Discovery & Session Scoring** | `page-bridge.js` | Complete | **High.** Employs a sophisticated multi-factor scoring algorithm (active video element match, position correlation, duration alignment, trailer exclusion) to identify the primary feature session. |
| **Track Normalization & Deduplication** | `page-bridge.js`, `content-script.js` | Complete | **High.** Canonical track models distinguish forced subtitles from full subtitles, resolve Audio Description (AD), and deduplicate multi-channel audio (Stereo 2.0 vs 5.1). Enforces single active checkmark invariance. |
| **HUD Rendering & Performance** | `content-script.js` | Complete | **High.** Uses closed Shadow DOM (`mode: "closed"`). Employs `requestAnimationFrame` coalescing, zero layout thrashing, and automatic idle fadeout after 3000ms. |
| **Keyboard Management** | `content-script.js` | Complete | **Good.** Captures Space, Arrow keys, M, F. Properly suppresses shortcuts when user focuses native form fields (`input`, `textarea`, `contenteditable`). |
| **Lifecycle & Teardown** | `content-script.js` | Complete | **High.** `ListenerRegistry` guarantees clean removal of DOM listeners, observers, and timers during SPA navigation or teardown. |
| **Household Modal Removal** | `config.js`, `content-script.js`, `popup.html` | Deprecated / Prohibited | **CRITICAL COMPLIANCE DEFECT.** Targets account verification overlays. Must be completely removed. |
| **Bridge Security & IPC** | `page-bridge.js`, `content-script.js` | Flawed | **SECURITY DEFECT.** Insecure random tokens, missing origin validation, unvalidated action dispatch, and global namespace pollution. |

---

## 3. Code Quality & Technical Debt

### A. Duplicate Code
- **Diagnostic Tracing:** `traceTx()` is copy-pasted in both `page-bridge.js` and `content-script.js`.
- **Normalization Utilities:** Language code normalization, label trimming, audio channel parsing, and forced track heuristics exist in both `page-bridge.js` and `content-script.js`.
- **Constants:** `TRACK_SOURCE_PRIORITY` and track type mappings are duplicated.

### B. Global Scope Pollution
- `page-bridge.js` sets `window.HouseholdOverlayShieldPlayer` and `window.__HOUSEHOLD_OVERLAY_SHIELD_PLAYER__`. These names directly refer to household evasion and needlessly expose control methods to the host page.
- `page-bridge.js` binds `Symbol.for("_hb")` and `Symbol.for("_hb_sid")` to `window`. While symbols avoid string property collisions, MAIN world scripts share symbol registries with page scripts.

### C. DOM & XSS Security
- `content-script.js` lines 1556 and 1578 use `item.innerHTML = ...` with dynamic track display names. Even though `escapeHtml()` is used, string concatenation inside innerHTML represents an unnecessary risk vector. Safe DOM creation (`document.createElement` and `textContent`) should be used exclusively.

---

## 4. Metadata Verification

| Field | Current Value | Verification Result | Required Remediation |
|---|---|---|---|
| `manifest_version` | `3` | Valid (November 2026 standard) | Keep `3`. |
| `name` | `"Netflix Household Fix & Ad Blocker"` | **VIOLATION** (Misleading & policy violation) | Rename to `"Netflix Custom Playback Controls"`. |
| `short_name` | `"Netflix Fix"` | Misleading | Change to `"Netflix Controls"`. |
| `description` | *"The ultimate Netflix ad blocker and household problem fix..."* | **FALSE CLAIM & VIOLATION** | Rewrite to accurately describe player controls and subtitle management. |
| `version` | `"1.0.0"` | SemVer valid | Maintain `"1.0.0"` for initial public release. |
| `permissions` | `["activeTab", "scripting"]` | Valid | Keep `activeTab` and `scripting` (required for popup fallback injection). |
| `host_permissions` | `["https://www.netflix.com/*"]` | Least privilege compliant | Retain strict scope to netflix.com. |
| `minimum_chrome_version` | Missing | Missing standard practice | Specify `"120"` (ensures modern MV3 features and Web APIs). |
| `icons` | `16`, `32`, `48`, `128` | Verified present in `icons/` | Retain existing icon files. |
| `action.default_title` | `"Household Overlay Shield"` | Policy non-compliant | Change to `"Netflix Playback Controls"`. |

---

## 5. Prioritized Technical Debt & Findings Table

| ID | Finding | Severity | Impact | Recommended Fix | Status |
|---|---|---|---|---|---|
| **SEC-01** | Modal-removal bypass functionality present in codebase | **Critical** | Chrome Web Store ban, legal violation under Terms of Service, anti-circumvention concerns. | Remove all modal selectors, removal loops, UI buttons, and related state. | **Remediation Required (Phase 3)** |
| **SEC-02** | Misleading "Ad Blocker" marketing claim | **High** | Chrome Web Store rejection for deceptive functionality / metadata mismatch. | Update `manifest.json`, `README.md`, and UI strings to accurately reflect features. | **Remediation Required (Phase 3)** |
| **SEC-03** | Weak pseudo-random session token in Main World | **High** | Token spoofable or observable; false sense of security boundary between isolated script and page. | Use `crypto.getRandomValues()` for correlation nonce; clarify boundary model in docs. | **Remediation Required (Phase 2)** |
| **SEC-04** | Use of `innerHTML` for dynamic track names | **Medium** | Potential DOM XSS vulnerability if untrusted track metadata contains injection payloads. | Refactor track menu rendering to use `document.createElement()` and `textContent`. | **Remediation Required (Phase 2)** |
| **SEC-05** | Wildcard (`"*"`) target origin in `postMessage` | **Medium** | Bridge messages could theoretically be observed by hostile iframes if present. | Restrict target origin to `window.location.origin`. | **Remediation Required (Phase 2)** |
| **SEC-06** | Missing bridge action allowlisting and validation | **Medium** | Unrestricted message acceptance could lead to unhandled exceptions or state corruption. | Implement strict action allowlist and payload schema validation in bridge listener. | **Remediation Required (Phase 2)** |
| **SEC-07** | Global namespace pollution (`HouseholdOverlayShieldPlayer`) | **Medium** | Leaks player controls API to untrusted host scripts under policy-violating name. | Remove global API binding; bridge operates purely through internal scope and MessageChannel. | **Remediation Required (Phase 2/3)** |
| **DOC-01** | Outdated and misleading documentation | **Medium** | Users and contributors misled about ad blocking and household bypass capabilities. | Fully rewrite `README.md`, user guides, and architecture specifications. | **Remediation Required (Phase 5)** |
| **ARCH-01** | Missing `minimum_chrome_version` in `manifest.json` | **Low** | Potential installation failure on unsupported legacy browser versions. | Add `"minimum_chrome_version": "120"`. | **Remediation Required (Phase 4)** |
| **A11Y-01** | Missing explicit `prefers-reduced-motion` and focus outlines | **Low** | Reduced accessibility for keyboard-only and motion-sensitive users (WCAG 2.2 AA). | Add CSS media queries for reduced motion and visible `:focus-visible` styling. | **Remediation Required (Phase 4)** |

---

## 6. Audit Conclusion & Progression Recommendation

The core playback engine, player discovery heuristics, and track deduplication pipelines are robust and well-engineered. However, the presence of the household verification bypass, false ad-blocking claims, and boundary security flaws make the repository **NOT READY FOR PUBLIC RELEASE** in its current form.

Proceed immediately to **Phase 2 (Security Hardening)** and **Phase 3 (Compliance Remediation)** to strip prohibited components, harden messaging boundaries, and update metadata.
