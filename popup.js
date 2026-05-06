const statusNode = document.querySelector("#status");

const commands = {
  status: "STATUS",
  removeNow: "REMOVE_NOW",
  attachControls: "ATTACH_CONTROLS",
  startWatcher: "START_WATCHER",
  stopWatcher: "STOP_WATCHER"
};

function setStatus(message) {
  statusNode.textContent = message;
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

async function injectContentScript(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["page-bridge.js"],
    world: "MAIN"
  });

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["config.js", "content-script.js"]
  });
}

async function sendCommand(command) {
  const tab = await getActiveTab();

  if (!tab?.id) {
    setStatus("No active tab found.");
    return;
  }

  try {
    await injectContentScript(tab.id);
    const response = await chrome.tabs.sendMessage(tab.id, { command });
    setStatus(response?.message ?? "Command sent.");
  } catch (error) {
    setStatus(error?.message ?? "Could not run command.");
  }
}

document.querySelector("#statusButton").addEventListener("click", () => {
  sendCommand(commands.status);
});

document.querySelector("#removeNow").addEventListener("click", () => {
  sendCommand(commands.removeNow);
});

document.querySelector("#attachControls").addEventListener("click", () => {
  sendCommand(commands.attachControls);
});

document.querySelector("#startWatcher").addEventListener("click", () => {
  sendCommand(commands.startWatcher);
});

document.querySelector("#stopWatcher").addEventListener("click", () => {
  sendCommand(commands.stopWatcher);
});
