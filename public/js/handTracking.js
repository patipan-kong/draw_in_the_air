// Version 0.10.0 is the most widely-tested CDN release for browser demos.
const CDN_BASE  = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const PINCH_THRESHOLD = 0.07;

let landmarker = null;

export async function initHandTracker() {
  const vision = await import(`${CDN_BASE}/vision_bundle.js`);

  // The CDN bundle may expose named exports directly OR nest them under `.default`
  // depending on the bundler format — handle both.
  const HandLandmarker  = vision.HandLandmarker  ?? vision.default?.HandLandmarker;
  const FilesetResolver = vision.FilesetResolver ?? vision.default?.FilesetResolver;

  if (!HandLandmarker || !FilesetResolver) {
    throw new Error(
      `MediaPipe exports not found in bundle. Got keys: [${Object.keys(vision).join(", ")}]`
    );
  }

  const resolver = await FilesetResolver.forVisionTasks(`${CDN_BASE}/wasm`);

  landmarker = await HandLandmarker.createFromOptions(resolver, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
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
  if (!results.landmarks?.length) return null;

  const lm        = results.landmarks[0];
  const indexTip  = lm[8]; // INDEX_FINGER_TIP
  const thumbTip  = lm[4]; // THUMB_TIP
  const dx = indexTip.x - thumbTip.x;
  const dy = indexTip.y - thumbTip.y;

  return {
    indexTip:   { x: indexTip.x,  y: indexTip.y  },
    thumbTip:   { x: thumbTip.x,  y: thumbTip.y  },
    isPinching: Math.sqrt(dx * dx + dy * dy) < PINCH_THRESHOLD
  };
}
