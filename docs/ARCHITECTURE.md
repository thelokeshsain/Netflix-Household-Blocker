# Architecture & System Design

**Standard Baseline:** November 2026  
**Auditor & Architect:** Principal Chrome Extension Architect  
**Project:** Netflix Custom Playback Controls Extension  
**Manifest Version:** Manifest V3

---

## 1. System Overview & Context Separation

Google Chrome's Manifest V3 architecture enforces strict isolation boundaries between web page scripts, content scripts, and extension execution contexts. To control the proprietary Netflix web player without compromising security or page stability, the extension divides responsibilities across three execution worlds:

```mermaid
flowchart TD
    subgraph Browser["Chrome Browser Tab (https://www.netflix.com)"]
        subgraph MainWorld["Main World (world: MAIN @ document_start)"]
            NetflixAPI["Netflix Cadmium Player Engine<br/>window.netflix.appContext"]
            PageBridge["page-bridge.js<br/>- Player discovery & session scoring<br/>- Cadmium track extraction<br/>- Programmatic track setters<br/>- Direct HTML5 video fallback"]
            NetflixAPI <-->|Internal API| PageBridge
        end

        subgraph IsolatedWorld["Isolated World (world: ISOLATED @ document_idle)"]
            Config["config.js<br/>(Frozen Symbol Configuration)"]
            ContentScript["content-script.js<br/>- Performance engine (rAF)<br/>- Closed Shadow DOM HUD<br/>- Keyboard manager<br/>- ListenerRegistry lifecycle"]
            ShadowDOM["#shadow-root (closed)<br/>- Custom seekbar & volume scrubber<br/>- Accessible track menus (AD, 5.1)<br/>- High-contrast focus outlines"]
            Config --> ContentScript
            ContentScript --> ShadowDOM
        end

        PageBridge <-->|"MessageChannel (Port Handshake & Nonce)"| ContentScript
    end

    subgraph PopupContext["Extension Action Context"]
        Popup["popup.html / popup.js<br/>- Real-time status diagnostics<br/>- Manual attach & watcher controls"]
        Popup <-->|"chrome.tabs.sendMessage"| ContentScript
        Popup -.->|"chrome.scripting fallback"| MainWorld
    end
```

---

## 2. Communication Protocol & IPC Boundary

### A. MessageChannel Point-to-Point Architecture

Because `page-bridge.js` runs in the host page's Main World and `content-script.js` runs in an Isolated World, they cannot directly share JavaScript objects or variables. 

To achieve high-throughput, secure communication, they use HTML5 `MessageChannel`:

```mermaid
sequenceDiagram
    autonumber
    participant CS as content-script.js (Isolated)
    participant Bus as window.postMessage Bus
    participant PB as page-bridge.js (Main World)
    participant Player as Cadmium Player API

    Note over CS,PB: Phase 1: Point-to-Point Handshake
    CS->>Bus: postMessage({ __hbHello: true }, origin, [port2])
    Bus->>PB: Deliver message with transferred port2
    PB->>PB: Generate cryptographic nonce (crypto.getRandomValues)
    PB-->>CS: port2.postMessage({ ok: true, _sid: nonce })
    Note over CS,PB: Phase 2: Private Channel Established

    Note over CS,PB: Phase 3: Action Execution
    CS->>PB: port1.postMessage({ __hbCmd: true, _sid: nonce, action: "setSubtitle", trackId: "hi-forced" })
    PB->>PB: Validate action in ALLOWED_ACTIONS
    PB->>Player: Execute setTimedTextTrack(track)
    Player-->>PB: Track change applied
    PB-->>CS: port1.postMessage({ id, ok: true, verified: true })
    CS->>CS: Update Closed Shadow DOM Checkmark
```

### B. Security Invariants
1. **Target Origin Restriction:** All messages specify `window.location.origin` (or fallback to `*` only in local mock environments) to prevent cross-origin message interception.
2. **Correlation Nonce:** A 128-bit hexadecimal nonce generated via `crypto.getRandomValues()` correlates command/response pairs and prevents cross-frame crosstalk.
3. **Action Allowlisting:** `page-bridge.js` strictly validates commands against `ALLOWED_BRIDGE_ACTIONS`:
   - `getState`, `getTracks`, `setSubtitle`, `setAudio`, `play`, `pause`, `seekBy`, `seekTo`, `setVolume`, `setMuted`, `toggleMuted`.
   Any other action is rejected immediately.

---

## 3. Player Discovery & Session Scoring

Netflix's single-page application (SPA) frequently mounts multiple player instances simultaneously (e.g., background preview trailers on browse pages, picture-in-picture players, or transitioning episode streams).

`page-bridge.js` employs a multi-factor scoring heuristic to reliably resolve the primary feature player:

```mermaid
flowchart TD
    Start["Scan Active Player Sessions"] --> GetSessions["playerApp.getAPI().videoPlayer.getAllPlayerSessionIds()"]
    GetSessions --> Loop["Evaluate Each Session ID"]
    Loop --> VideoCheck{"Does session match<br/>visible HTML5 video?"}
    VideoCheck -->|Yes| Score1["Score +100"]
    VideoCheck -->|No| Score0["Score +0"]
    Score1 --> PlayingCheck{"Is session actively<br/>playing / buffered?"}
    Score0 --> PlayingCheck
    PlayingCheck -->|Yes| Score2["Score +50"]
    PlayingCheck -->|No| PosCheck
    Score2 --> PosCheck{"Position & Duration<br/>match primary video?"}
    PosCheck -->|Yes| Score3["Score +30"]
    PosCheck -->|No| FinalScore
    Score3 --> FinalScore["Compute Total Session Score"]
    FinalScore --> BestSession["Select Highest-Scoring Session as Active Player"]
```

---

## 4. Track Normalization & Deduplication Pipeline

Commercial streaming manifests often expose duplicate subtitle entries (e.g., separate variants for WebVTT, closed captions, assistive subtitles) or multi-channel audio variations that appear identical in basic menus.

The deduplication pipeline guarantees:
1. **True Duplicates Collapsed:** Identical language tracks with identical types are merged into one selectable entry.
2. **Critical Distinctions Preserved:**
   - Forced subtitles vs Full subtitles remain distinct.
   - Stereo 2.0 vs 5.1 Surround sound remain independently selectable.
   - Audio Description (AD) is identified and given dedicated visual badges.
3. **Single Active Checkmark Invariance:** Exactly one subtitle and one audio track have `isSelected = true`.

```mermaid
flowchart TD
    Raw["Raw Cadmium & HTML5 Tracks"] --> Filter["Filter Shadow Forced & Invalid Tracks"]
    Filter --> Parse["Extract BCP47, Language, Audio Channels & AD flags"]
    Parse --> DedupKey["Construct Canonical Identity Key<br/>(lang + type + channels + AD)"]
    DedupKey --> Group["Group Identical Tracks by Key"]
    Group --> SelectActive["Preserve Active Netflix Selection ID"]
    SelectActive --> NormalizeLabels["Append Disambiguation Badges (5.1 Surround, AD)"]
    NormalizeLabels --> UI["Render into Closed Shadow DOM Menus"]
```

---

## 5. Performance & Resource Management

### A. Frame Budgeting with `requestAnimationFrame`
- All visual updates (seek thumb position, time text, slider fills) are scheduled through `requestAnimationFrame`.
- Read and write layout passes are separated to completely avoid forced synchronous reflows (layout thrashing).
- An auto-hide timer fades the HUD after 3000ms of mouse inactivity, completely idling the rendering pipeline during normal playback.

### B. Lifecycle Teardown with `ListenerRegistry`
To ensure zero memory leaks during Netflix SPA navigation:
- `ListenerRegistry` tracks all event listeners, MutationObservers, and timeouts.
- When an episode changes or the player is unmounted, `registry.cleanup()` tears down every active listener before re-binding to the new video element.
