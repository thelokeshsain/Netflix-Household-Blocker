(() => {
  const COMMAND_EVENT = "household-overlay-shield:video-command";
  const RESULT_EVENT = "household-overlay-shield:video-result";

  if (window.__householdOverlayShieldBridgeLoaded) {
    return;
  }

  window.__householdOverlayShieldBridgeLoaded = true;

  function getByPath(path) {
    return String(path)
      .split(".")
      .filter(Boolean)
      .reduce((value, key) => value?.[key], window);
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

    const context = {
      video,
      selector: command.selector,
      seconds: Number(command.seconds) || 0,
      time: Number(command.time) || 0,
      volume: Number(command.volume),
      muted: Boolean(command.muted)
    };
    const apiResult = await callApi(api, command.action, context);

    if (!apiResult.handled) {
      if (command.action === "play") {
        await video.play();
      } else if (command.action === "pause") {
        video.pause();
      } else if (command.action === "seekBy") {
        const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
        video.currentTime = Math.min(duration, Math.max(0, video.currentTime + context.seconds));
      } else if (command.action === "seekTo") {
        const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
        video.currentTime = Math.min(duration, Math.max(0, context.time));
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

  window.addEventListener(COMMAND_EVENT, (event) => {
    const command = event.detail;

    if (!command?.id || !command.action) {
      return;
    }

    runVideoCommand(command)
      .then((result) => {
        window.dispatchEvent(new CustomEvent(RESULT_EVENT, {
          detail: {
            id: command.id,
            ...result
          }
        }));
      })
      .catch((error) => {
        window.dispatchEvent(new CustomEvent(RESULT_EVENT, {
          detail: {
            id: command.id,
            ok: false,
            message: error?.message ?? "Video command failed."
          }
        }));
      });
  });
})();
