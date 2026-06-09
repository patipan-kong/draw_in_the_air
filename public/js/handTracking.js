// Use dynamic import so a CDN failure doesn't kill the whole app.
const CDN_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

const PINCH_THRESHOLD = 0.07;

let HandLandmarker = null;
let landmarker = null;

export async function initHandTracker() {
  // Dynamic import keeps the rest of the module tree alive even if CDN is slow/unavailable.
  const vision = await import(`${CDN_BASE}/vision_bundle.js`);
  HandLandmarker  = vision.HandLandmarker;
  const { FilesetResolver } = vision;

  const resolver = await FilesetResolver.forVisionTasks(`${CDN_BASE}/wasm`);

  landmarker = await HandLandmarker.createFromOptions(resolver, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 1
  });
}

/**
 * @param {HTMLVideoElement} videoEl
 * @returns {{ indexTip: {x,y}, thumbTip: {x,y}, isPinching: boolean } | null}
 */
export function detectHand(videoEl) {
  if (!landmarker || videoEl.readyState < 2) return null;

  const results = landmarker.detectForVideo(videoEl, performance.now());
  if (!results.landmarks || results.landmarks.length === 0) return null;

  const lm = results.landmarks[0];
  const indexTip = lm[8]; // INDEX_FINGER_TIP
  const thumbTip = lm[4]; // THUMB_TIP

  const dx = indexTip.x - thumbTip.x;
  const dy = indexTip.y - thumbTip.y;

  return {
    indexTip: { x: indexTip.x, y: indexTip.y },
    thumbTip: { x: thumbTip.x, y: thumbTip.y },
    isPinching: Math.sqrt(dx * dx + dy * dy) < PINCH_THRESHOLD
  };
}
