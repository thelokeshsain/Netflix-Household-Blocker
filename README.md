# Household Overlay Shield (Netflix Chrome Extension)

A lightweight Chrome extension that customizes the Netflix playback experience by providing an optional custom video control overlay and configurable removal of certain page overlays. It also exposes a small page-bridge API to allow safe, in-page control of the Netflix player.

> Important: This repository modifies Netflix page behavior. Using or distributing tools that alter a service's UI or bypass its intended restrictions may violate the service's Terms of Use. Only use this code on accounts and devices you own and for legitimate, non-infringing purposes.

## Quick badges

Replace `OWNER` and `REPO` in the URL below with your GitHub username and repository name to show workflow status.

![CI](https://github.com/OWNER/REPO/actions/workflows/ci.yml/badge.svg)

## Features

- Optional custom on-screen video controls (play/pause, seek, volume, fullscreen).
- Configurable selector-based removal of modal/overlay elements.
- Page bridge that exposes a limited API for play/pause/seek/volume to other in-page scripts.
- Popup UI to run quick commands (attach controls, remove overlays, start/stop watcher).

## Technologies

- Plain JavaScript (ES6) for content scripts and popup script
- Chrome Extensions Manifest V3
- WebExtensions APIs: `scripting`, `activeTab`, `tabs` message passing
- In-page `MessageChannel` and `window.postMessage` for the page bridge

## How it works (high level)

- `manifest.json` registers two content script entries:
  - `page-bridge.js` runs early in the page (`document_start`) in the page's MAIN world and installs an in-page bridge that listens for commands via `window.postMessage` and `MessageChannel` ports.
  - `config.js` and `content-script.js` run in the isolated content script environment and implement the UI overlay, element removal logic, and integration with the page-bridge.
- The popup (`popup.html` + `popup.js`) injects the scripts if needed and sends simple commands to the content script (status, remove overlays, attach controls, start/stop watcher).
- `content-script.js` builds a shadow-DOM based overlay to avoid CSS conflicts, finds the active `video` element, and issues play/pause/seek/volume commands either directly on the HTMLVideoElement or via the page bridge so Netflix's internal player API can be used when available.

## Configuration

- `config.js` defines default settings such as `allowedHosts`, `selectors` to remove, and `videoControls` options. You can edit these defaults before installing, or modify behavior at runtime by changing the injected configuration.

## Install (developer / local)

1. Open `chrome://extensions` in Chrome.
2. Enable "Developer mode".
3. Click "Load unpacked" and select this repository folder.

Alternatively, pack and distribute following Chrome Web Store policies if you intend to publish.

## Usage

- Click the extension toolbar icon to open the popup and run commands (attach controls, remove overlays, start/stop watcher).
- The extension will attempt to auto-attach controls for `video` elements on allowed hosts.

## Contributing

Contributions are welcome. See `CONTRIBUTING.md` for details.

## Security

If you discover a security issue, please report it via GitHub issues or privately if you prefer. Do not publish exploits.

## License

This repository is provided under the MIT License. See `LICENSE`.
