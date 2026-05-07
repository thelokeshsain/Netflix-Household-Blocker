(() => {
  const LOADED_KEY = Symbol.for("_hb");

  if (window[LOADED_KEY]) {
    return;
  }

  Object.defineProperty(window, LOADED_KEY, {
    value: true,
    writable: false,
    enumerable: false,
    configurable: false
  });

  const sessionId = Math.random().toString(36).slice(2, 9);

  Object.defineProperty(window, Symbol.for("_hb_sid"), {
    value: sessionId,
    writable: false,
    enumerable: false,
    configurable: false
  });

  async function humanSeek(video, targetTime) {
    const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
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
    return names.map(getByPath).find((candidate) => candidate && typeof candidate === "object") ?? null;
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
      toggleMuted: ["toggleMuted", "toggleMute"]
    };
    const methodNames = actionMap[action] ?? [action];
    const methodName = methodNames.find((name) => typeof api[name] === "function");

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
        message: "No video element found."
      };
    }

    const seconds = Number(command.seconds) || 0;
    const context = {
      video,
      selector: command.selector,
      seconds,
      time: Number(command.time) || 0,
      volume: Number(command.volume),
      muted: Boolean(command.muted)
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
      usedApi: apiResult.handled
    };
  }

  window.addEventListener("message", (event) => {
    const command = event.data;
    const port = event.ports?.[0];

    if (command?.__hbHello && port) {
      port.postMessage({
        ok: true,
        _sid: sessionId
      });
      return;
    }

    if (!command?.__hbCmd || !command.id || !command.action || command._sid !== sessionId) {
      return;
    }

    if (!port) {
      return;
    }

    runVideoCommand(command)
      .then((result) => {
        port.postMessage({
          id: command.id,
          ...result
        });
      })
      .catch((error) => {
        port.postMessage({
          id: command.id,
          ok: false,
          message: error?.message ?? "Video command failed."
        });
      });
  });
})();
