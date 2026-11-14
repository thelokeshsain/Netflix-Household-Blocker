# Release Process & Distribution Guide

**Project:** Netflix Custom Playback Controls Extension  
**Standard Baseline:** November 2026  
**Release Engineering Standard:** Semantic Versioning 2.0.0 & Keep a Changelog

---

## 1. Release Lifecycle & Pre-Release Quality Gates

Every public release must satisfy the following automated quality gates before distribution:

```
[ Code Modifications ]
         |
         v
[ 1. Syntax Validation: npm run check:syntax ]
         |
         v
[ 2. Regression Test Suite: npm test (36/36 PASS) ]
         |
         v
[ 3. Compliance Audit: Zero Prohibited Modal Code ]
         |
         v
[ 4. Manifest V3 Schema & Icon Integrity Check ]
         |
         v
[ 5. Release Packaging: npm run build:zip ]
         |
         v
[ 6. SHA-256 Checksum Verification ]
         |
         v
[ Tagged Public GitHub Release ]
```

---

## 2. Step-by-Step Release Procedure

### Step 1: Version Bumping
Ensure the version string is synchronized across:
- `manifest.json` (`"version": "X.Y.Z"`)
- `package.json` (`"version": "X.Y.Z"`)
- `CHANGELOG.md` (Add new section with release date)

### Step 2: Quality Gate Verification
Execute all automated verifications locally:
```bash
npm run check:syntax
npm test
```
Verify that all 36 regression and security tests pass with exit code `0`.

### Step 3: Package Release Bundle
Run the official release packaging script:
```bash
npm run build:zip
```
This produces:
- `release/netflix-custom-playback-controls-vX.Y.Z.zip`
- `release/netflix-custom-playback-controls-vX.Y.Z.zip.sha256`

### Step 4: Inspect Package Contents
Ensure the generated ZIP contains **only** production extension files:
```bash
powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::OpenRead('release/netflix-custom-playback-controls-vX.Y.Z.zip').Entries | Select-Object FullName, Length"
```
The ZIP must **exclude**:
- `tests/`
- `docs/`
- `.github/`
- `scripts/`
- `package.json`
- `.gitignore`
- `.editorconfig`

### Step 5: Git Tagging & Release Creation
```bash
git add manifest.json package.json CHANGELOG.md
git commit -m "chore(release): vX.Y.Z"
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin main --tags
```

### Step 6: GitHub Release Publication
1. Open the GitHub repository and navigate to **Releases** -> **Draft a new release**.
2. Select tag `vX.Y.Z`.
3. Set Title to `Netflix Custom Playback Controls vX.Y.Z`.
4. Copy the relevant release section from `CHANGELOG.md` into the description.
5. Attach `release/netflix-custom-playback-controls-vX.Y.Z.zip` and the `.sha256` checksum.
6. Publish the release.

---

## 3. Chrome Web Store Submission Guidelines

If submitting the extension to the Chrome Web Store:
1. Ensure the ZIP file contains the identical production bundle.
2. Provide a single-purpose justification: *"Custom on-screen playback controls and enhanced subtitle/audio track management for the Netflix web player."*
3. Complete the **User Data Privacy** declaration:
   - Data collection: None.
   - Remote code: None.
4. Upload high-resolution screenshots of the custom HUD in action.
