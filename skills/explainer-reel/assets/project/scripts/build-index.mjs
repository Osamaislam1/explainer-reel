// Builds index.html: the scene host (SLUG from project.config.mjs), a fine paper grain, the captions host, the footer,
// the voice clips and every sound cue. Line starts come from scripts/timing.mjs; cues from cues.json
// (written by build-scene.mjs). Each cue lands one frame after its picture: start = visual + 1/30 − peak.
import fs from "node:fs";
import { execSync, execFileSync } from "node:child_process";
import { END } from "./timing.mjs";
import { S } from "./settings.mjs";
import { SLUG, BRAND, P } from "../project.config.mjs";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");
const esc = (x) => x.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll("'", "&#39;");
const PAPER = P.PAPER, PRGB = rgb(P.PAPER);

// Dark pictures (dark.json, written by build-scene.mjs): the caption fade turns near-black and the footer cream.
const DARK = fs.existsSync("dark.json") ? JSON.parse(fs.readFileSync("dark.json", "utf8")) : [];
const nightJs = DARK.map(([a, b]) => {
  const f = (x) => +x.toFixed(2), d = a ? 0.16 : 0, o = [];
  const go = (sel, v, at, dur) => o.push(dur ? `tl.to("${sel}", { opacity: ${v}, duration: ${dur}, ease: "none" }, ${f(at)});` : `tl.set("${sel}", { opacity: ${v} }, ${f(at)});`);
  if (a) { go("#lowD", 1, a - 0.08, d); go("#low", 0, a - 0.08, d); }
  if (a) o.push(`tl.set("#foot", { color: "#fff8ea" }, ${a});`);
  if (b < END) { go("#lowD", 0, b - 0.08, 0.16); go("#low", 1, b - 0.08, 0.16); o.push(`tl.set("#foot", { color: "${P.INK}" }, ${b});`); }
  return o.map((x) => "      " + x + "\n").join("");
}).join("");
const nightCss = DARK[0]?.[0] === 0 ? "      #low { opacity: 0; } #lowD { opacity: 1; } #foot { color: #fff8ea; }" + String.fromCharCode(10) : "";
const F = 1 / 30;
const dur = (f) => +(+execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`).toString()).toFixed(3);
// Seconds from file start to each sound's loudest sample (8 kHz mono decode).
const peaks = {};
function peak(name) {
  if (peaks[name] != null) return peaks[name];
  const pcm = execSync(`ffmpeg -v error -i "assets/sfx/${name}.mp3" -f s16le -ac 1 -ar 8000 -`, { maxBuffer: 1 << 26 });
  let best = 0, at = 0;
  for (let j = 0; j < pcm.length - 1; j += 2) {
    const v = Math.abs(pcm.readInt16LE(j));
    if (v > best) (best = v), (at = j / 2);
  }
  return (peaks[name] = +(at / 8000).toFixed(3));
}
const src = JSON.parse(fs.readFileSync("captions.source.json", "utf8"));

// ── Keep every effect under the voice ──
// RMS in 0.1 s windows (8 kHz mono). The voice track is laid out from the clips; each cue's volume is then
// capped so its loudest window sits DUCK dB under the voice around it (or under the median voice level in a
// pause), never raised above the volume asked for in cues.json.
const DUCK = 9, GAP_DUCK = 4, BED_DUCK = 16;
const win = (file) => {
  const pcm = execSync(`ffmpeg -v error -i "${file}" -f s16le -ac 1 -ar 8000 -`, { maxBuffer: 1 << 28 });
  const N = 800, r = [];
  for (let i = 0; i + N * 2 <= pcm.length; i += N * 2) {
    let e = 0;
    for (let j = 0; j < N; j++) { const v = pcm.readInt16LE(i + j * 2) / 32768; e += v * v; }
    r.push(e / N);
  }
  return r;
};
const db = (e) => 10 * Math.log10(e + 1e-12);
const voiceE = new Array(Math.ceil(END * 10) + 1).fill(0);
for (const l of src.lines) {
  const w = win(`assets/voice/${l.id}.wav`), o = Math.round(l.at * 10);
  w.forEach((e, i) => { if (o + i < voiceE.length) voiceE[o + i] += e; });
}
const vDb = voiceE.map(db);
const spoken = vDb.filter((d) => d > -40).sort((a, b) => a - b);
const vMed = spoken[Math.floor(spoken.length / 2)];
const fxMax = {};
const loudest = (name) => (fxMax[name] ??= Math.max(...win(`assets/sfx/${name}.mp3`).map(db)));
const cues = JSON.parse(fs.readFileSync("cues.json", "utf8")).map((q) => {
  const start = q.raw ? q.visual : Math.max(0, q.visual + F - peak(q.name));
  const d = dur(`assets/sfx/${q.name}.mp3`);
  const near = vDb.slice(Math.max(0, Math.floor((start - 0.3) * 10)), Math.ceil((start + Math.min(d, 1.5) + 0.3) * 10)).filter((x) => x > -40).sort((a, b) => a - b);
  // Beds run under whole lines: hold them far below the median voice. Short cues: under the voice around them.
  const ref = q.raw ? vMed - BED_DUCK : near.length ? near[Math.floor(near.length / 2)] - DUCK : vMed - GAP_DUCK;
  const cap = Math.pow(10, (ref - loudest(q.name)) / 20);
  return { ...q, start, vol: +Math.min(q.vol, cap).toFixed(3), asked: q.vol };
});
fs.writeFileSync(".mix-report.txt", [`voice median ${vMed.toFixed(1)} dB`, ...cues.map((q) => `${q.start.toFixed(2)} ${q.name} ${q.asked} -> ${q.vol}  (${q.label})`)].join("\n") + "\n");

let audio = `      <!-- Voiceover: ${S.voice.name.replaceAll("--", "-")}; starts from scripts/timing.mjs -->\n`;
// Music bed (music.json, written by build-scene.mjs): rendered once with its drop-outs and an end fade, then placed under everything.
if (fs.existsSync("music.json")) {
  const M = JSON.parse(fs.readFileSync("music.json", "utf8"));
  const env = M.dips.map(([a, b, lev]) => `(1-${(1 - lev).toFixed(3)}*clip((t-${a})/0.3,0,1)*clip((${b}+0.15-t)/0.25,0,1))`).join("*") || "1";
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", M.src, "-af", `volume='${env}':eval=frame,afade=t=out:st=${(M.end - 0.6).toFixed(2)}:d=0.6`, "-t", String(M.end), "-ar", "48000", "-ac", "2", "assets/music/bed-mix.wav"]);
  audio += `      <!-- Music bed (assets/music) -->\n      <audio id="music" class="clip" src="assets/music/bed-mix.wav" data-start="0" data-duration="${M.end}" data-track-index="9" data-volume="${M.vol}"></audio>\n`;
}
for (const l of src.lines) {
  const f = `assets/voice/${l.id}.wav`;
  audio += `      <audio id="vo-${l.id}" class="clip" src="${f}" data-start="${l.at}" data-duration="${dur(f)}" data-track-index="10" data-volume="1"></audio>\n`;
}
audio += "      <!-- Sound cues: assets/sfx (credits in assets/sfx/CREDITS.md) -->\n";
const laneEnd = [0, 0, 0, 0, 0, 0];
cues.sort((a, b) => a.start - b.start).forEach((q, i) => {
  const f = `assets/sfx/${q.name}.mp3`;
  const d = +Math.min(dur(f), END - q.start).toFixed(3);
  let lane = laneEnd.findIndex((e) => e <= q.start);
  if (lane < 0) lane = 0;
  laneEnd[lane] = q.start + d;
  audio += `      <audio id="sfx-${String(i + 1).padStart(2, "0")}" class="clip" src="${f}" data-start="${q.start.toFixed(3)}" data-duration="${d}" data-track-index="${11 + lane}" data-volume="${q.vol}"></audio><!-- ${q.label} -->\n`;
});

// Paper grain: a fine warm noise over the scenes.
const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='512' height='512'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8 0.7' numOctaves='3' seed='1816' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.85 0 0 0 0 0.78 0 0 0 0 0.7 0 0 0 0.12 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const html = `<!doctype html>
<html
  lang="en"
  data-composition-variables='[
    {"id":"brand","type":"string","label":"Brand footer","default":${esc(JSON.stringify(BRAND))}},
    {"id":"marker","type":"color","label":"Accent","default":"${P.RED}"}
  ]'
>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      html,
      body {
        margin: 0;
        width: 1080px;
        height: 1920px;
        overflow: hidden;
        background: ${PAPER};
      }
      #root {
        position: relative;
        width: 1080px;
        height: 1920px;
        overflow: hidden;
        background: ${PAPER};
        font-family: Inter, sans-serif;
      }
      #grain {
        position: absolute;
        inset: 0;
        z-index: 15;
        pointer-events: none;
        opacity: 0.22;
        mix-blend-mode: multiply;
        background-image: ${noise};
        background-size: 512px 512px;
      }
      #vig {
        position: absolute;
        inset: 0;
        z-index: 34;
        pointer-events: none;
        background: radial-gradient(1300px 1600px at 50% 42%, rgba(0, 0, 0, 0) 58%, rgba(90, 64, 34, 0.2) 100%);
      }
      /* Captions and footer sit on a light paper wash; the picture still shows to the bottom edge (full-screen Reels, no strip). */
      #low {
        position: absolute;
        left: 0;
        top: 1180px;
        width: 1080px;
        height: 740px;
        z-index: 25;
        pointer-events: none;
        background: linear-gradient(to bottom, rgba(${PRGB}, 0) 0%, rgba(${PRGB}, 0.66) 20%, rgba(${PRGB}, 0.7) 52%, rgba(${PRGB}, 0.18) 100%);
      }
      #lowD {
        position: absolute;
        left: 0;
        top: 1120px;
        width: 1080px;
        height: 800px;
        z-index: 25;
        pointer-events: none;
        opacity: 0;
        background: linear-gradient(to bottom, rgba(8, 5, 9, 0) 0%, rgba(8, 5, 9, 0.62) 24%, rgba(8, 5, 9, 0.68) 55%, rgba(8, 5, 9, 0.3) 100%);
      }
      #foot {
        position: absolute;
        left: 60px;
        top: 1506px;
        width: 960px;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 14px;
        z-index: 40;
        font-size: 28px;
        font-weight: 800;
        letter-spacing: 0.14em;
        color: ${P.INK};
      }
      #foot::before,
      #foot::after {
        content: "";
        width: 90px;
        height: 2px;
        background: linear-gradient(to right, rgba(${rgb(P.AMD)}, 0), rgba(${rgb(P.AMD)}, 1));
      }
      #foot::after {
        background: linear-gradient(to left, rgba(${rgb(P.AMD)}, 0), rgba(${rgb(P.AMD)}, 1));
        order: 3;
      }
      #foot i {
        width: 13px;
        height: 13px;
        background: var(--marker, ${P.RED});
        transform: rotate(45deg);
      }
${nightCss}    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${END}" data-fps="30" data-width="1080" data-height="1920">
      <div id="${SLUG}-host" data-composition-id="${SLUG}" data-composition-src="compositions/${SLUG}.html" data-start="0" data-duration="${END}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index: 10"></div>
      <div id="grain" data-layout-ignore></div>
      <div id="low" data-layout-ignore></div>
      <div id="lowD" data-layout-ignore></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${END}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index: 30"></div>
      <div id="foot"><i></i><span data-var-text="brand">${esc(BRAND)}</span></div>
      <div id="vig" data-layout-ignore></div>

${audio}    </div>
    <script>
      window.__timelines = window.__timelines || {};
      var tl = gsap.timeline({ paused: true });
${nightJs}      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
fs.writeFileSync("index.html", html);
console.log(`index.html: ${src.lines.length} voice clips, ${cues.length} sound cues, ${END}s`);
