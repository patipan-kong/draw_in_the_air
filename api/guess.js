import { GoogleGenerativeAI } from "@google/generative-ai";

const GUESS_PROMPT = `You are a friendly AI art teacher for children aged 4-8.
A child drew something in the air using a magic drawing tool.
The image shows dark lines on a white background.

Guess what the child was trying to draw. Be generous and encouraging.
Focus on INTENT, not artistic quality. Even abstract scribbles should get a fun guess.
Never say you cannot recognize something.

Return ONLY this JSON, no other text:
{
  "guess": "what they drew (1-3 words, lowercase)",
  "confidence": 85,
  "feedback": "One encouraging sentence under 20 words"
}`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { image } = req.body ?? {};
  if (!image) return res.status(400).json({ error: "No image provided" });

  const [header, base64] = image.split(",");
  const mimeType = header?.match(/:(.*?);/)?.[1] ?? "image/png";

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash-lite-preview-06-17",
      generationConfig: { responseMimeType: "application/json" }
    });

    const result = await model.generateContent([
      GUESS_PROMPT,
      { inlineData: { data: base64, mimeType } }
    ]);

    return res.json(JSON.parse(result.response.text()));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "AI brain needs a rest. Please try again!" });
  }
}
