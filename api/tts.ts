import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyCors } from "../lib/cors";
import { MAX_TEXT_LENGTH, synthesize, TtsError } from "../lib/tts";
import { DEFAULT_VOICE, isValidVoice } from "../lib/voices";

/**
 * POST /api/tts
 * Body: { "text": "Hello", "voice": "af_heart", "speed": 1 }
 * Returns: audio/mpeg
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!applyCors(req, res, "POST, OPTIONS")) {
    return res.status(403).json({ error: "Origin not allowed" });
  }
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? safeJson(req.body) : req.body;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const voice = body?.voice ?? DEFAULT_VOICE;
  const speed = body?.speed ?? 1;

  if (!text) return res.status(400).json({ error: "Field 'text' is required" });
  if (text.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({ error: `Text must be at most ${MAX_TEXT_LENGTH} characters` });
  }
  if (!isValidVoice(voice)) return res.status(400).json({ error: "Unknown voice" });
  if (typeof speed !== "number" || speed < 0.5 || speed > 2) {
    return res.status(400).json({ error: "Field 'speed' must be a number between 0.5 and 2" });
  }

  try {
    const audio = await synthesize({ text, voice, speed });
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", audio.length.toString());
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(audio);
  } catch (err) {
    if (err instanceof TtsError) {
      console.error("[tts]", err.message, err.detail ?? "");
      return res.status(err.status).json({ error: err.message });
    }
    console.error("[tts] unexpected error", err);
    return res.status(500).json({ error: "Unexpected error" });
  }
}

function safeJson(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
