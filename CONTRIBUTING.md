# Contributing to Netflix Custom Playback Controls

Thank you for your interest in contributing! We welcome bug reports, documentation enhancements, accessibility improvements, and pull requests from the community.

Please take a few moments to review these guidelines before getting started.

---

## 1. Code of Conduct

All contributors and participants are expected to adhere to our [Code of Conduct](CODE_OF_CONDUCT.md). Please treat everyone with respect, kindness, and empathy.

---

## 2. Strict Project Boundaries & Compliance Policy

This project provides **client-side user interface customizations and playback enhancements only**. 

To maintain compliance with platform policies and applicable law:
- **NO Bypass Mechanisms:** We will not accept PRs attempting to bypass Netflix account restrictions, household verifications, geoblocking, or payment paywalls.
- **NO DRM Circumvention:** We will not accept PRs attempting to decrypt, download, rip, or alter Netflix DRM or Widevine protected content streams.
- **NO Ad-Blocking Claims:** We do not advertise or implement ad-blocking functionality.
- **Safe DOM Practices Only:** Direct `innerHTML` insertion of dynamic text is strictly prohibited. Use safe DOM methods (`document.createElement`, `textContent`) to prevent DOM XSS vulnerabilities.

---

## 3. Development Workflow

### Prerequisites
- Node.js 20.x, 22.x, or 24.x
- Google Chrome (or Chromium-based browser such as Brave, Edge)

### Setup
1. Fork and clone the repository:
   ```bash
   git clone https://github.com/thelokeshsain/Netflix-Household-Blocker.git
   cd Netflix-Household-Blocker
   ```
2. No heavy compilation or npm build tools are required. The extension uses pure vanilla JavaScript (ES6+).
3. Validate syntax and run the existing regression tests:
   ```bash
   npm run check:syntax
   npm test
   ```

### Loading Unpacked in Chrome
1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** using the toggle in the upper right.
3. Click **Load unpacked** and select the repository root directory.
4. Navigate to `https://www.netflix.com` and start playback on any video to test your changes.

---

## 4. Branching & Commit Conventions

- Create a feature branch with a descriptive name:
  ```bash
  git checkout -b feature/accessible-scrubber
  # or
  git checkout -b fix/audio-track-label
  ```
- Write clear, concise commit messages following Conventional Commits format:
  - `feat: add keyboard shortcut for audio toggle`
  - `fix: resolve subtitle language description fallback`
  - `docs: update compatibility matrix for Chrome 120`
  - `test: add unit test for rapid track switching`

---

## 5. Submitting a Pull Request

1. Verify that all 36 tests in the regression suite pass without errors:
   ```bash
   npm test
   ```
2. Run syntax verification:
   ```bash
   npm run check:syntax
   ```
3. Open a Pull Request against the `main` branch.
4. Complete the Pull Request template, describing the problem solved and including testing steps.
5. Ensure CI checks pass. A maintainer will review your contribution promptly.
