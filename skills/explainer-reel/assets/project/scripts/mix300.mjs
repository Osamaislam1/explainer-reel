// 300 ms check: an effect window is flagged when it is within 6 dB of the loudest voice window within ±300 ms (while speaking).
import { execFileSync } from "node:child_process";
import "./settings.mjs";
const rd = (f) => { const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", "48000", "-"], { maxBuffer: 1 << 30 }); const s = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4), r = []; for (let i = 0; i + 4800 <= s.length; i += 4800) { let e = 0; for (let j = i; j < i + 4800; j++) e += s[j] * s[j]; r.push(10 * Math.log10(e / 4800 + 1e-12)); } return r; };
const vo = rd(process.argv[2] + "/vo.wav"), fx = rd(process.argv[2] + "/fx.wav"), hits = [];
fx.forEach((f, i) => { const near = Math.max(...vo.slice(Math.max(0, i - 3), i + 4)); if (near > -45 && f > near - 6) hits.push(`${(i / 10).toFixed(1)}s fx ${f.toFixed(0)} vo ${near.toFixed(0)}`); });
console.log(hits.length ? hits.join(" | ") : "mix: every effect is at least 6 dB under the nearby voice");
