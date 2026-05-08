# Netflix Household Fix & Ad Blocker

The ultimate Chrome extension to permanently fix the **Netflix Household problem** and act as a seamless **Netflix Ad Blocker**. This production-ready extension is built specifically to bypass Netflix's restrictive "Household Shield" overlay modals while simultaneously injecting a completely custom, sleek, and highly-optimized video player UI directly into the stream.

## Features

- **Netflix Modal Blocker**: Actively detects and removes Netflix's proprietary "Household Shield" or overlay modals, ensuring unobstructed viewing.
- **Custom Netflix UI**: Completely replaces the default controls with a sleek, Netflix-style custom overlay including a full-width bottom gradient bar, dynamic SVG skip icons, and a red interactive timeline.
- **Dynamic Hover Timestamps**: Mouseover the progress bar to instantly see precisely calculated timestamps (auto-formatted to HH:MM:SS when required).
- **High-Performance Cadmium Engine Seeking**: Safely bypasses the restricted HTML5 `video.currentTime` properties by hooking directly into Netflix's internal `HouseholdOverlayShieldPlayer.seek()` API using a secure Page-Bridge, resolving all streaming freezes.
- **Buttery-Smooth Scrubbing**: Employs an advanced dual-event architecture (`input` for instant visual thumb updates, `change` for single-fire commands) to guarantee massive timeline jumps don't lag or crash the Netflix buffer.
- **Zero-Thrashing Architecture**: UI DOM manipulations are perfectly synchronized with the browser's paint cycles via `requestAnimationFrame` and a smart `lastUiState` caching mechanism, maximizing framerates and minimizing CPU usage.

## How It Works

This extension operates on a dual-script architecture to bypass Netflix's execution environments:

1. **The Content Script:** Runs in the isolated extension world. It manages the custom shadow-DOM overlay, user inputs, and uses a debounced `MutationObserver` to watch for and destroy any new overlay shields injected by Netflix.
2. **The Page Bridge:** Injected directly into the host page's "Main World" by the extension. This script accesses Netflix's internal `cadmium` Javascript objects and executes proper playback API calls.

## Installation & Deployment

### Local Testing
1. Open `chrome://extensions`.
2. Enable **Developer mode** in the top right corner.
3. Click **Load unpacked** and select the folder containing this extension.
4. Open Netflix and start watching a video.

### Building for the Chrome Web Store
To package this extension for production release:
1. Ensure the extension is loaded correctly in your browser without any errors.
2. Select all files in this repository (e.g., `manifest.json`, `config.js`, `content-script.js`, `icons/`, etc.).
3. Zip the selected contents directly (do **not** zip the parent folder itself).
4. Upload the resulting `.zip` file into the Chrome Web Store Developer Dashboard.

## Controls

Once the extension is active on a Netflix video, you can control playback via:
- **Clicking the UI:** Play, pause, mute, seek, and toggle fullscreen using the bottom bar.
- **Keyboard Shortcuts:** Use the **Left Arrow** and **Right Arrow** keys to instantly seek backwards and forwards by 20 seconds.
