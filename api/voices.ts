import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyCors } from "../lib/cors";
import { VOICES } from "../lib/voices";

/** GET /api/voices — the voice list for the front-end picker. */
export default function handler(req: VercelRequest, res: VercelResponse) {
  if (!applyCors(req, res, "GET, OPTIONS")) {
    return res.status(403).json({ error: "Origin not allowed" });
  }
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
  return res.status(200).json(VOICES);
}
