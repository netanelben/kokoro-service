import type { VercelRequest, VercelResponse } from "@vercel/node";

/**
 * Applies CORS headers. ALLOWED_ORIGINS is a comma-separated list, e.g.
 * "https://davidenglish.info,http://localhost:3000". If it is unset, any
 * origin is allowed (handy for local dev; set it in production).
 *
 * Returns false when the request comes from an origin that is not allowed.
 */
export function applyCors(req: VercelRequest, res: VercelResponse, methods: string): boolean {
  const origin = req.headers.origin;
  const allowed = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (allowed.length === 0) {
    res.setHeader("Access-Control-Allow-Origin", origin ?? "*");
    return true;
  }
  if (!origin) return true; // server-to-server or same-origin request
  if (allowed.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    return true;
  }
  return false;
}
