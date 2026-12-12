# Changelog

## 1.0.1 - 2026-12-12

### Fixed
- **Subtitle and audio selection did nothing.** The content script overwrote its bridge handshake token with Netflix's player session id after the first track refresh, so every later `setSubtitle` / `setAudio` command was rejected by the page bridge and timed out. The two ids are now stored separately (`bridgeSessionId` vs `playerSessionId`).

### Changed
- Renamed the extension to **Household Overlay Shield** and removed the inaccurate "Ad Blocker" claim from the manifest (the extension does not block ads).
- Restored `package.json` and the release script; releases are built reproducibly with Node built-ins only.
- Replaced an inaccurate CI check with a check that the code makes no network calls.
- Added `DISCLAIMER.md`, `PRIVACY.md`, `SECURITY.md` and a full README rewrite.

## 1.0.0
- Initial release.
