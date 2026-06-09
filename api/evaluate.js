import { GoogleGenerativeAI } from "@google/generative-ai";

function evaluatePrompt(target) {
  return `You are a friendly AI art teacher for children aged 4-8.
A child tried to draw a "${target}" using a magic drawing tool.
The image shows dark lines on a white background.

Evaluate how well they captured a ${target}. Be VERY generous.
A circle = great sun. A few lines = a convincing tree.
Score should almost always be 60-95.

Return ONLY this JSON, no other text:
{
  "match": true,
  "score": 80,
  "feedback": "One very encouraging sentence under 20 words"
}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { image, target } = req.body ?? {};
  if (!image)  return res.status(400).json({ error: "No image provided" });
  if (!target) return res.status(400).json({ error: "No target provided" });

  const [header, base64] = image.split(",");
  const mimeType = header?.match(/:(.*?);/)?.[1] ?? "image/png";

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash-lite-preview-06-17",
      generationConfig: { responseMimeType: "application/json" }
    });

    const result = await model.generateContent([
      evaluatePrompt(target),
      { inlineData: { data: base64, mimeType } }
    ]);

    return res.json(JSON.parse(result.response.text()));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "AI brain needs a rest. Please try again!" });
  }
}
