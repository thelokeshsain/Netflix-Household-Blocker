# Household Overlay Shield

[![CI](https://github.com/thelokeshsain/Netflix-Household-Blocker/actions/workflows/ci.yml/badge.svg)](https://github.com/thelokeshsain/Netflix-Household-Blocker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-green)

An **unofficial** Chrome extension for `netflix.com` that hides the on-page household prompt ("Your device isn't part of the Netflix Household") and replaces the player controls with a custom control bar that includes subtitle and audio-language selection.

> **Not affiliated with Netflix.** This tool may conflict with Netflix's Terms of Use and Netflix may limit or terminate accounts or break it at any time. Use it at your own risk and read [DISCLAIMER.md](DISCLAIMER.md) first.

## Features
- Hides the household-verification overlay/modal in your browser (selectors are editable in `config.js`).
- Custom on-screen controls: play/pause, seek (20 s / 60 s), volume, fullscreen, keyboard shortcuts.
- Subtitle picker (including **Off**) and audio-language picker, with 5.1 / stereo and audio-description variants kept distinct.
- No data collection, no network calls, no remote code ([PRIVACY.md](PRIVACY.md)).

## What it does *not* do
- It only changes what your browser displays. It does **not** change your account, hide your IP/location, or guarantee that Netflix will keep streaming.
- It does not block ads, bypass DRM, or download content.

## Install
1. Download the latest `household-overlay-shield-vX.Y.Z.zip` from [Releases](https://github.com/thelokeshsain/Netflix-Household-Blocker/releases) and unzip it.
2. (Optional) Verify the checksum: `sha256sum household-overlay-shield-vX.Y.Z.zip` must match the `.sha256` file.
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select the unzipped folder.
4. Open Netflix and play a title.

The extension is not on the Chrome Web Store. Chromium browsers (Edge, Brave) work the same way.

## Usage
Open the toolbar popup for **Status**, **Remove now**, **Attach controls**, and **Start/Stop watcher**. Controls attach automatically on `netflix.com`.

## Troubleshooting
- **Subtitle/audio menu is empty:** start playback first, then reload the extension and the tab.
- **Prompt still blocks playback:** Netflix enforces some checks on its servers; the extension can only hide the page overlay.
- **Stopped working after a Netflix update:** open an issue with your Chrome version and the console output after running `window.__HOS_DEBUG__ = true`.

## Development
```bash
npm run check:syntax   # syntax check
npm test               # regression suite
npm run build:zip      # builds release/household-overlay-shield-vX.Y.Z.zip + .sha256
```
Releases are built by `.github/workflows/release.yml` when a `vX.Y.Z` tag matching `manifest.json` is pushed. How it works: `page-bridge.js` runs in the page's main world and talks to Netflix's player; `content-script.js` renders the UI in a shadow DOM and messages the bridge over a `MessageChannel`.

## Contributing & security
See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [CHANGELOG.md](CHANGELOG.md).

## License
[MIT](LICENSE). "Netflix" is a trademark of Netflix, Inc.
