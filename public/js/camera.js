export async function initCamera(videoEl) {
  // getUserMedia is only available on secure origins (https or localhost).
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(
      "Camera API not available. Open the app via http://localhost:3000 (not an IP address) or use HTTPS."
    );
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
      audio: false
    });
  } catch (err) {
    if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
      throw new Error(
        "Camera permission denied. Click the camera icon in your browser's address bar, allow access, then refresh."
      );
    }
    if (err.name === "NotFoundError") {
      throw new Error("No camera found. Please connect a webcam and try again.");
    }
    throw new Error("Could not start camera: " + err.message);
  }

  videoEl.srcObject = stream;

  // Explicitly call play() — autoplay attribute alone can be insufficient.
  try { await videoEl.play(); } catch (_) { /* ignore, stream will play */ }

  // Wait for the first frame or time out after 5 s.
  await new Promise((resolve) => {
    if (videoEl.readyState >= 2) { resolve(); return; }
    videoEl.addEventListener("loadeddata", resolve, { once: true });
    setTimeout(resolve, 5000);
  });
}
