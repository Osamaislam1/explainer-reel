// Usage: node scripts/el-sound.mjs   Generates what sounds.json asks for with ElevenLabs: effects into assets/sfx/el, the music bed
// into assets/music/bed.mp3. Files that exist are skipped, so delete one to record it again. Uses ElevenLabs credits.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { elevenLabsKey } from "./settings.mjs";
const plan = JSON.parse(fs.readFileSync("sounds.json", "utf8"));
fs.mkdirSync("assets/sfx/el", { recursive: true });
fs.mkdirSync("assets/music", { recursive: true });
let failed = 0;
async function post(url, body, out) {
  if (fs.existsSync(out)) return console.log("have", out);
  const r = await fetch("https://api.elevenlabs.io" + url, { method: "POST", headers: { "xi-api-key": elevenLabsKey(), "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) { failed++; return console.log("FAIL", out, r.status, (await r.text()).slice(0, 300)); }
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  // Some generated effects come back nearly silent; say so here instead of finding out in the mix.
  const peak = +(spawnSync("ffmpeg", ["-hide_banner", "-i", out, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr.match(/max_volume: ([-\d.]+)/) || [])[1];
  console.log("wrote", out, `peak ${peak} dB`, peak < -20 ? "<< very quiet: raise it or record it again" : "");
}
for (const f of plan.effects || []) await post("/v1/sound-generation?output_format=mp3_44100_128", { text: f.prompt, duration_seconds: f.seconds, prompt_influence: 0.5 }, `assets/sfx/el/${f.name}.mp3`);
if (plan.music?.prompt) await post("/v1/music?output_format=mp3_44100_128", { prompt: plan.music.prompt, music_length_ms: (plan.music.seconds || 60) * 1000 }, "assets/music/bed.mp3");
process.exit(failed ? 1 : 0);
