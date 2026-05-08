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

  const sessionId = Math.random().toString(36).slice(2, 9);

  Object.defineProperty(window, Symbol.for("_hb_sid"), {
    value: sessionId,
    writable: false,
    enumerable: false,
    configurable: false,
  });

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

  function getVideo(selector, api) {
    if (typeof api?.getVideo === "function") {
      const apiVideo = api.getVideo();

      if (apiVideo instanceof HTMLVideoElement) {
        return apiVideo;
      }
    }

    return document.querySelector(selector || "video");
  }

  async function callApi(api, action, context) {
    if (!api) {
      return { handled: false };
    }

    const actionMap = {
      play: ["play"],
      pause: ["pause"],
      seekBy: ["seekBy"],
      seekTo: ["seekTo"],
      setVolume: ["setVolume"],
      setMuted: ["setMuted"],
      toggleMuted: ["toggleMuted", "toggleMute"],
    };
    const methodNames = actionMap[action] ?? [action];
    const methodName = methodNames.find(
      (name) => typeof api[name] === "function",
    );

    if (!methodName) {
      return { handled: false };
    }

    await api[methodName](context);

    return { handled: true };
  }

  async function runVideoCommand(command) {
    const api = findPlayerApi(command.apiNames ?? []);
    const video = getVideo(command.selector, api);

    if (!(video instanceof HTMLVideoElement)) {
      return {
        ok: false,
        message: "No video element found.",
      };
    }

    const seconds = Number(command.seconds) || 0;
    const context = {
      video,
      selector: command.selector,
      seconds,
      time: Number(command.time) || 0,
      volume: Number(command.volume),
      muted: Boolean(command.muted),
    };
    const apiResult = await callApi(api, command.action, context);

    if (!apiResult.handled) {
      if (command.action === "play") {
        await new Promise((resolve) => {
          window.setTimeout(resolve, 40 + Math.random() * 60);
        });
        await video.play();
      } else if (command.action === "pause") {
        video.pause();
      } else if (command.action === "seekBy") {
        await humanSeek(video, video.currentTime + seconds);
      } else if (command.action === "seekTo") {
        await humanSeek(video, context.time);
      } else if (command.action === "setVolume") {
        video.volume = Math.min(1, Math.max(0, context.volume));
        video.muted = video.volume === 0;
      } else if (command.action === "setMuted") {
        video.muted = context.muted;
      } else if (command.action === "toggleMuted") {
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
      usedApi: apiResult.handled,
    };
  }

  window.addEventListener("message", (event) => {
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

  // Netflix internal player API bridge
  (function installNetflixPlayerApi() {
    function getNetflixPlayer() {
      try {
        const api = window.netflix?.appContext?.state?.playerApp?.getAPI?.();
        if (!api) return null;
        const videoPlayer = typeof api.getVideoPlayer === 'function' ? api.getVideoPlayer() : api.videoPlayer;
        if (!videoPlayer) return null;
        const sessionIds = videoPlayer.getAllPlayerSessionIds?.();
        if (!sessionIds?.length) return null;
        return videoPlayer.getVideoPlayerBySessionId(sessionIds[0]);
      } catch (_e) {
        return null;
      }
    }

    window.HouseholdOverlayShieldPlayer = {
      getVideo() {
        return document.querySelector("video");
      },
      play() {
        const p = getNetflixPlayer();
        if (p) return p.play();
        return document.querySelector("video")?.play();
      },
      pause() {
        const p = getNetflixPlayer();
        if (p) return p.pause();
        document.querySelector("video")?.pause();
      },
      seekBy({ video, seconds }) {
        const p = getNetflixPlayer();
        if (p && typeof p.seek === 'function') {
          const current = typeof p.getCurrentTime === 'function' ? p.getCurrentTime() : video.currentTime * 1000;
          p.seek(current + seconds * 1000); // Netflix uses milliseconds
          return;
        }
        const dur = isFinite(video.duration) ? video.duration : Infinity;
        video.currentTime = Math.min(
          dur,
          Math.max(0, video.currentTime + seconds),
        );
      },
      seekTo({ video, time }) {
        const p = getNetflixPlayer();
        if (p && typeof p.seek === 'function') {
          p.seek(time * 1000); // Netflix uses milliseconds
          return;
        }
        const dur = isFinite(video.duration) ? video.duration : Infinity;
        video.currentTime = Math.min(dur, Math.max(0, time));
      },
      setVolume({ video, volume }) {
        const p = getNetflixPlayer();
        if (p?.setVolume) {
          p.setVolume(volume);
          return;
        }
        video.volume = Math.min(1, Math.max(0, volume));
      },
      setMuted({ video, muted }) {
        const p = getNetflixPlayer();
        if (p?.setMuted) {
          p.setMuted(muted);
          return;
        }
        video.muted = muted;
      },
    };

    // Also expose under the alternate name
    window.__HOUSEHOLD_OVERLAY_SHIELD_PLAYER__ =
      window.HouseholdOverlayShieldPlayer;
  })();
})();
