function dataUrlToBlob(dataUrl) {
  const [header, data] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)[1];
  const bytes = atob(data);
  const buf = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) buf[i] = bytes.charCodeAt(i);
  return new Blob([buf], { type: mime });
}

async function postJson(url, formData) {
  const res = await fetch(url, { method: "POST", body: formData });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

export async function guessDrawing(imageDataUrl) {
  const fd = new FormData();
  fd.append("image", dataUrlToBlob(imageDataUrl), "drawing.png");
  return postJson("/api/guess", fd);
}

export async function evaluateDrawing(imageDataUrl, target) {
  const fd = new FormData();
  fd.append("image", dataUrlToBlob(imageDataUrl), "drawing.png");
  fd.append("target", target);
  return postJson("/api/evaluate", fd);
}
