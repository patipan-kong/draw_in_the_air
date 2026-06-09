import { initCamera }                  from "./camera.js";
import { initHandTracker, detectHand } from "./handTracking.js";
import { DrawingEngine }               from "./drawingEngine.js";
import { guessDrawing, evaluateDrawing } from "./apiClient.js";
import { UI }                          from "./ui.js";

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
let handTrackerReady = false;

// ── Initialisation ────────────────────────────────────────────

async function init() {
  // Step 1: Start camera first so the user sees themselves immediately.
  ui.setStatus("Starting camera...");
  try {
    await initCamera(videoEl);
  } catch (err) {
    ui.setStatus("⚠ " + err.message);
    showCameraError(err.message);
    return;
  }

  // Camera is live — show the mode screen right away.
  ui.showModeScreen();
  ui.setStatus("Loading hand tracker (this takes a moment)...");

  // Start the animation loop now so the camera is visible and responsive.
  requestAnimationFrame(trackLoop);

  // Step 2: Load MediaPipe in the background — don't block UI.
  try {
    await initHandTracker();
    handTrackerReady = true;
    ui.setStatus("Ready! Choose a mode to begin.");
  } catch (err) {
    console.error("Hand tracker failed to load:", err);
    ui.setStatus("⚠ Hand tracker unavailable. Check your internet connection.");
    // App still works — user can at least see themselves.
  }
}

// ── Main animation loop ───────────────────────────────────────

function trackLoop() {
  if (mode !== null && handTrackerReady) {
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
  } else if (mode !== null && !handTrackerReady) {
    ui.setStatus("Loading hand tracker...");
  }

  requestAnimationFrame(trackLoop);
}

// ── Camera error screen ───────────────────────────────────────

function showCameraError(message) {
  const overlay = document.createElement("div");
  overlay.style.cssText = `
    position:fixed; inset:0; background:rgba(5,0,15,0.95);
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
  if (!handTrackerReady) {
    ui.showToast("Hand tracker is still loading, please wait a moment!");
    return;
  }
  mode   = "free";
  target = null;
  drawing.clear();
  ui.showDrawingUI("free");
  ui.setStatus("Pinch thumb + index finger to start drawing!");
});

ui.on("btnChallenge", () => {
  if (!handTrackerReady) {
    ui.showToast("Hand tracker is still loading, please wait a moment!");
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

// Free draw results
ui.on("btnFreeAgain", () => {
  drawing.clear();
  ui.showDrawingUI("free");
  ui.setStatus("Pinch to draw something new!");
});
ui.on("btnFreeMenu", () => { mode = null; drawing.clear(); ui.showModeScreen(); });

// Challenge results
ui.on("btnChallengeAgain", () => {
  drawing.clear();
  ui.showDrawingUI("challenge", target);
  ui.setStatus("Try again! Draw a " + target + ".");
});
ui.on("btnChallengeNext", () => {
  target = randomWord();
  drawing.clear();
  ui.showDrawingUI("challenge", target);
  ui.setStatus("New challenge! Draw a " + target + ".");
});
ui.on("btnChallengeMenu", () => { mode = null; drawing.clear(); ui.showModeScreen(); });

// ── Helpers ───────────────────────────────────────────────────

function randomWord() {
  return CHALLENGE_WORDS[Math.floor(Math.random() * CHALLENGE_WORDS.length)];
}

// ── Go ────────────────────────────────────────────────────────
init();
