const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const RELEASE_DIR = path.join(ROOT_DIR, "release");
const STAGING_DIR = path.join(RELEASE_DIR, "staging");
const ZIP_FILE = path.join(RELEASE_DIR, "netflix-custom-playback-controls-v1.0.0.zip");

// Production files to bundle
const FILES_TO_INCLUDE = [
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

console.log("Packaging Netflix Custom Playback Controls Extension...");

// Ensure clean release directories
if (fs.existsSync(RELEASE_DIR)) {
  fs.rmSync(RELEASE_DIR, { recursive: true, force: true });
}
fs.mkdirSync(STAGING_DIR, { recursive: true });

// Copy production files to staging
for (const relPath of FILES_TO_INCLUDE) {
  const src = path.join(ROOT_DIR, relPath);
  const dest = path.join(STAGING_DIR, relPath);
  const destDir = path.dirname(dest);

  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  if (!fs.existsSync(src)) {
    console.error(`ERROR: Missing required file: ${relPath}`);
    process.exit(1);
  }

  fs.copyFileSync(src, dest);
}

// Compress staging directory into ZIP (cross-platform: PowerShell .NET on Windows, zip on POSIX)
try {
  if (process.platform === "win32") {
    const psCommand = `powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${STAGING_DIR.replace(/\\/g, "/")}', '${ZIP_FILE.replace(/\\/g, "/")}')"`;
    execSync(psCommand, { stdio: "inherit" });
  } else {
    execSync(`cd "${STAGING_DIR}" && zip -r "${ZIP_FILE}" .`, { stdio: "inherit" });
  }
} catch (err) {
  console.error("Failed to create ZIP archive:", err);
  process.exit(1);
}

// Remove staging directory
fs.rmSync(STAGING_DIR, { recursive: true, force: true });

// Compute SHA-256 checksum
const zipBuffer = fs.readFileSync(ZIP_FILE);
const sha256 = crypto.createHash("sha256").update(zipBuffer).digest("hex");
const stats = fs.statSync(ZIP_FILE);

// Write checksum file
const checksumFile = `${ZIP_FILE}.sha256`;
fs.writeFileSync(checksumFile, `${sha256}  ${path.basename(ZIP_FILE)}\n`);

console.log("\n=================================================");
console.log("RELEASE BUNDLE GENERATED SUCCESSFULLY");
console.log("=================================================");
console.log(`Package:  ${ZIP_FILE}`);
console.log(`Size:     ${(stats.size / 1024).toFixed(2)} KB (${stats.size} bytes)`);
console.log(`SHA-256:  ${sha256}`);
console.log(`Checksum: ${checksumFile}`);
console.log("=================================================\n");
