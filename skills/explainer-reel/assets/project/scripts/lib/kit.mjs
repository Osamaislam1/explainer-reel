// The shared kit: house CSS, HTML pieces, timeline helpers, the map projection and the sound-cue list.
// A scene builder imports what it needs and adds only its own scene-specific drawing.
import fs from "node:fs";
import { createRequire } from "node:module";
import { P } from "../../project.config.mjs";

export const FW = 1080, FH = 1920;
export const r2 = (x) => +(+x).toFixed(2);
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");

// Seeded random: every build gives the same picture (no Math.random in a composition).
export function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ── Reels safe zones (1080 × 1920) ──
// Every shot fills the whole frame to all four edges (no bars, letterboxing or borders); key content sits in y 250–1180. Top 250 px: nothing important (Instagram UI). Captions: y 1318–1474.
// Footer: y 1506. Bottom 350 px: nothing (Instagram UI). Right 120 px below y 1100: buttons.
export const SAFE = { top: 250, capTop: 1318, foot: 1506, left: 60, right: 1020, mid: 880 };

// ── House CSS: fonts, ground, titles, labels, plaques, stamps, photo mats, full-frame photos, credits ──
export const baseCss = () => `
    @font-face { font-family: "Playfair Display"; src: url("assets/fonts/PlayfairDisplay.ttf") format("truetype"); font-weight: 400 900; }
    @font-face { font-family: "Playfair Display"; src: url("assets/fonts/PlayfairDisplay-Italic.ttf") format("truetype"); font-weight: 400 900; font-style: italic; }
    @font-face { font-family: "Courier Prime"; src: url("assets/fonts/CourierPrime-Bold.ttf") format("truetype"); font-weight: 700; }
    #root { position: absolute; inset: 0; font-family: Inter, sans-serif; color: ${P.INK}; overflow: hidden;
      background: radial-gradient(1300px 1200px at 50% 35%, ${P.PAPER_HI} 0%, ${P.PAPER} 55%, ${P.PAPER_LO} 100%); }
    /* Headline on the picture: a soft paper glow, never a box. */
    .big { position: absolute; left: 0; width: 1080px; text-align: center; font-family: "Playfair Display", serif; font-weight: 900;
      font-size: 84px; line-height: 1.02; letter-spacing: -0.01em; color: ${P.INK};
      text-shadow: 0 0 30px rgba(${rgb(P.PAPER_HI)}, 0.95), 0 0 10px rgba(${rgb(P.PAPER_HI)}, 0.9); z-index: 9; }
    .big em { font-style: italic; color: ${P.MAIND}; }
    /* Headline over a dark photo: cream on a soft dark glow. */
    .big.lt { color: #fff8ea; text-shadow: 0 0 34px rgba(8, 5, 9, 0.9), 0 0 12px rgba(8, 5, 9, 0.85); }
    .big.lt em { font-style: normal; color: ${P.AMBER}; }
    .big em.rd { color: ${P.RED}; }
    /* Scene label: kicker + headline on a feathered scrim. */
    .lb { position: absolute; left: 40px; top: 300px; width: 1000px; padding: 16px 20px 18px; text-align: center; opacity: 0; z-index: 9;
      background: radial-gradient(ellipse at 50% 55%, rgba(${rgb(P.PAPER_HI)}, 0.98) 0%, rgba(${rgb(P.PAPER_HI)}, 0.93) 56%, rgba(${rgb(P.PAPER_HI)}, 0) 78%); }
    .lk { font-family: "Courier Prime", monospace; font-weight: 700; font-size: 28px; letter-spacing: 0.14em; color: ${P.AMD}; }
    .lh { margin-top: 2px; overflow: hidden; padding: 0 10px 8px; font-family: "Playfair Display", serif; font-weight: 900; font-size: 76px;
      line-height: 1.05; color: ${P.INK}; white-space: nowrap; }
    .lh .li { display: block; }
    .lh em { font-style: italic; color: ${P.MAIND}; }
    .lh em.rd { color: ${P.RED}; }
    /* Full-frame photo: no border; its top melts into the paper under the headline. */
    .fb { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: hidden; opacity: 0; z-index: 2; }
    .fb img { position: absolute; display: block; object-fit: cover; }
    .fadeT { position: absolute; left: 0; width: 1080px; height: 240px;
      background: linear-gradient(to bottom, ${P.PAPER} 0%, rgba(${rgb(P.PAPER)}, 0.85) 35%, rgba(${rgb(P.PAPER)}, 0) 100%); }
    .fadeT::before { content: ""; position: absolute; left: 0; bottom: 100%; width: 1080px; height: 1920px; background: ${P.PAPER}; }
    /* Photo print on a mat (for small or low-resolution originals). */
    .pw { position: absolute; z-index: 4; }
    .cf { position: relative; padding: 10px; background: ${P.CARD}; opacity: 0;
      box-shadow: 0 0 0 1px rgba(60, 40, 20, 0.18), 0 26px 44px -20px rgba(60, 40, 20, 0.55); }
    .win { position: relative; overflow: hidden; background: #ddd3c0; }
    .win img { display: block; object-fit: cover; }
    .ftag { position: absolute; left: 50%; bottom: -22px; transform: translateX(-50%); padding: 6px 16px 3px; border-radius: 3px;
      font-family: "Courier Prime", monospace; font-weight: 700; font-size: 28px; color: ${P.CARD}; background: ${P.INK}; white-space: nowrap; }
    /* Plaques: p-go amber (numbers), p-wh white, p-mn main colour, default ink. */
    .pl { position: absolute; padding: 8px 16px 5px; border-radius: 4px; font-family: "Courier Prime", monospace; font-weight: 700; font-size: 28px;
      letter-spacing: 0.03em; color: ${P.CARD}; background: ${P.INK}; box-shadow: 0 12px 22px -12px rgba(60, 40, 20, 0.6); white-space: nowrap; opacity: 0; z-index: 8; }
    .pl.p-go { color: ${P.INK}; background: ${P.AMBER}; box-shadow: 0 0 0 2px ${P.INK}, 0 12px 22px -12px rgba(60, 40, 20, 0.6); }
    .pl.p-wh { color: ${P.INK}; background: ${P.CARD}; box-shadow: 0 0 0 2px ${P.INK}, 0 12px 22px -12px rgba(60, 40, 20, 0.6); }
    .pl.p-mn { color: #ffffff; background: ${P.MAIND}; }
    .pl.p-rd { color: #ffffff; background: ${P.RED}; }
    .pl.big2 { font-size: 38px; padding: 10px 22px 6px; }
    /* Image credit: small, above the caption band. Text floor is 24 px here, 28 px everywhere else. */
    .src { position: absolute; left: 60px; top: 1268px; padding: 2px 8px; font-family: "Courier Prime", monospace; font-weight: 700; font-size: 24px;
      color: rgba(${rgb(P.INK)}, 0.74); background: rgba(${rgb(P.PAPER_HI)}, 0.8); white-space: nowrap; opacity: 0; z-index: 8; }
    .stamp { position: absolute; padding: 8px 24px 2px; border-radius: 8px; font-family: "Playfair Display", serif; font-weight: 900; font-size: 72px;
      line-height: 1; letter-spacing: 0.04em; color: ${P.RED}; background: rgba(${rgb(P.CARD)}, 0.94); border: 6px solid currentColor;
      box-shadow: inset 0 0 0 3px rgba(${rgb(P.CARD)}, 0.94), inset 0 0 0 6px currentColor, 0 14px 26px -14px rgba(60, 40, 20, 0.6);
      white-space: nowrap; opacity: 0; z-index: 9; }
    .stamp.s-mn { color: ${P.MAIND}; }
    .stamp.s-xl { font-size: 150px; padding: 10px 40px 0; }
    /* Map: a full-frame SVG inside #cam; move the camera, never the labels' font size. */
    #map { position: absolute; left: 0; top: 0; width: ${FW}px; height: ${FH}px; overflow: hidden; opacity: 0; z-index: 3; }
    #cam { position: absolute; left: 0; top: 0; width: ${FW}px; height: ${FH}px; transform-origin: 0 0; }
    .mt { position: absolute; transform: translate(-50%, -50%); padding: 6px 14px 3px; border-radius: 4px; font-family: "Courier Prime", monospace;
      font-weight: 700; font-size: 30px; letter-spacing: 0.06em; color: ${P.INK}; background: rgba(${rgb(P.CARD)}, 0.95); box-shadow: 0 0 0 2px ${P.INK};
      white-space: nowrap; opacity: 0; z-index: 6; }
    .mt.m-ld { color: #5b4c38; background: transparent; box-shadow: none; letter-spacing: 0.24em; }
    .mt.m-sea { color: ${P.MAIND}; background: transparent; box-shadow: none; font-style: italic; letter-spacing: 0.2em; }
    .mt.m-mn { color: #ffffff; background: ${P.MAIND}; }
    .mt.m-rd { color: #ffffff; background: ${P.RED}; }
    .mt.m-big { font-family: "Playfair Display", serif; font-weight: 900; font-size: 50px; letter-spacing: 0.02em; padding: 8px 18px 4px; }
    #share { position: absolute; left: 0; top: 1190px; width: 1080px; text-align: center; opacity: 0; z-index: 9; }
`;

// ── HTML pieces ──
export const label = (n, kick, html) => `    <div id="lb${n}" class="lb"><div class="lk">${kick}</div><div class="lh"><span class="li">${html}</span></div></div>`;
// Full-frame image: box = [left, top, width, height] of the <img>; fadeTop = y where the paper fade starts, null for none.
export const full = (id, im, box, fadeTop = 96, origin = "50% 50%") =>
  `    <div id="${id}" class="fb"><img id="${id}-i" src="assets/img/${im.src}" alt="${im.alt}" style="left: ${box[0]}px; top: ${box[1]}px; width: ${box[2]}px; height: ${box[3]}px; transform-origin: ${origin}" />${fadeTop == null ? "" : `<div class="fadeT" style="top: ${fadeTop}px"></div>`}</div>`;
export const mat = (id, im, x, y, w, h, o = {}) =>
  `    <div class="pw" style="left: ${x}px; top: ${y}px${o.rot ? `; transform: rotate(${o.rot}deg)` : ""}${o.z ? `; z-index: ${o.z}` : ""}"><div id="${id}" class="cf"><div class="win" style="width: ${w}px; height: ${h}px"><img id="${id}-i" src="assets/img/${im.src}" alt="${im.alt}" style="width: ${w}px; height: ${h}px; object-position: ${im.pos || "50% 50%"}" /></div>${o.tag ? `<div class="ftag">${o.tag}</div>` : ""}</div></div>`;
export const credit = (n, txt) => `    <div id="s${n}" class="src" data-layout-ignore>${txt}</div>`;
export const plaque = (id, cls, x, y, html, z) => `    <div id="${id}" class="pl ${cls}" style="left: ${x}px; top: ${y}px${z ? `; z-index: ${z}` : ""}">${html}</div>`;

// ── Timeline helpers, pasted into the composition's <script> (they close over `tl`) ──
// Rules they follow: fromTo + immediateRender:false; transforms and opacity only; exits faster than entrances.
export const TL_HELPERS = `
      var E = {
        softLand: function (t) { return (1 - Math.exp(-3.4 * t)) / (1 - Math.exp(-3.4)); },
        snap: function (t) { return (1 - Math.exp(-7 * t)) / (1 - Math.exp(-7)); },
        accelExit: function (t) { return Math.pow(t, 2.6); },
        inOut: function (t) { return 0.5 - 0.5 * Math.cos(Math.PI * t); },
        expoOut: function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
      };
      var tl = gsap.timeline({ paused: true });
      function labelIn(sel, at) {
        tl.fromTo(sel, { opacity: 0, y: -22 }, { opacity: 1, y: 0, duration: 0.4, ease: E.expoOut, immediateRender: false }, at);
        tl.fromTo(sel + " .li", { yPercent: 105 }, { yPercent: 0, duration: 0.5, ease: E.expoOut, immediateRender: false }, at + 0.06);
      }
      function rise(sel, at, d) {
        tl.fromTo(sel, { y: 24, filter: "blur(8px)" }, { y: 0, filter: "blur(0px)", duration: d || 0.45, ease: E.softLand, immediateRender: false }, at);
        tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none", immediateRender: false }, at);
      }
      function fadeIn(sel, at, d) { tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: d || 0.35, ease: "none", immediateRender: false }, at); }
      function fade(sel, at, d) { tl.to(sel, { opacity: 0, duration: d || 0.2, ease: "none" }, at); }
      function pop(sel, at) {
        tl.fromTo(sel, { scale: 0.6 }, { scale: 1, duration: 0.3, ease: E.snap, immediateRender: false }, at);
        tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: 0.08, ease: "none", immediateRender: false }, at);
      }
      function plaque(sel, at) {
        tl.fromTo(sel, { scaleX: 0.2, y: 10, transformOrigin: "0% 50%" }, { scaleX: 1, y: 0, duration: 0.36, ease: E.expoOut, immediateRender: false }, at);
        tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: 0.07, ease: "none", immediateRender: false }, at);
      }
      function out(sel, at) {
        tl.to(sel, { y: -16, opacity: 0, filter: "blur(6px)", duration: 0.2, ease: E.accelExit }, at);
        tl.set(sel, { filter: "blur(0px)" }, at + 0.21);
      }
      function land(sel, at) {
        tl.fromTo(sel, { y: 110, scale: 0.94 }, { y: 0, scale: 1, duration: 0.6, ease: E.expoOut, immediateRender: false }, at);
        tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none", immediateRender: false }, at);
      }
      function stamp(sel, at, rot) {
        tl.fromTo(sel, { scale: 2, rotation: (rot || -7) - 10, filter: "blur(6px)" }, { scale: 1, rotation: rot || -7, filter: "blur(0px)", duration: 0.26, ease: E.snap, immediateRender: false }, at);
        tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration: 0.06, ease: "none", immediateRender: false }, at);
      }
      // Slow push on a photo for the whole scene, so no frame is ever still.
      function push(sel, at, d, from, to) { tl.fromTo(sel, { scale: from || 1.08 }, { scale: to || 1, duration: d, ease: "none", immediateRender: false }, at); }
      function pan(sel, at, d, x0, x1, s0, s1) { tl.fromTo(sel, { x: x0, scale: s0 || 1 }, { x: x1, scale: s1 || 1, duration: d, ease: "sine.inOut", immediateRender: false }, at); }
      // Hard on and off, for image credits.
      function on(sel, a, b) { tl.set(sel, { opacity: 1 }, a); tl.set(sel, { opacity: 0 }, b); }
      // Push transition: shot o leaves and shot i arrives together ("up" or "left"), 0.45 s. Both fill the frame, so no gap shows.
      function pushT(o, i, at, dir) {
        var d = 0.45, k = dir === "left" ? "xPercent" : "yPercent", A = {}, B = {}, C = {}, D = {}, Z = { opacity: 0 };
        A[k] = 0; B[k] = -100; C[k] = 100; D[k] = 0; Z[k] = 0;
        tl.set(i, { opacity: 1 }, at);
        tl.fromTo(o, A, Object.assign({ duration: d, ease: "power3.inOut", immediateRender: false }, B), at);
        tl.fromTo(i, C, Object.assign({ duration: d, ease: "power3.inOut", immediateRender: false }, D), at);
        tl.set(o, Z, at + d);
      }
      function camTo(v, at, d) { tl.to("#cam", { scale: v.scale, x: v.x, y: v.y, duration: d, ease: E.inOut }, at); }
      function draw(sel, at, d) { tl.to(sel, { strokeDashoffset: 0, duration: d || 0.8, ease: E.inOut }, at); }
`;

// ── Map: equirectangular over the full frame, centred on [lon, lat] at `k` px per degree of longitude ──
// Natural Earth 1:10m countries (public domain). hi = ISO numeric ids drawn as the highlighted country.
// thinTol = smallest step kept between border points, in degrees: 0.04 for continent views, 0.003 for close views.
export function makeMap({ center, k, box, hi = [], anchor = [540, 880], thinTol = 0.04 }) {
  const require = createRequire(import.meta.url);
  const topojson = require("../data/topojson-client.min.cjs");
  const ky = k / Math.cos((center[1] * Math.PI) / 180);
  const X = (lon) => FW / 2 + (lon - center[0]) * k;
  const Y = (lat) => FH / 2 - (lat - center[1]) * ky;
  const E = [
    [(p) => p[0] >= box[0], (a, c) => [box[0], a[1] + ((c[1] - a[1]) * (box[0] - a[0])) / (c[0] - a[0])]],
    [(p) => p[0] <= box[2], (a, c) => [box[2], a[1] + ((c[1] - a[1]) * (box[2] - a[0])) / (c[0] - a[0])]],
    [(p) => p[1] >= box[1], (a, c) => [a[0] + ((c[0] - a[0]) * (box[1] - a[1])) / (c[1] - a[1]), box[1]]],
    [(p) => p[1] <= box[3], (a, c) => [a[0] + ((c[0] - a[0]) * (box[3] - a[1])) / (c[1] - a[1]), box[3]]],
  ];
  const clip = (ring) => {
    let pts = ring;
    for (const [ok, cut] of E) {
      const o = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], c = pts[(i + 1) % pts.length], A = ok(a), C = ok(c);
        if (A && C) o.push(c);
        else if (A) o.push(cut(a, c));
        else if (C) o.push(cut(a, c), c);
      }
      pts = o;
      if (!pts.length) break;
    }
    return pts;
  };
  const thin = (r, tol) => r.reduce((o, p) => (o.length && Math.hypot(p[0] - o[o.length - 1][0], p[1] - o[o.length - 1][1]) < tol ? o : (o.push(p), o)), []);
  const ring = (r) => (r.length < 3 ? "" : "M" + r.map(([lo, la]) => `${X(lo).toFixed(1)} ${Y(la).toFixed(1)}`).join("L") + "Z");
  const topo = JSON.parse(fs.readFileSync("scripts/data/countries-10m.json", "utf8"));
  let land = "", high = "";
  for (const f of topojson.feature(topo, topo.objects.countries).features) {
    const id = String(f.id).padStart(3, "0");
    const polys = f.geometry ? (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) : [];
    for (const p of polys) {
      // A ring that crosses the date line is unwrapped to 0–360° (never skipped: that removes Russia).
      const wrap = Math.max(...p[0].map((q) => q[0])) - Math.min(...p[0].map((q) => q[0])) > 180;
      const outer = wrap ? p[0].map(([lo, la]) => [lo < 0 ? lo + 360 : lo, la]) : p[0];
      const lons = outer.map((q) => q[0]), lats = outer.map((q) => q[1]);
      if (Math.max(...lons) < box[0] || Math.min(...lons) > box[2] || Math.max(...lats) < box[1] || Math.min(...lats) > box[3]) continue;
      const d = ring(thin(clip(outer), thinTol));
      if (!d) continue;
      if (hi.includes(id)) high += d;
      else land += d;
    }
  }
  // Camera view {s, c}: scale s with map point c placed at `anchor` (the middle of the picture band).
  const cam = (v) => ({ scale: v.s, x: r2(anchor[0] - v.s * X(v.c[0])), y: r2(anchor[1] - v.s * Y(v.c[1])) });
  const scr = (v, p) => { const c = cam(v); return [r2(c.x + c.scale * X(p[0])), r2(c.y + c.scale * Y(p[1]))]; };
  const tag = (id, v, p, html, cls = "", dx = 0, dy = 0) => { const [x, y] = scr(v, p); return `    <div id="${id}" class="mt ${cls}" style="left: ${r2(x + dx)}px; top: ${r2(y + dy)}px">${html}</div>`; };
  return { X, Y, ring, thin, land, high, cam, scr, tag, NS: 'vector-effect="non-scaling-stroke" stroke-linejoin="round"' };
}

// ── Sound cues ──
// q(visual time, file in assets/sfx without .mp3, asked volume, label, raw). build-index.mjs places each cue so its
// peak lands one frame after the picture and caps its volume 9 dB under the voice. raw = starts at the time given.
export function cueList() {
  const Q = [];
  const q = (t, name, vol, lab, raw) => Q.push({ visual: r2(Math.max(0, t)), name, vol, label: lab, ...(raw ? { raw: true } : {}) });
  return { Q, q, save: () => fs.writeFileSync("cues.json", JSON.stringify(Q, null, 1)) };
}
