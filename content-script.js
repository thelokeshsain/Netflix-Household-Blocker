(() => {
  const CONFIG = window[Symbol.for("_soc_cfg")] ?? {};
  const ALLOWED_HOSTS = CONFIG.allowedHosts ?? [];
  const BLOCKED_HOSTS = CONFIG.blockedHosts ?? [];
  const REMOVABLE_SELECTORS = CONFIG.selectors ?? [];
  const AUTO_START = CONFIG.autoStart !== false;
  const VIDEO_CONTROLS_CONFIG = CONFIG.videoControls ?? {};
  const VIDEO_CONTROLS_ENABLED = VIDEO_CONTROLS_CONFIG.enabled !== false;
  const VIDEO_CONTROL_MODE = VIDEO_CONTROLS_CONFIG.mode || "custom";
  const VIDEO_SELECTOR = VIDEO_CONTROLS_CONFIG.selector || "video";
  const AUTO_ATTACH_CONTROLS = VIDEO_CONTROLS_ENABLED && VIDEO_CONTROLS_CONFIG.autoAttach !== false;
  const PREFER_LARGEST_VIDEO = VIDEO_CONTROLS_CONFIG.preferLargest !== false;
  const HIDE_NATIVE_CONTROLS = VIDEO_CONTROLS_CONFIG.hideNativeControls === true;
  const AUTO_HIDE_CONTROLS = VIDEO_CONTROLS_CONFIG.autoHide !== false;
  const AUTO_HIDE_DELAY_MS = Number(VIDEO_CONTROLS_CONFIG.autoHideDelayMs) || 2500;
  const HIDE_CONTROLS_WHEN_PAUSED = VIDEO_CONTROLS_CONFIG.hideWhenPaused === true;
  const KEYBOARD_SHORTCUTS_ENABLED = VIDEO_CONTROLS_CONFIG.keyboardShortcuts !== false;
  const KEYBOARD_SEEK_SECONDS = Number(VIDEO_CONTROLS_CONFIG.seekSeconds) || 20;
  const PAGE_BRIDGE_ENABLED = VIDEO_CONTROLS_CONFIG.pageBridge !== false;
  const ISOLATED_WORLD_FALLBACK = VIDEO_CONTROLS_CONFIG.isolatedWorldFallback === true;
  const PAGE_PLAYER_API_NAMES = VIDEO_CONTROLS_CONFIG.pagePlayerApiNames ?? [
    "HouseholdOverlayShieldPlayer",
    "__HOUSEHOLD_OVERLAY_SHIELD_PLAYER__"
  ];
  const PLAY_ON_ATTACH = VIDEO_CONTROLS_CONFIG.playOnAttach === true;
  const FULLSCREEN_CONTAINER_SELECTOR = VIDEO_CONTROLS_CONFIG.fullscreenContainerSelector || "";
  const OVERLAY_Z_INDEX = Number(VIDEO_CONTROLS_CONFIG.zIndex) || (2147480000 + Math.floor(Math.random() * 3000));
  const LOADED_KEY = Symbol.for("_soc");

  const SVG_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"></path></svg>';
  const SVG_PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>';
  const SVG_VOLUME_HIGH = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"></path></svg>';
  const SVG_VOLUME_OFF = '<svg viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"></path></svg>';

  if (window[LOADED_KEY]) {
    return;
  }

  Object.defineProperty(window, LOADED_KEY, {
    value: true,
    writable: false,
    enumerable: false,
    configurable: false
  });

  const state = {
    observer: null,
    pendingMaintenance: false,
    isWatching: false,
    lastRemoved: 0,
    totalRemoved: 0,
    lastRunAt: null,
    invalidSelectors: [],
    bridgeRequestId: 0,
    bridgeSessionId: null,
    bridgeSessionPromise: null,
    controls: {
      host: null,
      root: null,
      refs: null,
      video: null,
      attached: false,
      pendingPosition: false,
      hideTimer: null,
      visible: true,
      originalNativeControls: null,
      originalCursor: null,
      videoListeners: [],
      nativeVideoListeners: [],
      nativeDocumentListenersInstalled: false,
      windowListenersInstalled: false
    },
    isDraggingSeek: false,
    pendingSync: false,
    hoverUpdatePending: false,
    maintenanceTimer: null,
    lastUiState: {
      toggleSvg: "",
      toggleAria: "",
      seekValue: "",
      progressWidth: "",
      progressLeft: "",
      timeText: "",
      muteSvg: "",
      muteAria: "",
      volumeValue: "",
      hoverTimeLeft: "",
      hoverTimeText: ""
    }
  };

  function normalizeHost(host) {
    return String(host).trim().toLowerCase();
  }

  function hostMatches(hosts) {
    const currentHost = normalizeHost(window.location.hostname);

    return hosts.some((host) => {
      const normalizedHost = normalizeHost(host);

      if (!normalizedHost) {
        return false;
      }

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

  function getMatchingElements() {
    state.invalidSelectors = [];

    const elements = REMOVABLE_SELECTORS.flatMap((selector) => {
      try {
        return [...document.querySelectorAll(selector)];
      } catch (_error) {
        state.invalidSelectors.push(selector);
        return [];
      }
    });
    const uniqueElements = [...new Set(elements)];

    return uniqueElements.filter((element) => (
      !uniqueElements.some((candidate) => candidate !== element && candidate.contains(element))
    ));
  }

  function removeConfiguredElements() {
    const pageCheck = ensureAllowedPage();

    if (!pageCheck.ok) {
      return pageCheck;
    }

    const elements = getMatchingElements();

    elements.forEach((element) => element.remove());

    state.lastRemoved = elements.length;
    state.totalRemoved += elements.length;
    state.lastRunAt = new Date().toISOString();

    return {
      ok: true,
      removed: elements.length,
      message: elements.length ? `Removed ${elements.length} element(s).` : "No matching elements found."
    };
  }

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

    const rect = video.getBoundingClientRect();
    return rect.width >= 120 && rect.height >= 80;
  }

  function getConfiguredVideo() {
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
      const firstRect = first.getBoundingClientRect();
      const secondRect = second.getBoundingClientRect();
      return (secondRect.width * secondRect.height) - (firstRect.width * firstRect.height);
    })[0];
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
    const host = state.controls.host;

    if (!host) {
      return;
    }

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

  function createControlsHost() {
    if (state.controls.host) {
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
          font-family: Inter, "Netflix Sans", ui-sans-serif, system-ui, sans-serif;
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
          grid-template-columns: auto auto auto 1fr auto auto auto;
          grid-template-areas: "play rewind forward progress time volume fullscreen";
          gap: 16px;
          align-items: center;
          padding: 40px 32px 24px 32px;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.8) 0%, rgba(0, 0, 0, 0) 100%);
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
          transition: height 0.1s;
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
          transition: transform 0.1s;
          pointer-events: none;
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

        button {
          background: transparent;
          border: none;
          color: #ffffff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 8px;
          transition: transform 0.2s;
        }

        button:hover {
          transform: scale(1.15);
        }

        svg {
          width: 28px;
          height: 28px;
          fill: currentColor;
        }

        .time {
          grid-area: time;
          color: #ffffff;
          font-size: 14px;
          font-variant-numeric: tabular-nums;
          font-weight: 500;
          text-shadow: 0 1px 2px rgba(0,0,0,0.8);
          white-space: nowrap;
        }

        .hover-time {
          position: absolute;
          top: -30px;
          transform: translateX(-50%);
          background: rgba(0, 0, 0, 0.8);
          color: white;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 13px;
          font-weight: 500;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.1s;
          white-space: nowrap;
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
          font-weight: bold;
          pointer-events: none;
        }

        .volume-container {
          grid-area: volume;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .volume-slider {
          width: 0;
          opacity: 0;
          transition: width 0.2s, opacity 0.2s;
          accent-color: #e50914;
        }

        .volume-container:hover .volume-slider {
          width: 80px;
          opacity: 1;
        }

        [data-role='toggle'] { grid-area: play; }
        [data-role='backward'] { grid-area: rewind; }
        [data-role='forward'] { grid-area: forward; }
        [data-role='fullscreen'] { grid-area: fullscreen; }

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
        
        <button type="button" data-role="toggle" aria-label="Play video">
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
        <button type="button" data-role="backward" aria-label="Skip backward" class="seek-btn">
          <svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>
          <span class="seek-text" data-role="seek-backward-text">20</span>
        </button>
        <button type="button" data-role="forward" aria-label="Skip forward" class="seek-btn">
          <svg viewBox="0 0 24 24"><path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z"/></svg>
          <span class="seek-text" data-role="seek-forward-text">20</span>
        </button>
        <div class="volume-container">
          <button type="button" data-role="mute" aria-label="Mute video">
            <svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
          </button>
          <input class="volume-slider" type="range" data-role="volume" min="0" max="100" value="100" aria-label="Video volume">
        </div>
        <button type="button" data-role="fullscreen" aria-label="Toggle fullscreen">
          <svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
        </button>
      </div>
    `;

    state.controls.host = host;
    state.controls.root = root;
    state.controls.refs = {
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
      fullscreen: root.querySelector("[data-role='fullscreen']")
    };

    const seekSeconds = KEYBOARD_SEEK_SECONDS;
    root.querySelector("[data-role='seek-backward-text']").textContent = seekSeconds;
    root.querySelector("[data-role='seek-forward-text']").textContent = seekSeconds;

    document.documentElement.append(host);
    installControlHandlers();
  }

  function getCurrentVideo() {
    return state.controls.video;
  }

  function runDirectVideoCommand(action, payload = {}) {
    const video = getCurrentVideo();

    if (!video) {
      return Promise.resolve({
        ok: false,
        message: "No video attached."
      });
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

  function getBridgeSessionId() {
    if (state.bridgeSessionId) {
      return Promise.resolve(state.bridgeSessionId);
    }

    try {
      const sharedSessionId = window[Symbol.for("_hb_sid")];

      if (sharedSessionId) {
        state.bridgeSessionId = sharedSessionId;
        return Promise.resolve(sharedSessionId);
      }
    } catch (_error) {
      // Some browsers isolate MAIN world properties from content scripts.
    }

    if (state.bridgeSessionPromise) {
      return state.bridgeSessionPromise;
    }

    const { port1, port2 } = new MessageChannel();

    state.bridgeSessionPromise = new Promise((resolve) => {
      const timeoutId = window.setTimeout(() => {
        port1.close();
        state.bridgeSessionPromise = null;
        resolve(null);
      }, 900);

      port1.onmessage = (event) => {
        window.clearTimeout(timeoutId);
        port1.close();
        state.bridgeSessionPromise = null;

        const sessionId = event.data?._sid || null;
        state.bridgeSessionId = sessionId;
        resolve(sessionId);
      };

      window.postMessage({ __hbHello: true }, "*", [port2]);
    });

    return state.bridgeSessionPromise;
  }

  async function runPageBridgeVideoCommand(action, payload = {}) {
    if (!PAGE_BRIDGE_ENABLED) {
      return {
        ok: false,
        message: "Page bridge disabled."
      };
    }

    const id = `hos-${Date.now()}-${state.bridgeRequestId += 1}`;
    const bridgeSessionId = await getBridgeSessionId();

    if (!bridgeSessionId) {
      return {
        ok: false,
        message: "Bridge not loaded."
      };
    }

    const { port1, port2 } = new MessageChannel();

    return new Promise((resolve) => {
      const timeoutId = window.setTimeout(() => {
        port1.close();
        resolve({
          ok: false,
          message: "Page bridge did not respond."
        });
      }, 900);

      port1.onmessage = (event) => {
        window.clearTimeout(timeoutId);
        port1.close();
        resolve(event.data);
      };

      window.postMessage(
        {
          __hbCmd: true,
          _sid: bridgeSessionId,
          id,
          action,
          selector: VIDEO_SELECTOR,
          apiNames: PAGE_PLAYER_API_NAMES,
          ...payload
        },
        "*",
        [port2]
      );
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

  function setControlsVisible(isVisible) {
    const surface = state.controls.refs?.surface;

    if (!surface) {
      return;
    }

    state.controls.visible = isVisible;
    surface.classList.toggle("is-hidden", !isVisible);
    
    if (isVisible) {
      document.documentElement.classList.remove("hos-hide-cursor");
    } else {
      document.documentElement.classList.add("hos-hide-cursor");
    }
  }

  function clearHideTimer() {
    if (!state.controls.hideTimer) {
      return;
    }

    window.clearTimeout(state.controls.hideTimer);
    state.controls.hideTimer = null;
  }

  function queueAutoHide() {
    const video = getCurrentVideo();

    clearHideTimer();

    if (!AUTO_HIDE_CONTROLS || (!HIDE_CONTROLS_WHEN_PAUSED && video?.paused)) {
      return;
    }

    state.controls.hideTimer = window.setTimeout(() => {
      setControlsVisible(false);
    }, AUTO_HIDE_DELAY_MS);
  }

  function wakeControls(options = {}) {
    const { persist = false } = options;

    setControlsVisible(true);
    clearHideTimer();

    if (!persist) {
      queueAutoHide();
    }
  }

  function hideNativeVideoControls() {
    const video = getCurrentVideo();

    if (!video) {
      return;
    }

    if (!HIDE_CONTROLS_WHEN_PAUSED && video.paused) {
      return;
    }

    video.controls = false;
    video.style.cursor = "none";
  }

  function queueNativeAutoHide() {
    clearHideTimer();

    if (!AUTO_HIDE_CONTROLS) {
      return;
    }

    state.controls.hideTimer = window.setTimeout(hideNativeVideoControls, AUTO_HIDE_DELAY_MS);
  }

  function wakeNativeControls(options = {}) {
    const video = getCurrentVideo();
    const { persist = false } = options;

    if (!video) {
      return;
    }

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
    const video = getCurrentVideo();

    if (!video || !document.documentElement.contains(video)) {
      return false;
    }

    const rect = video.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  }

  function updateControlsPosition() {
    const video = getCurrentVideo();
    const host = state.controls.host;

    if (!video || !host || !document.documentElement.contains(video)) {
      if (host) {
        host.style.display = "none";
      }
      return;
    }

    placeControlsHost(video);

    const rect = video.getBoundingClientRect();
    const isVisible = rect.width >= 120 && rect.height >= 80 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;

    if (!isVisible) {
      host.style.display = "none";
      return;
    }

    host.style.display = "block";
    host.style.left = `${Math.max(rect.left, 0)}px`;
    host.style.top = `${Math.max(rect.top, 0)}px`;
    host.style.width = `${Math.min(rect.width, window.innerWidth)}px`;
    host.style.height = `${Math.min(rect.height, window.innerHeight)}px`;
  }

  function scheduleControlsPosition() {
    if (state.controls.pendingPosition) {
      return;
    }

    state.controls.pendingPosition = true;

    window.requestAnimationFrame(() => {
      state.controls.pendingPosition = false;
      updateControlsPosition();
    });
  }

  function syncControls() {
    if (state.controls.pendingSync) return;
    state.controls.pendingSync = true;
    
    window.requestAnimationFrame(() => {
      state.controls.pendingSync = false;
      
      const video = getCurrentVideo();
      const refs = state.controls.refs;
      const last = state.lastUiState;

      if (!video || !refs) {
        return;
      }

      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const progress = duration > 0 ? Math.round((video.currentTime / duration) * 1000) : 0;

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
      
      if (!state.isDraggingSeek) {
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

      const timeText = `${formatTime(video.currentTime)} / ${formatTime(duration)}`;
      if (last.timeText !== timeText) {
        refs.time.textContent = timeText;
        last.timeText = timeText;
      }
      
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

      if (video.paused && !HIDE_CONTROLS_WHEN_PAUSED) {
        wakeControls({ persist: true });
      }

      scheduleControlsPosition();
    });
  }

  function installControlHandlers() {
    const refs = state.controls.refs;

    refs.toggle.addEventListener("click", () => {
      const video = getCurrentVideo();

      if (!video) {
        return;
      }

      wakeControls();

      if (video.paused) {
        runVideoCommand("play").then(() => {
          wakeControls();
        });
      } else {
        runVideoCommand("pause").then(() => {
          wakeControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED });
        });
      }
    });

    refs.seek.addEventListener("input", () => {
      state.isDraggingSeek = true;
      const percent = Number(refs.seek.value) / 10;
      const progressWidth = `${percent}%`;
      if (refs.progressFill) refs.progressFill.style.width = progressWidth;
      if (refs.progressThumb) refs.progressThumb.style.left = progressWidth;
    });

    refs.seek.addEventListener("change", () => {
      state.isDraggingSeek = false;
      const video = getCurrentVideo();

      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
        return;
      }

      wakeControls();
      runVideoCommand("seekTo", {
        time: (Number(refs.seek.value) / 1000) * video.duration
      }).then(() => {
        wakeControls();
      });
    });

    refs.seek.addEventListener("mousemove", (event) => {
      if (state.hoverUpdatePending) return;
      
      state.hoverUpdatePending = true;
      const clientX = event.clientX;
      
      window.requestAnimationFrame(() => {
        state.hoverUpdatePending = false;
        
        const video = getCurrentVideo();
        if (!video || !refs.hoverTime) return;
        
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        if (duration === 0) return;
        
        const rect = refs.seek.getBoundingClientRect();
        const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const hoverTimeSecs = duration * percent;
        
        const hoverTimeText = formatTime(hoverTimeSecs);
        const hoverTimeLeft = `${percent * 100}%`;
        
        const last = state.lastUiState;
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

    refs.backward.addEventListener("click", () => {
      wakeControls();
      seekCurrentVideoBy(-KEYBOARD_SEEK_SECONDS);
    });

    refs.forward.addEventListener("click", () => {
      wakeControls();
      seekCurrentVideoBy(KEYBOARD_SEEK_SECONDS);
    });

    refs.mute.addEventListener("click", () => {
      const video = getCurrentVideo();

      if (!video) {
        return;
      }

      wakeControls();
      runVideoCommand("setMuted", {
        muted: !video.muted
      });
      syncControls();
    });

    refs.volume.addEventListener("input", () => {
      const video = getCurrentVideo();

      if (!video) {
        return;
      }

      wakeControls();
      runVideoCommand("setVolume", {
        volume: Math.min(1, Math.max(0, Number(refs.volume.value) / 100))
      });
      syncControls();
    });

    refs.fullscreen.addEventListener("click", () => {
      const video = getCurrentVideo();

      if (!video) {
        return;
      }

      if (document.fullscreenElement) {
        document.exitFullscreen?.();
        return;
      }

      wakeControls();
      const fullscreenTarget = getVideoContainer(video);
      placeControlsHost(video, fullscreenTarget);
      fullscreenTarget.requestFullscreen?.();
    });

    refs.surface.addEventListener("pointermove", () => {
      wakeControls();
    });
  }

  function seekCurrentVideoBy(seconds) {
    const video = getCurrentVideo();

    if (!video) {
      return false;
    }

    wakeActiveControls();
    runVideoCommand("seekBy", { seconds }).then(() => {
      wakeActiveControls();
    });

    return true;
  }

  function isEditableTarget(target) {
    if (!(target instanceof HTMLElement)) {
      return false;
    }

    const tagName = target.tagName.toLowerCase();
    return target.isContentEditable || ["input", "select", "textarea"].includes(tagName);
  }

  function isEventFromControls(event) {
    return event.composedPath?.().includes(state.controls.host) ?? false;
  }

  function handleKeyboardShortcut(event) {
    if (!KEYBOARD_SHORTCUTS_ENABLED || event.defaultPrevented || isEditableTarget(event.target) || isEventFromControls(event)) {
      return;
    }

    if (!getCurrentVideo()) {
      return;
    }

    if (event.key === "ArrowRight") {
      if (seekCurrentVideoBy(KEYBOARD_SEEK_SECONDS)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
      return;
    }

    if (event.key === "ArrowLeft") {
      if (seekCurrentVideoBy(-KEYBOARD_SEEK_SECONDS)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
    }
  }

  function handlePointerActivity(event) {
    if (isPointInsideCurrentVideo(event.clientX, event.clientY)) {
      wakeControls();
    }
  }

  function handleTouchActivity(event) {
    const touch = event.touches?.[0];

    if (touch && isPointInsideCurrentVideo(touch.clientX, touch.clientY)) {
      wakeControls();
    }
  }

  function handleNativePointerActivity() {
    const video = getCurrentVideo();

    if (video) {
      wakeNativeControls();
    }
  }

  function handleNativeKeydown(event) {
    if (event.defaultPrevented || isEditableTarget(event.target)) {
      return;
    }

    const video = getCurrentVideo();

    if (!video) {
      return;
    }

    wakeNativeControls();

    if (!KEYBOARD_SHORTCUTS_ENABLED) {
      return;
    }

    if (event.key === "ArrowRight") {
      if (seekCurrentVideoBy(KEYBOARD_SEEK_SECONDS)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
      return;
    }

    if (event.key === "ArrowLeft") {
      if (seekCurrentVideoBy(-KEYBOARD_SEEK_SECONDS)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
    }
  }

  function installVideoListeners(video) {
    clearVideoListeners();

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
      const listener = () => {
        syncControls();

        if (eventName === "play") {
          queueAutoHide();
        }

        if (eventName === "pause") {
          wakeControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED });
        }
      };
      video.addEventListener(eventName, listener);
      state.controls.videoListeners.push({ eventName, listener, video });
    });
  }

  function clearVideoListeners() {
    state.controls.videoListeners.forEach(({ eventName, listener, video }) => {
      video.removeEventListener(eventName, listener);
    });
    state.controls.videoListeners = [];
  }

  function installNativeVideoListeners(video) {
    clearNativeVideoListeners();

    const events = ["play", "pause", "volumechange", "loadedmetadata"];

    events.forEach((eventName) => {
      const listener = () => {
        if (eventName === "play") {
          queueNativeAutoHide();
        }

        if (eventName === "pause") {
          wakeNativeControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED });
        }
      };

      video.addEventListener(eventName, listener);
      state.controls.nativeVideoListeners.push({ eventName, listener, video });
    });
  }

  function clearNativeVideoListeners() {
    state.controls.nativeVideoListeners.forEach(({ eventName, listener, video }) => {
      video.removeEventListener(eventName, listener);
    });
    state.controls.nativeVideoListeners = [];
  }

  function installNativeDocumentListeners() {
    if (state.controls.nativeDocumentListenersInstalled) {
      return;
    }

    document.addEventListener("mousemove", handleNativePointerActivity, { passive: true, capture: true });
    document.addEventListener("touchstart", handleNativePointerActivity, { passive: true, capture: true });
    document.addEventListener("keydown", handleNativeKeydown, true);
    state.controls.nativeDocumentListenersInstalled = true;
  }

  function installWindowControlListeners() {
    if (state.controls.windowListenersInstalled) {
      return;
    }

    window.addEventListener("resize", scheduleControlsPosition, { passive: true });
    window.addEventListener("scroll", scheduleControlsPosition, { passive: true, capture: true });
    document.addEventListener("mousemove", handlePointerActivity, { passive: true, capture: true });
    document.addEventListener("touchstart", handleTouchActivity, { passive: true, capture: true });
    document.addEventListener("keydown", handleKeyboardShortcut, true);
    document.addEventListener("fullscreenchange", () => {
      const video = getCurrentVideo();

      if (video) {
        placeControlsHost(video);
        wakeControls();
      }

      scheduleControlsPosition();
    });
    state.controls.windowListenersInstalled = true;
  }

  function attachNativeVideoControls() {
    const pageCheck = ensureAllowedPage();

    if (!pageCheck.ok) {
      return pageCheck;
    }

    if (!VIDEO_CONTROLS_ENABLED) {
      return {
        ok: false,
        message: "Video controls are disabled in config.js."
      };
    }

    const video = getConfiguredVideo();

    if (!video) {
      return {
        ok: false,
        message: `No matching video found for selector: ${VIDEO_SELECTOR}`
      };
    }

    if (state.controls.host) {
      state.controls.host.style.display = "none";
    }

    if (state.controls.video !== video) {
      if (state.controls.video && state.controls.originalNativeControls !== null) {
        state.controls.video.controls = state.controls.originalNativeControls;
      }

      if (state.controls.video && state.controls.originalCursor !== null) {
        state.controls.video.style.cursor = state.controls.originalCursor;
      }

      state.controls.video = video;
      state.controls.originalNativeControls = video.controls;
      state.controls.originalCursor = video.style.cursor;
      installNativeVideoListeners(video);
    }

    state.controls.attached = true;
    installNativeDocumentListeners();
    wakeNativeControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED && video.paused });

    if (PLAY_ON_ATTACH && video.paused) {
      runVideoCommand("play");
    }

    return {
      ok: true,
      message: "Native video controls attached."
    };
  }

  function attachVideoControls() {
    if (VIDEO_CONTROL_MODE === "native") {
      return attachNativeVideoControls();
    }

    const pageCheck = ensureAllowedPage();

    if (!pageCheck.ok) {
      return pageCheck;
    }

    if (!VIDEO_CONTROLS_ENABLED) {
      return {
        ok: false,
        message: "Video controls are disabled in config.js."
      };
    }

    const video = getConfiguredVideo();

    if (!video) {
      return {
        ok: false,
        message: `No matching video found for selector: ${VIDEO_SELECTOR}`
      };
    }

    createControlsHost();
    placeControlsHost(video);

    if (state.controls.video !== video) {
      if (state.controls.video && HIDE_NATIVE_CONTROLS && state.controls.originalNativeControls !== null) {
        state.controls.video.controls = state.controls.originalNativeControls;
      }

      state.controls.video = video;
      state.controls.originalNativeControls = video.controls;
      installVideoListeners(video);
    }

    if (HIDE_NATIVE_CONTROLS) {
      video.controls = false;
    }

    state.controls.attached = true;
    installWindowControlListeners();
    syncControls();
    updateControlsPosition();
    wakeControls({ persist: !HIDE_CONTROLS_WHEN_PAUSED && video.paused });

    return {
      ok: true,
      message: "Video controls attached."
    };
  }

  function cleanupAndAttachControls() {
    const cleanupResult = removeConfiguredElements();

    if (!cleanupResult.ok) {
      return cleanupResult;
    }

    if (!AUTO_ATTACH_CONTROLS) {
      return cleanupResult;
    }

    const controlsResult = attachVideoControls();

    if (!controlsResult.ok) {
      return {
        ok: true,
        removed: cleanupResult.removed,
        message: `${cleanupResult.message} ${controlsResult.message}`
      };
    }

    return {
      ok: true,
      removed: cleanupResult.removed,
      message: `${cleanupResult.message} ${controlsResult.message}`
    };
  }

  function scheduleMaintenance() {
    if (state.pendingMaintenance) {
      return;
    }

    state.pendingMaintenance = true;

    if (state.maintenanceTimer) {
      window.clearTimeout(state.maintenanceTimer);
    }

    state.maintenanceTimer = window.setTimeout(() => {
      state.pendingMaintenance = false;
      state.maintenanceTimer = null;
      window.requestAnimationFrame(() => {
        cleanupAndAttachControls();
      });
    }, 150);
  }

  function startWatcher() {
    const pageCheck = ensureAllowedPage();

    if (!pageCheck.ok) {
      return pageCheck;
    }

    if (state.observer) {
      return {
        ok: true,
        message: "Watcher is already running."
      };
    }

    state.observer = new MutationObserver(scheduleMaintenance);

    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    state.isWatching = true;

    const result = cleanupAndAttachControls();

    return {
      ok: true,
      message: result.removed ? `Watcher started. ${result.message}` : `Watcher started. ${result.message}`
    };
  }

  function stopWatcher() {
    state.observer?.disconnect();
    state.observer = null;
    state.isWatching = false;

    return {
      ok: true,
      message: "Watcher stopped."
    };
  }

  function getStatus() {
    const video = getCurrentVideo();

    return {
      ok: true,
      allowed: isAllowedPage(),
      host: window.location.hostname,
      isWatching: state.isWatching,
      lastRemoved: state.lastRemoved,
      totalRemoved: state.totalRemoved,
      lastRunAt: state.lastRunAt,
      controlsAttached: state.controls.attached,
      controlsMode: VIDEO_CONTROL_MODE,
      videoFound: Boolean(video && document.documentElement.contains(video)),
      invalidSelectors: state.invalidSelectors,
      message: state.isWatching ? `Watching ${window.location.hostname}` : `Ready on ${window.location.hostname}`
    };
  }

  chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    const handlers = {
      START_WATCHER: startWatcher,
      STOP_WATCHER: stopWatcher,
      REMOVE_NOW: cleanupAndAttachControls,
      ATTACH_CONTROLS: attachVideoControls,
      STATUS: getStatus
    };

    const handler = handlers[request?.command];

    if (!handler) {
      sendResponse({
        ok: false,
        message: "Unknown command."
      });
      return false;
    }

    const result = handler();

    if (result && typeof result.then === "function") {
      result
        .then(sendResponse)
        .catch((error) => {
          sendResponse({
            ok: false,
            message: error?.message ?? "Command failed."
          });
        });

      return true;
    }

    sendResponse(result);
    return false;
  });

  if (AUTO_START && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWatcher, { once: true });
  } else if (AUTO_START) {
    startWatcher();
  }
})();
