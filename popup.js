const statusNode = document.querySelector("#status");
const siteBadge = document.querySelector("#siteBadge");
const tabDomainNode = document.querySelector("#tabDomain");
const playerStateNode = document.querySelector("#playerState");
const hudStateNode = document.querySelector("#hudState");
const watcherStateNode = document.querySelector("#watcherState");
const removedCountNode = document.querySelector("#removedCount");
const trackInfoRow = document.querySelector("#trackInfoRow");
const trackInfoNode = document.querySelector("#trackInfo");

const buttons = {
  status: document.querySelector("#statusButton"),
  removeNow: document.querySelector("#removeNow"),
  attachControls: document.querySelector("#attachControls"),
  startWatcher: document.querySelector("#startWatcher"),
  stopWatcher: document.querySelector("#stopWatcher")
};

const commands = {
  status: "STATUS",
  removeNow: "REMOVE_NOW",
  attachControls: "ATTACH_CONTROLS",
  startWatcher: "START_WATCHER",
  stopWatcher: "STOP_WATCHER"
};

let isBusy = false;

function setStatus(message, type = "normal") {
  if (!statusNode) return;
  statusNode.textContent = message;
  statusNode.className = `status ${type}`;
}

function setBusy(busy) {
  isBusy = busy;
  for (const btn of Object.values(buttons)) {
    if (btn) btn.disabled = busy;
  }
}

async function getActiveTab() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0] || null;
  } catch (error) {
    console.error("Failed to query active tab:", error);
    return null;
  }
}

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

async function ensureContentScriptInjected(tabId) {
  try {
    // Check if content-script is already active
    const ping = await chrome.tabs.sendMessage(tabId, { command: commands.status });
    if (ping && ping.ok) {
      return { ok: true, injected: false };
    }
  } catch (_error) {
    // Content script not responding, attempt manual injection
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["page-bridge.js"],
      world: "MAIN"
    });

    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["config.js", "content-script.js"]
    });

    // Give the content script a moment to initialize
    await new Promise((resolve) => setTimeout(resolve, 80));
    return { ok: true, injected: true };
  } catch (err) {
    return { ok: false, message: err?.message || "Script injection failed." };
  }
}

function renderState(statusData, tab) {
  if (!statusData || !statusData.ok) {
    siteBadge.textContent = "Inactive";
    siteBadge.className = "badge badge-inactive";
    tabDomainNode.textContent = tab?.url ? new URL(tab.url).hostname : "Unknown";
    playerStateNode.textContent = "N/A";
    playerStateNode.className = "info-value is-off";
    hudStateNode.textContent = "N/A";
    hudStateNode.className = "info-value is-off";
    watcherStateNode.textContent = "N/A";
    watcherStateNode.className = "info-value is-off";
    removedCountNode.textContent = "0";
    if (trackInfoRow) trackInfoRow.style.display = "none";
    return;
  }

  // Active Netflix tab state
  siteBadge.textContent = "Netflix";
  siteBadge.className = "badge badge-active";
  tabDomainNode.textContent = statusData.host || "netflix.com";

  // Video Player state
  if (statusData.videoFound) {
    const isPaused = statusData.videoPaused;
    playerStateNode.textContent = isPaused ? "Paused" : "Playing";
    playerStateNode.className = isPaused ? "info-value is-warn" : "info-value is-ok";
  } else {
    playerStateNode.textContent = "Browse Mode (No Video)";
    playerStateNode.className = "info-value is-off";
  }

  // Custom HUD attached
  if (statusData.controlsAttached) {
    hudStateNode.textContent = "Attached";
    hudStateNode.className = "info-value is-ok";
  } else {
    hudStateNode.textContent = statusData.videoFound ? "Not Attached" : "Awaiting Video";
    hudStateNode.className = "info-value is-warn";
  }

  // Watcher state
  if (statusData.isWatching) {
    watcherStateNode.textContent = "Running";
    watcherStateNode.className = "info-value is-ok";
  } else {
    watcherStateNode.textContent = "Stopped";
    watcherStateNode.className = "info-value is-off";
  }

  // Modals removed
  const total = Number(statusData.totalRemoved) || 0;
  removedCountNode.textContent = String(total);
  removedCountNode.className = total > 0 ? "info-value is-ok" : "info-value";

  // Subtitles / Audio count
  if (trackInfoRow && (statusData.subtitleCount > 0 || statusData.audioCount > 0)) {
    trackInfoRow.style.display = "flex";
    const subText = `${statusData.subtitleCount} subs`;
    const audText = `${statusData.audioCount} audio`;
    trackInfoNode.textContent = `${subText}, ${audText}`;
  } else if (trackInfoRow) {
    trackInfoRow.style.display = "none";
  }
}

async function sendCommand(command) {
  if (isBusy) return;
  setBusy(true);

  try {
    const tab = await getActiveTab();

    if (!tab?.id) {
      setStatus("No active browser tab found.", "error");
      renderState(null, null);
      return;
    }

    if (!isNetflixTab(tab)) {
      const hostname = tab.url ? new URL(tab.url).hostname : "non-Netflix site";
      setStatus(`Active tab is ${hostname}. Controls only operate on netflix.com.`, "error");
      siteBadge.textContent = "Other Site";
      siteBadge.className = "badge badge-neutral";
      tabDomainNode.textContent = hostname;
      playerStateNode.textContent = "N/A";
      hudStateNode.textContent = "N/A";
      watcherStateNode.textContent = "N/A";
      removedCountNode.textContent = "N/A";
      if (trackInfoRow) trackInfoRow.style.display = "none";

      // Disable Netflix-specific action buttons on non-Netflix tabs
      if (buttons.removeNow) buttons.removeNow.disabled = true;
      if (buttons.attachControls) buttons.attachControls.disabled = true;
      if (buttons.startWatcher) buttons.startWatcher.disabled = true;
      if (buttons.stopWatcher) buttons.stopWatcher.disabled = true;
      return;
    }

    setStatus("Communicating with page...", "normal");

    // Ensure scripts are present
    const injectionResult = await ensureContentScriptInjected(tab.id);
    if (!injectionResult.ok) {
      setStatus(injectionResult.message, "error");
      return;
    }

    // Dispatch command
    const response = await chrome.tabs.sendMessage(tab.id, { command });

    if (!response) {
      setStatus("No response received from player script.", "error");
      return;
    }

    // Always fetch latest status to synchronize UI state
    let latestStatus = response;
    if (command !== commands.status) {
      try {
        const fresh = await chrome.tabs.sendMessage(tab.id, { command: commands.status });
        if (fresh?.ok) latestStatus = fresh;
      } catch (_e) {}
    }

    renderState(latestStatus, tab);

    const type = response.ok ? "success" : "error";
    setStatus(response.message || "Command executed.", type);

  } catch (error) {
    console.error("Command error:", error);
    setStatus(error?.message || "Failed to communicate with tab.", "error");
  } finally {
    setBusy(false);
  }
}

// Event Listeners
if (buttons.status) {
  buttons.status.addEventListener("click", () => sendCommand(commands.status));
}

if (buttons.removeNow) {
  buttons.removeNow.addEventListener("click", () => sendCommand(commands.removeNow));
}

if (buttons.attachControls) {
  buttons.attachControls.addEventListener("click", () => sendCommand(commands.attachControls));
}

if (buttons.startWatcher) {
  buttons.startWatcher.addEventListener("click", () => sendCommand(commands.startWatcher));
}

if (buttons.stopWatcher) {
  buttons.stopWatcher.addEventListener("click", () => sendCommand(commands.stopWatcher));
}

// Auto-fetch status on popup open
document.addEventListener("DOMContentLoaded", () => {
  sendCommand(commands.status);
});
