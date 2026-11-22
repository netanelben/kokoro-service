// Offline smoke test: mocks DeepInfra and a Vercel response object.
import assert from "node:assert/strict";
import ttsHandler from "../api/tts";
import voicesHandler from "../api/voices";

type Captured = { status: number; headers: Record<string, string>; body: any };

function mockRes(): { res: any; out: Captured } {
  const out: Captured = { status: 200, headers: {}, body: undefined };
  const res: any = {
    setHeader: (k: string, v: string) => ((out.headers[k.toLowerCase()] = v), res),
    status: (s: number) => ((out.status = s), res),
    json: (b: any) => ((out.body = b), res),
    send: (b: any) => ((out.body = b), res),
    end: () => res,
  };
  return { res, out };
}

function mockReq(method: string, body?: any, origin?: string): any {
  return { method, body, headers: origin ? { origin } : {} };
}

let lastRequest: any;
function mockFetch(kind: "bytes" | "json" | "error") {
  (globalThis as any).fetch = async (url: string, init: any) => {
    lastRequest = { url, init, body: JSON.parse(init.body) };
    if (kind === "error") return new Response("bad key", { status: 401 });
    if (kind === "json")
      return new Response(JSON.stringify({ audio: "data:audio/mp3;base64," + Buffer.from("ID3json").toString("base64") }), {
        headers: { "content-type": "application/json" },
      });
    return new Response(Buffer.from("ID3bytes"), { headers: { "content-type": "audio/mpeg" } });
  };
}

async function run(handler: any, req: any) {
  const { res, out } = mockRes();
  await handler(req, res);
  return out;
}

(async () => {
  process.env.DEEPINFRA_API_KEY = "test-key";
  process.env.ALLOWED_ORIGINS = "https://davidenglish.info";

  // Happy path: raw bytes
  mockFetch("bytes");
  let out = await run(ttsHandler, mockReq("POST", { text: "Hello", voice: "bm_george" }, "https://davidenglish.info"));
  assert.equal(out.status, 200);
  assert.equal(out.headers["content-type"], "audio/mpeg");
  assert.equal(out.headers["access-control-allow-origin"], "https://davidenglish.info");
  assert.equal(Buffer.from(out.body).toString(), "ID3bytes");
  assert.equal(lastRequest.url, "https://api.deepinfra.com/v1/openai/audio/speech");
  assert.equal(lastRequest.init.headers.Authorization, "Bearer test-key");
  assert.deepEqual(lastRequest.body, { model: "hexgrad/Kokoro-82M", input: "Hello", voice: "bm_george", speed: 1, response_format: "mp3" });

  // JSON-wrapped base64 audio, string body, default voice
  mockFetch("json");
  out = await run(ttsHandler, mockReq("POST", JSON.stringify({ text: "Hi" })));
  assert.equal(out.status, 200);
  assert.equal(Buffer.from(out.body).toString(), "ID3json");
  assert.equal(lastRequest.body.voice, "af_heart");

  // Validation
  mockFetch("bytes");
  assert.equal((await run(ttsHandler, mockReq("POST", { text: "" }))).status, 400);
  assert.equal((await run(ttsHandler, mockReq("POST", { text: "x".repeat(2001) }))).status, 400);
  assert.equal((await run(ttsHandler, mockReq("POST", { text: "hi", voice: "nope" }))).status, 400);
  assert.equal((await run(ttsHandler, mockReq("POST", { text: "hi", speed: 9 }))).status, 400);
  assert.equal((await run(ttsHandler, mockReq("GET"))).status, 405);
  assert.equal((await run(ttsHandler, mockReq("OPTIONS", undefined, "https://davidenglish.info"))).status, 204);
  assert.equal((await run(ttsHandler, mockReq("POST", { text: "hi" }, "https://evil.example"))).status, 403);

  // Provider error -> 502, key not leaked
  mockFetch("error");
  out = await run(ttsHandler, mockReq("POST", { text: "hi" }));
  assert.equal(out.status, 502);
  assert.ok(!JSON.stringify(out.body).includes("test-key"));

  // Missing key -> 500
  delete process.env.DEEPINFRA_API_KEY;
  assert.equal((await run(ttsHandler, mockReq("POST", { text: "hi" }))).status, 500);

  // Voices
  out = await run(voicesHandler, mockReq("GET"));
  assert.equal(out.status, 200);
  assert.equal(out.body.length, 6);

  console.log("All smoke tests passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
