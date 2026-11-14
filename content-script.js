(() => {
  const CONFIG = window[Symbol.for("_soc_cfg")] ?? {};
  const ALLOWED_HOSTS = CONFIG.allowedHosts ?? ["netflix.com", "www.netflix.com"];
  const BLOCKED_HOSTS = CONFIG.blockedHosts ?? [];
  const AUTO_START = CONFIG.autoStart !== false;
  const VIDEO_CONTROLS_CONFIG = CONFIG.videoControls ?? {};
  const VIDEO_CONTROLS_ENABLED = VIDEO_CONTROLS_CONFIG.enabled !== false;
  const VIDEO_CONTROL_MODE = VIDEO_CONTROLS_CONFIG.mode || "custom";
  const VIDEO_SELECTOR = VIDEO_CONTROLS_CONFIG.selector || "video";
  const AUTO_ATTACH_CONTROLS = VIDEO_CONTROLS_ENABLED && VIDEO_CONTROLS_CONFIG.autoAttach !== false;
  const PREFER_LARGEST_VIDEO = VIDEO_CONTROLS_CONFIG.preferLargest !== false;
  const HIDE_NATIVE_CONTROLS = VIDEO_CONTROLS_CONFIG.hideNativeControls === true;
  const AUTO_HIDE_CONTROLS = VIDEO_CONTROLS_CONFIG.autoHide !== false;
  const AUTO_HIDE_DELAY_MS = Number(VIDEO_CONTROLS_CONFIG.autoHideDelayMs) || 3000;
  const HIDE_CONTROLS_WHEN_PAUSED = VIDEO_CONTROLS_CONFIG.hideWhenPaused === true;
  const KEYBOARD_SHORTCUTS_ENABLED = VIDEO_CONTROLS_CONFIG.keyboardShortcuts !== false;
  const KEYBOARD_SEEK_SECONDS = Number(VIDEO_CONTROLS_CONFIG.seekSeconds) || 20;
  const LARGE_SEEK_SECONDS = Number(VIDEO_CONTROLS_CONFIG.largeSeekSeconds) || 60;
  const VOLUME_STEP = Number(VIDEO_CONTROLS_CONFIG.volumeStep) || 0.1;
  const CAPTIONS_ENABLED = VIDEO_CONTROLS_CONFIG.captionsEnabled !== false;
  const AUDIO_TRACKS_ENABLED = VIDEO_CONTROLS_CONFIG.audioTracksEnabled !== false;
  const PAGE_BRIDGE_ENABLED = VIDEO_CONTROLS_CONFIG.pageBridge !== false;
  const ISOLATED_WORLD_FALLBACK = VIDEO_CONTROLS_CONFIG.isolatedWorldFallback === true;
  const PAGE_PLAYER_API_NAMES = VIDEO_CONTROLS_CONFIG.pagePlayerApiNames ?? [];
  const PLAY_ON_ATTACH = VIDEO_CONTROLS_CONFIG.playOnAttach === true;
  const FULLSCREEN_CONTAINER_SELECTOR = VIDEO_CONTROLS_CONFIG.fullscreenContainerSelector || "";
  const OVERLAY_Z_INDEX = Number(VIDEO_CONTROLS_CONFIG.zIndex) || (2147480000 + Math.floor(Math.random() * 3000));
  const LOADED_KEY = Symbol.for("_soc");

  // Inline SVG icons
  const SVG_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
  const SVG_PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';
  const SVG_REWIND = '<svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>';
  const SVG_FORWARD = '<svg viewBox="0 0 24 24"><path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z"/></svg>';
  const SVG_VOLUME_HIGH = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';
  const SVG_VOLUME_OFF = '<svg viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>';
  const SVG_CAPTIONS = '<svg viewBox="0 0 24 24"><path d="M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z"/></svg>';
  const SVG_AUDIO = '<svg viewBox="0 0 24 24"><path d="M12 2a9 9 0 0 0-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h3c1.66 0 3-1.34 3-3v-7a9 9 0 0 0-9-9z"/></svg>';
  const SVG_FULLSCREEN = '<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>';
  const SVG_CHECK = '<svg viewBox="0 0 24 24" style="width:14px;height:14px;fill:currentColor;"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';

  if (window[LOADED_KEY]) {
    return;
  }

  Object.defineProperty(window, LOADED_KEY, {
    value: true,
    writable: false,
    enumerable: false,
    configurable: false
  });

  function traceTx(txId, boundary, step, detail = {}) {
    if (!CONFIG?.videoControls?.debug && !window.__HOS_DEBUG__) return;
    const sanitized = { ...detail };
    delete sanitized._sid;
    delete sanitized.token;
    delete sanitized.credentials;
    console.log(`[HOS-Tx:${txId}] [${boundary}] ${step}`, sanitized);
  }

  // ==========================================
  // 1. LISTENER REGISTRY SUBSYSTEM
  // ==========================================
  class ListenerRegistry {
    constructor() {
      this.cleanups = [];
    }
    add(target, event, handler, options) {
      if (!target || typeof target.addEventListener !== "function") return;
      target.addEventListener(event, handler, options);
      this.cleanups.push(() => {
        try {
          target.removeEventListener(event, handler, options);
        } catch (_e) {}
      });
    }
    cleanup() {
      while (this.cleanups.length) {
        try {
          this.cleanups.pop()();
        } catch (_e) {}
      }
    }
  }

  const globalListeners = new ListenerRegistry();
  const videoListeners = new ListenerRegistry();
  const uiListeners = new ListenerRegistry();

  // ==========================================
  // 2. CENTRAL PLAYER STATE
  // ==========================================
  const playerState = {
    video: null,
    sessionId: null,
    cadmiumSessionId: null,
    isWatching: false,
    bridgeRequestId: 0,
    bridgeToken: null,
    bridgeSessionId: null,
    bridgeSessionPromise: null,
    isDraggingSeek: false,
    maintenanceTimer: null,
    pendingMaintenance: false,
    activeMenu: null, // null | 'subtitles' | 'audio'
    capabilities: {
      playback: true,
      seeking: true,
      volume: true,
      fullscreen: true,
      captions: false,
      subtitleLanguages: false,
      audioTracks: false,
      audioDescription: false
    },
    captionsEnabled: false,
    selectedSubtitle: null,
    subtitleTracks: [],
    selectedAudio: null,
    audioTracks: [],
    controls: {
      host: null,
      root: null,
      refs: null,
      attached: false,
      hideTimer: null,
      visible: true,
      originalNativeControls: null,
      originalCursor: null
    },
    lastUiState: {
      toggleSvg: "",
      toggleAria: "",
      seekValue: "",
      progressWidth: "",
      timeText: "",
      muteSvg: "",
      muteAria: "",
      volumeValue: "",
      hoverTimeLeft: "",
      hoverTimeText: "",
      captionsActive: false,
      captionsVisible: true,
      audioVisible: true,
      hostDisplay: "",
      hostLeft: "",
      hostTop: "",
      hostWidth: "",
      hostHeight: ""
    }
  };

  // ==========================================
  // 3. PERFORMANCE ENGINE (Zero Jank Architecture)
  // ==========================================
  const performanceState = {
    hudVisible: false,
    menuOpen: false,
    videoPlaying: false,
    pendingSync: false,
    pendingPosition: false,
    pendingHover: false,
    pendingPointer: false,
    cachedVideoRect: null,
    rectCacheTime: 0,
    pendingSeekDelta: 0,
    seekDebounceTimer: null,
    pendingTracksPromise: null,
    rAFSyncId: null,
    rAFPositionId: null,
    rAFHoverId: null,
    rAFPointerId: null,
    lifecycleGeneration: 0
  };

  function getVideoRect(force = false) {
    const now = performance.now();
    if (!force && performanceState.cachedVideoRect && (now - performanceState.rectCacheTime < 1500)) {
      return performanceState.cachedVideoRect;
    }
    const video = getCurrentVideo();
    if (!video || !document.documentElement.contains(video)) {
      performanceState.cachedVideoRect = null;
      return null;
    }
    performanceState.cachedVideoRect = video.getBoundingClientRect();
    performanceState.rectCacheTime = now;
    return performanceState.cachedVideoRect;
  }

  function invalidateVideoRect() {
    performanceState.cachedVideoRect = null;
    performanceState.rectCacheTime = 0;
  }

  // ==========================================
  // 4. HOST WHITELISTING & VALIDATION
  // ==========================================
  function normalizeHost(host) {
    return String(host).trim().toLowerCase();
  }

  function hostMatches(hosts) {
    const currentHost = normalizeHost(window.location.hostname);
    return hosts.some((host) => {
      let normalizedHost = normalizeHost(host);
      if (normalizedHost.startsWith("https://")) {
        normalizedHost = normalizedHost.replace("https://", "");
      } else if (normalizedHost.startsWith("http://")) {
        normalizedHost = normalizedHost.replace("http://", "");
      }
      normalizedHost = normalizedHost.split("/")[0].trim();

      if (!normalizedHost) return false;
      if (normalizedHost.startsWith("*.")) {
        const rootHost = normalizedHost.slice(2);
        return currentHost.endsWith(`.${rootHost}`);
      }
      return currentHost === normalizedHost || currentHost.endsWith(`.${normalizedHost}`);
    });
  }

  function isAllowedPage() {
    if (hostMatches(BLOCKED_HOSTS)) {
      return false;
    }
    return hostMatches(ALLOWED_HOSTS);
  }

  function ensureAllowedPage() {
    if (!isAllowedPage()) {
      return {
        ok: false,
        message: `Host not allowed: ${window.location.hostname}`
      };
    }
    return { ok: true };
  }


  // ==========================================
  // 6. VIDEO DISCOVERY & HUD POSITIONING
  // ==========================================
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return "0:00";
    }
    const rounded = Math.floor(seconds);
    const hours = Math.floor(rounded / 3600);
    const minutes = Math.floor((rounded % 3600) / 60);
    const remainingSeconds = String(rounded % 60).padStart(2, "0");

    if (hours > 0) {
      const paddedMinutes = String(minutes).padStart(2, "0");
      return `${hours}:${paddedMinutes}:${remainingSeconds}`;
    }
    return `${minutes}:${remainingSeconds}`;
  }

  function isUsableVideo(video) {
    if (!(video instanceof HTMLVideoElement)) {
      return false;
    }
    // Fast path: check clientWidth/clientHeight or cached rect without forced reflow
    const width = video.clientWidth || video.videoWidth || 0;
    const height = video.clientHeight || video.videoHeight || 0;
    return width >= 120 && height >= 80;
  }

  function getConfiguredVideo() {
    // Fast path: if current video is still valid and in DOM, retain it!
    if (playerState.video && document.documentElement.contains(playerState.video) && isUsableVideo(playerState.video)) {
      return playerState.video;
    }

    let videos = [];
    try {
      videos = [...document.querySelectorAll(VIDEO_SELECTOR)].filter(isUsableVideo);
    } catch (_error) {
      return null;
    }

    if (!videos.length) {
      return null;
    }

    if (!PREFER_LARGEST_VIDEO) {
      return videos[0];
    }

    return videos.sort((first, second) => {
      const firstArea = (first.clientWidth || 0) * (first.clientHeight || 0);
      const secondArea = (second.clientWidth || 0) * (second.clientHeight || 0);
      return secondArea - firstArea;
    })[0];
  }

  function getCurrentVideo() {
    return playerState.video;
  }

  function getVideoContainer(video) {
    if (FULLSCREEN_CONTAINER_SELECTOR) {
      const configuredContainer = video.closest(FULLSCREEN_CONTAINER_SELECTOR);
      if (configuredContainer instanceof HTMLElement) {
        return configuredContainer;
      }
    }
    return video.parentElement ?? document.documentElement;
  }

  function placeControlsHost(video, forcedParent = null) {
    const host = playerState.controls.host;
    if (!host) return;

    const fullscreenElement = document.fullscreenElement;
    let parent = forcedParent;

    if (!parent && fullscreenElement && fullscreenElement !== video && fullscreenElement.contains(video)) {
      parent = fullscreenElement;
    }
    if (!parent) {
      parent = document.documentElement;
    }
    if (host.parentElement !== parent) {
      parent.append(host);
    }
  }

  function updateControlsPosition() {
    const video = getCurrentVideo();
    const host = playerState.controls.host;
    const last = playerState.lastUiState;

    if (!video || !host || !document.documentElement.contains(video)) {
      if (host && last.hostDisplay !== "none") {
        host.style.display = "none";
        last.hostDisplay = "none";
      }
      return;
    }

    placeControlsHost(video);

    const rect = getVideoRect(true);
    if (!rect) {
      if (last.hostDisplay !== "none") {
        host.style.display = "none";
        last.hostDisplay = "none";
      }
      return;
    }

    const isVisible = rect.width >= 120 && rect.height >= 80 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;

    if (!isVisible) {
      if (last.hostDisplay !== "none") {
        host.style.display = "none";
        last.hostDisplay = "none";
      }
      return;
    }

    const targetDisplay = "block";
    const targetLeft = `${Math.max(rect.left, 0)}px`;
    const targetTop = `${Math.max(rect.top, 0)}px`;
    const targetWidth = `${Math.min(rect.width, window.innerWidth)}px`;
    const targetHeight = `${Math.min(rect.height, window.innerHeight)}px`;

    // Strict batching: only write to styles if values changed
    if (last.hostDisplay !== targetDisplay) { host.style.display = targetDisplay; last.hostDisplay = targetDisplay; }
    if (last.hostLeft !== targetLeft) { host.style.left = targetLeft; last.hostLeft = targetLeft; }
    if (last.hostTop !== targetTop) { host.style.top = targetTop; last.hostTop = targetTop; }
    if (last.hostWidth !== targetWidth) { host.style.width = targetWidth; last.hostWidth = targetWidth; }
    if (last.hostHeight !== targetHeight) { host.style.height = targetHeight; last.hostHeight = targetHeight; }
  }

  function scheduleControlsPosition() {
    if (performanceState.pendingPosition) {
      return;
    }
    performanceState.pendingPosition = true;

    performanceState.rAFPositionId = window.requestAnimationFrame(() => {
      performanceState.pendingPosition = false;
      performanceState.rAFPositionId = null;
      updateControlsPosition();
    });
  }

  // ==========================================
  // 7. BRIDGE MESSAGING & COALESCING
  // ==========================================
  function getBridgeSessionId() {
    if (playerState.bridgeToken) {
      return Promise.resolve(playerState.bridgeToken);
    }
    if (playerState.bridgeSessionId && !playerState.bridgeSessionId.startsWith("watch-")) {
      playerState.bridgeToken = playerState.bridgeSessionId;
      return Promise.resolve(playerState.bridgeToken);
    }

    try {
      const sharedSessionId = window[Symbol.for("_hb_sid")];
      if (sharedSessionId) {
        playerState.bridgeToken = sharedSessionId;
        playerState.bridgeSessionId = sharedSessionId;
        return Promise.resolve(sharedSessionId);
      }
    } catch (_error) {}

    if (playerState.bridgeSessionPromise) {
      return playerState.bridgeSessionPromise;
    }

    const { port1, port2 } = new MessageChannel();

    playerState.bridgeSessionPromise = new Promise((resolve) => {
      const timeoutId = window.setTimeout(() => {
        port1.close();
        playerState.bridgeSessionPromise = null;
        resolve(null);
      }, 900);

      port1.onmessage = (event) => {
        window.clearTimeout(timeoutId);
        port1.close();
        playerState.bridgeSessionPromise = null;

        const token = event.data?._sid || null;
        playerState.bridgeToken = token;
        playerState.bridgeSessionId = token;
        resolve(token);
      };

      const targetOrigin =
        window.location.origin && window.location.origin.startsWith("http")
          ? window.location.origin
          : "*";
      window.postMessage({ __hbHello: true }, targetOrigin, [port2]);
    });

    return playerState.bridgeSessionPromise;
  }

  async function runPageBridgeVideoCommand(action, payload = {}) {
    if (!PAGE_BRIDGE_ENABLED) {
      return { ok: false, message: "Page bridge disabled." };
    }

    const id = `hos-${Date.now()}-${playerState.bridgeRequestId += 1}`;
    const bridgeToken = await getBridgeSessionId();

    if (!bridgeToken) {
      return { ok: false, message: "Bridge not loaded." };
    }

    const { port1, port2 } = new MessageChannel();

    return new Promise((resolve) => {
      const timeoutId = window.setTimeout(() => {
        port1.close();
        resolve({ ok: false, message: "Page bridge did not respond." });
      }, 1500);

      port1.onmessage = (event) => {
        window.clearTimeout(timeoutId);
        port1.close();
        resolve(event.data);
      };

      const targetOrigin =
        window.location.origin && window.location.origin.startsWith("http")
          ? window.location.origin
          : "*";

      window.postMessage(
        {
          __hbCmd: true,
          _sid: bridgeToken,
          id,
          action,
          sessionId: payload.sessionId || playerState.cadmiumSessionId || playerState.sessionId,
          selector: VIDEO_SELECTOR,
          apiNames: PAGE_PLAYER_API_NAMES,
          ...payload
        },
        targetOrigin,
        [port2]
      );
    });
  }

  function runDirectVideoCommand(action, payload = {}) {
    const video = getCurrentVideo();
    if (!video) {
      return Promise.resolve({ ok: false, message: "No video attached." });
    }

    if (action === "play") {
      return video.play()
        .then(() => ({ ok: true }))
        .catch((error) => ({ ok: false, message: error?.message ?? "Play failed." }));
    }

    if (action === "pause") {
      video.pause();
    } else if (action === "seekBy") {
      const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
      video.currentTime = Math.min(duration, Math.max(0, video.currentTime + (Number(payload.seconds) || 0)));
    } else if (action === "seekTo") {
      const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
      video.currentTime = Math.min(duration, Math.max(0, Number(payload.time) || 0));
    } else if (action === "setVolume") {
      video.volume = Math.min(1, Math.max(0, Number(payload.volume)));
      video.muted = video.volume === 0;
    } else if (action === "setMuted") {
      video.muted = Boolean(payload.muted);
    } else if (action === "toggleMuted") {
      video.muted = !video.muted;
    }

    return Promise.resolve({
      ok: true,
      currentTime: video.currentTime,
      duration: Number.isFinite(video.duration) ? video.duration : null,
      paused: video.paused,
      muted: video.muted,
      volume: video.volume
    });
  }

  function runVideoCommand(action, payload = {}) {
    return runPageBridgeVideoCommand(action, payload)
      .then((result) => {
        if (result.ok) {
          return result;
        }
        if (PAGE_BRIDGE_ENABLED && !ISOLATED_WORLD_FALLBACK) {
          return result;
        }
        return runDirectVideoCommand(action, payload);
      })
      .finally(() => {
        syncControls();
      });
  }

  // ==========================================
  // 8. HIGH-PERFORMANCE PLAYBACK & SEEK COALESCING
  // ==========================================
  function togglePlayPause() {
    const video = getCurrentVideo();
    if (!video) return;

    if (video.paused) {
      runVideoCommand("play").then(() => {
        wakeActiveControls();
      });
    } else {
      runVideoCommand("pause").then(() => {
        wakeActiveControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED });
      });
    }
  }

  // Coalesced relative seeking: rapid arrow key presses aggregate into one single seek
  function seekRelative(seconds) {
    const video = getCurrentVideo();
    if (!video) return false;

    wakeActiveControls();
    performanceState.pendingSeekDelta += seconds;

    // Fast visual feedback
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const prospectiveTime = Math.max(0, Math.min(duration, video.currentTime + performanceState.pendingSeekDelta));
    if (playerState.controls.refs?.time && duration > 0) {
      playerState.controls.refs.time.textContent = `${formatTime(prospectiveTime)} / ${formatTime(duration)}`;
    }
    if (playerState.controls.refs?.progressFill && duration > 0) {
      const pct = `${(prospectiveTime / duration) * 100}%`;
      playerState.controls.refs.progressFill.style.width = pct;
      if (playerState.controls.refs?.progressThumb) {
        playerState.controls.refs.progressThumb.style.left = pct;
      }
    }

    if (performanceState.seekDebounceTimer) {
      window.clearTimeout(performanceState.seekDebounceTimer);
    }

    performanceState.seekDebounceTimer = window.setTimeout(() => {
      const delta = performanceState.pendingSeekDelta;
      performanceState.pendingSeekDelta = 0;
      performanceState.seekDebounceTimer = null;
      runVideoCommand("seekBy", { seconds: delta }).then(() => {
        wakeActiveControls();
      });
    }, 140);

    return true;
  }

  function seekAbsolute(time) {
    const video = getCurrentVideo();
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return false;

    const clampedTime = Math.max(0, Math.min(video.duration, Number(time) || 0));
    wakeActiveControls();
    runVideoCommand("seekTo", { time: clampedTime }).then(() => {
      wakeActiveControls();
    });
    return true;
  }

  function setVolume(value) {
    const video = getCurrentVideo();
    if (!video) return;

    const clampedVolume = Math.min(1, Math.max(0, Number(value)));
    wakeActiveControls();
    runVideoCommand("setVolume", { volume: clampedVolume });
    syncControls();
  }

  function adjustVolume(delta) {
    const video = getCurrentVideo();
    if (!video) return;

    const currentVolume = video.muted ? 0 : video.volume;
    const targetVolume = Math.min(1, Math.max(0, currentVolume + delta));
    setVolume(targetVolume);
  }

  function toggleMute() {
    const video = getCurrentVideo();
    if (!video) return;

    wakeActiveControls();
    runVideoCommand("setMuted", { muted: !video.muted });
    syncControls();
  }

  function toggleFullscreen() {
    const video = getCurrentVideo();
    if (!video) return;

    if (document.fullscreenElement) {
      document.exitFullscreen?.();
      return;
    }

    wakeActiveControls();
    const fullscreenTarget = getVideoContainer(video);
    placeControlsHost(video, fullscreenTarget);
    fullscreenTarget.requestFullscreen?.();
  }

  function getNativeAudioSubtitleButton() {
    return document.querySelector(
      "button[data-uia='control-audio-subtitle'], button[aria-label*='Audio & Subtitles' i], button[aria-label*='audio and subtitle' i], button[aria-label*='Subtitles' i]"
    );
  }

  // ==========================================
  // 8. CANONICAL TRACK PIPELINE & DEDUPLICATION
  // ==========================================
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

  function isNoneTrack(track) {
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
    if (track.displayName && /\[original\]/i.test(track.displayName)) score += 30;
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
        if (isForcedTrack(other) || isNoneTrack(other)) return false;
        const otherLang = normalizeLanguage(other.bcp47 || other.language);
        const otherLabel = normalizeLabel(
          other.displayName || other.name || other.label,
        );
        return otherLang === lang && otherLabel === label;
      })
    );
  }

  function normalizeSubtitleType(trackType) {
    if (!trackType) return "subtitles";
    const t = String(trackType).toLowerCase().trim();
    // Treat primary/standard/closedcaptions/cc/assistive/sdh variants as equivalent to subtitles
    // for identity purposes. Netflix Cadmium often returns both a "subtitles" (PRIMARY)
    // and "ASSISTIVE" (or "closedcaptions") track for the same language—they
    // represent the same selectable content and must collapse to one menu entry.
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

  function getSubtitleIdentityKey(track) {
    if (track.isNone || isNoneTrack(track)) {
      return "sub:off";
    }
    const normLabel = normalizeLabel(track.displayName || "");
    const normLang = normalizeLanguage(track.bcp47 || track.language || "");
    const type = isForcedTrack(track) ? "forced" : normalizeSubtitleType(track.trackType);
    return `sub|${normLang}|${normLabel}|${type}`;
  }

  function getAudioIdentityKey(track) {
    const normLang = normalizeLanguage(track.bcp47 || track.language || "");
    const chKey = (typeof track.channels === "string" && track.channels)
      ? track.channels
      : (getAudioChannelLayout(track) || "default");
    const adKey = track.isAudioDescription ? "ad" : "std";
    // Strip annotations like [Original] from label so redundant representations merge,
    // while keeping channel layouts (5.1 vs 2.0) and Audio Description completely distinct.
    const cleanLabel = normalizeLabel(track.displayName || "")
      .replace(/\[(?:original|cc)\]/gi, "")
      .trim();
    return `aud|${normLang}|${cleanLabel}|${chKey}|${adKey}`;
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

      // Filter out only shadow duplicates where a full normal track exists with the same label and language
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

    if (CONFIG?.videoControls?.debug || window.__HOS_DEBUG__) {
      debugTrackList("SUBTITLES", rawList, finalTracks);
    }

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

    // If multiple variants exist for the same base language label with different channel layouts,
    // format the label cleanly (e.g. "Hindi [Original] (5.1 Surround)" and "Hindi [Original] (Stereo 2.0)")
    const labelGroups = new Map();
    for (const t of validTracks) {
      if (t.isAudioDescription) continue;
      const baseKey = `${normalizeLanguage(t.bcp47 || t.language)}|${normalizeLabel(t.displayName)}`;
      if (!labelGroups.has(baseKey)) {
        labelGroups.set(baseKey, []);
      }
      labelGroups.get(baseKey).push(t);
    }

    for (const group of labelGroups.values()) {
      if (group.length > 1) {
        for (const t of group) {
          const layout = getAudioChannelLayout(t);
          if (layout && !/\b5\.1\b|\b2\.0\b|\bstereo\b/i.test(t.displayName)) {
            t.displayName =
              layout === "5.1"
                ? `${t.displayName} (5.1 Surround)`
                : `${t.displayName} (Stereo 2.0)`;
          }
        }
      }
    }

    ensureSingleActiveTrack(validTracks, activeTrackId);

    if (CONFIG?.videoControls?.debug || window.__HOS_DEBUG__) {
      debugTrackList("AUDIO", rawList, validTracks);
    }

    return validTracks;
  }

  function debugTrackList(type, rawTracks, canonicalTracks) {
    const rawCount = Array.isArray(rawTracks) ? rawTracks.length : 0;
    const canonicalCount = Array.isArray(canonicalTracks) ? canonicalTracks.length : 0;
    console.groupCollapsed(`[HOS Track Pipeline] ${type} — Raw: ${rawCount}, Canonical: ${canonicalCount}`);
    console.log("Raw Tracks:", rawTracks);
    console.log("Canonical Tracks:", canonicalTracks);
    console.groupEnd();
  }

  // Lazy Track Discovery with Request Coalescing and Strict Source Separation
  async function refreshPlayerCapabilitiesAndTracks() {
    if (performanceState.pendingTracksPromise) {
      return performanceState.pendingTracksPromise;
    }

    performanceState.pendingTracksPromise = (async () => {
      let cadmiumSubtitlesSuccess = false;
      let cadmiumAudioSuccess = false;

      try {
        const stateResult = await runPageBridgeVideoCommand("getState");
        if (stateResult.ok) {
          if (stateResult.sessionId && stateResult.sessionId !== playerState.cadmiumSessionId) {
            playerState.cadmiumSessionId = stateResult.sessionId;
            playerState.sessionId = stateResult.sessionId;
            playerState.subtitleTracks = [];
            playerState.audioTracks = [];
            playerState.selectedSubtitle = null;
            playerState.selectedAudio = null;
          }

          if (stateResult.capabilities) {
            playerState.capabilities = {
              ...playerState.capabilities,
              ...stateResult.capabilities,
            };
          }

          // 1. Cadmium Subtitles
          if (
            stateResult.subtitles &&
            Array.isArray(stateResult.subtitles.tracks) &&
            stateResult.subtitles.tracks.length > 0
          ) {
            const rawSubs = stateResult.subtitles.tracks;
            const selSub = stateResult.subtitles.selected;
            const activeSubId = selSub
              ? selSub.isNone
                ? "off"
                : selSub.id
              : playerState.captionsEnabled
                ? null
                : "off";

            playerState.subtitleTracks = deduplicateSubtitleTracks(rawSubs, activeSubId);
            const activeSub = playerState.subtitleTracks.find((t) => t.isSelected);
            playerState.selectedSubtitle = activeSub || null;
            playerState.captionsEnabled = Boolean(activeSub && !activeSub.isNone);
            playerState.capabilities.captions = true;
            playerState.capabilities.subtitleLanguages = true;
            cadmiumSubtitlesSuccess = true;
          }

          // 2. Cadmium Audio
          if (
            stateResult.audio &&
            Array.isArray(stateResult.audio.tracks) &&
            stateResult.audio.tracks.length > 0
          ) {
            const rawAudio = stateResult.audio.tracks;
            const selAudio = stateResult.audio.selected;
            const activeAudId = selAudio ? selAudio.id : null;

            playerState.audioTracks = deduplicateAudioTracks(rawAudio, activeAudId);
            const activeAud = playerState.audioTracks.find((t) => t.isSelected);
            playerState.selectedAudio = activeAud || null;
            playerState.capabilities.audioTracks = true;
            playerState.capabilities.audioDescription = playerState.audioTracks.some(
              (t) => t.isAudioDescription,
            );
            cadmiumAudioSuccess = true;
          }
        }
      } catch (_e) {}

      // HTML5 video.textTracks fallback ONLY if Cadmium failed / returned no tracks
      if (!cadmiumSubtitlesSuccess) {
        const video = getCurrentVideo();
        if (video && video.textTracks && video.textTracks.length > 0) {
          const rawHtml5 = [];
          for (let i = 0; i < video.textTracks.length; i++) {
            const tt = video.textTracks[i];
            rawHtml5.push({
              id: `html5-${i}`,
              sourceId: `html5-${i}`,
              displayName: tt.label || tt.language || `Track ${i + 1}`,
              language: tt.language || "",
              bcp47: tt.language || "",
              isSelected: tt.mode === "showing",
              isNone: false,
              trackType: tt.kind || "subtitles",
              sourcePriority: TRACK_SOURCE_PRIORITY.html5,
              source: "html5",
            });
          }

          playerState.subtitleTracks = deduplicateSubtitleTracks(rawHtml5, null);
          const activeSub = playerState.subtitleTracks.find((t) => t.isSelected);
          playerState.selectedSubtitle = activeSub || null;
          playerState.captionsEnabled = Boolean(activeSub && !activeSub.isNone);
          playerState.capabilities.captions = true;
          playerState.capabilities.subtitleLanguages = true;
        } else {
          // Native Netflix UI fallback
          if (getNativeAudioSubtitleButton()) {
            playerState.capabilities.captions = true;
            playerState.capabilities.subtitleLanguages = true;
          }
        }
      }

      if (!cadmiumAudioSuccess && getNativeAudioSubtitleButton()) {
        playerState.capabilities.audioTracks = true;
      }

      updateMenuVisibilityAndBadges();
      performanceState.pendingTracksPromise = null;
    })();

    return performanceState.pendingTracksPromise;
  }

  function toggleCaptions() {
    wakeActiveControls();

    const nonOffTracks = playerState.subtitleTracks.filter((t) => !t.isNone);

    if (nonOffTracks.length === 0) {
      const nativeBtn = getNativeAudioSubtitleButton();
      if (nativeBtn) {
        nativeBtn.click();
        return;
      }
      refreshPlayerCapabilitiesAndTracks().then(() => {
        toggleCaptions();
      });
      return;
    }

    if (playerState.captionsEnabled) {
      setSubtitleTrack("off");
    } else {
      const target =
        playerState.selectedSubtitle && !playerState.selectedSubtitle.isNone
          ? playerState.selectedSubtitle
          : nonOffTracks[0];

      if (target) {
        setSubtitleTrack(target.id);
      } else {
        openMenu("subtitles");
      }
    }
  }

  function setSubtitleTrack(trackId, txId) {
    if (!txId) txId = `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    traceTx(txId, "Boundary A: UI Event", "User clicked subtitle option", { trackId });
    wakeActiveControls();
    closeMenus();

    const selectedObj = playerState.subtitleTracks.find((t) => String(t.id) === String(trackId));
    traceTx(txId, "Boundary B: Content Script", "Processing subtitle selection", {
      requestedTrackId: trackId,
      foundCanonical: Boolean(selectedObj),
      canonicalId: selectedObj?.id,
      sourceId: selectedObj?.sourceId,
      displayName: selectedObj?.displayName,
      cadmiumSessionId: playerState.cadmiumSessionId || playerState.sessionId,
    });

    if (trackId === "off" || selectedObj?.isNone) {
      traceTx(txId, "Boundary C: Bridge Dispatch", "Sending setSubtitle (Off) to bridge", {
        action: "setSubtitle",
        trackId: "off",
        txId,
      });
      runPageBridgeVideoCommand("setSubtitle", {
        txId,
        trackId: "off",
        sourceId: selectedObj?.sourceId,
        sessionId: playerState.cadmiumSessionId || playerState.sessionId,
        isNone: true,
      }).then((res) => {
        traceTx(txId, "Boundary C: Bridge Response", "Received bridge response for setSubtitle (Off)", {
          ok: res?.ok,
          verified: res?.verified,
          status: res?.ok ? (res.verified ? "OFF_CONFIRMED" : "STATE_UNCONFIRMED") : (res?.message ? "PLAYER_OPERATION_FAILED" : "BRIDGE_FAILED"),
        });
        if (res && res.ok) {
          playerState.captionsEnabled = false;
          if (res.subtitles && Array.isArray(res.subtitles.tracks)) {
            playerState.subtitleTracks = deduplicateSubtitleTracks(res.subtitles.tracks, "off");
          } else {
            ensureSingleActiveTrack(playerState.subtitleTracks, "off");
          }
          playerState.selectedSubtitle = playerState.subtitleTracks.find((t) => t.isNone) || null;
        } else {
          const nativeBtn = getNativeAudioSubtitleButton();
          if (nativeBtn) nativeBtn.click();
        }
        // Safety: ensure all HTML5 textTracks are disabled on Off
        const video = getCurrentVideo();
        if (video && video.textTracks) {
          for (let i = 0; i < video.textTracks.length; i++) {
            video.textTracks[i].mode = "disabled";
          }
        }
        traceTx(txId, "Boundary E: UI Reconciliation", "UI state reconciled for Off", {
          captionsEnabled: playerState.captionsEnabled,
          activeSubtitle: playerState.selectedSubtitle?.displayName,
        });
        syncControls();
      });
      return;
    }

    if (String(trackId).startsWith("html5-")) {
      const video = getCurrentVideo();
      if (video && video.textTracks) {
        const idx = parseInt(trackId.replace("html5-", ""), 10);
        for (let i = 0; i < video.textTracks.length; i++) {
          video.textTracks[i].mode = i === idx ? "showing" : "disabled";
        }
        playerState.captionsEnabled = true;
        ensureSingleActiveTrack(playerState.subtitleTracks, trackId);
        playerState.selectedSubtitle = playerState.subtitleTracks.find((t) => t.id === trackId) || null;
        traceTx(txId, "Boundary E: UI Reconciliation", "HTML5 textTrack mode showing", { trackId });
        syncControls();
      }
      return;
    }

    // When selecting a Cadmium track, ensure any HTML5 text tracks are disabled to prevent collision
    const v = getCurrentVideo();
    if (v && v.textTracks) {
      for (let i = 0; i < v.textTracks.length; i++) {
        v.textTracks[i].mode = "disabled";
      }
    }

    traceTx(txId, "Boundary C: Bridge Dispatch", "Sending setSubtitle to bridge", {
      action: "setSubtitle",
      trackId,
      sourceId: selectedObj?.sourceId,
      displayName: selectedObj?.displayName,
      txId,
    });

    runPageBridgeVideoCommand("setSubtitle", {
      txId,
      trackId,
      sourceId: selectedObj?.sourceId,
      sessionId: playerState.cadmiumSessionId || playerState.sessionId,
      bcp47: selectedObj?.bcp47,
      displayName: selectedObj?.displayName,
    }).then((res) => {
      traceTx(txId, "Boundary C: Bridge Response", "Received bridge response for setSubtitle", {
        ok: res?.ok,
        verified: res?.verified,
        status: res?.ok ? (res.verified ? "SELECTION_CONFIRMED" : "STATE_UNCONFIRMED") : (res?.message ? "PLAYER_OPERATION_FAILED" : "BRIDGE_FAILED"),
        activeTrack: res?.track,
      });
      if (res && res.ok) {
        playerState.captionsEnabled = true;
        if (res.subtitles && Array.isArray(res.subtitles.tracks)) {
          const rawActiveId = res.subtitles.selected?.id || trackId;
          playerState.subtitleTracks = deduplicateSubtitleTracks(res.subtitles.tracks, rawActiveId);
        } else {
          ensureSingleActiveTrack(playerState.subtitleTracks, trackId);
        }
        playerState.selectedSubtitle =
          playerState.subtitleTracks.find((t) => String(t.id) === String(trackId)) || null;
      } else {
        const nativeBtn = getNativeAudioSubtitleButton();
        if (nativeBtn) nativeBtn.click();
      }
      traceTx(txId, "Boundary E: UI Reconciliation", "UI state reconciled for subtitle", {
        captionsEnabled: playerState.captionsEnabled,
        activeSubtitle: playerState.selectedSubtitle?.displayName,
      });
      syncControls();
    });
  }

  function setAudioTrack(trackId, txId) {
    if (!txId) txId = `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    traceTx(txId, "Boundary A: UI Event", "User clicked audio option", { trackId });
    wakeActiveControls();
    closeMenus();

    const selectedObj = playerState.audioTracks.find((t) => String(t.id) === String(trackId));
    traceTx(txId, "Boundary B: Content Script", "Processing audio selection", {
      requestedTrackId: trackId,
      foundCanonical: Boolean(selectedObj),
      canonicalId: selectedObj?.id,
      sourceId: selectedObj?.sourceId,
      displayName: selectedObj?.displayName,
      cadmiumSessionId: playerState.cadmiumSessionId || playerState.sessionId,
    });

    traceTx(txId, "Boundary C: Bridge Dispatch", "Sending setAudio to bridge", {
      action: "setAudio",
      trackId,
      sourceId: selectedObj?.sourceId,
      displayName: selectedObj?.displayName,
      txId,
    });

    runPageBridgeVideoCommand("setAudio", {
      txId,
      trackId,
      sourceId: selectedObj?.sourceId,
      sessionId: playerState.cadmiumSessionId || playerState.sessionId,
      bcp47: selectedObj?.bcp47,
      displayName: selectedObj?.displayName,
    }).then((res) => {
      traceTx(txId, "Boundary C: Bridge Response", "Received bridge response for setAudio", {
        ok: res?.ok,
        verified: res?.verified,
        status: res?.ok ? (res.verified ? "AUDIO_CONFIRMED" : "STATE_UNCONFIRMED") : (res?.message ? "PLAYER_OPERATION_FAILED" : "BRIDGE_FAILED"),
        activeTrack: res?.track,
      });
      if (res && res.ok) {
        if (res.audio && Array.isArray(res.audio.tracks)) {
          const rawActiveId = res.audio.selected?.id || trackId;
          playerState.audioTracks = deduplicateAudioTracks(res.audio.tracks, rawActiveId);
        } else {
          ensureSingleActiveTrack(playerState.audioTracks, trackId);
        }
        playerState.selectedAudio =
          playerState.audioTracks.find((t) => String(t.id) === String(trackId)) || null;
      } else {
        const nativeBtn = getNativeAudioSubtitleButton();
        if (nativeBtn) nativeBtn.click();
      }
      traceTx(txId, "Boundary E: UI Reconciliation", "UI state reconciled for audio", {
        activeAudio: playerState.selectedAudio?.displayName,
      });
      syncControls();
    });
  }

  // ==========================================
  // 9. LAZY MENU UI (Subtitles & Audio)
  // ==========================================
  function closeMenus() {
    if (!playerState.activeMenu) return;
    playerState.activeMenu = null;
    performanceState.menuOpen = false;
    const refs = playerState.controls.refs;
    if (refs?.subtitlesMenu) refs.subtitlesMenu.hidden = true;
    if (refs?.audioMenu) refs.audioMenu.hidden = true;
  }

  function openMenu(menuType) {
    const refs = playerState.controls.refs;
    if (!refs) return;

    if (playerState.activeMenu === menuType) {
      closeMenus();
      return;
    }

    closeMenus();

    if (menuType === "subtitles") {
      const nonOffTracks = playerState.subtitleTracks.filter((t) => !t.isNone);
      if (nonOffTracks.length === 0) {
        refreshPlayerCapabilitiesAndTracks().then(() => {
          const recheckNonOff = playerState.subtitleTracks.filter((t) => !t.isNone);
          if (recheckNonOff.length === 0) {
            const nativeBtn = getNativeAudioSubtitleButton();
            if (nativeBtn) {
              closeMenus();
              nativeBtn.click();
              return;
            }
          }
          openMenu("subtitles");
        });
        return;
      }
      renderSubtitlesMenu();
      if (refs.subtitlesMenu) {
        positionMenu(refs.subtitlesMenu, refs.captions);
        refs.subtitlesMenu.hidden = false;
        playerState.activeMenu = "subtitles";
        performanceState.menuOpen = true;
        focusFirstMenuItem(refs.subtitlesMenu);
      }
    } else if (menuType === "audio") {
      if (playerState.audioTracks.length === 0) {
        refreshPlayerCapabilitiesAndTracks().then(() => {
          if (playerState.audioTracks.length === 0) {
            const nativeBtn = getNativeAudioSubtitleButton();
            if (nativeBtn) {
              closeMenus();
              nativeBtn.click();
              return;
            }
          }
          openMenu("audio");
        });
        return;
      }
      renderAudioMenu();
      if (refs.audioMenu) {
        positionMenu(refs.audioMenu, refs.audio);
        refs.audioMenu.hidden = false;
        playerState.activeMenu = "audio";
        performanceState.menuOpen = true;
        focusFirstMenuItem(refs.audioMenu);
      }
    }
  }

  function positionMenu(menuEl, anchorEl) {
    if (!menuEl || !anchorEl) return;
    menuEl.style.bottom = "calc(100% + 14px)";
    menuEl.style.top = "auto";
    menuEl.style.right = "0";
    menuEl.style.left = "auto";

    window.requestAnimationFrame(() => {
      const menuRect = menuEl.getBoundingClientRect();
      const surfaceRect = playerState.controls.refs?.surface?.getBoundingClientRect();

      if (menuRect.left < 10) {
        menuEl.style.left = "0";
        menuEl.style.right = "auto";
      }
      if (surfaceRect && menuRect.top < surfaceRect.top - 20) {
        menuEl.style.maxHeight = `${Math.max(160, surfaceRect.top - 40)}px`;
      }
    });
  }

  function focusFirstMenuItem(menuEl) {
    window.requestAnimationFrame(() => {
      const activeOrFirst =
        menuEl.querySelector(".menu-item.is-selected") || menuEl.querySelector(".menu-item");
      activeOrFirst?.focus();
    });
  }

  function renderSubtitlesMenu() {
    const refs = playerState.controls.refs;
    if (!refs?.subtitlesList) return;

    refs.subtitlesList.textContent = "";

    playerState.subtitleTracks.forEach((track) => {
      const isSelected = Boolean(track.isSelected);

      const item = document.createElement("button");
      item.type = "button";
      item.className = `menu-item ${isSelected ? "is-selected" : ""}`;
      item.setAttribute("role", "menuitemradio");
      item.setAttribute("aria-checked", isSelected ? "true" : "false");

      const checkSpan = document.createElement("span");
      checkSpan.className = "item-check";
      if (isSelected) {
        checkSpan.innerHTML = SVG_CHECK;
      }
      item.appendChild(checkSpan);

      const labelSpan = document.createElement("span");
      labelSpan.textContent = track.displayName || "";
      item.appendChild(labelSpan);

      item.addEventListener("click", () => setSubtitleTrack(track.id));
      refs.subtitlesList.appendChild(item);
    });
  }

  function renderAudioMenu() {
    const refs = playerState.controls.refs;
    if (!refs?.audioList) return;

    refs.audioList.textContent = "";

    playerState.audioTracks.forEach((track) => {
      const isSelected = Boolean(track.isSelected);

      const item = document.createElement("button");
      item.type = "button";
      item.className = `menu-item ${isSelected ? "is-selected" : ""}`;
      item.setAttribute("role", "menuitemradio");
      item.setAttribute("aria-checked", isSelected ? "true" : "false");

      const checkSpan = document.createElement("span");
      checkSpan.className = "item-check";
      if (isSelected) {
        checkSpan.innerHTML = SVG_CHECK;
      }
      item.appendChild(checkSpan);

      const labelSpan = document.createElement("span");
      labelSpan.textContent = track.displayName || "";
      item.appendChild(labelSpan);

      if (track.isAudioDescription) {
        const adBadge = document.createElement("span");
        adBadge.className = "badge-ad";
        adBadge.textContent = "AD";
        item.appendChild(adBadge);
      }

      item.addEventListener("click", () => setAudioTrack(track.id));
      refs.audioList.appendChild(item);
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateMenuVisibilityAndBadges() {
    const refs = playerState.controls.refs;
    if (!refs) return;

    const showCaptions = CAPTIONS_ENABLED && (playerState.capabilities.captions || Boolean(getNativeAudioSubtitleButton()));
    const showAudio = AUDIO_TRACKS_ENABLED && (playerState.capabilities.audioTracks || Boolean(getNativeAudioSubtitleButton()));

    if (refs.captionsAnchor) {
      refs.captionsAnchor.style.display = showCaptions ? "flex" : "none";
    }
    if (refs.audioAnchor) {
      refs.audioAnchor.style.display = showAudio ? "flex" : "none";
    }
  }

  // ==========================================
  // 10. SHADOW DOM HUD CONSTRUCTION
  // ==========================================
  function createControlsHost() {
    if (playerState.controls.host) {
      return;
    }

    const host = document.createElement("div");
    host.style.position = "fixed";
    host.style.left = "0";
    host.style.top = "0";
    host.style.width = "0";
    host.style.height = "0";
    host.style.zIndex = String(OVERLAY_Z_INDEX);
    host.style.pointerEvents = "none";
    host.style.display = "none";

    const globalStyle = document.createElement("style");
    globalStyle.textContent = `.hos-hide-cursor, .hos-hide-cursor * { cursor: none !important; }`;
    document.head.append(globalStyle);

    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        :host {
          color-scheme: dark;
          font-family: Inter, "Netflix Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          user-select: none;
        }

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        .surface {
          position: absolute;
          inset: auto 0 0 0;
          display: grid;
          grid-template-columns: auto auto auto 1fr auto auto auto auto auto;
          grid-template-areas: "play rewind forward progress time volume captions audio fullscreen";
          gap: 16px;
          align-items: center;
          padding: 40px 32px 24px 32px;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.4) 60%, rgba(0, 0, 0, 0) 100%);
          color: #ffffff;
          pointer-events: auto;
          opacity: 1;
          transition: opacity 250ms ease;
        }

        .surface.is-hidden {
          opacity: 0;
          pointer-events: none;
        }

        .progress-wrapper {
          grid-area: progress;
          position: absolute;
          top: 12px;
          left: 32px;
          right: 32px;
          display: flex;
          align-items: center;
          height: 16px;
          cursor: pointer;
        }
        
        .progress-track {
          position: relative;
          width: 100%;
          height: 4px;
          background: rgba(255, 255, 255, 0.3);
          border-radius: 2px;
          transition: height 0.1s ease;
        }
        
        .progress-wrapper:hover .progress-track {
          height: 8px;
        }

        .progress-fill {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          background: #e50914;
          border-radius: 2px;
          width: 0%;
          pointer-events: none;
        }
        
        .progress-thumb {
          position: absolute;
          top: 50%;
          width: 16px;
          height: 16px;
          background: #e50914;
          border-radius: 50%;
          transform: translate(-50%, -50%) scale(0);
          transition: transform 0.1s ease;
          pointer-events: none;
          box-shadow: 0 0 6px rgba(0,0,0,0.6);
        }
        
        .progress-wrapper:hover .progress-thumb {
          transform: translate(-50%, -50%) scale(1);
        }

        input[type="range"].seek-input {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          opacity: 0;
          cursor: pointer;
        }

        .ctrl-btn {
          background: transparent;
          border: none;
          color: #ffffff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 8px;
          border-radius: 4px;
          transition: transform 0.15s ease, color 0.15s ease, background 0.15s ease;
        }

        .ctrl-btn:hover {
          transform: scale(1.15);
          color: #ffffff;
        }

        .ctrl-btn:focus-visible {
          outline: 2px solid #e50914;
          outline-offset: 2px;
        }

        .ctrl-btn[data-active="true"] {
          color: #e50914;
        }

        svg {
          width: 26px;
          height: 26px;
          fill: currentColor;
          flex-shrink: 0;
        }

        .time {
          grid-area: time;
          color: #ffffff;
          font-size: 14px;
          font-variant-numeric: tabular-nums;
          font-weight: 500;
          text-shadow: 0 1px 3px rgba(0,0,0,0.8);
          white-space: nowrap;
        }

        .hover-time {
          position: absolute;
          top: -30px;
          transform: translateX(-50%);
          background: rgba(0, 0, 0, 0.85);
          color: white;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 13px;
          font-weight: 500;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.15s ease;
          white-space: nowrap;
          border: 1px solid rgba(255, 255, 255, 0.15);
        }

        .progress-wrapper:hover .hover-time {
          opacity: 1;
        }

        .seek-btn {
          position: relative;
        }

        .seek-text {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 10px;
          font-weight: 700;
          pointer-events: none;
        }

        .volume-container {
          grid-area: volume;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .volume-slider {
          width: 0;
          opacity: 0;
          transition: width 0.2s ease, opacity 0.2s ease;
          accent-color: #e50914;
          cursor: pointer;
        }

        .volume-container:hover .volume-slider,
        .volume-container:focus-within .volume-slider {
          width: 80px;
          opacity: 1;
        }

        .menu-anchor {
          position: relative;
          display: flex;
          align-items: center;
        }

        .popover-menu {
          position: absolute;
          bottom: calc(100% + 14px);
          right: 0;
          min-width: 180px;
          max-width: 300px;
          max-height: 280px;
          overflow-y: auto;
          background: rgba(18, 18, 18, 0.95);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.18);
          border-radius: 8px;
          padding: 8px 0;
          box-shadow: 0 10px 32px rgba(0, 0, 0, 0.85);
          z-index: 1000;
          color: #ffffff;
          font-size: 13px;
        }

        .popover-menu[hidden] {
          display: none !important;
        }

        .menu-header {
          padding: 6px 16px 8px 16px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          color: #a3a3a3;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          margin-bottom: 4px;
        }

        .menu-list {
          display: flex;
          flex-direction: column;
        }

        .menu-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 16px;
          cursor: pointer;
          background: transparent;
          border: none;
          width: 100%;
          text-align: left;
          color: #e5e5e5;
          font: inherit;
          font-size: 13px;
          transition: background 0.15s, color 0.15s;
        }

        .menu-item:hover, .menu-item:focus {
          background: rgba(255, 255, 255, 0.15);
          color: #ffffff;
          outline: none;
        }

        .menu-item.is-selected {
          color: #e50914;
          font-weight: 600;
        }

        .menu-item .item-check {
          width: 16px;
          height: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .badge-ad {
          display: inline-block;
          font-size: 9px;
          font-weight: 700;
          padding: 1px 4px;
          border-radius: 2px;
          background: #e50914;
          color: #fff;
          margin-left: 6px;
          text-transform: uppercase;
        }

        [data-role='toggle'] { grid-area: play; }
        [data-role='backward'] { grid-area: rewind; }
        [data-role='forward'] { grid-area: forward; }
        [data-role='subtitles-anchor'] { grid-area: captions; }
        [data-role='audio-anchor'] { grid-area: audio; }
        [data-role='fullscreen'] { grid-area: fullscreen; }

        button:focus-visible,
        input:focus-visible {
          outline: 2px solid #e50914;
          outline-offset: 2px;
        }

        @media (prefers-reduced-motion: reduce) {
          * {
            transition-duration: 0.001ms !important;
            animation-duration: 0.001ms !important;
          }
        }
      </style>

      <div class="surface">
        <div class="progress-wrapper">
          <div class="progress-track" data-role="progress-track">
            <div class="progress-fill" data-role="progress-fill"></div>
            <div class="progress-thumb" data-role="progress-thumb"></div>
          </div>
          <input type="range" class="seek-input" data-role="seek" min="0" max="1000" value="0" aria-label="Seek video">
          <div class="hover-time" data-role="hover-time">0:00</div>
        </div>
        
        <span class="time" data-role="time">0:00 / 0:00</span>
        
        <button type="button" data-role="toggle" aria-label="Play video" class="ctrl-btn">
          ${SVG_PLAY}
        </button>
        <button type="button" data-role="backward" aria-label="Skip backward ${KEYBOARD_SEEK_SECONDS} seconds" class="ctrl-btn seek-btn">
          ${SVG_REWIND}
          <span class="seek-text" data-role="seek-backward-text">${KEYBOARD_SEEK_SECONDS}</span>
        </button>
        <button type="button" data-role="forward" aria-label="Skip forward ${KEYBOARD_SEEK_SECONDS} seconds" class="ctrl-btn seek-btn">
          ${SVG_FORWARD}
          <span class="seek-text" data-role="seek-forward-text">${KEYBOARD_SEEK_SECONDS}</span>
        </button>

        <div class="volume-container">
          <button type="button" data-role="mute" aria-label="Mute video" class="ctrl-btn">
            ${SVG_VOLUME_HIGH}
          </button>
          <input class="volume-slider" type="range" data-role="volume" min="0" max="100" value="100" aria-label="Video volume">
        </div>

        <div class="menu-anchor" data-role="subtitles-anchor">
          <button type="button" data-role="captions" aria-label="Toggle subtitles" class="ctrl-btn">
            ${SVG_CAPTIONS}
          </button>
          <div class="popover-menu" data-role="subtitles-menu" role="menu" aria-label="Subtitles selection" hidden>
            <div class="menu-header">Subtitles</div>
            <div class="menu-list" data-role="subtitles-list"></div>
          </div>
        </div>

        <div class="menu-anchor" data-role="audio-anchor">
          <button type="button" data-role="audio" aria-label="Audio language" class="ctrl-btn">
            ${SVG_AUDIO}
          </button>
          <div class="popover-menu" data-role="audio-menu" role="menu" aria-label="Audio language selection" hidden>
            <div class="menu-header">Audio</div>
            <div class="menu-list" data-role="audio-list"></div>
          </div>
        </div>

        <button type="button" data-role="fullscreen" aria-label="Toggle fullscreen" class="ctrl-btn">
          ${SVG_FULLSCREEN}
        </button>
      </div>
    `;

    playerState.controls.host = host;
    playerState.controls.root = root;
    playerState.controls.refs = {
      surface: root.querySelector(".surface"),
      toggle: root.querySelector("[data-role='toggle']"),
      backward: root.querySelector("[data-role='backward']"),
      seek: root.querySelector("[data-role='seek']"),
      progressFill: root.querySelector("[data-role='progress-fill']"),
      progressThumb: root.querySelector("[data-role='progress-thumb']"),
      hoverTime: root.querySelector("[data-role='hover-time']"),
      forward: root.querySelector("[data-role='forward']"),
      time: root.querySelector("[data-role='time']"),
      mute: root.querySelector("[data-role='mute']"),
      volume: root.querySelector("[data-role='volume']"),
      captionsAnchor: root.querySelector("[data-role='subtitles-anchor']"),
      captions: root.querySelector("[data-role='captions']"),
      subtitlesMenu: root.querySelector("[data-role='subtitles-menu']"),
      subtitlesList: root.querySelector("[data-role='subtitles-list']"),
      audioAnchor: root.querySelector("[data-role='audio-anchor']"),
      audio: root.querySelector("[data-role='audio']"),
      audioMenu: root.querySelector("[data-role='audio-menu']"),
      audioList: root.querySelector("[data-role='audio-list']"),
      fullscreen: root.querySelector("[data-role='fullscreen']")
    };

    document.documentElement.append(host);
    installUiHandlers();
  }

  // ==========================================
  // 11. UI EVENT HANDLERS & TWO-PHASE SCRUBBING
  // ==========================================
  function installUiHandlers() {
    uiListeners.cleanup();
    const refs = playerState.controls.refs;
    if (!refs) return;

    uiListeners.add(refs.toggle, "click", () => {
      wakeActiveControls();
      togglePlayPause();
    });

    uiListeners.add(refs.backward, "click", () => {
      seekRelative(-KEYBOARD_SEEK_SECONDS);
    });

    uiListeners.add(refs.forward, "click", () => {
      seekRelative(KEYBOARD_SEEK_SECONDS);
    });

    // Two-phase timeline scrubbing: visual update only during input
    uiListeners.add(refs.seek, "input", () => {
      playerState.isDraggingSeek = true;
      const percent = Number(refs.seek.value) / 10;
      const progressWidth = `${percent}%`;
      if (refs.progressFill) refs.progressFill.style.width = progressWidth;
      if (refs.progressThumb) refs.progressThumb.style.left = progressWidth;
    });

    uiListeners.add(refs.seek, "change", () => {
      playerState.isDraggingSeek = false;
      const video = getCurrentVideo();
      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;

      const targetTime = (Number(refs.seek.value) / 1000) * video.duration;
      seekAbsolute(targetTime);
    });

    // Throttled hover calculation
    uiListeners.add(refs.seek, "mousemove", (event) => {
      if (performanceState.pendingHover) return;
      performanceState.pendingHover = true;
      const clientX = event.clientX;

      performanceState.rAFHoverId = window.requestAnimationFrame(() => {
        performanceState.pendingHover = false;
        performanceState.rAFHoverId = null;

        const video = getCurrentVideo();
        if (!video || !refs.hoverTime) return;

        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        if (duration === 0) return;

        const rect = refs.seek.getBoundingClientRect();
        const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const hoverTimeSecs = duration * percent;

        const hoverTimeText = formatTime(hoverTimeSecs);
        const hoverTimeLeft = `${percent * 100}%`;

        const last = playerState.lastUiState;
        if (last.hoverTimeText !== hoverTimeText) {
          refs.hoverTime.textContent = hoverTimeText;
          last.hoverTimeText = hoverTimeText;
        }
        if (last.hoverTimeLeft !== hoverTimeLeft) {
          refs.hoverTime.style.left = hoverTimeLeft;
          last.hoverTimeLeft = hoverTimeLeft;
        }
      });
    });

    uiListeners.add(refs.mute, "click", () => {
      toggleMute();
    });

    uiListeners.add(refs.volume, "input", () => {
      setVolume(Number(refs.volume.value) / 100);
    });

    uiListeners.add(refs.captions, "click", (event) => {
      event.stopPropagation();
      openMenu("subtitles");
    });

    uiListeners.add(refs.audio, "click", (event) => {
      event.stopPropagation();
      openMenu("audio");
    });

    uiListeners.add(refs.fullscreen, "click", () => {
      toggleFullscreen();
    });

    uiListeners.add(refs.surface, "pointermove", () => {
      wakeActiveControls();
    });
  }

  // ==========================================
  // 12. ADAPTIVE UI SYNCHRONIZER (Near-Zero Idle Work)
  // ==========================================
  function syncControls() {
    // If HUD is hidden, do NOT perform visual updates that cannot be seen!
    if (!performanceState.hudVisible) {
      return;
    }

    if (performanceState.pendingSync) return;
    performanceState.pendingSync = true;

    performanceState.rAFSyncId = window.requestAnimationFrame(() => {
      performanceState.pendingSync = false;
      performanceState.rAFSyncId = null;

      if (!performanceState.hudVisible) return;

      const video = getCurrentVideo();
      const refs = playerState.controls.refs;
      const last = playerState.lastUiState;

      if (!video || !refs) return;

      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const progress = duration > 0 ? Math.round((video.currentTime / duration) * 1000) : 0;

      // Play / Pause Icon
      const currentToggleSvg = video.paused ? SVG_PLAY : SVG_PAUSE;
      if (last.toggleSvg !== currentToggleSvg) {
        refs.toggle.innerHTML = currentToggleSvg;
        last.toggleSvg = currentToggleSvg;
      }
      const currentToggleAria = video.paused ? "Play video" : "Pause video";
      if (last.toggleAria !== currentToggleAria) {
        refs.toggle.setAttribute("aria-label", currentToggleAria);
        last.toggleAria = currentToggleAria;
      }

      // Seek Bar (only update if not dragging)
      if (!playerState.isDraggingSeek) {
        const seekValue = String(Math.min(1000, Math.max(0, progress)));
        if (last.seekValue !== seekValue) {
          refs.seek.value = seekValue;
          last.seekValue = seekValue;
        }

        const percent = duration > 0 ? (video.currentTime / duration) * 100 : 0;
        const progressWidth = `${percent}%`;
        if (last.progressWidth !== progressWidth) {
          if (refs.progressFill) refs.progressFill.style.width = progressWidth;
          if (refs.progressThumb) refs.progressThumb.style.left = progressWidth;
          last.progressWidth = progressWidth;
        }
      }

      // Time Text
      const timeText = `${formatTime(video.currentTime)} / ${formatTime(duration)}`;
      if (last.timeText !== timeText) {
        refs.time.textContent = timeText;
        last.timeText = timeText;
      }

      // Volume / Mute
      const isMuted = video.muted || video.volume === 0;
      const currentMuteSvg = isMuted ? SVG_VOLUME_OFF : SVG_VOLUME_HIGH;
      if (last.muteSvg !== currentMuteSvg) {
        refs.mute.innerHTML = currentMuteSvg;
        last.muteSvg = currentMuteSvg;
      }
      const currentMuteAria = isMuted ? "Unmute video" : "Mute video";
      if (last.muteAria !== currentMuteAria) {
        refs.mute.setAttribute("aria-label", currentMuteAria);
        last.muteAria = currentMuteAria;
      }
      const volumeValue = String(Math.round(video.volume * 100));
      if (last.volumeValue !== volumeValue) {
        refs.volume.value = volumeValue;
        last.volumeValue = volumeValue;
      }

      // Captions Active State
      const captionsActive = playerState.captionsEnabled;
      if (last.captionsActive !== captionsActive) {
        refs.captions.setAttribute("data-active", captionsActive ? "true" : "false");
        refs.captions.setAttribute("aria-label", captionsActive ? "Disable subtitles" : "Enable subtitles");
        last.captionsActive = captionsActive;
      }
    });
  }

  // ==========================================
  // 13. AUTO-HIDE & CURSOR SUPPRESSION
  // ==========================================
  function setControlsVisible(isVisible) {
    const surface = playerState.controls.refs?.surface;
    if (!surface) return;

    playerState.controls.visible = isVisible;
    performanceState.hudVisible = isVisible;
    surface.classList.toggle("is-hidden", !isVisible);

    if (isVisible) {
      document.documentElement.classList.remove("hos-hide-cursor");
    } else {
      closeMenus();
      document.documentElement.classList.add("hos-hide-cursor");
    }
  }

  function clearHideTimer() {
    if (!playerState.controls.hideTimer) return;
    window.clearTimeout(playerState.controls.hideTimer);
    playerState.controls.hideTimer = null;
  }

  function queueAutoHide() {
    const video = getCurrentVideo();
    clearHideTimer();

    if (!AUTO_HIDE_CONTROLS || performanceState.menuOpen || (!HIDE_CONTROLS_WHEN_PAUSED && video?.paused)) {
      return;
    }

    playerState.controls.hideTimer = window.setTimeout(() => {
      setControlsVisible(false);
    }, AUTO_HIDE_DELAY_MS);
  }

  function wakeControls(options = {}) {
    const { persist = false } = options;
    performanceState.hudVisible = true;
    setControlsVisible(true);
    clearHideTimer();
    syncControls(); // Immediate catch-up sync
    if (!persist) {
      queueAutoHide();
    }
  }

  function hideNativeVideoControls() {
    const video = getCurrentVideo();
    if (!video) return;
    if (!HIDE_CONTROLS_WHEN_PAUSED && video.paused) return;
    video.controls = false;
    video.style.cursor = "none";
  }

  function queueNativeAutoHide() {
    clearHideTimer();
    if (!AUTO_HIDE_CONTROLS) return;
    playerState.controls.hideTimer = window.setTimeout(hideNativeVideoControls, AUTO_HIDE_DELAY_MS);
  }

  function wakeNativeControls(options = {}) {
    const video = getCurrentVideo();
    const { persist = false } = options;
    if (!video) return;

    video.controls = true;
    video.style.cursor = "default";
    clearHideTimer();
    if (!persist) {
      queueNativeAutoHide();
    }
  }

  function wakeActiveControls(options = {}) {
    if (VIDEO_CONTROL_MODE === "native") {
      wakeNativeControls(options);
      return;
    }
    wakeControls(options);
  }

  function isPointInsideCurrentVideo(clientX, clientY) {
    const rect = getVideoRect();
    if (!rect) return false;
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  }

  // ==========================================
  // 14. O(1) KEYBOARD MANAGER
  // ==========================================
  function shouldIgnoreKeyboardEvent(event) {
    if (!event) return true;

    if (event.ctrlKey || event.altKey || event.metaKey) {
      return true;
    }

    const target = event.target;
    if (target instanceof HTMLElement) {
      const tagName = target.tagName.toLowerCase();
      if (["input", "textarea", "select"].includes(tagName)) {
        return true;
      }
      if (target.isContentEditable) {
        return true;
      }
      const role = target.getAttribute("role");
      if (role === "textbox" || role === "searchbox" || role === "combobox") {
        return true;
      }
    }

    const path = typeof event.composedPath === "function" ? event.composedPath() : [target];
    for (const el of path) {
      if (el instanceof HTMLElement) {
        if (el.isContentEditable || el.dataset?.uia?.includes("search") || el.classList?.contains("search-box")) {
          return true;
        }
        if (el.tagName?.toLowerCase() === "button" && !isEventFromControls(event)) {
          if (event.code === "Space" || event.key === " " || event.key === "Enter") {
            return true;
          }
        }
        if (el.getAttribute?.("role") === "dialog" && !isEventFromControls(event)) {
          return true;
        }
      }
    }

    return false;
  }

  function isEventFromControls(event) {
    return event.composedPath?.().includes(playerState.controls.host) ?? false;
  }

  function handleKeyboardShortcut(event) {
    if (!KEYBOARD_SHORTCUTS_ENABLED || event.defaultPrevented) {
      return;
    }

    // Fast-path: O(1) key check
    const key = event.key;
    const code = event.code;
    const validKeys = [" ", "Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "m", "M", "f", "F", "c", "C", "Escape"];
    if (!validKeys.includes(key) && !validKeys.includes(code)) {
      return;
    }

    if (shouldIgnoreKeyboardEvent(event)) {
      return;
    }

    if (key === "Escape") {
      if (playerState.activeMenu) {
        event.preventDefault();
        closeMenus();
        return;
      }
    }

    if (playerState.activeMenu) {
      const menuEl = playerState.activeMenu === "subtitles"
        ? playerState.controls.refs?.subtitlesMenu
        : playerState.controls.refs?.audioMenu;

      if (menuEl && !menuEl.hidden) {
        const items = [...menuEl.querySelectorAll(".menu-item")];
        const activeIdx = items.indexOf(document.activeElement);

        if (key === "ArrowDown") {
          event.preventDefault();
          const nextIdx = (activeIdx + 1) % items.length;
          items[nextIdx]?.focus();
          return;
        }
        if (key === "ArrowUp") {
          event.preventDefault();
          const prevIdx = (activeIdx - 1 + items.length) % items.length;
          items[prevIdx]?.focus();
          return;
        }
      }
    }

    const video = getCurrentVideo();
    if (!video) return;

    if (code === "Space" || key === " ") {
      event.preventDefault();
      event.stopPropagation();
      wakeActiveControls();
      togglePlayPause();
      return;
    }

    if (key === "ArrowLeft") {
      event.preventDefault();
      event.stopPropagation();
      const seconds = event.shiftKey ? -LARGE_SEEK_SECONDS : -KEYBOARD_SEEK_SECONDS;
      seekRelative(seconds);
      return;
    }

    if (key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      const seconds = event.shiftKey ? LARGE_SEEK_SECONDS : KEYBOARD_SEEK_SECONDS;
      seekRelative(seconds);
      return;
    }

    if (key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      adjustVolume(VOLUME_STEP);
      return;
    }

    if (key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      adjustVolume(-VOLUME_STEP);
      return;
    }

    if (key === "m" || key === "M") {
      event.preventDefault();
      event.stopPropagation();
      toggleMute();
      return;
    }

    if (key === "f" || key === "F") {
      event.preventDefault();
      event.stopPropagation();
      toggleFullscreen();
      return;
    }

    if (key === "c" || key === "C") {
      event.preventDefault();
      event.stopPropagation();
      toggleCaptions();
      return;
    }
  }

  // Throttled mousemove: zero layout reads directly in mouse event
  let lastClientX = -1;
  let lastClientY = -1;

  function handlePointerActivity(event) {
    const clientX = event.clientX;
    const clientY = event.clientY;

    if (Math.abs(clientX - lastClientX) < 4 && Math.abs(clientY - lastClientY) < 4) {
      return;
    }
    lastClientX = clientX;
    lastClientY = clientY;

    if (performanceState.pendingPointer) return;
    performanceState.pendingPointer = true;

    performanceState.rAFPointerId = window.requestAnimationFrame(() => {
      performanceState.pendingPointer = false;
      performanceState.rAFPointerId = null;

      if (isPointInsideCurrentVideo(clientX, clientY)) {
        wakeActiveControls();
      }
    });
  }

  function handleTouchActivity(event) {
    const touch = event.touches?.[0];
    if (touch && isPointInsideCurrentVideo(touch.clientX, touch.clientY)) {
      wakeActiveControls();
    }
  }

  // ==========================================
  // 15. VIDEO LIFECYCLE MANAGEMENT
  // ==========================================
  function installVideoListeners(video) {
    videoListeners.cleanup();

    const events = [
      "durationchange",
      "emptied",
      "loadedmetadata",
      "pause",
      "play",
      "ratechange",
      "seeked",
      "timeupdate",
      "volumechange"
    ];

    events.forEach((eventName) => {
      videoListeners.add(video, eventName, () => {
        // Performance optimization: skip timeupdate if HUD is hidden!
        if (eventName === "timeupdate") {
          if (!performanceState.hudVisible) return;
          syncControls();
          return;
        }

        if (eventName === "play") {
          performanceState.videoPlaying = true;
          queueAutoHide();
          syncControls();
          return;
        }

        if (eventName === "pause") {
          performanceState.videoPlaying = false;
          syncControls();
          wakeActiveControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED });
          return;
        }

        if (eventName === "loadedmetadata") {
          invalidateVideoRect();
          scheduleControlsPosition();
          syncControls();
          return;
        }

        syncControls();
      });
    });
  }

  function teardownVideoInstance() {
    videoListeners.cleanup();
    clearHideTimer();
    closeMenus();
    invalidateVideoRect();

    if (playerState.video) {
      if (playerState.controls.originalNativeControls !== null) {
        playerState.video.controls = playerState.controls.originalNativeControls;
      }
      if (playerState.controls.originalCursor !== null) {
        playerState.video.style.cursor = playerState.controls.originalCursor;
      }
    }

    playerState.video = null;
    playerState.controls.attached = false;
    performanceState.videoPlaying = false;
    performanceState.hudVisible = false;

    // Invalidate cached track lists
    playerState.subtitleTracks = [];
    playerState.audioTracks = [];
    playerState.selectedSubtitle = null;
    playerState.selectedAudio = null;
  }

  function setupVideoInstance(video) {
    teardownVideoInstance();

    playerState.video = video;
    playerState.controls.originalNativeControls = video.controls;
    playerState.controls.originalCursor = video.style.cursor;

    createControlsHost();
    placeControlsHost(video);

    if (HIDE_NATIVE_CONTROLS) {
      video.controls = false;
    }

    playerState.controls.attached = true;
    installVideoListeners(video);
    updateControlsPosition();
    wakeActiveControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED && video.paused });

    if (PLAY_ON_ATTACH && video.paused) {
      runVideoCommand("play");
    }
  }

  function installGlobalListeners() {
    globalListeners.cleanup();

    globalListeners.add(window, "resize", () => {
      invalidateVideoRect();
      scheduleControlsPosition();
    }, { passive: true });

    globalListeners.add(window, "scroll", () => {
      invalidateVideoRect();
      scheduleControlsPosition();
    }, { passive: true, capture: true });

    globalListeners.add(document, "mousemove", handlePointerActivity, { passive: true, capture: true });
    globalListeners.add(document, "touchstart", handleTouchActivity, { passive: true, capture: true });
    globalListeners.add(document, "keydown", handleKeyboardShortcut, true);

    globalListeners.add(document, "click", (event) => {
      if (!isEventFromControls(event)) {
        closeMenus();
      }
    });

    globalListeners.add(document, "fullscreenchange", () => {
      invalidateVideoRect();
      const video = getCurrentVideo();
      if (video) {
        placeControlsHost(video);
        wakeActiveControls();
      }
      scheduleControlsPosition();
    });
  }

  function attachVideoControls() {
    const pageCheck = ensureAllowedPage();
    if (!pageCheck.ok) {
      return pageCheck;
    }

    if (!VIDEO_CONTROLS_ENABLED) {
      return { ok: false, message: "Video controls disabled in config." };
    }

    const video = getConfiguredVideo();
    if (!video) {
      return { ok: false, message: `No video found for selector: ${VIDEO_SELECTOR}` };
    }

    if (playerState.video !== video) {
      setupVideoInstance(video);
    } else {
      updateControlsPosition();
      syncControls();
      wakeActiveControls();
    }

    return { ok: true, message: "Video controls attached." };
  }

  function cleanupAndAttachControls() {
    const pageCheck = ensureAllowedPage();
    if (!pageCheck.ok) {
      return pageCheck;
    }

    if (!AUTO_ATTACH_CONTROLS) {
      return { ok: true, message: "Auto-attach controls disabled." };
    }

    return attachVideoControls();
  }

  function scheduleMaintenance() {
    if (playerState.pendingMaintenance) {
      return;
    }
    playerState.pendingMaintenance = true;

    if (playerState.maintenanceTimer) {
      window.clearTimeout(playerState.maintenanceTimer);
    }

    playerState.maintenanceTimer = window.setTimeout(() => {
      playerState.pendingMaintenance = false;
      playerState.maintenanceTimer = null;
      window.requestAnimationFrame(() => {
        cleanupAndAttachControls();
      });
    }, 150);
  }

  // ==========================================
  // 16. WATCHER START / STOP & POPUP HANDLERS
  // ==========================================
  let observer = null;

  function startWatcher() {
    const pageCheck = ensureAllowedPage();
    if (!pageCheck.ok) {
      return pageCheck;
    }

    if (observer) {
      return { ok: true, isWatching: true, message: "Watcher is already active." };
    }

    performanceState.lifecycleGeneration++;
    installGlobalListeners();

    observer = new MutationObserver(scheduleMaintenance);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    playerState.isWatching = true;

    cleanupAndAttachControls();
    return {
      ok: true,
      isWatching: true,
      message: "Watcher started."
    };
  }

  function stopWatcher() {
    if (!observer && !playerState.isWatching) {
      return { ok: true, isWatching: false, message: "Watcher is already stopped." };
    }

    performanceState.lifecycleGeneration++;

    if (observer) {
      observer.disconnect();
      observer = null;
    }
    playerState.isWatching = false;

    // Cancel all animation frames
    if (performanceState.rAFSyncId) { window.cancelAnimationFrame(performanceState.rAFSyncId); performanceState.rAFSyncId = null; }
    if (performanceState.rAFPositionId) { window.cancelAnimationFrame(performanceState.rAFPositionId); performanceState.rAFPositionId = null; }
    if (performanceState.rAFHoverId) { window.cancelAnimationFrame(performanceState.rAFHoverId); performanceState.rAFHoverId = null; }
    if (performanceState.rAFPointerId) { window.cancelAnimationFrame(performanceState.rAFPointerId); performanceState.rAFPointerId = null; }

    // Clear all timers
    if (performanceState.seekDebounceTimer) { window.clearTimeout(performanceState.seekDebounceTimer); performanceState.seekDebounceTimer = null; }
    if (playerState.maintenanceTimer) { window.clearTimeout(playerState.maintenanceTimer); playerState.maintenanceTimer = null; }
    clearHideTimer();

    // Detach all listeners
    globalListeners.cleanup();
    teardownVideoInstance();

    return { ok: true, isWatching: false, message: "Watcher stopped." };
  }

  function getStatus() {
    const video = getCurrentVideo();
    const hasVideo = Boolean(video && document.documentElement.contains(video));
    return {
      ok: true,
      allowed: isAllowedPage(),
      host: window.location.hostname,
      isWatching: Boolean(playerState.isWatching),
      controlsAttached: Boolean(playerState.controls.attached),
      controlsMode: VIDEO_CONTROL_MODE,
      videoFound: hasVideo,
      videoPaused: hasVideo ? video.paused : null,
      currentTime: hasVideo ? video.currentTime : 0,
      duration: hasVideo && Number.isFinite(video.duration) ? video.duration : 0,
      capabilities: playerState.capabilities,
      captionsEnabled: Boolean(playerState.captionsEnabled),
      selectedSubtitle: playerState.selectedSubtitle?.displayName || null,
      subtitleCount: playerState.subtitleTracks.length,
      selectedAudio: playerState.selectedAudio?.displayName || null,
      audioCount: playerState.audioTracks.length,
      message: playerState.isWatching
        ? `Watcher active on ${window.location.hostname}`
        : `Ready on ${window.location.hostname}`
    };
  }

  // Chrome Runtime Message Listener
  chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    const handlers = {
      START_WATCHER: startWatcher,
      STOP_WATCHER: stopWatcher,
      ATTACH_CONTROLS: attachVideoControls,
      STATUS: getStatus
    };

    const handler = handlers[request?.command];
    if (!handler) {
      sendResponse({ ok: false, message: "Unknown command." });
      return false;
    }

    const result = handler();
    if (result && typeof result.then === "function") {
      result
        .then(sendResponse)
        .catch((error) => {
          sendResponse({ ok: false, message: error?.message ?? "Command failed." });
        });
      return true;
    }

    sendResponse(result);
    return false;
  });

  // Auto-start initialization
  if (AUTO_START && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWatcher, { once: true });
  } else if (AUTO_START) {
    startWatcher();
  }
})();
