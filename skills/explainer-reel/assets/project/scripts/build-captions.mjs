// Builds compositions/captions.html from captions.source.json.
// Each line: { text, start, end } (global seconds). If a line has `words`
// ([{text,start,end}] from the voiceover transcript), those times are used;
// otherwise word times are spread across the line by character count.
// Usage: node scripts/build-captions.mjs
import fs from "node:fs";
import { P, CAPTION_HILITE } from "../project.config.mjs";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");

// Dark pictures (dark.json, written by build-scene.mjs): captions are cream there, ink elsewhere.
const DARK = fs.existsSync("dark.json") ? JSON.parse(fs.readFileSync("dark.json", "utf8")) : [];
const isDark = (x) => DARK.some(([a, b]) => x >= a && x < b);
const MAX_WORDS = 5;
const MAX_CHARS = 26;
const src = JSON.parse(fs.readFileSync("captions.source.json", "utf8"));

// On-screen tokens: "{display|spoken}" shows `display`.
function displayTokens(text) {
  return text
    .replace(/\{([^|}]*)\|[^}]*\}/g, "$1")
    .split(/\s+/)
    .filter(Boolean);
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Align on-screen tokens to the voice transcript (assets/voice/<id>.words.json,
// times local to the clip) by edit distance. A token takes its matched word's
// time; transcript words left unmatched extend the token before them; tokens
// with no word are interpolated between neighbours.
function wordsFor(line) {
  const raw = JSON.parse(fs.readFileSync(`assets/voice/${line.id}.words.json`, "utf8"));
  const T = (Array.isArray(raw) ? raw : raw.words).map((w) => ({
    n: norm(w.text),
    start: line.at + w.start,
    end: line.at + w.end,
  }));
  const D = displayTokens(line.text);
  const dn = D.map(norm);
  const n = D.length;
  const m = T.length;
  const cost = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) cost[i][0] = i;
  for (let j = 0; j <= m; j++) cost[0][j] = j;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      cost[i][j] = Math.min(
        cost[i - 1][j - 1] + (dn[i - 1] === T[j - 1].n ? 0 : 1),
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
      );
  const span = D.map(() => null);
  const extend = (i, w) => {
    if (i < 0) return;
    span[i] = span[i] ? { start: span[i].start, end: Math.max(span[i].end, w.end) } : { start: w.start, end: w.end };
  };
  let i = n;
  let j = m;
  const ops = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && cost[i][j] === cost[i - 1][j - 1] + (dn[i - 1] === T[j - 1].n ? 0 : 1)) {
      ops.push(["pair", i - 1, j - 1]);
      i--;
      j--;
    } else if (i > 0 && cost[i][j] === cost[i - 1][j] + 1) {
      ops.push(["tok", i - 1]);
      i--;
    } else {
      ops.push(["word", i - 1, j - 1]);
      j--;
    }
  }
  ops.reverse();
  for (const op of ops) {
    if (op[0] === "pair") extend(op[1], T[op[2]]);
    else if (op[0] === "word") extend(op[1], T[op[2]]);
  }
  // Interpolate tokens that got no word.
  for (let k = 0; k < n; k++) {
    if (span[k]) continue;
    const prev = k > 0 && span[k - 1] ? span[k - 1].end : line.at;
    let nx = k + 1;
    while (nx < n && !span[nx]) nx++;
    const next = nx < n ? span[nx].start : T.length ? T[T.length - 1].end : prev + 0.3;
    const step = (next - prev) / (nx - k + 1);
    for (let q = k; q < nx; q++) span[q] = { start: prev + step * (q - k), end: prev + step * (q - k + 1) };
  }
  return D.map((text, k) => ({ text, start: +span[k].start.toFixed(3), end: +span[k].end.toFixed(3) }));
}

const groups = [];
for (const line of src.lines) {
  const g0 = groups.length;
  // "$5" + "trillion." and "38" + "microseconds" break as one unit, so an amount never splits across groups.
  const units = [];
  for (const w of wordsFor(line)) {
    const prev = units[units.length - 1];
    if (prev && /^\$/.test(prev[prev.length - 1].text) && /^(million|billion|trillion)/.test(w.text)) prev.push(w);
    else if (prev && /\d$/.test(prev[prev.length - 1].text) && /^(km|m\b|kilometres|metres|centimetres|microseconds|billion|million)/.test(w.text)) prev.push(w);
    else units.push([w]);
  }
  // Phrases: split at sentence ends and at commas. A phrase that fits stays whole; a longer one is cut
  // into the fewest balanced groups, never ending a group on a weak word ("a", "the", "in"…).
  const phrases = [];
  let ph = [];
  for (const unit of units) {
    ph.push(unit);
    if (/[.?!:,]$/.test(unit[unit.length - 1].text)) (phrases.push(ph), (ph = []));
  }
  if (ph.length) phrases.push(ph);
  const WEAK = /^(a|an|the|of|in|on|by|to|and|or|at|his|her|its|their|was|is|that|this|with|for|from)$/i;
  const txt = (us) => us.map((u) => u.map((x) => x.text).join(" ")).join(" ");
  const nw = (us) => us.reduce((n, u) => n + u.length, 0);
  const fits = (us) => txt(us).length <= MAX_CHARS && nw(us) <= MAX_WORDS;
  // Merge short neighbouring phrases ("Right now," + "this island is French.") when they fit together.
  const merged = [];
  for (const p of phrases) {
    const last = merged[merged.length - 1];
    if (last && !/[.?!:]$/.test(last[last.length - 1].slice(-1)[0].text) && fits([...last, ...p]) && nw(last) <= 2) last.push(...p);
    else merged.push([...p]);
  }
  for (const p of merged) {
    if (fits(p)) { groups.push(p.flat()); continue; }
    let best = null;
    for (let n = 2; n <= p.length && !best; n++) {
      // Every way to cut p into n consecutive parts (p is short, so brute force is fine).
      const cut = (i, k) => {
        if (k === 1) return fits(p.slice(i)) ? [[p.slice(i)]] : [];
        const res = [];
        for (let j = i + 1; j <= p.length - k + 1; j++) {
          const a = p.slice(i, j);
          if (!fits(a)) break;
          for (const rest of cut(j, k - 1)) res.push([a, ...rest]);
        }
        return res;
      };
      for (const parts of cut(0, n)) {
        const lens = parts.map((x) => txt(x).length);
        const cost = Math.max(...lens) - Math.min(...lens) + parts.slice(0, -1).reduce((c, x) => c + (WEAK.test(x[x.length - 1].slice(-1)[0].text) ? 40 : 0), 0);
        if (!best || cost < best.cost) best = { cost, parts };
      }
    }
    for (const part of best ? best.parts : [p]) groups.push(part.flat());
  }
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
let html = "";
let js = "";
// Each word rises into focus on its own spoken time; amounts take the accent.
// The group leaves faster than it arrived, accelerating up.
groups.forEach((g, gi) => {
  const start = Math.max(0.1, g[0].start - 0.05);
  const next = groups[gi + 1];
  let end = g[g.length - 1].end + 0.3;
  if (next) end = Math.min(end, next[0].start - 0.04);
  const dur = +(end - start).toFixed(3);
  // Highlight classes come from CAPTION_HILITE in project.config.mjs: m = numbers, f = alarm words, e = subject words.
  const cls = g.map((w) => (CAPTION_HILITE.m.test(w.text) ? " m" : CAPTION_HILITE.f.test(w.text) ? " f" : CAPTION_HILITE.e.test(w.text) ? " e" : ""));
  const night = isDark(start + 0.05) ? " dk" : "";
  for (const x of DARK.flat()) if (x > start + 0.05 && x < end) js += `      tl.set("#cp-${gi}", { attr: { class: "cp${isDark(x + 0.001) ? " dk" : ""}" } }, ${x});\n`;
  html += `      <div id="cg-${gi}" class="cg clip" data-start="${start.toFixed(3)}" data-duration="${dur}">
        <div class="cp${night}" id="cp-${gi}">`;
  html += g.map((w, wi) => `<span class="cw${cls[wi]}" id="cw-${gi}-${wi}">${esc(w.text)}</span>`).join(" ");
  html += `</div>
      </div>
`;
  g.forEach((w, wi) => {
    const at = Math.max(start, w.start - 0.04).toFixed(3);
    js += `      rise("#cw-${gi}-${wi}", ${at});
`;
  });
  js += `      tl.to("#cp-${gi}", { y: -16, opacity: 0, duration: 0.14, ease: accelExit }, ${(end - 0.14).toFixed(3)});
`;
});

const out = `<template>
  <style>
    #root {
      position: absolute;
      inset: 0;
      font-family: Inter, sans-serif;
    }
    /* Reels safe band: in the lower scrim, above the brand footer and the bottom 350 px. */
    .cg {
      position: absolute;
      left: 60px;
      top: 1318px;
      width: 900px;
      height: 156px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: visible;
    }
    /* Ink on paper; numbers in dark amber, alarm words in red, subject words in the project's main colour. */
    .cp {
      font-family: Inter, sans-serif;
      font-size: 56px;
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -0.02em;
      color: ${P.INK};
      text-align: center;
      white-space: nowrap;
      text-shadow: 0 0 18px rgba(${rgb(P.PAPER_HI)}, 0.95), 0 0 6px rgba(${rgb(P.PAPER_HI)}, 0.95);
    }
    .cw {
      display: inline-block;
    }
    .cw.m {
      color: ${P.AMD};
    }
    .cw.f {
      color: ${P.RED};
    }
    .cw.e {
      color: ${P.MAIND};
    }
    .cp.dk {
      color: #fff8ea;
      text-shadow: 0 0 20px rgba(8, 5, 9, 0.95), 0 0 7px rgba(8, 5, 9, 0.95);
    }
    .cp.dk .m {
      color: #ffc94a;
    }
    .cp.dk .f {
      color: #ff8272;
    }
    .cp.dk .e {
      color: ${P.MAIN_LT};
    }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
${html}  </div>
  <script>
    (function () {
      var tl = gsap.timeline({ paused: true });
      var softLand = function (t) { return (1 - Math.exp(-3.4 * t)) / (1 - Math.exp(-3.4)); };
      var accelExit = function (t) { return Math.pow(t, 2.6); };
      function rise(sel, at) {
        tl.fromTo(sel, { y: 18, filter: "blur(6px)" }, { y: 0, filter: "blur(0px)", duration: 0.3, ease: softLand }, at);
        tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: "none" }, at);
      }
${js}      window.__timelines["captions"] = tl;
    })();
  </script>
</template>
`;
fs.writeFileSync("compositions/captions.html", out);
console.log(`wrote ${groups.length} caption groups`);
