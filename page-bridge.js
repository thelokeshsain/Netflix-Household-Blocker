(() => {
  const LOADED_KEY = Symbol.for("_hb");

  if (window[LOADED_KEY]) {
    return;
  }

  Object.defineProperty(window, LOADED_KEY, {
    value: true,
    writable: false,
    enumerable: false,
    configurable: false,
  });

  function generateBridgeNonce() {
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const buffer = new Uint8Array(16);
      crypto.getRandomValues(buffer);
      return Array.from(buffer, (b) => b.toString(16).padStart(2, "0")).join("");
    }
    return `nonce-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  }

  const sessionId = generateBridgeNonce();

  Object.defineProperty(window, Symbol.for("_hb_sid"), {
    value: sessionId,
    writable: false,
    enumerable: false,
    configurable: false,
  });

  function traceTx(txId, boundary, step, detail = {}) {
    if (!window.__HOS_DEBUG__) return;
    const sanitized = { ...detail };
    delete sanitized._sid;
    delete sanitized.token;
    delete sanitized.credentials;
    console.log(`[HOS-Tx:${txId}] [${boundary}] ${step}`, sanitized);
  }

  // Cached player reference for O(1) player lookup
  let cachedPlayer = null;
  let cachedPlayerSessionId = null;

  async function humanSeek(video, targetTime) {
    const duration = Number.isFinite(video.duration)
      ? video.duration
      : Infinity;
    const jitter = (Math.random() - 0.5) * 0.5;
    const clampedTime = Math.min(duration, Math.max(0, targetTime + jitter));

    await new Promise((resolve) => {
      window.setTimeout(resolve, 55 + Math.random() * 90);
    });

    video.dispatchEvent(new Event("seeking", { bubbles: true }));
    video.currentTime = clampedTime;

    await new Promise((resolve) => {
      window.setTimeout(resolve, 30 + Math.random() * 50);
    });

    video.dispatchEvent(new Event("seeked", { bubbles: true }));
  }

  function getByPath(path) {
    try {
      return String(path)
        .split(".")
        .filter(Boolean)
        .reduce((value, key) => value[key], window);
    } catch (_error) {
      return undefined;
    }
  }

  function findPlayerApi(names) {
    return (
      names
        .map(getByPath)
        .find((candidate) => candidate && typeof candidate === "object") ?? null
    );
  }

  function getNetflixPlayer(targetSessionId = null) {
    try {
      const api = window.netflix?.appContext?.state?.playerApp?.getAPI?.();
      if (!api) {
        cachedPlayer = null;
        cachedPlayerSessionId = null;
        return null;
      }
      const videoPlayer =
        typeof api.getVideoPlayer === "function"
          ? api.getVideoPlayer()
          : api.videoPlayer;
      if (!videoPlayer) {
        cachedPlayer = null;
        cachedPlayerSessionId = null;
        return null;
      }
      const sessionIds = videoPlayer.getAllPlayerSessionIds?.();
      if (!sessionIds?.length) {
        cachedPlayer = null;
        cachedPlayerSessionId = null;
        return null;
      }

      // If targetSessionId was explicitly passed and is valid, prioritize it
      if (targetSessionId && sessionIds.includes(targetSessionId)) {
        if (cachedPlayer && cachedPlayerSessionId === targetSessionId) {
          return cachedPlayer;
        }
        cachedPlayer = videoPlayer.getVideoPlayerBySessionId(targetSessionId);
        cachedPlayerSessionId = targetSessionId;
        return cachedPlayer;
      }

      // Score session candidates to reliably identify the primary feature player
      const domVideo = document.querySelector("video");
      let bestSessionId = null;
      let bestScore = -1;

      for (const sid of sessionIds) {
        try {
          const p = videoPlayer.getVideoPlayerBySessionId(sid);
          if (!p) continue;

          let score = 0;
          const isPlaying = typeof p.isPlaying === "function" ? p.isPlaying() : false;
          const isPaused = typeof p.isPaused === "function" ? p.isPaused() : true;
          const currentTime = typeof p.getCurrentTime === "function" ? p.getCurrentTime() : 0;
          const duration = typeof p.getDuration === "function" ? p.getDuration() : 0;

          // Feature playback has significant duration (> 60s)
          if (duration > 60000) score += 15;
          else if (duration > 0) score += 5;

          if (domVideo) {
            const domPlaying = !domVideo.paused && !domVideo.ended && domVideo.readyState > 2;
            if (domPlaying && isPlaying) score += 30;
            if (!domPlaying && isPaused) score += 5;

            // Check if playback position correlates within 4 seconds (currentTime is in ms)
            if (domVideo.currentTime > 0 && currentTime > 0) {
              const diffMs = Math.abs(currentTime - domVideo.currentTime * 1000);
              if (diffMs < 3000) score += 50;
              else if (diffMs < 8000) score += 25;
            }

            // Check if duration correlates within 5 seconds
            if (domVideo.duration > 0 && duration > 0) {
              const diffDurationMs = Math.abs(duration - domVideo.duration * 1000);
              if (diffDurationMs < 5000) score += 40;
            }
          } else {
            if (isPlaying) score += 20;
          }

          if (score > bestScore) {
            bestScore = score;
            bestSessionId = sid;
          }
        } catch (_) {}
      }

      // Primary session is the best match, or default to sessionIds[0] (primary feature)
      const activeSession = bestSessionId || sessionIds[0];

      if (cachedPlayer && cachedPlayerSessionId === activeSession) {
        return cachedPlayer;
      }

      cachedPlayer = videoPlayer.getVideoPlayerBySessionId(activeSession);
      cachedPlayerSessionId = activeSession;
      return cachedPlayer;
    } catch (_e) {
      cachedPlayer = null;
      cachedPlayerSessionId = null;
      return null;
    }
  }

  function getActiveSessionId() {
    try {
      getNetflixPlayer();
      return cachedPlayerSessionId || null;
    } catch (_e) {
      return cachedPlayerSessionId || null;
    }
  }

  function getVideo(selector, api) {
    if (typeof api?.getVideo === "function") {
      const apiVideo = api.getVideo();
      if (apiVideo instanceof HTMLVideoElement) {
        return apiVideo;
      }
    }
    return document.querySelector(selector || "video");
  }

  const TRACK_SOURCE_PRIORITY = {
    cadmium: 3,
    html5: 2,
    native: 1,
  };

  function normalizeLabel(str) {
    return String(str || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function normalizeLanguage(lang) {
    return String(lang || "")
      .trim()
      .toLowerCase()
      .split("-")[0];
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
        /\bforced\b/i.test(String(track.trackType || "")) ||
        /\bforced\b/i.test(String(track.rawTrackType || "")) ||
        /\[forced\]|\bforced\b/i.test(String(track.displayName || "")) ||
        /\[forced\]|\bforced\b/i.test(String(track.languageDescription || "")) ||
        /\[forced\]|\bforced\b/i.test(String(track.name || "")) ||
        /\[forced\]|\bforced\b/i.test(String(track.label || "")),
    );
  }

  function isNoneSubtitleTrack(track) {
    if (!track || typeof track !== "object") return false;
    const name = String(
      track.displayName ||
        track.languageDescription ||
        track.name ||
        track.label ||
        "",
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
        track.trackId === "none" ||
        /NONE/i.test(String(track.trackId || "")),
    );
  }

  function normalizeSubtitleType(trackType) {
    if (!trackType) return "subtitles";
    const t = String(trackType).toLowerCase().trim();
    if (
      t === "primary" ||
      t === "standard" ||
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

  function normalizeSubtitleTrack(track, index, selectedTrack, isTimedTextVisible = true) {
    if (!track || typeof track !== "object") return null;

    const isNone = isNoneSubtitleTrack(track);
    const isForced = isForcedTrack(track);

    const rawId =
      track.id ??
      track.trackId ??
      track.newTrackId ??
      track.new_track_id ??
      track.timedTextTrackId;
    const id = isNone
      ? "off"
      : rawId != null
        ? String(rawId)
        : `sub-${index}`;

    const sourceId = rawId != null ? String(rawId) : id;

    const displayName = isNone
      ? "Off"
      : String(
          track.displayName ||
            track.languageDescription ||
            track.name ||
            track.label ||
            track.bcp47 ||
            `Subtitle ${index + 1}`,
        ).trim();

    let isSelected = false;
    if (isTimedTextVisible === false) {
      isSelected = isNone;
    } else if (selectedTrack) {
      isSelected =
        (isNone && (isNoneSubtitleTrack(selectedTrack) || selectedTrack.id === "off")) ||
        (selectedTrack.id != null && String(selectedTrack.id) === String(rawId)) ||
        (selectedTrack.trackId != null && String(selectedTrack.trackId) === String(rawId)) ||
        (selectedTrack === track);
    } else {
      isSelected = Boolean(track.isSelected || track.selected || track.active);
    }

    return {
      id,
      sourceId,
      language: isNone ? null : (track.language || track.bcp47 || ""),
      bcp47: isNone ? "" : (track.bcp47 || track.language || ""),
      displayName,
      normalizedName: normalizeLabel(displayName),
      trackType: isNone ? "off" : normalizeSubtitleType(track.trackType || track.rawTrackType || "subtitles"),
      isNone,
      isSelected: Boolean(isSelected),
      isAudioDescription: false,
      isForced,
      sourcePriority: TRACK_SOURCE_PRIORITY.cadmium,
      source: "cadmium",
      rawIndex: index,
    };
  }

  function getAudioChannelLayout(track) {
    if (!track || typeof track !== "object") return "";
    const ch = track.channels ?? track.numChannels;
    if (ch === 6 || ch === "5.1" || ch === 5.1) return "5.1";
    if (ch === 2 || ch === "2.0" || ch === 2 || ch === "stereo") return "2.0";
    if (ch === 8 || ch === "7.1" || ch === 7.1) return "7.1";
    if (ch === 1 || ch === "1.0" || ch === 1 || ch === "mono") return "1.0";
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
      if (/\b5\.1\b/i.test(track.displayName)) return "5.1";
      if (/\b2\.0\b|\bstereo\b/i.test(track.displayName)) return "2.0";
      if (/\batmos\b/i.test(track.displayName)) return "Atmos";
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
        if (isForcedTrack(other) || isNoneSubtitleTrack(other)) return false;
        const otherLang = normalizeLanguage(other.bcp47 || other.language);
        const otherLabel = normalizeLabel(
          other.displayName || other.name || other.label,
        );
        return otherLang === lang && otherLabel === label;
      })
    );
  }

  function normalizeAudioTrack(track, index, selectedTrack) {
    if (!track || typeof track !== "object") return null;

    const rawId =
      track.id ??
      track.trackId ??
      track.newTrackId ??
      track.new_track_id ??
      track.audioTrackId;
    const id = rawId != null ? String(rawId) : `aud-${index}`;
    const sourceId = rawId != null ? String(rawId) : id;

    const isAudioDescription = Boolean(
      track.isAudioDescription ||
        track.trackType === "audio-description" ||
        track.disposition === "commentary" ||
        track.disposition === "description" ||
        /audio description|descriptive audio|\bAD\b/i.test(
          track.displayName || track.name || track.label || "",
        ),
    );

    const displayName = String(
      track.displayName ||
        track.name ||
        track.label ||
        track.bcp47 ||
        `Audio ${index + 1}`,
    ).trim();

    const isSelected = selectedTrack
      ? (selectedTrack.id != null && String(selectedTrack.id) === String(rawId)) ||
        (selectedTrack.trackId != null && String(selectedTrack.trackId) === String(rawId)) ||
        (selectedTrack === track)
      : Boolean(track.isSelected || track.selected || track.active);

    const channelLayout = getAudioChannelLayout(track);

    return {
      id,
      sourceId,
      language: track.language || track.bcp47 || "",
      bcp47: track.bcp47 || track.language || "",
      displayName,
      normalizedName: normalizeLabel(displayName),
      trackType: track.trackType || (isAudioDescription ? "audio-description" : "audio"),
      isNone: false,
      isSelected: Boolean(isSelected),
      isAudioDescription,
      channels: channelLayout || track.channels || null,
      audioProfile: track.audioProfile || track.profile || null,
      bitrate: track.bitrate || null,
      sourcePriority: TRACK_SOURCE_PRIORITY.cadmium,
      source: "cadmium",
      rawIndex: index,
    };
  }

  function getSubtitlesData(p) {
    if (!p) return { available: false, tracks: [], selected: null };
    try {
      let rawList = [];
      if (typeof p.getTimedTextTrackList === "function") {
        rawList = p.getTimedTextTrackList() || [];
      } else if (typeof p.getTextTrackList === "function") {
        rawList = p.getTextTrackList() || [];
      } else if (Array.isArray(p.timedTextTracks)) {
        rawList = p.timedTextTracks;
      }

      const isTimedTextVisible =
        typeof p.getTimedTextVisibility === "function"
          ? p.getTimedTextVisibility()
          : typeof p.isTimedTextVisible === "function"
            ? p.isTimedTextVisible()
            : true;

      let selectedTrack = null;
      if (typeof p.getTimedTextTrack === "function") {
        selectedTrack = p.getTimedTextTrack();
      } else if (typeof p.getTextTrack === "function") {
        selectedTrack = p.getTextTrack();
      }

      const tracks = [];
      let seenOff = false;

      for (let idx = 0; idx < rawList.length; idx++) {
        const raw = rawList[idx];
        if (!raw || typeof raw !== "object") continue;

        // Skip shadow forced tracks that duplicate a full track with identical label and language
        if (isShadowForcedSubtitleTrack(raw, rawList)) {
          continue;
        }

        const isNone = isNoneSubtitleTrack(raw);
        if (isNone) {
          if (seenOff) continue;
          seenOff = true;
        }

        const norm = normalizeSubtitleTrack(raw, idx, selectedTrack, isTimedTextVisible);
        if (norm) {
          tracks.push(norm);
        }
      }

      // If no explicit Off track was present in Cadmium list, prepend canonical Off
      if (!seenOff && tracks.length > 0) {
        const isOffSelected =
          isTimedTextVisible === false ||
          !selectedTrack ||
          isNoneSubtitleTrack(selectedTrack);
        tracks.unshift({
          id: "off",
          sourceId: "off",
          language: null,
          bcp47: "",
          displayName: "Off",
          normalizedName: "off",
          trackType: "off",
          isNone: true,
          isSelected: Boolean(isOffSelected),
          isAudioDescription: false,
          isForced: false,
          sourcePriority: TRACK_SOURCE_PRIORITY.cadmium,
          source: "cadmium",
          rawIndex: -1,
        });
      }

      const selectedNormalized = selectedTrack
        ? normalizeSubtitleTrack(selectedTrack, -1, selectedTrack, isTimedTextVisible)
        : null;

      return {
        available: tracks.length > 0,
        tracks,
        selected: selectedNormalized,
      };
    } catch (_e) {
      return { available: false, tracks: [], selected: null };
    }
  }

  function getAudioData(p) {
    if (!p) return { available: false, tracks: [], selected: null };
    try {
      let rawList = [];
      if (typeof p.getAudioTrackList === "function") {
        rawList = p.getAudioTrackList() || [];
      } else if (Array.isArray(p.audioTracks)) {
        rawList = p.audioTracks;
      }

      let selectedTrack = null;
      if (typeof p.getAudioTrack === "function") {
        selectedTrack = p.getAudioTrack();
      }

      const tracks = rawList
        .map((t, idx) => normalizeAudioTrack(t, idx, selectedTrack))
        .filter(Boolean);

      const selectedNormalized = selectedTrack
        ? normalizeAudioTrack(selectedTrack, -1, selectedTrack)
        : null;

      return {
        available: tracks.length > 0,
        tracks,
        selected: selectedNormalized,
      };
    } catch (_e) {
      return { available: false, tracks: [], selected: null };
    }
  }

  function setSubtitleOnPlayer(p, trackId, extra = {}) {
    if (!p) return { ok: false, message: "No player instance found." };
    try {
      const isOff =
        !trackId ||
        trackId === "off" ||
        trackId === "none" ||
        extra.isNone === true ||
        extra.trackId === "off";

      let rawList = [];
      if (typeof p.getTimedTextTrackList === "function") {
        rawList = p.getTimedTextTrackList() || [];
      } else if (typeof p.getTextTrackList === "function") {
        rawList = p.getTextTrackList() || [];
      }

      if (!rawList.length && typeof p.getAudioTrack === "function") {
        const curAud = p.getAudioTrack();
        if (curAud && Array.isArray(curAud.timedTextTracks)) {
          rawList = curAud.timedTextTracks;
        }
      }

      if (isOff) {
        let offTrack = null;
        if (typeof isNoneSubtitleTrack === "function") {
          offTrack = rawList.find(isNoneSubtitleTrack);
        }
        if (!offTrack) {
          offTrack = rawList.find(
            (t) =>
              t &&
              (t.isNoneTrack === true ||
                /^(off|none)$/i.test(
                  String(t.displayName || t.languageDescription || t.name || ""),
                ) ||
                /NONE/i.test(String(t.trackId || ""))),
          );
        }

        let executed = false;
        let lastErr = null;

        if (typeof p.setTimedTextTrack === "function") {
          try {
            const res = p.setTimedTextTrack(offTrack || null);
            if (res && typeof res.catch === "function") res.catch(() => {});
            executed = true;
          } catch (e1) {
            lastErr = e1;
          }
        } else if (typeof p.setTextTrack === "function") {
          try {
            const res = p.setTextTrack(offTrack || null);
            if (res && typeof res.catch === "function") res.catch(() => {});
            executed = true;
          } catch (e2) {
            lastErr = e2;
          }
        }

        if (lastErr) {
          return {
            ok: false,
            disabled: false,
            message: lastErr.message || "Failed to disable timed text track.",
          };
        }

        // Always ensure visibility is disabled on player
        if (typeof p.setTimedTextVisibility === "function") {
          try {
            p.setTimedTextVisibility(false);
            executed = true;
          } catch (_) {}
        }
        if (typeof p.setTimedTextVisible === "function") {
          try {
            p.setTimedTextVisible(false);
            executed = true;
          } catch (_) {}
        }
        if (typeof p.disableTimedTextTrack === "function") {
          try {
            p.disableTimedTextTrack();
            executed = true;
          } catch (_) {}
        }

        const activeSub = typeof p.getTimedTextTrack === "function" ? p.getTimedTextTrack() : (typeof p.getTextTrack === "function" ? p.getTextTrack() : null);
        const isVis = typeof p.getTimedTextVisibility === "function" ? p.getTimedTextVisibility() : (typeof p.isTimedTextVisible === "function" ? p.isTimedTextVisible() : null);
        const verified = (isVis === false) || !activeSub || (typeof isNoneSubtitleTrack === "function" && isNoneSubtitleTrack(activeSub)) || activeSub.isNoneTrack === true;

        return {
          ok: executed,
          disabled: true,
          verified,
        };
      }

      // Priority 1: Direct ID matching
      const candidateIds = [trackId, extra.sourceId, extra.trackId]
        .filter((v) => v != null && v !== "")
        .map(String);

      let target = null;
      for (const qId of candidateIds) {
        target = rawList.find(
          (t) =>
            t &&
            ((t.id != null && String(t.id) === qId) ||
              (t.trackId != null && String(t.trackId) === qId) ||
              (t.newTrackId != null && String(t.newTrackId) === qId) ||
              (t.new_track_id != null && String(t.new_track_id) === qId) ||
              (t.timedTextTrackId != null && String(t.timedTextTrackId) === qId)),
        );
        if (target) break;
      }

      // Priority 2: Match by raw array index (e.g. "sub-0" or plain integer)
      if (!target) {
        const primaryStr = String(trackId ?? "");
        const idxMatch = primaryStr.match(/^(?:sub-)?(\d+)$/);
        if (idxMatch) {
          const idx = parseInt(idxMatch[1], 10);
          if (idx >= 0 && idx < rawList.length) {
            target = rawList[idx];
          }
        }
      }

      // Priority 3: Fallback match by exact displayName / language
      if (!target) {
        const normStr = (s) => String(s || "").trim().toLowerCase();
        const primaryStr = String(trackId ?? "");
        const qLang = normStr(extra.bcp47 || extra.language || primaryStr).split("-")[0];
        const qName = normStr(extra.displayName || primaryStr);

        target = rawList.find((t) => {
          if (!t) return false;
          if (typeof isForcedTrack === "function" && isForcedTrack(t)) return false;
          if (typeof isNoneSubtitleTrack === "function" && isNoneSubtitleTrack(t)) return false;
          const tLang = normStr(t.bcp47 || t.language || "").split("-")[0];
          const tName = normStr(
            t.displayName || t.languageDescription || t.name || t.label || "",
          );
          return (qLang && tLang === qLang) || (qName && tName === qName);
        });
      }

      if (target) {
        let executed = false;
        let lastErr = null;

        if (typeof p.setTimedTextTrack === "function") {
          try {
            const res = p.setTimedTextTrack(target);
            if (res && typeof res.catch === "function") res.catch(() => {});
            executed = true;
          } catch (err) {
            lastErr = err;
            if (target.track && typeof target.track === "object") {
              try {
                const res2 = p.setTimedTextTrack(target.track);
                if (res2 && typeof res2.catch === "function") res2.catch(() => {});
                executed = true;
              } catch (_) {}
            }
          }
        }

        if (!executed && typeof p.setTextTrack === "function") {
          try {
            const res = p.setTextTrack(target);
            if (res && typeof res.catch === "function") res.catch(() => {});
            executed = true;
          } catch (err) {
            lastErr = err;
          }
        }

        // Restore visibility on player when selecting an active subtitle track
        if (typeof p.setTimedTextVisibility === "function") {
          try {
            p.setTimedTextVisibility(true);
          } catch (_) {}
        }
        if (typeof p.setTimedTextVisible === "function") {
          try {
            p.setTimedTextVisible(true);
          } catch (_) {}
        }

        if (!executed && lastErr) {
          return {
            ok: false,
            message: lastErr.message || "Failed to set subtitle track.",
          };
        }

        const activeSub = typeof p.getTimedTextTrack === "function" ? p.getTimedTextTrack() : (typeof p.getTextTrack === "function" ? p.getTextTrack() : null);
        const verified = activeSub
          ? activeSub === target ||
            (activeSub.trackId != null && String(activeSub.trackId) === String(target.trackId)) ||
            (activeSub.id != null && String(activeSub.id) === String(target.id)) ||
            (activeSub.bcp47 != null && String(activeSub.bcp47) === String(target.bcp47))
          : executed;

        return {
          ok: executed,
          verified,
          track: target.displayName || target.languageDescription || target.bcp47,
        };
      }

      return { ok: false, message: "Target subtitle track not found." };
    } catch (err) {
      return {
        ok: false,
        message: err?.message || "Failed to set subtitle track.",
      };
    }
  }

  function setAudioOnPlayer(p, trackId, extra = {}) {
    if (!p) return { ok: false, message: "No player instance found." };
    try {
      let rawList = [];
      if (typeof p.getAudioTrackList === "function") {
        rawList = p.getAudioTrackList() || [];
      } else if (Array.isArray(p.audioTracks)) {
        rawList = p.audioTracks;
      }

      const candidateIds = [trackId, extra.sourceId, extra.trackId]
        .filter((v) => v != null && v !== "")
        .map(String);

      let target = null;
      for (const qId of candidateIds) {
        target = rawList.find(
          (t) =>
            t &&
            ((t.id != null && String(t.id) === qId) ||
              (t.trackId != null && String(t.trackId) === qId) ||
              (t.newTrackId != null && String(t.newTrackId) === qId) ||
              (t.new_track_id != null && String(t.new_track_id) === qId) ||
              (t.audioTrackId != null && String(t.audioTrackId) === qId)),
        );
        if (target) break;
      }

      if (!target) {
        const primaryStr = String(trackId ?? "");
        const idxMatch = primaryStr.match(/^(?:aud-)?(\d+)$/);
        if (idxMatch) {
          const idx = parseInt(idxMatch[1], 10);
          if (idx >= 0 && idx < rawList.length) {
            target = rawList[idx];
          }
        }
      }

      if (!target) {
        const normStr = (s) => String(s || "").trim().toLowerCase();
        const primaryStr = String(trackId ?? "");
        const qLang = normStr(extra.bcp47 || extra.language || primaryStr).split("-")[0];
        const qName = normStr(extra.displayName || primaryStr);

        target = rawList.find((t) => {
          if (!t) return false;
          const tLang = normStr(t.bcp47 || t.language || "").split("-")[0];
          const tName = normStr(t.displayName || t.name || t.label || "");
          return (qLang && tLang === qLang) || (qName && tName === qName);
        });
      }

      if (target) {
        let executed = false;
        let lastErr = null;

        if (typeof p.setAudioTrack === "function") {
          try {
            const res = p.setAudioTrack(target);
            if (res && typeof res.catch === "function") res.catch(() => {});
            executed = true;
          } catch (err) {
            lastErr = err;
            if (target.track && typeof target.track === "object") {
              try {
                const res2 = p.setAudioTrack(target.track);
                if (res2 && typeof res2.catch === "function") res2.catch(() => {});
                executed = true;
              } catch (_) {}
            }
          }
        }

        if (!executed && lastErr) {
          return {
            ok: false,
            message: lastErr.message || "Failed to set audio track.",
          };
        }

        const activeAud = typeof p.getAudioTrack === "function" ? p.getAudioTrack() : null;
        const verified = activeAud
          ? activeAud === target ||
            (activeAud.trackId != null && String(activeAud.trackId) === String(target.trackId)) ||
            (activeAud.id != null && String(activeAud.id) === String(target.id)) ||
            (activeAud.bcp47 != null && String(activeAud.bcp47) === String(target.bcp47))
          : executed;

        return {
          ok: executed,
          verified,
          track: target.displayName || target.name || target.bcp47,
        };
      }

      return { ok: false, message: "Target audio track not found." };
    } catch (err) {
      return {
        ok: false,
        message: err?.message || "Failed to set audio track.",
      };
    }
  }

  const ALLOWED_BRIDGE_ACTIONS = new Set([
    "getState",
    "getTracks",
    "setSubtitle",
    "setAudio",
    "play",
    "pause",
    "seekBy",
    "seekTo",
    "setVolume",
    "setMuted",
    "toggleMuted",
  ]);

  async function runVideoCommand(command) {
    if (!ALLOWED_BRIDGE_ACTIONS.has(command.action)) {
      return {
        ok: false,
        message: `Unsupported bridge action: ${command.action}`,
      };
    }

    const p = getNetflixPlayer(command.sessionId);
    const video = document.querySelector(command.selector || "video");

    if (command.action === "getState") {
      const activeSession = getActiveSessionId();
      return {
        ok: true,
        sessionId: activeSession,
        hasPlayerApi: Boolean(p),
        paused: video ? video.paused : true,
        currentTime: video ? video.currentTime : 0,
        duration:
          video && Number.isFinite(video.duration) ? video.duration : null,
        volume: video ? video.volume : 1,
        muted: video ? video.muted : false,
        subtitles: getSubtitlesData(p),
        audio: getAudioData(p),
        capabilities: {
          playback: true,
          seeking: true,
          volume: true,
          fullscreen: true,
          captions: Boolean(
            p &&
              (typeof p.getTimedTextTrackList === "function" ||
                typeof p.getTextTrackList === "function"),
          ),
          subtitleLanguages: Boolean(
            p &&
              (typeof p.getTimedTextTrackList === "function" ||
                typeof p.getTextTrackList === "function"),
          ),
          audioTracks: Boolean(
            p && typeof p.getAudioTrackList === "function",
          ),
          audioDescription: Boolean(
            p && typeof p.getAudioTrackList === "function",
          ),
        },
      };
    }

    if (command.action === "getTracks") {
      return {
        ok: true,
        sessionId: getActiveSessionId(),
        subtitles: getSubtitlesData(p),
        audio: getAudioData(p),
      };
    }

    if (command.action === "setSubtitle") {
      if (
        command.trackId != null &&
        typeof command.trackId !== "string" &&
        typeof command.trackId !== "number"
      ) {
        return {
          ok: false,
          message: "Invalid trackId payload: must be string, number, or null/undefined.",
        };
      }
      if (command.txId) {
        traceTx(command.txId, "Boundary D: Active Netflix Player", "Executing setSubtitleOnPlayer", {
          activeSession: getActiveSessionId(),
          targetTrackId: command.trackId,
        });
      }
      const result = setSubtitleOnPlayer(p, command.trackId, command);
      await new Promise((resolve) => setTimeout(resolve, 80));
      const freshSubs = getSubtitlesData(p);
      if (command.txId) {
        traceTx(command.txId, "Boundary D: Active Netflix Player", "Completed setSubtitleOnPlayer", {
          ok: result.ok,
          verified: result.verified,
          selectedAfter: freshSubs?.selected?.displayName || (result.disabled ? "Off" : null),
        });
      }
      return {
        txId: command.txId,
        ...result,
        subtitles: freshSubs,
      };
    }

    if (command.action === "setAudio") {
      if (
        command.trackId != null &&
        typeof command.trackId !== "string" &&
        typeof command.trackId !== "number"
      ) {
        return {
          ok: false,
          message: "Invalid trackId payload: must be string, number, or null/undefined.",
        };
      }
      if (command.txId) {
        traceTx(command.txId, "Boundary D: Active Netflix Player", "Executing setAudioOnPlayer", {
          activeSession: getActiveSessionId(),
          targetTrackId: command.trackId,
        });
      }
      const result = setAudioOnPlayer(p, command.trackId, command);
      await new Promise((resolve) => setTimeout(resolve, 80));
      const freshAudio = getAudioData(p);
      if (command.txId) {
        traceTx(command.txId, "Boundary D: Active Netflix Player", "Completed setAudioOnPlayer", {
          ok: result.ok,
          verified: result.verified,
          selectedAfter: freshAudio?.selected?.displayName,
        });
      }
      return {
        txId: command.txId,
        ...result,
        audio: freshAudio,
      };
    }

    if (!(video instanceof HTMLVideoElement)) {
      return {
        ok: false,
        message: "No video element found.",
      };
    }

    const seconds = Number(command.seconds) || 0;
    const time = Number(command.time) || 0;
    const volume = Number(command.volume);
    const muted = Boolean(command.muted);

    if (command.action === "play") {
      if (p && typeof p.play === "function") {
        p.play();
      } else {
        await new Promise((resolve) => {
          window.setTimeout(resolve, 40 + Math.random() * 60);
        });
        await video.play();
      }
    } else if (command.action === "pause") {
      if (p && typeof p.pause === "function") {
        p.pause();
      } else {
        video.pause();
      }
    } else if (command.action === "seekBy") {
      if (p && typeof p.seek === "function") {
        const current =
          typeof p.getCurrentTime === "function"
            ? p.getCurrentTime()
            : video.currentTime * 1000;
        p.seek(current + seconds * 1000);
      } else {
        await humanSeek(video, video.currentTime + seconds);
      }
    } else if (command.action === "seekTo") {
      if (p && typeof p.seek === "function") {
        p.seek(time * 1000);
      } else {
        await humanSeek(video, time);
      }
    } else if (command.action === "setVolume") {
      const vol = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 1;
      if (p && typeof p.setVolume === "function") {
        p.setVolume(vol);
      } else {
        video.volume = vol;
        video.muted = vol === 0;
      }
    } else if (command.action === "setMuted") {
      if (p && typeof p.setMuted === "function") {
        p.setMuted(muted);
      } else {
        video.muted = muted;
      }
    } else if (command.action === "toggleMuted") {
      if (p && typeof p.setMuted === "function") {
        const currentMuted = typeof p.isMuted === "function" ? p.isMuted() : video.muted;
        p.setMuted(!currentMuted);
      } else {
        video.muted = !video.muted;
      }
    }

    return {
      ok: true,
      currentTime: video.currentTime,
      duration: Number.isFinite(video.duration) ? video.duration : null,
      paused: video.paused,
      muted: video.muted,
      volume: video.volume,
    };
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window) {
      return;
    }
    if (event.origin && window.location.origin && event.origin !== window.location.origin) {
      return;
    }

    const command = event.data;
    const port = event.ports?.[0];

    if (command?.__hbHello && port) {
      port.postMessage({
        ok: true,
        _sid: sessionId,
      });
      return;
    }

    if (
      !command?.__hbCmd ||
      !command.id ||
      !command.action ||
      command._sid !== sessionId
    ) {
      return;
    }

    if (!port) {
      return;
    }

    if (!ALLOWED_BRIDGE_ACTIONS.has(command.action)) {
      port.postMessage({
        id: command.id,
        ok: false,
        message: `Unsupported bridge action: ${command.action}`,
      });
      return;
    }

    runVideoCommand(command)
      .then((result) => {
        port.postMessage({
          id: command.id,
          ...result,
        });
      })
      .catch((error) => {
        port.postMessage({
          id: command.id,
          ok: false,
          message: error?.message ?? "Video command failed.",
        });
      });
  });
})();
