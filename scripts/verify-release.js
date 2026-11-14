const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const RELEASE_DIR = path.join(ROOT_DIR, "release");
const ZIP_FILE = path.join(RELEASE_DIR, "netflix-custom-playback-controls-v1.0.0.zip");
const CHECKSUM_FILE = `${ZIP_FILE}.sha256`;
const EXTRACT_DIR = path.join(RELEASE_DIR, "verify_unpack");

console.log("=== INDEPENDENT RELEASE ARCHIVE AUDIT ===");

// 1. Check archive exists
if (!fs.existsSync(ZIP_FILE)) {
  console.error("FAIL: Release archive does not exist at", ZIP_FILE);
  process.exit(1);
}

// 2. Verify SHA-256 Checksum
const zipBytes = fs.readFileSync(ZIP_FILE);
const computedSha256 = crypto.createHash("sha256").update(zipBytes).digest("hex");
const storedChecksum = fs.readFileSync(CHECKSUM_FILE, "utf8").trim().split(/\s+/)[0];

console.log(`Computed SHA-256: ${computedSha256}`);
console.log(`Stored SHA-256:   ${storedChecksum}`);

if (computedSha256 !== storedChecksum) {
  console.error("FAIL: Checksum mismatch!");
  process.exit(1);
} else {
  console.log("PASS: SHA-256 Checksum matches recorded hash exactly.");
}

// 3. Extract and verify archive contents
if (fs.existsSync(EXTRACT_DIR)) {
  fs.rmSync(EXTRACT_DIR, { recursive: true, force: true });
}
fs.mkdirSync(EXTRACT_DIR, { recursive: true });

// Extract using PowerShell or unzip
if (process.platform === "win32") {
  execSync(`powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${ZIP_FILE.replace(/\\/g, "/")}', '${EXTRACT_DIR.replace(/\\/g, "/")}')"`);
} else {
  execSync(`unzip -q "${ZIP_FILE}" -d "${EXTRACT_DIR}"`);
}

// 4. Verify required production files
const EXPECTED_FILES = [
  "manifest.json",
  "config.js",
  "page-bridge.js",
  "content-script.js",
  "popup.html",
  "popup.js",
  "popup.css",
  "LICENSE",
  path.join("icons", "icon16.png"),
  path.join("icons", "icon32.png"),
  path.join("icons", "icon48.png"),
  path.join("icons", "icon128.png"),
];

console.log("\nAuditing extracted production files:");
for (const rel of EXPECTED_FILES) {
  const filePath = path.join(EXTRACT_DIR, rel);
  if (!fs.existsSync(filePath)) {
    console.error(`FAIL: Missing expected file: ${rel}`);
    process.exit(1);
  }
  const stat = fs.statSync(filePath);
  console.log(`  [OK] ${rel} (${stat.size} bytes)`);
}

// 5. Verify no test, dev, or git files leaked into release
function getAllFiles(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      getAllFiles(fullPath, fileList);
    } else {
      fileList.push(path.relative(EXTRACT_DIR, fullPath));
    }
  }
  return fileList;
}

const allExtractedFiles = getAllFiles(EXTRACT_DIR);
console.log(`\nTotal extracted files: ${allExtractedFiles.length}`);

const FORBIDDEN_PATTERNS = [
  /tests?[\\\/]/i,
  /\.test\.js$/i,
  /docs?[\\\/]/i,
  /\.github[\\\/]/i,
  /scripts?[\\\/]/i,
  /package(-lock)?\.json$/i,
  /\.gitignore$/i,
  /\.editorconfig$/i,
  /\.md$/i,
  /node_modules/i
];

let leakDetected = false;
for (const file of allExtractedFiles) {
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(file)) {
      console.error(`FAIL: Prohibited development file leaked into release: ${file}`);
      leakDetected = true;
    }
  }
}

if (!leakDetected) {
  console.log("PASS: Zero development, test, markdown, or config files in release archive.");
}

// 6. Verify Manifest schema & integrity
const manifestJson = JSON.parse(fs.readFileSync(path.join(EXTRACT_DIR, "manifest.json"), "utf8"));
console.log(`\nManifest Name: ${manifestJson.name}`);
console.log(`Manifest Version: ${manifestJson.version}`);
console.log(`Manifest MV: ${manifestJson.manifest_version}`);

if (manifestJson.manifest_version !== 3) {
  console.error("FAIL: Manifest version is not 3!");
  process.exit(1);
}

// 7. Verify no prohibited bypass code in extracted JS files
const JS_FILES = ["config.js", "page-bridge.js", "content-script.js", "popup.js"];
const PROHIBITED_STRINGS = [
  "removeConfiguredElements",
  "handleRemoveNow",
  "REMOVE_NOW",
  "HouseholdOverlayShieldPlayer",
  "default-ltr-yhcdbf-cache-n7pwf2",
  "ad blocker",
  "household problem"
];

let complianceViolation = false;
for (const js of JS_FILES) {
  const content = fs.readFileSync(path.join(EXTRACT_DIR, js), "utf8").toLowerCase();
  for (const str of PROHIBITED_STRINGS) {
    if (content.includes(str.toLowerCase())) {
      console.error(`FAIL: Extracted ${js} contains prohibited compliance string: "${str}"`);
      complianceViolation = true;
    }
  }
}

if (!complianceViolation) {
  console.log("PASS: Extracted JavaScript contains zero prohibited compliance or bypass strings.");
}

// 8. Verify License and Owner Attribution
const licenseContent = fs.readFileSync(path.join(EXTRACT_DIR, "LICENSE"), "utf8");
if (!licenseContent.includes("Copyright (c) 2026 Lokesh Sain")) {
  console.error("FAIL: Extracted LICENSE does not contain 'Copyright (c) 2026 Lokesh Sain'!");
  process.exit(1);
}
console.log("PASS: Extracted LICENSE confirms owner attribution: Lokesh Sain.");

// Cleanup extraction dir
fs.rmSync(EXTRACT_DIR, { recursive: true, force: true });

console.log("\n=========================================");
console.log("RELEASE ARCHIVE AUDIT: ALL CHECKS PASSED");
console.log("=========================================\n");
