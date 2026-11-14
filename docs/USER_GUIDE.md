# User Guide: Netflix Custom Playback Controls

**Project:** Netflix Custom Playback Controls Extension  
**Target Audience:** End Users and Streamers

---

## 1. The Custom Playback HUD

When watching any title on Netflix, moving your mouse over the video activates the **Custom Closed Shadow DOM Heads-Up Display (HUD)** along the bottom edge of the screen:

```
+---------------------------------------------------------------------------------------+
|  [|||||||||||||||||||||||||||||||||||||||O---------------------------------] 14:22/45:10 |
|                                                                                       |
|  [ > / || ]  [ -20s ]  [ +20s ]           [ Mute / Vol: ||||| ]  [ Subs ]  [ Audio ]  [ [] ] |
+---------------------------------------------------------------------------------------+
```

### Key Elements:
1. **Interactive Timeline Scrubber:** Displays current playback position and duration. Hovering over the bar shows a timestamp tooltip. Click or drag to seek to any point in the video.
2. **Play / Pause Button:** Toggles video playback.
3. **Quick Seek Buttons:** Rewind or fast-forward by 20 seconds with a single click.
4. **Volume Control:** Hover over or click the volume icon to adjust volume or drag the horizontal slider.
5. **Subtitles Menu:** Opens a popover listing all available subtitle tracks.
6. **Audio Menu:** Opens a popover listing all available audio streams and formats.
7. **Fullscreen Toggle:** Enters or exits browser fullscreen mode.

---

## 2. Track Selection Menus

### A. Subtitles Menu
- **Clean Deduplication:** Unlike the standard player, which may list identical languages multiple times, this extension consolidates redundant streams into a clean, single-list view.
- **Forced Subtitles vs Full Subtitles:** When a title provides forced subtitles (translating only foreign dialogue for the primary language), it is clearly labeled and selectable separately from complete subtitles.
- **Off State:** Selecting `Off` cleanly disables timed text rendering across both Cadmium and native text tracks.

### B. Audio Menu
- **Format Disambiguation:** When both Stereo and Multi-Channel options exist for a language, the extension appends clear tags:
  - `English [Original] (5.1 Surround)`
  - `English [Original] (Stereo 2.0)`
- **Audio Description (AD):** Tracks featuring narrative descriptions for visually impaired viewers display a prominent red **AD** badge.

---

## 3. Auto-Hide & Dimming Behavior

- During active playback, if the cursor remains still for **3 seconds**, the HUD smoothly fades out to provide an unobstructed viewing experience.
- Moving the mouse immediately restores the HUD.
- When playback is paused, the HUD remains visible to allow comfortable track or volume adjustments.

---

## 4. Using the Toolbar Popup Dashboard

Clicking the extension icon in Chrome's top toolbar opens the diagnostics dashboard:

- **Site Badge:** Confirms whether you are currently on an active Netflix tab.
- **Video Player:** Indicates whether an active video element is found and whether it is playing or paused.
- **Custom HUD:** Displays `Attached` when the controls are active.
- **Player Watcher:** Displays `Running` when the background DOM observer is monitoring for episode transitions.
- **Tracks:** Shows real-time counts of detected subtitle and audio tracks.

### Manual Actions:
- **Status:** Refreshes playback diagnostics.
- **Attach controls:** Forces manual attachment of the custom HUD if automatic detection was delayed.
- **Start / Stop watcher:** Controls the background observer monitoring DOM changes and SPA route transitions.
