// Builds compositions/<SLUG>.html, cues.json, dark.json and music.json.
// This starter already passes the check: a hook that is full at frame 0, one labelled scene per voice line, a question with
// choices, and a loop back to frame 0. Replace the middle scenes with real photos and drawings; keep the hook, CTA and loop pattern.
// Usage: bash scripts/build.sh
import fs from "node:fs";
import { LINES, END, W, syncCaptions } from "./timing.mjs";
import { SLUG, TITLE, P } from "../project.config.mjs";
import { baseCss, label, full, credit, plaque, TL_HELPERS, cueList, r2 } from "./lib/kit.mjs";

syncCaptions();
const L = Object.fromEntries(LINES.map((l) => [l.id, l]));
// g(id, word): global time of a spoken word. Tie every picture change to the word that names it, never to a guessed time.
const g = (id, word, k = 0) => r2(L[id].start + W(id, word, k));
const mid = LINES.filter((l) => l.id !== "hook" && l.id !== "cta");
const hasHook = fs.existsSync("assets/img/hook.jpg");
const HOOK_IS_DARK = false; // true when hook.jpg is a dark photo: title, captions and footer turn cream

// ── Key times ──
const t = { cta: L.cta.start, choices: r2(L.cta.at + L.cta.d * 0.6) }; // better: one g("cta", "<word>") per choice
const hookEnd = r2(L.hook.start + L.hook.dur), loop = r2(END - 2.4);
const lt = HOOK_IS_DARK ? " lt" : "";

const html = `<template>
  <style>${baseCss()}
    #big0 { top: 300px; }
    #big9 { top: 300px; opacity: 0; }
  </style>
  <div id="root" data-composition-id="${SLUG}" data-width="1080" data-height="1920">

    <!-- Hook: frame 0 is already full (picture + claim). Never fade in from an empty frame. -->
${hasHook ? full("hookF", { src: "hook.jpg", alt: TITLE.replaceAll(`"`, "&quot;") }, [0, 0, 1080, 1920], null) : ""}
    <div id="big0" class="big${lt}">${TITLE}</div>
${credit(1, "PHOTO: AUTHOR · LICENCE")}

    <!-- One scene per voice line -->
${mid.map((l, i) => label(i + 2, `SCENE ${i + 2}`, l.id.toUpperCase())).join("\n")}

    <!-- CTA: a question with choices to comment on, and a share line -->
    <div id="big9" class="big${lt}">Which would<br />you pick?</div>
${plaque("cA", "p-go big2", 200, 760, "THIS ONE")}
${plaque("cB", "p-mn big2", 640, 760, "THAT ONE")}
    <div id="share"><span class="pl p-wh" style="position: static; opacity: 1; display: inline-block">SEND TO SOMEONE WHO …</span></div>
  </div>
  <script>
    (function () {${TL_HELPERS}
      // ── Hook (0 – ${hookEnd}) ──
${hasHook ? `      tl.set("#hookF", { opacity: 1 }, 0);
      push("#hookF-i", 0, ${hookEnd}, 1, 1.1);
      on("#s1", 0, ${hookEnd});
      fade("#hookF", ${r2(hookEnd - 0.2)});` : ""}
      out("#big0", ${r2(hookEnd - 0.22)});

${mid.map((l, i) => `      // ── ${l.id} (${l.start} – ${r2(l.start + l.dur)}) ──
      labelIn("#lb${i + 2}", ${r2(l.start + 0.05)});
      out("#lb${i + 2}", ${r2(l.start + l.dur - 0.22)});`).join("\n\n")}

      // ── CTA (${t.cta} – ${END}): each choice pops on its own word ──
${hasHook ? `      fadeIn("#hookF", ${t.cta}, 0.2);
      push("#hookF-i", ${t.cta}, ${r2(END - t.cta)}, 1.1, 1);` : ""}
      rise("#big9", ${r2(t.cta + 0.1)}, 0.35);
      pop("#cA", ${t.choices});
      pop("#cB", ${r2(t.choices + 0.5)});
      rise("#share", ${r2(t.choices + 0.8)}, 0.35);
      out("#big9, #cA, #cB, #share", ${loop});

      // Loop: the last frame matches frame 0, so the Reel restarts without a jump.
      tl.fromTo("#big0", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.25, ease: E.softLand, immediateRender: false }, ${r2(loop + 0.2)});
${hasHook ? `      tl.set("#s1", { opacity: 1 }, ${r2(loop + 0.2)});` : ""}

      window.__timelines["${SLUG}"] = tl;
    })();
  </script>
</template>
`;
fs.mkdirSync("compositions", { recursive: true });
fs.writeFileSync(`compositions/${SLUG}.html`, html);

// Dark pictures: [from, to] in seconds. Captions and footer turn cream on a dark fade there. Without this, the light paper wash
// makes a grey band over night skies and dark rooms.
fs.writeFileSync("dark.json", JSON.stringify(hasHook && HOOK_IS_DARK ? [[0, hookEnd], [t.cta, END + 1]] : []) + "\n");

// Music: a quiet bed. dips = [from, to, level]: drop it just before a reveal, and for any sombre line.
if (fs.existsSync("assets/music/bed.mp3")) fs.writeFileSync("music.json", JSON.stringify({ src: "assets/music/bed.mp3", vol: 0.13, end: END, dips: [] }, null, 1) + "\n");
else fs.rmSync("music.json", { force: true });

// Sound cues: one per visible action. q(time, file in assets/sfx, volume, label, raw); raw = a long sound that starts at that time.
const { Q, q, save } = cueList();
q(0.02, "whoosh-cut-a", 0.2, "hook opens", true);
mid.forEach((l, i) => q(l.start, i % 2 ? "whoosh-cut-a" : "whoosh-cut-b", 0.14, "scene change"));
q(t.choices, "tile-pop-a", 0.22, "THIS ONE");
q(t.choices + 0.5, "tile-pop-b", 0.22, "THAT ONE");
q(t.choices + 0.8, "badge-tick-a", 0.18, "SHARE");
q(loop, "whoosh-cut-b", 0.12, "loop back");
save();
console.log(`${SLUG}.html: ${END}s, ${Q.length} cues, ${Math.round(html.length / 1024)} KB`);
