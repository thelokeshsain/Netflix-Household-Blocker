# Household Overlay Shield

Production Chrome extension for removing configured DOM elements from your own website and adding a custom control overlay to the page video.

## Name and Icon

The extension name is controlled in `manifest.json`:

```json
"name": "Household Overlay Shield",
"short_name": "Overlay Shield"
```

The extension icon is configured in `manifest.json` under `icons` and `action.default_icon`.

Icon files live in:

- `icons/icon16.png`
- `icons/icon32.png`
- `icons/icon48.png`
- `icons/icon128.png`

## Configure

Replace `your-domain.example` in these files:

- `config.js`
- `manifest.json`

Example:

```js
allowedHosts: [
  "mywebsite.com",
  "www.mywebsite.com",
  "localhost",
  "127.0.0.1"
]
```

Example manifest match:

```json
"https://mywebsite.com/*"
```

Keep selectors in `config.js`:

```js
selectors: [
  "div[role='dialog'].default-ltr-yhcdbf-cache-n7pwf2.e1ih54e40",
  "div.css-1nym653.modal-enter-done[data-uia='nf-modal-background']",
  "div.nf-modal.interstitial-full-screen[component='div']",
  "div.nf-modal-background[data-uia='nf-modal-background']"
]
```

Configure video controls in `config.js`:

```js
videoControls: {
  enabled: true,
  autoAttach: true,
  mode: "custom",
  selector: "video",
  preferLargest: true,
  hideNativeControls: false,
  autoHide: true,
  autoHideDelayMs: 3000,
  hideWhenPaused: false,
  keyboardShortcuts: true,
  seekSeconds: 20,
  pageBridge: true,
  isolatedWorldFallback: false,
  pagePlayerApiNames: [
    "HouseholdOverlayShieldPlayer",
    "__HOUSEHOLD_OVERLAY_SHIELD_PLAYER__"
  ],
  playOnAttach: true,
  fullscreenContainerSelector: "",
  zIndex: 2147483000
}
```

`mode` can be:

- `"native"` - uses the browser's built-in video controls, then hides them after inactivity. This is the most compatible mode.
- `"custom"` - uses the extension's shadow-DOM overlay controls.

For sites that block direct extension seeking, keep `pageBridge: true`. The extension will send video commands into the page's JavaScript world through `page-bridge.js`.

For the most reliable seeking, expose a site-side player API:

```js
window.HouseholdOverlayShieldPlayer = {
  getVideo() {
    return document.querySelector("video");
  },
  play({ video }) {
    return video.play();
  },
  pause({ video }) {
    video.pause();
  },
  seekBy({ video, seconds }) {
    const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
    video.currentTime = Math.min(duration, Math.max(0, video.currentTime + seconds));
  },
  seekTo({ video, time }) {
    const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
    video.currentTime = Math.min(duration, Math.max(0, time));
  },
  setVolume({ video, volume }) {
    video.volume = Math.min(1, Math.max(0, volume));
  },
  setMuted({ video, muted }) {
    video.muted = muted;
  }
};
```

If your site uses a player library, call that library inside these methods instead of setting `video.currentTime` directly.

If seeking still does not work, check the browser console on your site:

```js
const video = document.querySelector("video");
video.seekable.length;
video.seekable.length ? [video.seekable.start(0), video.seekable.end(0)] : [];
```

If `seekable.length` is `0`, the stream itself is not currently seekable, so the extension cannot force arbitrary seeking. Fix the stream/player setup first, for example VOD range requests, HLS/DASH seek windows, or your player library's seek API.

Use a more specific selector if your site has more than one video:

```js
selector: "main video"
```

Use `fullscreenContainerSelector` if the video must fullscreen with a specific wrapper:

```js
fullscreenContainerSelector: ".player-container"
```

## How It Works

Chrome injects `config.js` and `content-script.js` into pages matching `manifest.json`.

The content script:

1. Checks the current hostname against `allowedHosts`.
2. Refuses blocked hosts.
3. Finds elements with `document.querySelectorAll()`.
4. Removes only the outermost matched elements with `element.remove()`.
5. Starts a `MutationObserver` so newly-added matching elements are removed too.
6. Finds the configured video element.
7. Adds an isolated shadow-DOM control overlay aligned over that video.
8. Sends play/pause/seek commands through `page-bridge.js`, which runs in the page's JavaScript world.

The custom video overlay includes:

- Play / pause
- Seek bar
- Current time / duration
- Mute / unmute
- Volume
- Fullscreen request
- Auto-hide while the video is playing
- Left / right arrow seeking based on `seekSeconds`

Native mode follows this flow:

1. Finds the configured video.
2. Enables `video.controls`.
3. Shows controls and the cursor on mouse or keyboard activity.
4. Hides controls and the cursor after `autoHideDelayMs`.
5. Optionally calls `video.play()` when `playOnAttach` is true.

The popup can send five commands:

- **Status** - shows current host and watcher state.
- **Remove now** - removes matching elements once and attaches controls when `autoAttach` is enabled.
- **Attach controls** - attaches the custom controls to the matching video.
- **Start watcher** - starts continuous DOM watching.
- **Stop watcher** - disconnects the observer.

## Local Test

1. Update `config.js` with your local or production hostname.
2. Update `manifest.json` `host_permissions` and `content_scripts.matches`.
3. Open `chrome://extensions`.
4. Enable **Developer mode**.
5. Click **Load unpacked** and select this folder.
6. Open your website.
7. Click the extension icon and choose **Status**.
8. Choose **Remove now**.
9. If the video loads later, choose **Attach controls**.
10. Choose **Start watcher** for continuous cleanup and automatic control attachment.

For local development, `localhost` and `127.0.0.1` already work.

## Production Package

1. Make sure `your-domain.example` has been replaced everywhere.
2. Reload and test the unpacked extension.
3. Zip the extension folder contents, not the parent folder.
4. Upload the ZIP in the Chrome Web Store Developer Dashboard.

Do not include `Remove.txt` in the final ZIP if it is only scratch/test data.
