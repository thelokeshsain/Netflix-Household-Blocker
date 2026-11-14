# Third-Party Notices & Trademark Disclaimers

**Project:** Netflix Custom Playback Controls Extension  
**Standard Baseline:** November 2026

---

## 1. Trademark Non-Affiliation Disclaimer

**Netflix** is a registered trademark of **Netflix, Inc.**

This open-source software project is an independent tool developed by community contributors. It is **NOT** affiliated with, maintained by, endorsed by, certified by, or in any way officially connected with Netflix, Inc., its parents, affiliates, or subsidiaries.

All product and service names, logos, and brands mentioned in this software and documentation are property of their respective owners. All company, product, and service names used in this project are for identification purposes only. Use of these names, logos, and brands does not imply endorsement.

---

## 2. Platform Compliance & Permissible Use

- **Client-Side Interface Customization Only:** This extension operates strictly within the user's local web browser to customize the visual interface and accessibility of the HTML5 video player.
- **No Circumvention:** The extension does **not** bypass, alter, or circumvent Widevine Digital Rights Management (DRM), Content Decryption Modules (CDM), subscription verifications, geoblocks, or account payment tiers.
- **Compliance with Terms of Service:** Users of this software are solely responsible for ensuring that their use of client-side browser extensions complies with Netflix's Terms of Use and applicable local laws.

---

## 3. Third-Party Code & Dependency Audit

- **Zero External Dependencies:** This extension contains no bundled third-party npm libraries, JavaScript frameworks, or external analytics packages. All scripts (`manifest.json`, `config.js`, `page-bridge.js`, `content-script.js`, `popup.js`) are pure vanilla JavaScript (ES6+).
- **SVG Graphics:** All on-screen control icons (play, pause, rewind, forward, checkmarks, volume) are minimalist SVG vector path geometries created specifically for this project.
- **Extension Icons:** The 16px, 32px, 48px, and 128px extension icons provided in `icons/` are original generic graphic assets representing a video player control interface.

---

## 4. Software License

The extension is licensed under the terms of the **MIT License**:

```text
MIT License

Copyright (c) 2026 Lokesh Sain

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
