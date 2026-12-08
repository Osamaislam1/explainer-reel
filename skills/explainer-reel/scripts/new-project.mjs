// Scaffolds a new Reel. Run it from the folder that holds your videos:
//   node <skill folder>/scripts/new-project.mjs <slug> "<Title>"
// Creates ./<slug>. An existing folder is used only if it holds nothing but SCRIPT.md, which is kept.
// Brand, voice and extra sounds come from reel-settings.json in this folder or a parent folder.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [slug, title = slug] = process.argv.slice(2);
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error('usage: node new-project.mjs <slug-in-kebab-case> "<Title>"');
  process.exit(1);
}
const assets = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets");
const dest = path.resolve(slug);
if (fs.existsSync(dest) && fs.readdirSync(dest).some((f) => f !== "SCRIPT.md")) {
  console.error(`${dest} already exists and is not empty. Nothing was changed.`);
  process.exit(1);
}
const { S, SETTINGS_FILE } = await import("../assets/project/scripts/settings.mjs");
const script = path.join(dest, "SCRIPT.md");
const kept = fs.existsSync(script) ? fs.readFileSync(script) : null;
fs.cpSync(path.join(assets, "project"), dest, { recursive: true });
fs.renameSync(path.join(dest, "gitignore.txt"), path.join(dest, ".gitignore"));
for (const d of ["assets/img", "assets/music", "compositions", "renders", "design/src"]) fs.mkdirSync(path.join(dest, d), { recursive: true });
if (kept) fs.writeFileSync(script, kept);

const date = new Date().toISOString().slice(0, 10);
const inCode = (s) => JSON.stringify(s).slice(1, -1); // a quote in the title must not break the .mjs and .json files
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!/^(fonts|sfx|data|node_modules)$/.test(f.name)) walk(p); continue; }
    if (!/\.(mjs|json|md)$/.test(f.name) || (kept && p === script)) continue;
    const v = /\.md$/.test(f.name) ? (s) => s : inCode, s = fs.readFileSync(p, "utf8");
    const o = s.replaceAll("__SLUG__", () => slug).replaceAll("__TITLE__", () => v(title)).replaceAll("__DATE__", date).replaceAll("__BRAND__", () => v(S.brand)).replaceAll("__VOICE__", () => v(S.voice.name));
    if (o !== s) fs.writeFileSync(p, o);
  }
})(dest);

// Your own sound library: licensed for your videos, but not shipped with the skill. Same-named files replace the template's.
if (S.extraSfxDir) {
  const from = path.resolve(path.dirname(SETTINGS_FILE), S.extraSfxDir), to = path.join(dest, "assets/sfx");
  for (const f of fs.readdirSync(from)) if (/\.mp3$/i.test(f)) fs.copyFileSync(path.join(from, f), path.join(to, f));
  if (fs.existsSync(path.join(from, "CREDITS.md"))) fs.copyFileSync(path.join(from, "CREDITS.md"), path.join(to, "CREDITS-extra.md"));
}
console.log(`created ${dest}\nsettings: ${SETTINGS_FILE || "none found, using defaults (copy assets/reel-settings.example.json to reel-settings.json)"}`);
