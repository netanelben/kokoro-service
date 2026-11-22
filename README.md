# kokoro-service

Text-to-speech API on Vercel Functions. It sends text to **Kokoro-82M on DeepInfra** and returns an mp3.

The DeepInfra key stays on the server, so the browser never sees it.

## Endpoints

### `POST /api/tts`
```json
{ "text": "Hello there!", "voice": "af_heart", "speed": 1 }
```
- `text`: required, up to 2,000 characters.
- `voice`: optional; must be one of the ids from `/api/voices`. The default is `af_heart`.
- `speed`: optional, 0.5–2. The default is 1.

Response: `audio/mpeg` (mp3 bytes). Errors come back as JSON `{ "error": "..." }` with status 400, 403, 405, 500 or 502.

### `GET /api/voices`
Returns the voice list for the front-end picker:
```json
[{ "id": "af_heart", "label": "Heart", "gender": "female", "accent": "American" }, ...]
```

## Environment variables

| Name | Required | Notes |
|---|---|---|
| `DEEPINFRA_API_KEY` | yes | From https://deepinfra.com/dash/api_keys |
| `ALLOWED_ORIGINS` | in production | Comma-separated front-end origins, e.g. `https://davidenglish.info`. If empty, any origin is allowed. |
| `DEEPINFRA_TTS_URL` | no | Defaults to `https://api.deepinfra.com/v1/openai/audio/speech` |
| `DEEPINFRA_TTS_MODEL` | no | Defaults to `hexgrad/Kokoro-82M` |

## Local development
```bash
pnpm install
cp .env.example .env    # then add DEEPINFRA_API_KEY
pnpm local-dev          # vercel dev on http://localhost:3002
```
Test with a real request:
```bash
curl -X POST http://localhost:3002/api/tts -H "Content-Type: application/json" -d '{"text":"Hello from Kokoro","voice":"af_heart"}' --output test.mp3
```
`pnpm test` runs an offline smoke test that mocks DeepInfra.

## Deploy to Vercel
1. In the Vercel dashboard, choose **Add New → Project** and import this folder. Or run `vercel` from this folder.
2. Add `DEEPINFRA_API_KEY` and `ALLOWED_ORIGINS` under **Settings → Environment Variables**.
3. Deploy, then run the curl command above against the deployment URL.

## React usage
```jsx
async function speak(text, voice) {
  const r = await fetch("https://<your-deployment>/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice }),
  });
  if (!r.ok) throw new Error((await r.json()).error);
  const url = URL.createObjectURL(await r.blob());
  const audio = new Audio(url);
  audio.onended = () => URL.revokeObjectURL(url);
  await audio.play(); // works because it starts from the button click
}
```

## Before going public
- Add a rate limit for `/api/tts` (a Vercel Firewall rule, or Upstash Ratelimit) so nobody can run up your DeepInfra bill.
- Cost: about $0.99 per 1M characters, which is roughly 18 hours of speech.
