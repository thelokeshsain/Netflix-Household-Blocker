# Troubleshooting Guide

**Project:** Netflix Custom Playback Controls Extension  
**Standard Baseline:** November 2026

---

## 1. Common Issues & Quick Resolutions

### Issue 1: Custom HUD Does Not Appear
**Symptoms:** You are playing a video on Netflix, but moving your mouse over the screen only shows the default Netflix controls or nothing.

**Possible Causes & Solutions:**
1. **Extension Installed While Tab Was Already Open:**
   - Content scripts only attach automatically when a page loads.
   - *Fix:* Refresh the Netflix page (`Ctrl + R` or `Cmd + R`), or click the extension toolbar icon and click **Attach controls**.
2. **Video Is inside an Unexpected Container:**
   - *Fix:* Open the extension popup, verify that `Video Player: Playing` is indicated, and click **Attach controls**.
3. **Netflix Inactivity Timeout:**
   - *Fix:* Click the video surface to wake the player, then move your mouse.

---

### Issue 2: Subtitle or Audio Language Selection Does Not Change Playback
**Symptoms:** You click a track in the custom Subtitles or Audio popover, but playback language remains unchanged.

**Possible Causes & Solutions:**
1. **Cadmium Player Session Transitioning:**
   - During episode switches or pre-roll buffering, the player session ID may briefly desynchronize.
   - *Fix:* Wait 2 seconds for video buffering to finish, reopen the menu, and re-select the track.
2. **Track Is DRM-Restricted for Current Audio Output:**
   - Certain 5.1 or Spatial Audio tracks require hardware-compliant audio devices. If the device cannot decode 5.1, Netflix falls back to Stereo.
   - *Fix:* Select the `Stereo 2.0` variant of the language.

---

### Issue 3: Keyboard Shortcuts Are Not Responding
**Symptoms:** Pressing `Space`, arrow keys, or `M` does not affect playback.

**Possible Causes & Solutions:**
1. **Focus Is on a Text Field or Search Box:**
   - The extension intentionally suppresses all hotkeys when you are typing in a search bar or form element to prevent interference.
   - *Fix:* Click once on the video player area to return focus to the player.
2. **Browser Window Is Not Active:**
   - *Fix:* Click inside the Chrome window to bring it to the foreground.

---

### Issue 4: Popup Displays "Other Site" or "Controls only operate on netflix.com"
**Symptoms:** The toolbar popup indicates that the active tab is not Netflix.

**Possible Causes & Solutions:**
1. **Active Tab Is Not netflix.com:**
   - *Fix:* Switch your active tab to `https://www.netflix.com`.
2. **Navigated to Subdomain or Help Center:**
   - The controls operate strictly on the streaming player at `netflix.com` and `www.netflix.com`.

---

## 2. Advanced Diagnostic Steps

If problems persist:

1. **Check DevTools Console for Errors:**
   - Press `F12` (or `Ctrl+Shift+I` / `Cmd+Option+I`) while on Netflix.
   - Switch to the **Console** tab.
   - Filter by `[HOS-Tx` or check for script loading errors.
2. **Reload Extension:**
   - Open `chrome://extensions/`.
   - Locate **Netflix Custom Playback Controls**.
   - Click the circular **Reload** icon.
   - Refresh your Netflix tab.
3. **Submit a Bug Report:**
   - If an error remains reproducible, copy any console error messages and submit a report on [GitHub Issues](https://github.com/thelokeshsain/Netflix-Household-Blocker/issues).
