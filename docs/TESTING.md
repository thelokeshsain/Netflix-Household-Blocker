# Testing Strategy & Quality Assurance Report

**Standard Baseline:** November 2026  
**QA Lead:** QA Automation Architect  
**Project:** Netflix Custom Playback Controls Extension  
**Regression Test Count:** 36 Tests (A - AJ)  
**Pass Rate:** 100% (36/36 Passing)

---

## 1. Testing Strategy

The extension relies on a layered automated testing pyramid that operates without external network dependencies:

1. **Unit Testing:**
   - Cadmium track parsing and BCP-47 language normalization.
   - Forced subtitle vs full subtitle distinction heuristics.
   - Stereo 2.0 vs 5.1 Surround channel layout parsing.
   - Audio Description (AD) classification.
   - Single active checkmark invariant verification.
   - Nonce generation entropy and format validation.

2. **Integration Testing:**
   - Isolated World (`content-script.js`) to Main World (`page-bridge.js`) message exchange.
   - Bridge action allowlisting and unauthorized action rejection.
   - Target origin and source window validation.
   - Popup action dispatch and response handling.
   - `ListenerRegistry` teardown on player detachment.

3. **Mock Player & DOM Emulation:**
   - Pure Node.js test harness utilizing `vm.runInContext` and custom DOM mocks to verify player discovery, session scoring, and trailer exclusion without requiring live Netflix credentials or browser automation.

---

## 2. Test Execution Commands

To execute the automated regression test suite:

```bash
npm test
```

To run syntax and script integrity checks across all extension files:

```bash
npm run check:syntax
```

---

## 3. Test Suite Inventory & Results (Tests A - AJ)

| Test ID | Category | Description | Result |
|---|---|---|---|
| **Test A** | Subtitles | True Subtitle Duplicate: Subtitle + ASSISTIVE/cc variants collapse to 1 Hindi row | **PASS** |
| **Test B** | Subtitles | Same Label, Distinct Tracks: Forced vs full subtitles remain distinct | **PASS** |
| **Test C** | Subtitles | Off command calls player disable API and updates state | **PASS** |
| **Test D** | Subtitles | Re-enable after Off: Off -> Hindi -> Off transitions | **PASS** |
| **Test E** | Robustness | Disable failure handled safely when player throws or is missing | **PASS** |
| **Test F** | Sessions | Session change invalidates old caches and ignores stale targets | **PASS** |
| **Test G** | Audio | Audio Duplicates: Redundant representations of Hindi collapse | **PASS** |
| **Test H** | Audio | Audio Variants: Stereo 2.0 and 5.1 Surround both remain selectable | **PASS** |
| **Test I** | Audio | Audio Description remains distinct and selectable | **PASS** |
| **Test J** | Concurrency | Selection Race: Rapid English -> Hindi -> Off preserves newest state | **PASS** |
| **Test K** | Separation | Source Separation: Cadmium valid list prevents duplicate HTML5 injection | **PASS** |
| **Test L** | Lifecycle | `ListenerRegistry` cleanly removes all listeners and timers | **PASS** |
| **Test M** | Subtitles | Cadmium track with `languageDescription: 'Off'` and `isNoneTrack: true` resolved as Off | **PASS** |
| **Test N** | Audio | Audio Variant Disambiguation Labels: Adds 5.1 Surround and Stereo 2.0 suffixes | **PASS** |
| **Test O** | HTML5 | HTML5 TextTracks Disabling: Setting Off disables all active textTrack modes | **PASS** |
| **Test P** | Invariance | Single Active Checkmark Invariance: Exactly one track has `isSelected=true` | **PASS** |
| **Test Q** | Popup | Popup initializes and requests STATUS on `DOMContentLoaded` | **PASS** |
| **Test R** | Popup | Status button reports real state rather than hardcoded success | **PASS** |
| **Test S** | Popup | Non-Netflix tab disables target actions safely without injection crash | **PASS** |
| **Test T** | Lifecycle | Repeated attach controls does not duplicate HUD or listeners | **PASS** |
| **Test U** | Lifecycle | Start watcher is idempotent (repeated start does not spawn duplicate observers) | **PASS** |
| **Test V** | Lifecycle | Stop watcher performs genuine teardown of observers and timers | **PASS** |
| **Test W** | Lifecycle | Watcher can be stopped and then restarted successfully | **PASS** |
| **Test X** | Fallback | Script injection fallback succeeds when content-script is uninitialized | **PASS** |
| **Test Y** | Error UI | Failures are reported with exact error message and error styling | **PASS** |
| **Test Z** | Concurrency | In-flight operations disable buttons to prevent race conditions | **PASS** |
| **Test AA** | Scoring | Active Player Resolution prioritizes playing feature session over background teaser | **PASS** |
| **Test AB** | Cadmium | Cadmium subtitle track with newTrackId/timedTextTrackId resolves and activates | **PASS** |
| **Test AC** | Cadmium | Cadmium audio track with audioTrackId resolves and activates | **PASS** |
| **Test AD** | Fallback | Native Audio & Subtitles button is triggered when Cadmium bridge fails | **PASS** |
| **Test AE** | Security | Bridge Token Preservation: `getState` responses do not overwrite bridge security token | **PASS** |
| **Test AF** | Tracing | Transaction Correlation: UI click propagates `txId` and yields verified outcome | **PASS** |
| **Test AG** | Security | Bridge Action Allowlisting: Rejects unauthorized commands with error | **PASS** |
| **Test AH** | Security | Message Origin & Source Validation: Ignores hostile cross-origin messages | **PASS** |
| **Test AI** | Security | DOM XSS Prevention: Raw HTML track names render safely as plain textContent | **PASS** |
| **Test AJ** | Security | Cryptographic Nonce Generation: Produces 32-character high-entropy hex string | **PASS** |

---

## 4. Environment Disclosure & Verification Boundaries

1. **Automated Mocks vs Live Streaming:** The automated test suite executes inside Node.js using emulated DOM and Cadmium API interfaces.
2. **Live Netflix Runtime Verification:** Testing on live Netflix requires an active user subscription. While manual live testing confirms functionality against the current Cadmium player version, automated CI workflows utilize deterministic mocks to ensure zero flaky tests and rapid execution.
