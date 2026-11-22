export const MAX_TEXT_LENGTH = 2000;

const DEFAULT_ENDPOINT = "https://api.deepinfra.com/v1/openai/audio/speech";
const DEFAULT_MODEL = "hexgrad/Kokoro-82M";

export class TtsError extends Error {
  constructor(message: string, public status: number, public detail?: string) {
    super(message);
  }
}

export type SynthesizeOptions = {
  text: string;
  voice: string;
  speed?: number;
};

/** Calls DeepInfra's OpenAI-compatible speech endpoint and returns mp3 bytes. */
export async function synthesize({ text, voice, speed = 1 }: SynthesizeOptions): Promise<Buffer> {
  const apiKey = process.env.DEEPINFRA_API_KEY;
  if (!apiKey) throw new TtsError("Server is missing DEEPINFRA_API_KEY", 500);

  const response = await fetch(process.env.DEEPINFRA_TTS_URL || DEFAULT_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.DEEPINFRA_TTS_MODEL || DEFAULT_MODEL,
      input: text,
      voice,
      speed,
      response_format: "mp3",
    }),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new TtsError("Text-to-speech provider failed", 502, `${response.status}: ${detail}`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    // Some DeepInfra routes wrap audio in JSON as a base64 data URL.
    const json = (await response.json()) as { audio?: string };
    const b64 = json.audio?.replace(/^data:audio\/[a-z0-9.+-]+;base64,/i, "");
    if (!b64) throw new TtsError("Provider returned no audio", 502, JSON.stringify(json).slice(0, 500));
    return Buffer.from(b64, "base64");
  }

  return Buffer.from(await response.arrayBuffer());
}
