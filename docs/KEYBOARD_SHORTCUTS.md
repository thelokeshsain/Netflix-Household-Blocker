# Keyboard Shortcuts Reference

**Project:** Netflix Custom Playback Controls Extension  
**Standard Baseline:** November 2026

---

## 1. Complete Shortcut Reference Table

| Key Combination | Action | Scope / Effect |
|---|---|---|
| `Space` | Play / Pause | Toggles video playback. |
| `Left Arrow` (`←`) | Seek Backward 20s | Rewinds the current stream by 20 seconds. |
| `Right Arrow` (`→`) | Seek Forward 20s | Advances the current stream by 20 seconds. |
| `Shift + Left Arrow` | Seek Backward 60s | Large jump backward by 60 seconds (1 minute). |
| `Shift + Right Arrow` | Seek Forward 60s | Large jump forward by 60 seconds (1 minute). |
| `Up Arrow` (`↑`) | Volume Up | Increases audio volume by 10% (0.1). |
| `Down Arrow` (`↓`) | Volume Down | Decreases audio volume by 10% (0.1). |
| `M` or `m` | Mute Toggle | Mutes or unmutes the audio stream. |
| `F` or `f` | Fullscreen Toggle | Enters or exits browser fullscreen mode. |
| `Escape` | Dismiss Menus | Closes any open Subtitle or Audio popover menus. |

---

## 2. Input Field Safety & Conflict Prevention

To prevent accidental playback triggers while searching or interacting with forms:

The extension inspects the active DOM element (`document.activeElement`) prior to handling any keyboard event. Shortcuts are **strictly suppressed** when the focused element is:
- An `<input>` tag (e.g., Netflix search bar, pin code dialogs).
- A `<textarea>` tag.
- A `<select>` tag.
- Any element with `isContentEditable === true`.
- Any element with an active `[role="textbox"]` or `[role="searchbox"]`.

---

## 3. Rapid Key Handling & Concurrency Safety

- Rapidly tapping seek hotkeys utilizes debounced request coalescing, queuing seek requests to avoid sending excessive commands to the video player while preserving the user's intended target timestamp.
- Volume adjustments are clamped strictly between `0.0` (0%) and `1.0` (100%).
