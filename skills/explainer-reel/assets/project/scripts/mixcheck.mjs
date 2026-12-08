// Run from a project folder: node mixcheck.mjs <outdir>. Mixes voice and sound effects from index.html separately,
// then lists every 100 ms window where the effects are louder than (voice − 6 dB) while the voice is speaking,
// and every effect window louder than the median voice window while the voice is silent.
import fs from "node:fs";
import "./settings.mjs";
import { execFileSync } from "node:child_process";
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync("index.html", "utf8");
const tags = [...html.matchAll(/<audio[^>]*>/g)].map((m) => m[0]);
const at = (t, k) => (t.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
const clips = tags.map((t) => ({ id: at(t, "id"), src: at(t, "src"), start: +at(t, "data-start"), dur: +at(t, "data-duration"), vol: +(at(t, "data-volume") ?? 1) }));
const end = Math.max(...clips.map((c) => c.start + c.dur)) + 0.5;
function mix(list, file) {
  const args = ["-v", "error", "-y"];
  list.forEach((c) => args.push("-i", c.src));
  const f = list.map((c, i) => `[${i}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:${c.dur},volume=${c.vol},adelay=${Math.round(c.start * 1000)}[a${i}]`).join(";");
  args.push("-filter_complex", `${f};${list.map((_, i) => `[a${i}]`).join("")}amix=inputs=${list.length}:normalize=0,apad=whole_dur=${end}[o]`, "-map", "[o]", "-ar", "48000", "-ac", "1", `${out}/${file}`);
  execFileSync("ffmpeg", args);
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", `${out}/${file}`, "-f", "f32le", "-ac", "1", "-ar", "48000", "-"], { maxBuffer: 1 << 30 });
  const s = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4), W = 4800, r = [];
  for (let i = 0; i + W <= s.length; i += W) { let e = 0; for (let j = i; j < i + W; j++) e += s[j] * s[j]; r.push(10 * Math.log10(e / W + 1e-12)); }
  return r;
}
const vo = mix(clips.filter((c) => c.id.startsWith("vo-")), "vo.wav");
const fx = mix(clips.filter((c) => !c.id.startsWith("vo-")), "fx.wav");
const speaking = vo.filter((v) => v > -45).sort((a, b) => a - b), vMed = speaking[Math.floor(speaking.length / 2)];
console.log(`voice median window: ${vMed.toFixed(1)} dB`);
const hits = { "over voice": [], "loud in gap": [] };
fx.forEach((f, i) => {
  const t = (i / 10).toFixed(1);
  if (vo[i] > -45 && f > vo[i] - 6) hits["over voice"].push(`${t}s fx ${f.toFixed(1)} vo ${vo[i].toFixed(1)}`);
  if (vo[i] <= -45 && f > vMed) hits["loud in gap"].push(`${t}s fx ${f.toFixed(1)}`);
});
for (const [k, l] of Object.entries(hits)) if (l.length) console.log(k, "→", l.length, "windows, e.g.", l.slice(0, 4).join(" | "));
