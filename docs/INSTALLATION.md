# Installation Guide

**Project:** Netflix Custom Playback Controls Extension  
**Manifest Version:** Manifest V3  
**Supported Browsers:** Google Chrome 120+, Brave, Microsoft Edge, Opera, Vivaldi

---

## 1. Option A: Install from GitHub Release (Recommended)

This method installs a pre-built, verified production package without requiring Git or Node.js.

### Step 1: Download Release Package
1. Navigate to the repository's [Releases Page](https://github.com/thelokeshsain/Netflix-Household-Blocker/releases).
2. Download `netflix-custom-playback-controls-v1.0.0.zip`.
3. Optionally download the `.sha256` checksum file to verify download integrity.

### Step 2: Extract Archive
1. Right-click the downloaded `.zip` file and select **Extract All...** (Windows) or double-click to uncompress (macOS).
2. Choose a permanent folder on your computer (e.g., `Documents/ChromeExtensions/NetflixControls`).
   > *Note: Do not delete or move this folder after installation, as Chrome loads the extension files directly from this directory.*

### Step 3: Load into Chrome
1. Open Google Chrome.
2. In the address bar, type `chrome://extensions/` and press **Enter**.
3. In the top-right corner, toggle the **Developer mode** switch to **ON**.
4. In the top-left corner, click **Load unpacked**.
5. In the file picker dialog, select the folder containing `manifest.json`.
6. The extension card **Netflix Custom Playback Controls** will now appear in your extensions list.

---

## 2. Option B: Local Developer Installation (From Source)

Use this method if you plan to modify the code or contribute to the project.

### Step 1: Clone Repository
```bash
git clone https://github.com/thelokeshsain/Netflix-Household-Blocker.git
cd Netflix-Household-Blocker
```

### Step 2: Validate Syntax & Tests
```bash
npm run check:syntax
npm test
```

### Step 3: Load Unpacked in Chrome
1. Navigate to `chrome://extensions/`.
2. Ensure **Developer mode** is enabled.
3. Click **Load unpacked** and select the repository root directory.

---

## 3. Verifying Installation

1. Open a new browser tab and navigate to [https://www.netflix.com](https://www.netflix.com).
2. Log in and start watching any movie or series episode.
3. Move your mouse over the video player:
   - You will see the custom bottom overlay featuring playback controls, ±20s seek buttons, and volume slider.
4. Click the extension icon in the Chrome toolbar:
   - The popup dashboard will display `Site: Netflix`, `Player: Playing` (or `Paused`), and active subtitle/audio track counts.

---

## 4. Updating the Extension

- **From GitHub Release:** Download the new release zip, extract it, and replace the contents of your existing folder. Navigate to `chrome://extensions/` and click the **Reload** icon on the extension card.
- **From Source:** Pull the latest Git changes (`git pull`) and click the **Reload** icon on `chrome://extensions/`.

---

## 5. Uninstalling

1. Navigate to `chrome://extensions/`.
2. Locate the **Netflix Custom Playback Controls** card.
3. Click **Remove** and confirm the prompt.
4. You may now safely delete the extracted folder from your disk.
