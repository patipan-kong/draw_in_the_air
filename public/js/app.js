import { initCamera }                    from "./camera.js";
import { initHandTracker, detectHand }   from "./handTracking.js";
import { DrawingEngine }                 from "./drawingEngine.js";
import { guessDrawing, evaluateDrawing } from "./apiClient.js";
import { UI }                            from "./ui.js";

const CHALLENGE_WORDS = [
  "sun", "fish", "house", "cat", "star",
  "car", "tree", "flower", "dog", "boat",
  "heart", "moon", "apple", "bird", "rainbow"
];

const videoEl  = document.getElementById("camera");
const canvasEl = document.getElementById("drawing-canvas");

const ui      = new UI();
const drawing = new DrawingEngine(canvasEl);

let mode   = null;   // "free" | "challenge"
let target = null;

// "loading" → still downloading MediaPipe
// "ready"   → tracking is live
// "failed"  → CDN or model error
let trackerState = "loading";

// ── Init ──────────────────────────────────────────────────────

async function init() {
  ui.setStatus("Starting camera...");
  try {
    await initCamera(videoEl);
  } catch (err) {
    ui.setStatus("⚠ " + err.message);
    showCameraError(err.message);
    return;
  }

  ui.showModeScreen();
  requestAnimationFrame(trackLoop);

  await loadHandTracker();
}

async function loadHandTracker() {
  trackerState = "loading";
  ui.setStatus("Loading hand tracker (downloading ~10 MB, please wait)...");
  try {
    await initHandTracker();
    trackerState = "ready";
    ui.setStatus("Ready! Choose a mode to begin.");
    hideBanner();
  } catch (err) {
    trackerState = "failed";
    console.error("Hand tracker error:", err);
    showTrackerError(err.message);
  }
}

// ── Tracking loop ─────────────────────────────────────────────

function trackLoop() {
  if (mode !== null && trackerState === "ready") {
    const result = detectHand(videoEl);
    if (!result) {
      drawing.endStroke();
      ui.setPinching(false);
      ui.setStatus("Show me your hand so we can draw together!");
    } else {
      drawing.update(result.indexTip.x, result.indexTip.y, result.isPinching);
      ui.setPinching(result.isPinching);
      ui.setStatus(result.isPinching ? "Drawing! Release fingers to stop." : "Pinch to draw!");
    }
  }
  requestAnimationFrame(trackLoop);
}

// ── Tracker status banners ────────────────────────────────────

let banner = null;

function showTrackerError(detail) {
  hideBanner();
  banner = document.createElement("div");
  banner.style.cssText = `
    position:fixed; bottom:80px; left:50%; transform:translateX(-50%);
    background:rgba(239,68,68,0.93); color:#fff; padding:14px 20px;
    border-radius:14px; font-size:15px; font-weight:600; z-index:50;
    display:flex; align-items:center; gap:14px; max-width:92vw;
    backdrop-filter:blur(8px);
  `;
  banner.innerHTML = `
    <span>⚠ Hand tracker failed to load.</span>
    <button style="
      background:#fff; color:#dc2626; border:none; padding:6px 14px;
      border-radius:8px; font-weight:700; cursor:pointer; font-size:14px;
    ">Retry</button>
  `;
  banner.querySelector("button").onclick = () => { hideBanner(); loadHandTracker(); };
  document.body.appendChild(banner);
  console.error("Tracker detail:", detail);
}

function hideBanner() {
  banner?.remove();
  banner = null;
}

// ── Camera error screen ───────────────────────────────────────

function showCameraError(message) {
  const overlay = document.createElement("div");
  overlay.style.cssText = `
    position:fixed; inset:0; background:rgba(5,0,15,0.97);
    display:flex; flex-direction:column; align-items:center;
    justify-content:center; gap:16px; z-index:50; padding:32px; text-align:center;
  `;
  overlay.innerHTML = `
    <div style="font-size:64px">📷</div>
    <h2 style="font-size:24px; color:#fff">Camera not available</h2>
    <p style="font-size:16px; color:rgba(255,255,255,0.7); max-width:400px; line-height:1.5">${message}</p>
    <button onclick="location.reload()" style="
      background:#7C3AED; color:#fff; border:none; padding:14px 28px;
      border-radius:12px; font-size:16px; font-weight:700; cursor:pointer; margin-top:8px;
    ">Try Again</button>
  `;
  document.body.appendChild(overlay);
}

// ── Mode buttons ──────────────────────────────────────────────

ui.on("btnFreeDraw", () => {
  if (trackerState === "loading") {
    ui.showToast("Hand tracker is still downloading, please wait...");
    return;
  }
  if (trackerState === "failed") {
    ui.showToast("Hand tracker failed. Use the Retry button below.");
    return;
  }
  mode   = "free";
  target = null;
  drawing.clear();
  ui.showDrawingUI("free");
  ui.setStatus("Pinch thumb + index finger to start drawing!");
});

ui.on("btnChallenge", () => {
  if (trackerState === "loading") {
    ui.showToast("Hand tracker is still downloading, please wait...");
    return;
  }
  if (trackerState === "failed") {
    ui.showToast("Hand tracker failed. Use the Retry button below.");
    return;
  }
  mode   = "challenge";
  target = randomWord();
  drawing.clear();
  ui.showDrawingUI("challenge", target);
  ui.setStatus("Pinch to draw your " + target + "!");
});

ui.on("btnUndo",  () => drawing.undo());
ui.on("btnClear", () => drawing.clear());

ui.on("btnMenu", () => {
  mode = null;
  drawing.clear();
  ui.showModeScreen();
});

ui.on("btnAskAI", async () => {
  if (drawing.isEmpty()) { ui.showToast("Draw something first!"); return; }
  ui.showLoading();
  try {
    const img = drawing.exportImage();
    if (mode === "free") {
      ui.showFreeResult(await guessDrawing(img));
    } else {
      ui.showChallengeResult(await evaluateDrawing(img, target));
    }
  } catch (err) {
    console.error(err);
    ui.showModeScreen();
    ui.showToast("My guessing brain needs a quick rest. Please try again!");
  }
});

ui.on("btnFreeAgain",  () => { drawing.clear(); ui.showDrawingUI("free");  ui.setStatus("Pinch to draw something new!"); });
ui.on("btnFreeMenu",   () => { mode = null; drawing.clear(); ui.showModeScreen(); });

ui.on("btnChallengeAgain", () => { drawing.clear(); ui.showDrawingUI("challenge", target); ui.setStatus("Try again! Draw a " + target + "."); });
ui.on("btnChallengeNext",  () => { target = randomWord(); drawing.clear(); ui.showDrawingUI("challenge", target); ui.setStatus("New challenge! Draw a " + target + "."); });
ui.on("btnChallengeMenu",  () => { mode = null; drawing.clear(); ui.showModeScreen(); });

// ── Helpers ───────────────────────────────────────────────────

function randomWord() {
  return CHALLENGE_WORDS[Math.floor(Math.random() * CHALLENGE_WORDS.length)];
}

init();
