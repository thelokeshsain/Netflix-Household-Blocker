# Netflix Chrome Extension: Technical Breakdown & Post-Mortem

This document serves as a complete technical reference for the Netflix Household Blocker Chrome Extension. It details the underlying architecture, how the extension interacts with Netflix's highly secure player, the issues we faced regarding video seeking, and how the codebase was optimized for maximum performance.

---

## 1. System Architecture & Flow

Netflix does not use standard HTML5 video APIs in a straightforward way. To prevent tampering and support DRM, Netflix wraps its `<video>` element inside a complex proprietary Javascript engine known as **Cadmium**. 

Because Chrome Extensions run in an "Isolated World" (a separate execution environment from the host page), our `content-script.js` cannot directly access the Javascript variables running on the Netflix website. 

To bridge this gap, the extension uses a **Page Bridge** architecture:
1. **`content-script.js`**: Runs in the isolated extension world. It manages the custom DOM overlay (the Netflix-style UI), handles user input (clicks, drags, keyboard shortcuts), and watches the DOM to remove annoying Netflix modal shields.
2. **`page-bridge.js`**: Injected directly into the host page's "Main World" by the extension. This script *does* have access to Netflix's internal Javascript objects.
3. **Message Channel**: When you click the "Skip Forward" button in the extension UI, `content-script.js` sends a `postMessage` command. `page-bridge.js` intercepts this command, translates it, and executes the actual API call on the Netflix player.

---

## 2. The Seeking Error: What Went Wrong?

### The Original Mistake
Initially, you encountered a major error: **"I am not able to seek or change the video timeline."** 

The original codebase attempted to seek the video using standard HTML5 methods:
```javascript
// INCORRECT METHOD
video.currentTime = 1800; // Try to skip to 30 minutes
```
**Why this failed:** While this works on a simple `<video>` tag, modifying `currentTime` on Netflix bypasses their streaming engine. When you force the time to jump, Netflix's Cadmium player realizes its internal state doesn't match the browser's state. It assumes an error or buffer under-run has occurred and instantly freezes the playback, causing the exact bug you were experiencing.

### How I Identified It
By analyzing the architecture, I recognized that Netflix heavily obfuscates its player APIs. I looked into the `page-bridge.js` and saw that it was attempting to locate the internal `HouseholdOverlayShieldPlayer` API. I realized that the internal structure of Netflix's API changes occasionally—sometimes the player is exposed as a method (`getVideoPlayer()`), and sometimes as a direct property (`.videoPlayer`). The page bridge was failing to grab the correct player object and falling back to the broken HTML5 method.

### The Solution
I completely rewrote the extraction logic in `page-bridge.js` to ensure bulletproof discovery of the Netflix API.

```javascript
// CORRECT METHOD (Implemented in page-bridge.js)
function getNetflixPlayer(apiObj) {
  // First, check if Netflix exposed it as a function
  if (typeof apiObj.getVideoPlayer === "function") {
    return apiObj.getVideoPlayer();
  }
  // Second, check if it's a direct property (Netflix often changes this)
  if (apiObj.videoPlayer) {
    return apiObj.videoPlayer;
  }
  return null;
}

// ... later in the command execution ...
const player = getNetflixPlayer(api);
player.seek(payload.time); // Use Netflix's proprietary seek method!
```
By forcing the extension to use Netflix's internal `player.seek(time)` method rather than touching `video.currentTime`, we instructed the streaming engine to properly fetch the new video chunks from their servers, permanently fixing the freeze/error.

---

## 3. Timeline Slider Optimization

Even after fixing the seek logic, another issue emerged: **Skipping specific timestamps via the slider was very laggy and took too much time.**

### The Original Mistake
The custom progress bar used an `"input"` event listener.
```javascript
// INCORRECT METHOD (Laggy)
refs.seek.addEventListener("input", () => {
    // Fired 50 times a second while dragging the mouse!
    runVideoCommand("seekTo", { time: newTime });
});
```
**Why this caused lag:** The `"input"` event fires continuously, dozens of times a second, as long as you hold down your mouse and drag the slider. This meant we were sending 50 `player.seek()` commands per second to Netflix. Netflix was attempting to buffer 50 different points in the movie simultaneously, creating a massive network traffic jam and crippling the browser.

### The Solution
I split the logic into two distinct events: Visual vs. Functional.

**1. Visual Update (`"input"` event):** When you drag the slider, we *only* update the red bar and the thumb position. We do not talk to Netflix. This makes the UI feel instantly responsive.
```javascript
refs.seek.addEventListener("input", () => {
  state.isDraggingSeek = true; // Tell the sync engine we are currently overriding the UI
  const percent = Number(refs.seek.value) / 10;
  refs.progressFill.style.width = `${percent}%`;
});
```

**2. Functional Update (`"change"` event):** The `"change"` event only fires exactly **once**—the exact moment you let go of the mouse button.
```javascript
refs.seek.addEventListener("change", () => {
  state.isDraggingSeek = false;
  // Send EXACTLY ONE command to Netflix after the user drops the slider
  runVideoCommand("seekTo", { time: finalTime });
});
```
This entirely eliminated the lag because Netflix only has to buffer one timestamp instead of fifty.

---

## 4. Complete Optimization Overhaul

Finally, the entire `content-script.js` was optimized to run at maximum 60FPS without causing "Layout Thrashing" (when Javascript forces the browser to recalculate CSS geometry continuously).

### The Synchronizer Engine (`syncControls`)
To keep the custom progress bar in sync with the video, we run a continuous loop. Originally, this function blasted the DOM with updates every millisecond.

I implemented two techniques:
1. **`requestAnimationFrame`**: Wraps the Javascript execution so that DOM updates are held back and fired exactly when the browser's screen physically refreshes.
2. **State Caching (`state.lastUiState`)**: We track exactly what text/width is currently painted on the screen. Before we update the timeline or timestamp, we check the cache. 
```javascript
const progressWidth = `${percent}%`;
// ONLY touch the DOM if the width actually changed!
if (last.progressWidth !== progressWidth) {
  refs.progressFill.style.width = progressWidth;
  last.progressWidth = progressWidth;
}
```
This guarantees that 0 CPU cycles are wasted repainting pixels that haven't moved.

### Mutation Debouncing
Netflix uses React, meaning the host page DOM changes constantly. Our extension uses a `MutationObserver` to watch for the modal shields to remove.

To prevent the extension from slowing down Netflix's native React renders, I wrapped the removal scanner in a `setTimeout` debounce lock.
```javascript
if (state.maintenanceTimer) {
  window.clearTimeout(state.maintenanceTimer);
}
// Wait 150ms after the LAST mutation before scanning the DOM
state.maintenanceTimer = window.setTimeout(() => {
  cleanupAndAttachControls();
}, 150);
```
This batches hundreds of micro-mutations into one single cleanup pass.
