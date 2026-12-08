// One source of time for every builder: each voice line opens its own scene, `lead` seconds after the scene's
// start, and the scene runs until the next one starts. Word times come from assets/voice/<id>.words.json.
// ORDER lives in project.config.mjs.
import fs from "node:fs";
import "./settings.mjs"; // puts ffmpeg on PATH
import { execSync } from "node:child_process";
import { ORDER } from "../project.config.mjs";

const probe = (f) => +(+execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`).toString()).toFixed(3);

export const LINES = [];
let t = 0;
for (const [id, gap, lead] of ORDER) {
  const d = probe(`assets/voice/${id}.wav`);
  LINES.push({ id, start: +t.toFixed(2), at: +(t + lead).toFixed(2), lead, d });
  t += lead + d + gap;
}
export const END = +t.toFixed(2);
LINES.forEach((l, i) => (l.dur = +((i + 1 < LINES.length ? LINES[i + 1].start : END) - l.start).toFixed(2)));

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Scene-local time (seconds from the scene's start) of the k-th spoken word matching `word`.
export function W(id, word, k = 0) {
  const raw = JSON.parse(fs.readFileSync(`assets/voice/${id}.words.json`, "utf8"));
  const ws = (Array.isArray(raw) ? raw : raw.words).filter((w) => norm(w.text) === norm(word));
  if (!ws[k]) throw new Error(`no word "${word}" #${k} in ${id}`);
  return +(LINES.find((l) => l.id === id).lead + ws[k].start).toFixed(2);
}

// Keep captions.source.json's line starts in step with the voice.
export function syncCaptions() {
  const src = JSON.parse(fs.readFileSync("captions.source.json", "utf8"));
  for (const l of src.lines) l.at = LINES.find((x) => x.id === l.id).at;
  fs.writeFileSync("captions.source.json", JSON.stringify(src, null, 2) + "\n");
}

if (process.argv[1] && process.argv[1].endsWith("timing.mjs")) {
  for (const l of LINES) console.log(`${l.id.padEnd(8)} scene ${l.start.toFixed(2)}  voice ${l.at.toFixed(2)} + ${l.d}s`);
  console.log(`END ${END}s ${END < 45 || END > 60 ? "  << outside the 45-60 s target" : ""}`);
}
