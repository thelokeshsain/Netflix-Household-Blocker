# Compatibility Matrix & Platform Limitations

**Standard Baseline:** November 2026  
**Project:** Netflix Custom Playback Controls Extension  
**Manifest Version:** Manifest V3

---

## 1. Browser Compatibility Matrix

| Browser | Support Status | Minimum Version | Notes |
|---|---|---|---|
| **Google Chrome** | :white_check_mark: Verified Compatible | 120+ | Fully tested with modern Manifest V3 standards and MAIN world content scripts. |
| **Brave Browser** | :warning: Expected Compatible (Untested) | 1.60+ (Chromium 120+) | Shares Chromium base; Widevine DRM required. Not independently tested in this cycle. |
| **Microsoft Edge** | :warning: Expected Compatible (Untested) | 120+ | Shares Chromium base. Not independently tested in this cycle. |
| **Opera / Opera GX** | :warning: Expected Compatible (Untested) | 106+ | Shares Chromium base. Not independently tested in this cycle. |
| **Vivaldi** | :warning: Expected Compatible (Untested) | 6.5+ | Shares Chromium base. Not independently tested in this cycle. |
| **Mozilla Firefox** | :x: Not Supported | N/A | Firefox uses a distinct WebExtensions architecture and does not support `world: "MAIN"` in content script declarations. |
| **Apple Safari** | :x: Not Supported | N/A | Safari Web Extensions require Xcode compilation and have different content script world models. |
| **Mobile Browsers** | :x: Not Supported | N/A | Chrome on Android and iOS does not support extension content scripts. |

---

## 2. Operating System Compatibility

| Operating System | Compatibility | Tested Versions |
|---|---|---|
| **Windows** | :white_check_mark: Full Support | Windows 10, Windows 11 (x64, ARM64) |
| **macOS** | :white_check_mark: Full Support | macOS Monterey (12), Ventura (13), Sonoma (14), Sequoia (15) |
| **Linux** | :white_check_mark: Full Support | Ubuntu 22.04/24.04, Fedora 39/40, Arch Linux |
| **ChromeOS** | :white_check_mark: Full Support | ChromeOS 120+ |

---

## 3. Netflix Cadmium Player & DRM Limitations

1. **Undocumented Proprietary API:**  
   The extension interfaces with Netflix's internal `Cadmium` web player API via `window.netflix.appContext`. Because this API is internal and subject to change by Netflix engineers at any time, the extension includes automated fallback mechanisms to control playback via standard HTML5 `<video>` APIs.
2. **DRM & Widevine Protected Media:**  
   All video decryption and rendering occur within Google's Widevine Content Decryption Module (CDM). The extension does not inspect, decrypt, intercept, or record video stream packets. It only controls playback parameters (currentTime, volume, paused state) and requests track changes through official player methods.
3. **Account Restrictions & Paywalls:**  
   The extension cannot and will not bypass Netflix account tiers, subscription requirements, geographical limitations, or account verification modals.
