Object.defineProperty(window, Symbol.for("_soc_cfg"), {
  value: {
    blockedHosts: [],
    allowedHosts: ["netflix.com", "https://www.netflix.com"],
    autoStart: true,
    selectors: [
      "div[role='dialog'].default-ltr-yhcdbf-cache-n7pwf2.e1ih54e40",
      "div.css-1nym653.modal-enter-done[data-uia='nf-modal-background']",
      "div.nf-modal.interstitial-full-screen[component='div']",
      "div.nf-modal-background[data-uia='nf-modal-background']",
    ],
    videoControls: {
      enabled: true,
      autoAttach: true,
      mode: "custom",
      selector: "video",
      preferLargest: true,
      hideNativeControls: false,
      autoHide: true,
      autoHideDelayMs: 3000,
      hideWhenPaused: true,
      keyboardShortcuts: true,
      seekSeconds: 20,
      pageBridge: true,
      isolatedWorldFallback: true, // ← was false, enable this
      pagePlayerApiNames: [
        "HouseholdOverlayShieldPlayer",
        "__HOUSEHOLD_OVERLAY_SHIELD_PLAYER__",
      ],
      playOnAttach: true,
      fullscreenContainerSelector: "",
      zIndex: 0,
    },
  },
  writable: false,
  enumerable: false,
  configurable: false,
});
