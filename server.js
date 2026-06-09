import "dotenv/config";
import Fastify from "fastify";
import staticPlugin from "@fastify/static";
import multipart from "@fastify/multipart";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite-preview-06-17";

if (!GEMINI_API_KEY) {
  console.error("ERROR: GEMINI_API_KEY environment variable is required.");
  console.error("Copy .env.example to .env and add your API key.");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
  model: GEMINI_MODEL,
  generationConfig: { responseMimeType: "application/json" }
});

const fastify = Fastify({ logger: { level: "warn" } });

await fastify.register(staticPlugin, { root: join(__dirname, "public"), prefix: "/" });
await fastify.register(multipart, { limits: { fileSize: 10 * 1024 * 1024 } });

const GUESS_PROMPT = `You are a friendly AI art teacher for children aged 4-8.
A child drew something in the air using a magic drawing tool.
The image shows white/yellow lines on a dark background.

Guess what the child was trying to draw. Be generous and encouraging.
Focus on INTENT, not artistic quality. Even abstract scribbles should get a fun guess.
Never say you cannot recognize something.

Return ONLY this JSON, no other text:
{
  "guess": "what they drew (1-3 words, lowercase)",
  "confidence": 85,
  "feedback": "One encouraging sentence under 20 words"
}`;

function evaluatePrompt(target) {
  return `You are a friendly AI art teacher for children aged 4-8.
A child tried to draw a "${target}" using a magic drawing tool.
The image shows white/yellow lines on a dark background.

Evaluate how well they captured a ${target}. Be VERY generous.
A circle = great sun. A few lines = a convincing tree. Simple = beautiful.
Score should almost always be 60-95. Only give below 50 for completely blank/random.

Return ONLY this JSON, no other text:
{
  "match": true,
  "score": 80,
  "feedback": "One very encouraging sentence under 20 words"
}`;
}

fastify.post("/api/guess", async (req, reply) => {
  try {
    const data = await req.file();
    if (!data) return reply.code(400).send({ error: "No image provided" });

    const buffer = await data.toBuffer();
    const result = await model.generateContent([
      GUESS_PROMPT,
      { inlineData: { data: buffer.toString("base64"), mimeType: data.mimetype || "image/png" } }
    ]);

    const json = JSON.parse(result.response.text());
    return reply.send(json);
  } catch (err) {
    fastify.log.error(err);
    return reply.code(500).send({ error: "AI brain needs a rest. Please try again!" });
  }
});

fastify.post("/api/evaluate", async (req, reply) => {
  try {
    let buffer = null;
    let mimeType = "image/png";
    let target = "";

    for await (const part of req.parts()) {
      if (part.type === "file" && part.fieldname === "image") {
        buffer = await part.toBuffer();
        mimeType = part.mimetype || "image/png";
      } else if (part.type === "field" && part.fieldname === "target") {
        target = part.value;
      }
    }

    if (!buffer) return reply.code(400).send({ error: "No image provided" });
    if (!target) return reply.code(400).send({ error: "No target provided" });

    const result = await model.generateContent([
      evaluatePrompt(target),
      { inlineData: { data: buffer.toString("base64"), mimeType } }
    ]);

    const json = JSON.parse(result.response.text());
    return reply.send(json);
  } catch (err) {
    fastify.log.error(err);
    return reply.code(500).send({ error: "AI brain needs a rest. Please try again!" });
  }
});

await fastify.listen({ port: Number(PORT), host: "0.0.0.0" });
console.log(`\n✨ Air Draw AI is running at http://localhost:${PORT}\n`);
