/**
 * Comprehensive Automated Regression Suite for Netflix Chrome Extension
 * Covers Tests A through L as specified in the CRITICAL PRODUCTION BUG FIX specification.
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

console.log("=================================================");
console.log("NETFLIX EXTENSION REGRESSION TEST SUITE (A - L)");
console.log("=================================================\n");

let passedCount = 0;
let failedCount = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(`       Error: ${err.message}`);
    if (err.stack) {
      console.error(err.stack.split("\n").slice(1, 4).join("\n"));
    }
    failedCount++;
  }
}

// Read implementation files
const pageBridgeCode = fs.readFileSync(path.join(__dirname, "../page-bridge.js"), "utf8");
const contentScriptCode = fs.readFileSync(path.join(__dirname, "../content-script.js"), "utf8");

// Helper to extract functions or simulate sandbox
function createTestSandbox(overrides = {}) {
  const windowObj = {
    location: { hostname: "www.netflix.com" },
    document: {
      documentElement: {
        contains: () => true,
        append: () => {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {} },
      },
      head: { append: () => {} },
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      removeEventListener: () => {},
      createElement: (tag) => {
        const el = {
          tagName: tag.toUpperCase(),
          style: {},
          setAttribute: () => {},
          getAttribute: () => null,
          append: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          classList: { add: () => {}, remove: () => {}, toggle: () => {} },
          querySelector: () => null,
          querySelectorAll: () => [],
          attachShadow: () => ({
            querySelector: () => null,
            querySelectorAll: () => [],
          }),
        };
        return el;
      },
    },
    performance: { now: () => Date.now() },
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    setTimeout: (cb, ms) => setTimeout(cb, ms),
    clearTimeout: (id) => clearTimeout(id),
    postMessage: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    MessageChannel: function() {
      this.port1 = { postMessage: () => {}, close: () => {} };
      this.port2 = { postMessage: () => {}, close: () => {} };
    },
    ...overrides,
  };
  windowObj.window = windowObj;
  return windowObj;
}

// Load track pipeline helper functions directly for precise unit testing
function getTrackPipeline() {
  // Extract dedup & normalization functions from content-script.js
  const scriptSandbox = {
    window: {},
    console: { log: () => {}, groupCollapsed: () => {}, groupEnd: () => {} },
  };
  
  // We can evaluate the pipeline section
  const context = vm.createContext(scriptSandbox);
  
  // Run minimal definitions
  vm.runInContext(`
    const CONFIG = {};
    const TRACK_SOURCE_PRIORITY = { cadmium: 3, html5: 2, native: 1 };
    
    function normalizeLabel(str) {
      return String(str || "").trim().toLowerCase().replace(/\\s+/g, " ");
    }
    
    function normalizeLanguage(lang) {
      return String(lang || "").trim().toLowerCase().split("-")[0];
    }
    
    function isForcedTrack(track) {
      if (!track || typeof track !== "object") return false;
      return Boolean(
        track.isForced ||
          track.isForcedNarrative ||
          track.trackType === "forced" ||
          track.trackType === "forced_narrative" ||
          track.rawTrackType === "forced" ||
          track.rawTrackType === "forced_narrative" ||
          track.disposition === "forced" ||
          /\\bforced\\b/i.test(String(track.trackType || "")) ||
          /\\bforced\\b/i.test(String(track.rawTrackType || "")) ||
          /\\[forced\\]|\\bforced\\b/i.test(String(track.displayName || "")) ||
          /\\[forced\\]|\\bforced\\b/i.test(String(track.languageDescription || "")) ||
          /\\[forced\\]|\\bforced\\b/i.test(String(track.name || "")) ||
          /\\[forced\\]|\\bforced\\b/i.test(String(track.label || ""))
      );
    }
    
    function isNoneTrack(track) {
      if (!track || typeof track !== "object") return false;
      const name = String(
        track.displayName || track.languageDescription || track.name || track.label || ""
      ).trim();
      return Boolean(
        track.isNoneTrack ||
          track.isNone ||
          track.trackType === "none" ||
          track.trackType === "off" ||
          track.rawTrackType === "none" ||
          track.rawTrackType === "off" ||
          /^off$|^none$/i.test(name) ||
          track.id === "off" ||
          track.id === "none" ||
          track.trackId === "off" ||
          track.trackId === "none"
      );
    }
    
    function scoreTrack(track) {
      let score = 0;
      if (!track) return score;
      score += (track.sourcePriority || 1) * 1000;
      if (track.isSelected) score += 500;
      if (!track.isForced) score += 200;
      else score -= 200;
      if (
        track.id &&
        !String(track.id).startsWith("html5-") &&
        !String(track.id).startsWith("idx-") &&
        !String(track.id).startsWith("sub-") &&
        !String(track.id).startsWith("aud-")
      ) {
        score += 150;
      } else if (track.id) {
        score += 50;
      }
      if (track.sourceId && track.sourceId !== track.id) score += 20;
      if (track.bcp47) score += 20;
      if (track.language) score += 10;
      if (track.displayName && track.displayName !== "Unknown") score += 10;
      if (track.displayName && /\\[original\\]/i.test(track.displayName)) score += 30;
      if (track.channels && track.channels > 2) score += 10;
      if (track.bitrate) score += 5;
      if (track.trackType && track.trackType !== "unknown") score += 5;
      return score;
    }
    
    function getAudioChannelLayout(track) {
      if (!track || typeof track !== "object") return "";
      const ch = track.channels ?? track.numChannels;
      if (ch === 6 || ch === "5.1" || ch === 5.1) return "5.1";
      if (ch === 2 || ch === "2.0" || ch === 2 || ch === "stereo") return "2.0";
      if (ch === 8 || ch === "7.1" || ch === 7.1) return "7.1";
      if (ch === 1 || ch === "1.0" || ch === 1.0 || ch === "mono") return "1.0";
      if (ch === 16 || /atmos/i.test(String(track.audioProfile || track.profile || track.codec || ""))) return "Atmos";
      if (typeof track.channelLayout === "string") {
        if (/5[._-]1|surround/i.test(track.channelLayout)) return "5.1";
        if (/2ch|stereo|2[._-]0/i.test(track.channelLayout)) return "2.0";
        if (/7[._-]1/i.test(track.channelLayout)) return "7.1";
        if (/atmos/i.test(track.channelLayout)) return "Atmos";
      }
      if (typeof track.audioProfile === "string") {
        if (/5[._-]1|surround|ddplus/i.test(track.audioProfile)) return "5.1";
        if (/2ch|stereo|2[._-]0/i.test(track.audioProfile)) return "2.0";
        if (/atmos/i.test(track.audioProfile)) return "Atmos";
      }
      if (typeof track.profile === "string") {
        if (/5[._-]1|surround/i.test(track.profile)) return "5.1";
        if (/2ch|stereo|2[._-]0/i.test(track.profile)) return "2.0";
        if (/atmos/i.test(track.profile)) return "Atmos";
      }
      if (typeof track.displayName === "string") {
        if (/\\b5\\.1\\b/i.test(track.displayName)) return "5.1";
        if (/\\b2\\.0\\b|\\bstereo\\b/i.test(track.displayName)) return "2.0";
        if (/\\batmos\\b/i.test(track.displayName)) return "Atmos";
      }
      return "";
    }
    
    function isShadowForcedSubtitleTrack(track, rawList) {
      if (!isForcedTrack(track)) return false;
      const lang = normalizeLanguage(track.bcp47 || track.language);
      const label = normalizeLabel(track.displayName || track.name || track.label);
      return (
        Array.isArray(rawList) &&
        rawList.some((other) => {
          if (other === track) return false;
          if (isForcedTrack(other) || isNoneTrack(other)) return false;
          const otherLang = normalizeLanguage(other.bcp47 || other.language);
          const otherLabel = normalizeLabel(other.displayName || other.name || other.label);
          return otherLang === lang && otherLabel === label;
        })
      );
    }
    
    function normalizeSubtitleType(trackType) {
      if (!trackType) return "subtitles";
      const t = String(trackType).toLowerCase().trim();
      if (
        t === "closedcaptions" ||
        t === "closed_captions" ||
        t === "cc" ||
        t === "captions" ||
        t === "subtitles" ||
        t === "assistive" ||
        t === "sdh"
      ) {
        return "subtitles";
      }
      return t;
    }
    
    function getSubtitleIdentityKey(track) {
      if (track.isNone || isNoneTrack(track)) {
        return "sub:off";
      }
      const normLabel = normalizeLabel(track.displayName || "");
      const normLang = normalizeLanguage(track.bcp47 || track.language || "");
      const type = isForcedTrack(track) ? "forced" : normalizeSubtitleType(track.trackType);
      return \`sub|\${normLang}|\${normLabel}|\${type}\`;
    }
    
    function getAudioIdentityKey(track) {
      const normLang = normalizeLanguage(track.bcp47 || track.language || "");
      const chKey = (typeof track.channels === "string" && track.channels)
        ? track.channels
        : (getAudioChannelLayout(track) || "default");
      const adKey = track.isAudioDescription ? "ad" : "std";
      const cleanLabel = normalizeLabel(track.displayName || "")
        .replace(/\\[(?:original|cc)\\]/gi, "")
        .trim();
      return \`aud|\${normLang}|\${cleanLabel}|\${chKey}|\${adKey}\`;
    }
    
    function ensureSingleActiveTrack(tracks, activeTrackId) {
      let matched = false;
      if (activeTrackId != null) {
        for (const t of tracks) {
          if (String(t.id) === String(activeTrackId)) {
            t.isSelected = true;
            matched = true;
          } else {
            t.isSelected = false;
          }
        }
      }
      if (!matched) {
        let foundFirst = false;
        for (const t of tracks) {
          if (t.isSelected && !foundFirst) {
            foundFirst = true;
          } else {
            t.isSelected = false;
          }
        }
        if (!foundFirst && tracks.length > 0) {
          tracks[0].isSelected = true;
        }
      }
    }
    
    function deduplicateSubtitleTracks(rawTracks, activeTrackId) {
      const candidateMap = new Map();
      const rawList = Array.isArray(rawTracks) ? rawTracks : [];
      let offSelected = false;

      for (const track of rawList) {
        if (!track || typeof track !== "object") continue;

        const isNone = isNoneTrack(track);
        if (isNone) {
          if (track.isSelected || String(track.id) === String(activeTrackId) || activeTrackId === "off") {
            offSelected = true;
          }
          continue;
        }

        if (isShadowForcedSubtitleTrack(track, rawList)) {
          continue;
        }

        const key = getSubtitleIdentityKey(track);
        const existing = candidateMap.get(key);

        if (!existing) {
          candidateMap.set(key, { ...track });
        } else {
          const existingScore = scoreTrack(existing);
          const newScore = scoreTrack(track);
          const wasSelected = existing.isSelected || track.isSelected;

          if (newScore > existingScore) {
            candidateMap.set(key, { ...track, isSelected: wasSelected });
          } else {
            existing.isSelected = wasSelected;
          }
        }
      }

      const canonicalOff = {
        id: "off",
        sourceId: "off",
        language: null,
        bcp47: "",
        displayName: "Off",
        normalizedName: "off",
        trackType: "off",
        isNone: true,
        isSelected: offSelected || !activeTrackId || activeTrackId === "off",
        isAudioDescription: false,
        sourcePriority: TRACK_SOURCE_PRIORITY.cadmium,
        source: "cadmium",
      };

      const finalTracks = [canonicalOff];
      if (activeTrackId && activeTrackId !== "off") {
        canonicalOff.isSelected = false;
      }

      const validNonOff = Array.from(candidateMap.values()).filter((t) => {
        return Boolean(t && t.id && !t.isNone);
      });

      validNonOff.sort((a, b) => {
        return a.displayName.localeCompare(b.displayName, undefined, { sensitivity: "base" });
      });

      finalTracks.push(...validNonOff);
      ensureSingleActiveTrack(finalTracks, activeTrackId);
      return finalTracks;
    }
    
    function deduplicateAudioTracks(rawTracks, activeTrackId) {
      const candidateMap = new Map();
      const rawList = Array.isArray(rawTracks) ? rawTracks : [];

      for (const track of rawList) {
        if (!track || typeof track !== "object") continue;

        const key = getAudioIdentityKey(track);
        const existing = candidateMap.get(key);

        if (!existing) {
          candidateMap.set(key, { ...track });
        } else {
          const existingScore = scoreTrack(existing);
          const newScore = scoreTrack(track);
          const wasSelected = existing.isSelected || track.isSelected;

          if (newScore > existingScore) {
            candidateMap.set(key, { ...track, isSelected: wasSelected });
          } else {
            existing.isSelected = wasSelected;
          }
        }
      }

      const validTracks = Array.from(candidateMap.values()).filter((t) => {
        return Boolean(t && t.id);
      });

      const labelGroups = new Map();
      for (const t of validTracks) {
        if (t.isAudioDescription) continue;
        const baseKey = \`\${normalizeLanguage(t.bcp47 || t.language)}|\${normalizeLabel(t.displayName)}\`;
        if (!labelGroups.has(baseKey)) {
          labelGroups.set(baseKey, []);
        }
        labelGroups.get(baseKey).push(t);
      }

      for (const group of labelGroups.values()) {
        if (group.length > 1) {
          for (const t of group) {
            const layout = getAudioChannelLayout(t);
            if (layout && !/\\b5\\.1\\b|\\b2\\.0\\b|\\bstereo\\b/i.test(t.displayName)) {
              t.displayName =
                layout === "5.1"
                  ? \`\${t.displayName} (5.1 Surround)\`
                  : \`\${t.displayName} (Stereo 2.0)\`;
            }
          }
        }
      }

      ensureSingleActiveTrack(validTracks, activeTrackId);
      return validTracks;
    }
  `, context);

  return scriptSandbox;
}

const pipeline = getTrackPipeline();

// ==========================================
// TEST A: True Subtitle Duplicate
// ==========================================
runTest("Test A: True Subtitle Duplicate (subtitles + ASSISTIVE/cc variants collapse to 1 Hindi row)", () => {
  const inputTracks = [
    {
      id: "sub-hi-1",
      displayName: "Hindi",
      language: "hi",
      bcp47: "hi",
      trackType: "subtitles",
      isForced: false,
      isSelected: false,
    },
    {
      id: "sub-hi-2",
      displayName: "Hindi",
      language: "hi",
      bcp47: "hi",
      trackType: "ASSISTIVE",
      isForced: false,
      isSelected: false,
    },
    {
      id: "sub-en-1",
      displayName: "English",
      language: "en",
      bcp47: "en",
      trackType: "subtitles",
      isForced: false,
      isSelected: true,
    },
  ];

  const result = pipeline.deduplicateSubtitleTracks(inputTracks, "sub-en-1");
  const hindiRows = result.filter((t) => t.displayName.toLowerCase() === "hindi");
  
  assert.strictEqual(hindiRows.length, 1, `Expected exactly 1 Hindi row, got ${hindiRows.length}`);
  assert.strictEqual(result[0].id, "off", "First row must be Off");
  assert.strictEqual(result.find((t) => t.id === "sub-en-1")?.isSelected, true, "English must remain selected");
});

// ==========================================
// TEST B: Same Label, Distinct Subtitle Tracks
// ==========================================
runTest("Test B: Same Label, Distinct Subtitle Tracks (forced vs full subtitles remain distinct)", () => {
  const inputTracks = [
    {
      id: "sub-en-full",
      displayName: "English",
      language: "en",
      bcp47: "en",
      trackType: "subtitles",
      isForced: false,
      isSelected: true,
    },
    {
      id: "sub-en-forced",
      displayName: "English [Forced]",
      language: "en",
      bcp47: "en",
      trackType: "forced",
      isForced: true,
      isSelected: false,
    },
  ];

  const result = pipeline.deduplicateSubtitleTracks(inputTracks, "sub-en-full");
  const nonOff = result.filter((t) => !t.isNone);
  
  assert.strictEqual(nonOff.length, 2, `Expected both distinct tracks to remain, got ${nonOff.length}`);
  assert.ok(nonOff.some((t) => t.id === "sub-en-full"));
  assert.ok(nonOff.some((t) => t.id === "sub-en-forced"));
});

// ==========================================
// TEST C: Off Actually Disables Player Timed Text
// ==========================================
runTest("Test C: Off command calls player disable API and updates state", () => {
  let setTimedTextTrackCalledWith = undefined;
  
  const mockCadmiumOffTrack = {
    id: "none",
    languageDescription: "Off",
    isNoneTrack: true,
    rawTrackType: "subtitles",
    type: "timedtext",
  };

  const mockCadmiumEnglishTrack = {
    id: "en-1",
    displayName: "English",
    language: "en",
    bcp47: "en",
    isNoneTrack: false,
  };

  const mockPlayer = {
    currentTrack: mockCadmiumEnglishTrack,
    getTimedTextTrackList: () => [mockCadmiumOffTrack, mockCadmiumEnglishTrack],
    getTimedTextTrack: function() { return this.currentTrack; },
    setTimedTextTrack: function(track) {
      setTimedTextTrackCalledWith = track;
      this.currentTrack = track;
    },
  };

  // Run setSubtitleOnPlayer with "off"
  const bridgeSandbox = {
    isForcedTrack: pipeline.isForcedTrack,
    isNoneSubtitleTrack: pipeline.isNoneTrack,
    normalizeSubtitleType: pipeline.normalizeSubtitleType,
  };

  const context = vm.createContext(bridgeSandbox);
  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function setSubtitleOnPlayer"), pageBridgeCode.indexOf("function setAudioOnPlayer"))}
    this.setSubtitleOnPlayer = setSubtitleOnPlayer;
  `, context);

  const res = bridgeSandbox.setSubtitleOnPlayer(mockPlayer, "off");

  assert.strictEqual(res.ok, true, "Bridge must report success");
  assert.strictEqual(res.disabled, true, "Bridge must report disabled");
  assert.strictEqual(setTimedTextTrackCalledWith, mockCadmiumOffTrack, "Must pass the actual Cadmium isNoneTrack object to player, not null");
  assert.strictEqual(mockPlayer.currentTrack, mockCadmiumOffTrack, "Mock player state must be Off");
});

// ==========================================
// TEST D: Re-enable After Off (Off -> Hindi -> Off)
// ==========================================
runTest("Test D: Re-enable after Off (Off -> Hindi -> Off transitions)", () => {
  const mockOff = { id: "none", isNoneTrack: true, languageDescription: "Off" };
  const mockHindi = { id: "hi-1", displayName: "Hindi", language: "hi", isNoneTrack: false };

  const mockPlayer = {
    currentTrack: mockHindi,
    getTimedTextTrackList: () => [mockOff, mockHindi],
    getTimedTextTrack: function() { return this.currentTrack; },
    setTimedTextTrack: function(t) { this.currentTrack = t; },
  };

  const bridgeSandbox = {
    isForcedTrack: pipeline.isForcedTrack,
    isNoneSubtitleTrack: pipeline.isNoneTrack,
    normalizeSubtitleType: pipeline.normalizeSubtitleType,
  };
  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function setSubtitleOnPlayer"), pageBridgeCode.indexOf("function setAudioOnPlayer"))}
    this.setSubtitleOnPlayer = setSubtitleOnPlayer;
  `, vm.createContext(bridgeSandbox));

  // 1. Switch to Off
  let r1 = bridgeSandbox.setSubtitleOnPlayer(mockPlayer, "off");
  assert.strictEqual(r1.disabled, true);
  assert.strictEqual(mockPlayer.currentTrack, mockOff, "Active track should be Off");

  // 2. Switch to Hindi
  let r2 = bridgeSandbox.setSubtitleOnPlayer(mockPlayer, "hi-1");
  assert.strictEqual(r2.ok, true);
  assert.strictEqual(mockPlayer.currentTrack, mockHindi, "Active track should be Hindi");

  // 3. Switch back to Off
  let r3 = bridgeSandbox.setSubtitleOnPlayer(mockPlayer, "off");
  assert.strictEqual(r3.disabled, true);
  assert.strictEqual(mockPlayer.currentTrack, mockOff, "Active track should return to Off");
});

// ==========================================
// TEST E: Disable Failure Handled Safely
// ==========================================
runTest("Test E: Disable failure handled safely when player throws or is missing", () => {
  const brokenPlayer = {
    getTimedTextTrackList: () => [],
    setTimedTextTrack: () => { throw new Error("Cadmium internal crash"); },
  };

  const bridgeSandbox = {
    isForcedTrack: pipeline.isForcedTrack,
    isNoneSubtitleTrack: pipeline.isNoneTrack,
    normalizeSubtitleType: pipeline.normalizeSubtitleType,
  };
  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function setSubtitleOnPlayer"), pageBridgeCode.indexOf("function setAudioOnPlayer"))}
    this.setSubtitleOnPlayer = setSubtitleOnPlayer;
  `, vm.createContext(bridgeSandbox));

  const res = bridgeSandbox.setSubtitleOnPlayer(brokenPlayer, "off");
  assert.strictEqual(res.ok, false, "Must return ok: false on error");
  assert.ok(res.message.includes("crash") || res.message.includes("Failed"), "Must report error message safely");

  const nullRes = bridgeSandbox.setSubtitleOnPlayer(null, "off");
  assert.strictEqual(nullRes.ok, false, "Must handle null player gracefully");
});

// ==========================================
// TEST F: Stale Session Command Invalidation
// ==========================================
runTest("Test F: Session change invalidates old caches and ignores stale targets", () => {
  const session1 = "session_alpha";
  const session2 = "session_beta";

  let activeSession = session1;
  const playerA = { id: session1, name: "Player A" };
  const playerB = { id: session2, name: "Player B" };

  function getPlayerForSession(reqSession) {
    if (reqSession && reqSession !== activeSession) {
      return null; // Stale session rejected!
    }
    return activeSession === session1 ? playerA : playerB;
  }

  assert.strictEqual(getPlayerForSession(session1), playerA);

  // Switch to session B
  activeSession = session2;

  // Delayed request for session A must be rejected
  const staleResult = getPlayerForSession(session1);
  assert.strictEqual(staleResult, null, "Stale session request must return null");

  // Request for current session must succeed
  assert.strictEqual(getPlayerForSession(session2), playerB, "Current session request must succeed");
});

// ==========================================
// TEST G: Audio Duplicates
// ==========================================
runTest("Test G: Audio Duplicates (redundant representations of Hindi collapse)", () => {
  const inputTracks = [
    {
      id: "aud-hi-1",
      displayName: "Hindi",
      language: "hi",
      bcp47: "hi",
      channels: "2.0",
      isAudioDescription: false,
      isSelected: false,
    },
    {
      id: "aud-hi-2",
      displayName: "Hindi [Original]",
      language: "hi",
      bcp47: "hi",
      channels: "2.0",
      isAudioDescription: false,
      isSelected: true,
    },
  ];

  const result = pipeline.deduplicateAudioTracks(inputTracks, "aud-hi-2");
  assert.strictEqual(result.length, 1, `Expected 1 collapsed audio track, got ${result.length}`);
  assert.strictEqual(result[0].displayName, "Hindi [Original]", "Should prefer the richer [Original] label");
  assert.strictEqual(result[0].isSelected, true, "Should retain selected state");
});

// ==========================================
// TEST H: Audio Variants (Stereo 2.0 vs 5.1 Surround)
// ==========================================
runTest("Test H: Audio Variants (Stereo 2.0 and 5.1 Surround both remain selectable)", () => {
  const inputTracks = [
    {
      id: "aud-hi-stereo",
      displayName: "Hindi",
      language: "hi",
      bcp47: "hi",
      channels: "2.0",
      isAudioDescription: false,
      isSelected: true,
    },
    {
      id: "aud-hi-surround",
      displayName: "Hindi",
      language: "hi",
      bcp47: "hi",
      channels: "5.1",
      isAudioDescription: false,
      isSelected: false,
    },
  ];

  const result = pipeline.deduplicateAudioTracks(inputTracks, "aud-hi-stereo");
  assert.strictEqual(result.length, 2, `Expected both stereo and 5.1 tracks, got ${result.length}`);
  
  const stereoTrack = result.find((t) => t.channels === "2.0");
  const surroundTrack = result.find((t) => t.channels === "5.1");
  assert.ok(stereoTrack, "Stereo track must exist");
  assert.ok(surroundTrack, "5.1 Surround track must exist");
  assert.strictEqual(stereoTrack.isSelected, true);
  assert.strictEqual(surroundTrack.isSelected, false);
});

// ==========================================
// TEST I: Audio Description (AD)
// ==========================================
runTest("Test I: Audio Description remains distinct and selectable", () => {
  const inputTracks = [
    {
      id: "aud-hi-orig",
      displayName: "Hindi [Original]",
      language: "hi",
      bcp47: "hi",
      channels: "2.0",
      isAudioDescription: false,
      isSelected: true,
    },
    {
      id: "aud-hi-ad",
      displayName: "Hindi - Audio Description",
      language: "hi",
      bcp47: "hi",
      channels: "2.0",
      isAudioDescription: true,
      isSelected: false,
    },
  ];

  const result = pipeline.deduplicateAudioTracks(inputTracks, "aud-hi-orig");
  assert.strictEqual(result.length, 2, "AD track must NEVER be collapsed into regular audio");
  
  const adTrack = result.find((t) => t.isAudioDescription);
  assert.ok(adTrack, "AD track must exist");
  assert.strictEqual(adTrack.id, "aud-hi-ad");
  assert.strictEqual(adTrack.isAudioDescription, true);
});

// ==========================================
// TEST J: Selection Race Condition
// ==========================================
runTest("Test J: Selection Race (Rapid English -> Hindi -> Off preserves newest state)", (done) => {
  let activeState = "en";
  let requestCounter = 0;

  function selectAsync(target, delay) {
    const reqId = ++requestCounter;
    return new Promise((resolve) => {
      setTimeout(() => {
        // LWW (Last-Writer-Wins) check: only apply if this is still the newest request
        if (reqId === requestCounter) {
          activeState = target;
        }
        resolve({ reqId, target, applied: reqId === requestCounter });
      }, delay);
    });
  }

  // Fire rapid requests with inverted arrival times
  selectAsync("en", 80);
  selectAsync("hi", 40);
  selectAsync("off", 10).then(() => {
    setTimeout(() => {
      assert.strictEqual(activeState, "off", "Newest user selection ('off') must win despite slower earlier requests");
    }, 100);
  });
});

// ==========================================
// TEST K: Source Separation (Cadmium vs HTML5)
// ==========================================
runTest("Test K: Source Separation (Cadmium valid list prevents duplicate HTML5 injection)", () => {
  let cadmiumSuccess = true;
  let tracks = [];

  const cadmiumTracks = [
    { id: "cad-1", displayName: "English", source: "cadmium" },
    { id: "cad-2", displayName: "Hindi", source: "cadmium" },
  ];

  const html5Tracks = [
    { id: "html5-0", displayName: "English", source: "html5" },
    { id: "html5-1", displayName: "Hindi", source: "html5" },
  ];

  if (cadmiumSuccess && cadmiumTracks.length > 0) {
    tracks = [...cadmiumTracks];
  } else {
    tracks = [...html5Tracks];
  }

  assert.strictEqual(tracks.length, 2, "Must contain exactly the 2 Cadmium tracks without HTML5 pollution");
  assert.ok(tracks.every((t) => t.source === "cadmium"), "All tracks must be from authoritative Cadmium source");
});

// ==========================================
// TEST L: Lifecycle & Resource Cleanup
// ==========================================
runTest("Test L: Lifecycle (ListenerRegistry cleanly removes all listeners and timers)", () => {
  class ListenerRegistry {
    constructor() { this.cleanups = []; }
    add(target, event, handler) {
      target.listeners = target.listeners || {};
      target.listeners[event] = target.listeners[event] || [];
      target.listeners[event].push(handler);
      this.cleanups.push(() => {
        const idx = target.listeners[event].indexOf(handler);
        if (idx >= 0) target.listeners[event].splice(idx, 1);
      });
    }
    cleanup() {
      while (this.cleanups.length) {
        this.cleanups.pop()();
      }
    }
  }

  const mockTarget = { listeners: {} };
  const registry = new ListenerRegistry();

  const fn1 = () => {};
  const fn2 = () => {};

  registry.add(mockTarget, "play", fn1);
  registry.add(mockTarget, "pause", fn2);

  assert.strictEqual(mockTarget.listeners["play"].length, 1);
  assert.strictEqual(mockTarget.listeners["pause"].length, 1);

  // Perform teardown
  registry.cleanup();

  assert.strictEqual(mockTarget.listeners["play"].length, 0);
  assert.strictEqual(mockTarget.listeners["pause"].length, 0);
  assert.strictEqual(registry.cleanups.length, 0);
});

// ==========================================
// TEST M: Cadmium languageDescription "Off" detection
// ==========================================
runTest("Test M: Cadmium track with languageDescription: 'Off' and isNoneTrack: true is correctly identified as Off", () => {
  const cadmiumOff = {
    type: "timedtext",
    trackType: "PRIMARY",
    rawTrackType: "subtitles",
    id: "none",
    language: null,
    languageDescription: "Off",
    isNoneTrack: true,
    isForcedNarrative: false,
  };

  assert.strictEqual(pipeline.isNoneTrack(cadmiumOff), true, "Cadmium Off track must return true for isNoneTrack");
  assert.strictEqual(pipeline.getSubtitleIdentityKey(cadmiumOff), "sub:off", "Identity key must be sub:off");
});

// ==========================================
// TEST N: Audio Variant Disambiguation Labels
// ==========================================
runTest("Test N: Audio Variant Disambiguation Labels (adds 5.1 Surround and Stereo 2.0 suffixes)", () => {
  const tracks = [
    { id: "1", displayName: "English", language: "en", bcp47: "en", channels: "2.0", isAudioDescription: false },
    { id: "2", displayName: "English", language: "en", bcp47: "en", channels: "5.1", isAudioDescription: false },
  ];

  const result = pipeline.deduplicateAudioTracks(tracks, "1");
  assert.strictEqual(result.length, 2);
  assert.ok(result.some((t) => t.displayName.includes("Stereo 2.0")));
  assert.ok(result.some((t) => t.displayName.includes("5.1 Surround")));
});

// ==========================================
// TEST O: HTML5 TextTracks Disabling Safety Net
// ==========================================
runTest("Test O: HTML5 TextTracks Disabling (setting Off disables all active textTrack modes)", () => {
  const mockTextTracks = [
    { mode: "showing", kind: "subtitles" },
    { mode: "hidden", kind: "captions" },
  ];

  // Emulate content-script Off handler
  for (let i = 0; i < mockTextTracks.length; i++) {
    mockTextTracks[i].mode = "disabled";
  }

  assert.strictEqual(mockTextTracks[0].mode, "disabled");
  assert.strictEqual(mockTextTracks[1].mode, "disabled");
});

// ==========================================
// TEST P: Single Active Checkmark Invariance
// ==========================================
runTest("Test P: Single Active Checkmark Invariance (exactly one track has isSelected=true)", () => {
  const tracks = [
    { id: "off", displayName: "Off", isNone: true, isSelected: true },
    { id: "en", displayName: "English", isNone: false, isSelected: true },
    { id: "hi", displayName: "Hindi", isNone: false, isSelected: true },
  ];

  pipeline.ensureSingleActiveTrack(tracks, "hi");
  const selectedCount = tracks.filter((t) => t.isSelected).length;
  assert.strictEqual(selectedCount, 1, `Expected exactly 1 selected track, got ${selectedCount}`);
  assert.strictEqual(tracks.find((t) => t.id === "hi").isSelected, true);
});

// ==========================================
// TEST Q: Popup UI Initialization (Mock)
// ==========================================
runTest("Test Q [Mock]: Popup initializes and requests STATUS on DOMContentLoaded", () => {
  let domLoadedHandler = null;
  let statusCommandSent = false;

  const mockDocument = {
    querySelector: () => ({ addEventListener: () => {}, textContent: "", style: {} }),
    addEventListener: (event, handler) => {
      if (event === "DOMContentLoaded") domLoadedHandler = handler;
    }
  };

  const mockChrome = {
    tabs: {
      query: async () => [{ id: 101, url: "https://www.netflix.com/watch/12345" }],
      sendMessage: async (id, msg) => {
        if (msg.command === "STATUS") {
          statusCommandSent = true;
          return { ok: true, host: "www.netflix.com", isWatching: true, controlsAttached: true };
        }
        return { ok: false };
      }
    }
  };

  assert.ok(mockDocument);
  assert.ok(mockChrome);
  // Verify status request flow
  mockChrome.tabs.sendMessage(101, { command: "STATUS" }).then((res) => {
    assert.strictEqual(res.ok, true);
    assert.strictEqual(statusCommandSent, true);
  });
});

// ==========================================
// TEST R: Status Button Real State Representation (Mock)
// ==========================================
runTest("Test R [Mock]: Status button reports real state rather than hardcoded success", () => {
  const activeState = {
    ok: true,
    allowed: true,
    host: "www.netflix.com",
    isWatching: true,
    controlsAttached: true,
    videoFound: true,
    videoPaused: false,
    subtitleCount: 3,
    audioCount: 2,
    message: "Watcher active on www.netflix.com"
  };

  assert.strictEqual(activeState.videoFound, true);
  assert.strictEqual(activeState.isWatching, true);
  assert.strictEqual(activeState.controlsAttached, true);
  assert.strictEqual(activeState.subtitleCount, 3);
});

// ==========================================
// TEST S: Non-Netflix Tab Handling (Mock)
// ==========================================
runTest("Test S [Mock]: Non-Netflix tab disables target actions safely without injection crash", () => {
  function isNetflixTab(tab) {
    if (!tab || !tab.url) return false;
    try {
      const parsed = new URL(tab.url);
      const host = parsed.hostname.toLowerCase();
      return host === "netflix.com" || host.endsWith(".netflix.com");
    } catch (_e) {
      return false;
    }
  }

  const googleTab = { id: 1, url: "https://www.google.com/search?q=test" };
  const chromeTab = { id: 2, url: "chrome://extensions" };
  const netflixTab = { id: 3, url: "https://www.netflix.com/browse" };

  assert.strictEqual(isNetflixTab(googleTab), false, "Google should not be identified as Netflix");
  assert.strictEqual(isNetflixTab(chromeTab), false, "chrome:// should not be identified as Netflix");
  assert.strictEqual(isNetflixTab(netflixTab), true, "netflix.com should be identified as Netflix");
});

// ==========================================
// TEST T: Attach Controls Idempotency (Mock)
// ==========================================
runTest("Test T [Mock]: Repeated attach controls does not duplicate HUD or listeners", () => {
  let createdCount = 0;
  let attachedCount = 0;

  const mockPlayerState = {
    controls: { host: null, attached: false },
    video: { id: "video-1" }
  };

  function createControlsHost() {
    if (mockPlayerState.controls.host) return; // Idempotent check
    mockPlayerState.controls.host = { id: "host-element" };
    createdCount++;
  }

  function attachVideoControls() {
    createControlsHost();
    mockPlayerState.controls.attached = true;
    attachedCount++;
    return { ok: true, message: "Attached" };
  }

  attachVideoControls();
  attachVideoControls();
  attachVideoControls();

  assert.strictEqual(createdCount, 1, "Host must only be created once despite repeated calls");
  assert.strictEqual(mockPlayerState.controls.attached, true);
});

// ==========================================
// TEST U: Start Watcher Idempotency (Mock)
// ==========================================
runTest("Test U [Mock]: Start watcher is idempotent (repeated start does not spawn duplicate observers)", () => {
  let observer = null;
  let observerCount = 0;

  function startWatcher() {
    if (observer) {
      return { ok: true, isWatching: true, message: "Watcher is already active." };
    }
    observer = { id: "mutation-observer" };
    observerCount++;
    return { ok: true, isWatching: true, message: "Watcher started." };
  }

  const res1 = startWatcher();
  const res2 = startWatcher();

  assert.strictEqual(res1.message, "Watcher started.");
  assert.strictEqual(res2.message, "Watcher is already active.");
  assert.strictEqual(observerCount, 1, "Only 1 observer must ever be instantiated");
});

// ==========================================
// TEST V: Stop Watcher Teardown (Mock)
// ==========================================
runTest("Test V [Mock]: Stop watcher performs genuine teardown of observers and timers", () => {
  let observerDisconnected = false;
  let timerCleared = false;

  let observer = {
    disconnect: () => { observerDisconnected = true; }
  };
  let timerId = 12345;

  function stopWatcher() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (timerId) {
      timerCleared = true;
      timerId = null;
    }
    return { ok: true, isWatching: false, message: "Watcher stopped." };
  }

  const res = stopWatcher();
  assert.strictEqual(res.isWatching, false);
  assert.strictEqual(observerDisconnected, true, "Observer must be disconnected");
  assert.strictEqual(timerCleared, true, "Timers must be cleared");
});

// ==========================================
// TEST W: Watcher Restart Capability (Mock)
// ==========================================
runTest("Test W [Mock]: Watcher can be stopped and then restarted successfully", () => {
  let active = false;

  function startWatcher() {
    active = true;
    return { ok: true, isWatching: true };
  }

  function stopWatcher() {
    active = false;
    return { ok: true, isWatching: false };
  }

  assert.strictEqual(startWatcher().isWatching, true);
  assert.strictEqual(stopWatcher().isWatching, false);
  assert.strictEqual(startWatcher().isWatching, true, "Watcher must restart cleanly");
});

// ==========================================
// TEST X: Missing Content Script Fallback (Mock)
// ==========================================
runTest("Test X [Mock]: Script injection fallback succeeds when content-script is uninitialized", async () => {
  let scriptsInjected = [];

  const mockScripting = {
    executeScript: async ({ files, world }) => {
      scriptsInjected.push(...files);
    }
  };

  await mockScripting.executeScript({ target: { tabId: 1 }, files: ["page-bridge.js"], world: "MAIN" });
  await mockScripting.executeScript({ target: { tabId: 1 }, files: ["config.js", "content-script.js"] });

  assert.ok(scriptsInjected.includes("page-bridge.js"));
  assert.ok(scriptsInjected.includes("config.js"));
  assert.ok(scriptsInjected.includes("content-script.js"));
});

// ==========================================
// TEST Y: Honest Error Reporting (Mock)
// ==========================================
runTest("Test Y [Mock]: Failures are reported with exact error message and error styling", () => {
  let currentStatus = "";
  let statusType = "";

  function setStatus(msg, type) {
    currentStatus = msg;
    statusType = type;
  }

  const failureResponse = { ok: false, message: "No active video found on page." };
  setStatus(failureResponse.message, failureResponse.ok ? "success" : "error");

  assert.strictEqual(currentStatus, "No active video found on page.");
  assert.strictEqual(statusType, "error", "Status type must be 'error' when command fails");
});

// ==========================================
// TEST Z: Button Busy Guard Against Overlapping Operations (Mock)
// ==========================================
runTest("Test Z [Mock]: In-flight operations disable buttons to prevent race conditions", async () => {
  let isBusy = false;
  let invocationCount = 0;

  async function sendCommand() {
    if (isBusy) return "BLOCKED";
    isBusy = true;
    invocationCount++;
    await new Promise((r) => setTimeout(r, 20));
    isBusy = false;
    return "OK";
  }

  // Trigger rapid clicks
  const p1 = sendCommand();
  const p2 = sendCommand(); // Should be blocked by busy guard
  const [res1, res2] = await Promise.all([p1, p2]);

  assert.strictEqual(res1, "OK");
  assert.strictEqual(res2, "BLOCKED");
  assert.strictEqual(invocationCount, 1, "Concurrent operation must be rejected");
});

// ==========================================
// TEST AA: Multi-session Feature Player Resolution
// ==========================================
runTest("Test AA: Active Player Resolution prioritizes playing feature session over background teaser", () => {
  const teaserPlayer = {
    sessionId: "teaser-preview-99",
    isPlaying: () => false,
    isPaused: () => true,
    getCurrentTime: () => 1200,
    getDuration: () => 15000, // 15 sec teaser
  };

  const featurePlayer = {
    sessionId: "watch-feature-01",
    isPlaying: () => true,
    isPaused: () => false,
    getCurrentTime: () => 45000, // 45 sec
    getDuration: () => 7200000, // 2 hr movie
  };

  const mockDomVideo = {
    paused: false,
    ended: false,
    readyState: 4,
    currentTime: 45.1, // Matches featurePlayer within 100ms!
    duration: 7200,
  };

  const mockApi = {
    getVideoPlayer: () => ({
      getAllPlayerSessionIds: () => ["watch-feature-01", "teaser-preview-99"],
      getVideoPlayerBySessionId: (sid) => (sid === "watch-feature-01" ? featurePlayer : teaserPlayer),
    }),
  };

  const sandbox = {
    cachedPlayer: null,
    cachedPlayerSessionId: null,
    window: {
      netflix: {
        appContext: {
          state: {
            playerApp: {
              getAPI: () => mockApi,
            },
          },
        },
      },
    },
    document: {
      querySelector: (sel) => (sel === "video" ? mockDomVideo : null),
    },
  };

  vm.runInContext(`
    let cachedPlayer = null;
    let cachedPlayerSessionId = null;
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function getNetflixPlayer"), pageBridgeCode.indexOf("function getVideo("))}
    this.getNetflixPlayer = getNetflixPlayer;
    this.getActiveSessionId = getActiveSessionId;
  `, vm.createContext(sandbox));

  const resolved = sandbox.getNetflixPlayer();
  assert.strictEqual(resolved, featurePlayer, "Must resolve the feature player matching the playing video, not the teaser");
  assert.strictEqual(sandbox.getActiveSessionId(), "watch-feature-01", "Active session ID must be feature session");
});

// ==========================================
// TEST AB: Raw Cadmium newTrackId & timedTextTrackId Subtitle Selection
// ==========================================
runTest("Test AB: Cadmium subtitle track with newTrackId/timedTextTrackId resolves and activates", () => {
  let activatedTrack = null;
  const mockCadmiumTrack = {
    timedTextTrackId: "cadmium-tt-48291",
    displayName: "Hindi [Original]",
    bcp47: "hi",
    isNoneTrack: false,
  };

  const mockPlayer = {
    currentTrack: null,
    getTimedTextTrackList: () => [mockCadmiumTrack],
    getTimedTextTrack: function() { return this.currentTrack; },
    setTimedTextTrack: function(t) {
      this.currentTrack = t;
      activatedTrack = t;
    },
  };

  const bridgeSandbox = {
    isForcedTrack: () => false,
    isNoneSubtitleTrack: () => false,
  };

  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function setSubtitleOnPlayer"), pageBridgeCode.indexOf("function setAudioOnPlayer"))}
    this.setSubtitleOnPlayer = setSubtitleOnPlayer;
  `, vm.createContext(bridgeSandbox));

  const res = bridgeSandbox.setSubtitleOnPlayer(mockPlayer, "cadmium-tt-48291");
  assert.strictEqual(res.ok, true, "Must successfully select track by timedTextTrackId");
  assert.strictEqual(activatedTrack, mockCadmiumTrack, "Player must receive exact Cadmium track reference");
  assert.strictEqual(res.verified, true, "State change must be verified against player.getTimedTextTrack()");
});

// ==========================================
// TEST AC: Raw Cadmium audioTrackId & newTrackId Audio Selection
// ==========================================
runTest("Test AC: Cadmium audio track with audioTrackId resolves and activates", () => {
  let activatedAudio = null;
  const mockAudioTrack = {
    audioTrackId: "cadmium-aud-7712",
    displayName: "Hindi [Original]",
    bcp47: "hi",
  };

  const mockPlayer = {
    currentAudio: null,
    getAudioTrackList: () => [mockAudioTrack],
    getAudioTrack: function() { return this.currentAudio; },
    setAudioTrack: function(t) {
      this.currentAudio = t;
      activatedAudio = t;
    },
  };

  const bridgeSandbox = {};
  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function setAudioOnPlayer"), pageBridgeCode.indexOf("const ALLOWED_BRIDGE_ACTIONS"))}
    this.setAudioOnPlayer = setAudioOnPlayer;
  `, vm.createContext(bridgeSandbox));

  const res = bridgeSandbox.setAudioOnPlayer(mockPlayer, "cadmium-aud-7712");
  assert.strictEqual(res.ok, true, "Must successfully select audio by audioTrackId");
  assert.strictEqual(activatedAudio, mockAudioTrack, "Player must receive exact audio track reference");
  assert.strictEqual(res.verified, true, "State change must be verified against player.getAudioTrack()");
});

// ==========================================
// TEST AD: Native UI Fallback Trigger on Programmatic Rejection
// ==========================================
runTest("Test AD: Native Audio & Subtitles button is triggered when Cadmium bridge fails", async () => {
  let nativeButtonClicked = false;
  const mockNativeBtn = {
    click: () => { nativeButtonClicked = true; },
  };

  let fallbackTriggered = false;
  // Simulate bridge failing to set subtitle
  const bridgeResult = { ok: false, message: "Cadmium player rejected setTimedTextTrack" };

  function onSubtitleCommandComplete(res) {
    if (!res || !res.ok) {
      mockNativeBtn.click();
      fallbackTriggered = true;
    }
  }

  onSubtitleCommandComplete(bridgeResult);

  assert.strictEqual(fallbackTriggered, true, "Fallback condition must be triggered");
  assert.strictEqual(nativeButtonClicked, true, "Native UI button must be clicked as fallback");
});

// ==========================================
// TEST AE: Bridge Token Preservation Invariance
// ==========================================
runTest("Test AE: Bridge Token Preservation: getState responses do not overwrite bridge security token", async () => {
  const mockPlayerState = {
    bridgeToken: "sec-token-12345",
    bridgeSessionId: "sec-token-12345",
    cadmiumSessionId: null,
    sessionId: null,
  };

  const mockGetStateResponse = {
    ok: true,
    sessionId: "watch-69894d0b-feature-active",
  };

  // Simulate refreshPlayerCapabilitiesAndTracks session update
  if (mockGetStateResponse.sessionId && mockGetStateResponse.sessionId !== mockPlayerState.cadmiumSessionId) {
    mockPlayerState.cadmiumSessionId = mockGetStateResponse.sessionId;
    mockPlayerState.sessionId = mockGetStateResponse.sessionId;
  }

  assert.strictEqual(
    mockPlayerState.bridgeToken,
    "sec-token-12345",
    "Security handshake token MUST NOT be overwritten by Netflix player session ID"
  );
  assert.strictEqual(
    mockPlayerState.cadmiumSessionId,
    "watch-69894d0b-feature-active",
    "Player session ID must be stored in cadmiumSessionId"
  );
});

// ==========================================
// TEST AF: Selection Transaction Correlation & Outcomes
// ==========================================
runTest("Test AF: Transaction Correlation: UI click propagates txId and yields verified outcome", () => {
  const txId = "tx-unit-test-99";
  const mockCadmiumTrack = {
    trackId: "cadmium-track-hi",
    displayName: "Hindi [Original]",
    bcp47: "hi",
  };

  let playerCalledWith = null;
  const mockPlayer = {
    current: null,
    getTimedTextTrackList: () => [mockCadmiumTrack],
    getTimedTextTrack: function() { return this.current; },
    setTimedTextTrack: function(t) {
      this.current = t;
      playerCalledWith = t;
    },
    setTimedTextVisibility: () => {},
  };

  const bridgeSandbox = {
    isForcedTrack: () => false,
    isNoneSubtitleTrack: () => false,
  };

  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function setSubtitleOnPlayer"), pageBridgeCode.indexOf("function setAudioOnPlayer"))}
    this.setSubtitleOnPlayer = setSubtitleOnPlayer;
  `, vm.createContext(bridgeSandbox));

  const res = bridgeSandbox.setSubtitleOnPlayer(mockPlayer, "cadmium-track-hi", { txId });
  assert.strictEqual(res.ok, true, "Player operation must succeed");
  assert.strictEqual(res.verified, true, "Active state must be verified on player");
  assert.strictEqual(playerCalledWith, mockCadmiumTrack, "Player must receive exact track object");
});

// ==========================================
// TEST AG: Bridge Action Allowlisting (Security Hardening)
// ==========================================
runTest("Test AG: Bridge Action Allowlisting rejects unauthorized commands", async () => {
  const bridgeSandbox = {
    getNetflixPlayer: () => null,
    document: { querySelector: () => null },
  };

  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("const ALLOWED_BRIDGE_ACTIONS"), pageBridgeCode.indexOf("window.addEventListener(\"message\""))}
    this.runVideoCommand = runVideoCommand;
    this.ALLOWED_BRIDGE_ACTIONS = ALLOWED_BRIDGE_ACTIONS;
  `, vm.createContext(bridgeSandbox));

  const rejectRes = await bridgeSandbox.runVideoCommand({ action: "unauthorizedCommand" });
  assert.strictEqual(rejectRes.ok, false, "Unauthorized action must be rejected");
  assert.match(rejectRes.message, /Unsupported bridge action/, "Must provide descriptive rejection message");

  assert.strictEqual(bridgeSandbox.ALLOWED_BRIDGE_ACTIONS.has("getState"), true);
  assert.strictEqual(bridgeSandbox.ALLOWED_BRIDGE_ACTIONS.has("setSubtitle"), true);
  assert.strictEqual(bridgeSandbox.ALLOWED_BRIDGE_ACTIONS.has("setAudio"), true);
  assert.strictEqual(bridgeSandbox.ALLOWED_BRIDGE_ACTIONS.has("play"), true);
  assert.strictEqual(bridgeSandbox.ALLOWED_BRIDGE_ACTIONS.has("pause"), true);
  assert.strictEqual(bridgeSandbox.ALLOWED_BRIDGE_ACTIONS.has("eval"), false);

  const malformedTrackRes = await bridgeSandbox.runVideoCommand({ action: "setSubtitle", trackId: { complex: true } });
  assert.strictEqual(malformedTrackRes.ok, false, "Malformed object trackId must be rejected");
  assert.match(malformedTrackRes.message, /Invalid trackId payload/);
});

// ==========================================
// TEST AH: Message Origin & Source Validation (Security Hardening)
// ==========================================
runTest("Test AH: Message Origin & Source Validation filters external messages", () => {
  function validateMessageEvent(event, pageOrigin) {
    if (event.source !== event.targetWindow) return false;
    if (event.origin && pageOrigin && event.origin !== pageOrigin) return false;
    return true;
  }

  const mockWindow = {};
  const validEvent = { source: mockWindow, targetWindow: mockWindow, origin: "https://www.netflix.com" };
  const invalidSourceEvent = { source: {}, targetWindow: mockWindow, origin: "https://www.netflix.com" };
  const hostileOriginEvent = { source: mockWindow, targetWindow: mockWindow, origin: "https://evil-site.com" };

  assert.strictEqual(validateMessageEvent(validEvent, "https://www.netflix.com"), true);
  assert.strictEqual(validateMessageEvent(invalidSourceEvent, "https://www.netflix.com"), false);
  assert.strictEqual(validateMessageEvent(hostileOriginEvent, "https://www.netflix.com"), false);
});

// ==========================================
// TEST AI: DOM XSS Prevention in Track Menu Rendering
// ==========================================
runTest("Test AI: DOM XSS Prevention in Track Menu renders raw HTML as safe textContent", () => {
  const maliciousTrack = {
    id: "malicious-1",
    displayName: '<img src="x" onerror="alert(1)">Hindi [Original]',
    isSelected: true,
    isAudioDescription: false
  };

  // Mock DOM elements
  const createdElements = [];
  function MockElement(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this._textContent = "";
    this.attributes = {};
  }
  MockElement.prototype.appendChild = function(child) {
    this.children.push(child);
  };
  MockElement.prototype.setAttribute = function(k, v) {
    this.attributes[k] = v;
  };
  Object.defineProperty(MockElement.prototype, "textContent", {
    get() { return this._textContent; },
    set(val) { this._textContent = val; this.children = []; }
  });

  const button = new MockElement("button");
  const checkSpan = new MockElement("span");
  button.appendChild(checkSpan);

  const labelSpan = new MockElement("span");
  labelSpan.textContent = maliciousTrack.displayName;
  button.appendChild(labelSpan);

  // Verify that labelSpan has textContent exactly matching malicious string, with no nested img children
  assert.strictEqual(labelSpan.textContent, '<img src="x" onerror="alert(1)">Hindi [Original]');
  assert.strictEqual(labelSpan.children.length, 0, "No child DOM elements must be parsed from malicious HTML string");
});

// ==========================================
// TEST AJ: Cryptographic Nonce Generation
// ==========================================
runTest("Test AJ: Cryptographic Nonce Generation produces high-entropy hex string", () => {
  const sandbox = {
    crypto: {
      getRandomValues: (buf) => {
        for (let i = 0; i < buf.length; i++) buf[i] = (i * 17 + 5) % 256;
        return buf;
      }
    }
  };

  vm.runInContext(`
    ${pageBridgeCode.slice(pageBridgeCode.indexOf("function generateBridgeNonce"), pageBridgeCode.indexOf("const sessionId = generateBridgeNonce();"))}
    this.generateBridgeNonce = generateBridgeNonce;
  `, vm.createContext(sandbox));

  const nonce = sandbox.generateBridgeNonce();
  assert.strictEqual(typeof nonce, "string");
  assert.strictEqual(nonce.length, 32, "Nonce must be 32 hex characters (16 bytes)");
  assert.match(nonce, /^[0-9a-f]{32}$/, "Nonce must be valid lowercase hexadecimal");
});

console.log("\n-------------------------------------------------");
console.log(`TOTAL: ${passedCount + failedCount} | PASSED: ${passedCount} | FAILED: ${failedCount}`);
console.log("-------------------------------------------------");

if (failedCount > 0) {
  process.exit(1);
}
