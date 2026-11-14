# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-11-14

### Added
- **Production Player HUD:** Closed Shadow DOM interface attached to Netflix video player with playback scrubber, volume slider, quick-seek buttons (±20s and ±60s), and fullscreen toggle.
- **Cadmium Interoperability Engine:** Main World bridge (`page-bridge.js`) interfacing with Netflix's internal video player API (`window.netflix.appContext.state.playerApp.getAPI()`).
- **Active Session Scoring Heuristic:** Multi-criteria session resolution algorithm that correlates active DOM video bounds, duration, and playback position to distinguish main feature sessions from background teasers.
- **Canonical Track Deduplication Pipeline:** Unified subtitle and audio normalization engine eliminating redundant stream variants while strictly preserving distinct audio formats (Stereo 2.0 vs 5.1 Surround) and Audio Description (AD).
- **Single Active Checkmark Invariance:** UI guarantee ensuring exactly one subtitle track and one audio track display active checkmarks.
- **Keyboard Manager:** Global hotkeys for Play/Pause (`Space`), Seek (`Left`/`Right`, `Shift+Left`/`Shift+Right`), Volume (`Up`/`Down`), Fullscreen (`F`), and Mute (`M`), automatically suppressed when form controls are focused.
- **rAF Performance Throttling:** Frame-budgeted animation scheduler preventing layout thrashing and CPU spikes during high-bitrate playback.
- **Automated Regression Suite:** 36 automated unit and integration tests verifying session scoring, deduplication invariants, security controls, and lifecycle cleanup.
- **Comprehensive Documentation:** Full architectural blueprints, security threat models, testing guides, and user manuals.

### Changed
- **Renamed Extension:** Renamed from legacy *"Netflix Household Fix & Ad Blocker"* to **"Netflix Custom Playback Controls"** to accurately represent features and comply with Chrome Web Store policies.
- **Hardened Bridge Communication:** Replaced weak pseudo-random session tokens with cryptographically secure 128-bit hex nonces (`crypto.getRandomValues()`).
- **Restricted Target Origins:** Narrowed `window.postMessage` bridge target origins to `window.location.origin` (preventing broadcast leaks).
- **Action Allowlisting:** Enforced an explicit command allowlist in `page-bridge.js` to reject unexpected message types.
- **DOM XSS Hardening:** Replaced dynamic `innerHTML` track label rendering in `content-script.js` with safe `document.createElement()` and `textContent` nodes.
- **Accessibility Improvements:** Added `:focus-visible` high-contrast focus rings and `@media (prefers-reduced-motion: reduce)` support.

### Removed
- **Household Verification Bypass:** Completely removed all modal removal routines (`removeConfiguredElements`), selectors, popup buttons, and associated state to ensure strict platform and legal compliance.
- **Misleading Ad Blocker Claims:** Stripped all references to ad blocking from manifest, UI, and documentation.
- **Global Page Pollution:** Removed `window.HouseholdOverlayShieldPlayer` global object; all communication now traverses private MessageChannel ports.
