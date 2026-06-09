async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

export const guessDrawing    = (imageDataUrl)          => post("/api/guess",    { image: imageDataUrl });
export const evaluateDrawing = (imageDataUrl, target)  => post("/api/evaluate", { image: imageDataUrl, target });
