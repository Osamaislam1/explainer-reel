// Usage: node scripts/el-tts.mjs <text-file> <out.mp3>   ElevenLabs text to speech, with the voice from reel-settings.json.
import fs from "node:fs";
import { S, elevenLabsKey } from "./settings.mjs";
const [, , txtFile, out] = process.argv, v = S.voice;
if (!v.elevenLabsVoiceId) { console.error("Set voice.elevenLabsVoiceId in reel-settings.json"); process.exit(1); }
// "..." in a line becomes a real pause.
const text = fs.readFileSync(txtFile, "utf8").trim().replace(/\s*\.\.\.\s*/g, '. <break time="0.5s" /> ').replace(/\? \. /g, "? ").replace(/\.\. /g, ". ");
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.elevenLabsVoiceId}?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": elevenLabsKey(), "Content-Type": "application/json", Accept: "audio/mpeg" },
  body: JSON.stringify({
    text,
    model_id: v.model,
    voice_settings: { stability: v.stability, similarity_boost: v.similarity, style: v.style, use_speaker_boost: true, speed: v.speed },
  }),
});
if (!r.ok) { console.error("ElevenLabs", r.status, (await r.text()).slice(0, 200)); process.exit(1); }
fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
