// Machine and channel settings, kept OUTSIDE the project so nothing private is copied into it.
// Looks for reel-settings.json in the current folder, then in each parent folder. Every field is optional.
// Importing this file also puts ffmpegDir on PATH for the current process.
// `node scripts/settings.mjs --sh` prints shell exports (used by scripts/env.sh).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULTS = {
  brand: "YOUR CHANNEL",
  userAgent: "ExplainerReelResearch/1.0 (educational video)",
  ffmpegDir: "",
  hyperframesPython: "",
  whisperPython: "",
  edgePython: "", // Python with edge-tts; whisperPython is used when this is empty
  voice: {
    provider: "kokoro", // "elevenlabs" (paid), "kokoro" (free, offline) or "edge" (free, online)
    name: "Kokoro am_liam",
    kokoroVoice: "am_liam",
    kokoroSpeed: 1.12,
    edgeVoice: "en-US-AndrewNeural",
    edgeRate: "+5%",
    elevenLabsVoiceId: "",
    model: "eleven_multilingual_v2",
    speed: 1.08,
    stability: 0.45,
    similarity: 0.8,
    style: 0.3,
  },
  elevenLabsKeyFile: "", // or set the ELEVENLABS_API_KEY environment variable
};

function find() {
  for (let d = process.cwd(); ; d = path.dirname(d)) {
    const f = path.join(d, "reel-settings.json");
    if (fs.existsSync(f)) return f;
    if (path.dirname(d) === d) return null;
  }
}
export const SETTINGS_FILE = find();
const own = SETTINGS_FILE ? JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8")) : {};
export const S = { ...DEFAULTS, ...own, voice: { ...DEFAULTS.voice, ...own.voice } };

if (S.ffmpegDir && !(process.env.PATH || "").includes(S.ffmpegDir)) process.env.PATH = `${process.env.PATH}${path.delimiter}${S.ffmpegDir}`;

// Read at run time only. Never print the key, log it or write it into a project.
export function elevenLabsKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  if (S.elevenLabsKeyFile) return fs.readFileSync(path.resolve(path.dirname(SETTINGS_FILE), S.elevenLabsKeyFile), "utf8").trim();
  throw new Error("No ElevenLabs key: set ELEVENLABS_API_KEY, or elevenLabsKeyFile in reel-settings.json");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes("--sh")) {
  const q = (s) => `'${String(s).replaceAll("'", `'\\''`)}'`;
  const posix = (p) => (process.platform === "win32" ? p.replaceAll("\\", "/").replace(/^([A-Za-z]):/, (_, d) => "/" + d.toLowerCase()) : p);
  const out = [];
  if (S.ffmpegDir) out.push(`export PATH="$PATH":${q(posix(S.ffmpegDir))}`);
  if (S.hyperframesPython) out.push(`export HYPERFRAMES_PYTHON=${q(S.hyperframesPython)}`);
  out.push(`WHISPER_PYTHON=${q(S.whisperPython || "python")}`, `VOICE_PROVIDER=${q(S.voice.provider)}`, `KOKORO_VOICE=${q(S.voice.kokoroVoice)}`, `KOKORO_SPEED=${q(S.voice.kokoroSpeed)}`, `EDGE_PYTHON=${q(S.edgePython || S.whisperPython || "python")}`, `EDGE_VOICE=${q(S.voice.edgeVoice)}`, `EDGE_RATE=${q(S.voice.edgeRate)}`);
  console.log(out.join("\n"));
}
