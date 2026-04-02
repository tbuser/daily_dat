const OVERLAY_ID = "daily-data-annotation-total";

function ensureOverlay() {
  let overlay = document.getElementById(OVERLAY_ID);

  if (overlay) {
    return overlay;
  }

  overlay = document.createElement("div");
  overlay.id = OVERLAY_ID;
  overlay.textContent = "Today's Total: Loading...";
  overlay.style.position = "fixed";
  overlay.style.left = "16px";
  overlay.style.bottom = "16px";
  overlay.style.zIndex = "2147483647";
  overlay.style.padding = "12px 16px";
  overlay.style.borderRadius = "10px";
  overlay.style.background = "rgba(17, 24, 39, 0.95)";
  overlay.style.color = "#f9fafb";
  overlay.style.fontFamily =
    "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  overlay.style.fontSize = "16px";
  overlay.style.fontWeight = "700";
  overlay.style.lineHeight = "1.2";
  overlay.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.3)";
  overlay.style.pointerEvents = "none";

  document.documentElement.appendChild(overlay);
  return overlay;
}

function updateOverlay(total) {
  const overlay = ensureOverlay();
  overlay.textContent = `Today's Total: ${total}`;
}

ensureOverlay();

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== "daily-total-update") {
    return;
  }

  updateOverlay(message.total);
});
