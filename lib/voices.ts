export type Voice = {
  id: string;
  label: string;
  gender: "female" | "male";
  accent: "American" | "British";
};

// Kokoro-82M English voices shown in the front-end.
export const VOICES: Voice[] = [
  { id: "af_heart", label: "Heart", gender: "female", accent: "American" },
  { id: "af_bella", label: "Bella", gender: "female", accent: "American" },
  { id: "af_nicole", label: "Nicole", gender: "female", accent: "American" },
  { id: "am_michael", label: "Michael", gender: "male", accent: "American" },
  { id: "am_fenrir", label: "Fenrir", gender: "male", accent: "American" },
  { id: "bm_george", label: "George", gender: "male", accent: "British" },
];

export const DEFAULT_VOICE = "af_heart";

const VOICE_IDS = new Set(VOICES.map((v) => v.id));

export function isValidVoice(id: unknown): id is string {
  return typeof id === "string" && VOICE_IDS.has(id);
}
