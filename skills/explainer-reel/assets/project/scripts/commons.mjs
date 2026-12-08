// Finds and downloads Wikimedia Commons images. Requests are spaced out, because Commons limits bursts.
//   node scripts/commons.mjs search "search words" ["more words"...]     lists size, title, author, licence and description
//   node scripts/commons.mjs get <name>="File title.jpg" [...]           saves design/src/<name>.jpg (3840 px wide at most)
import fs from "node:fs";
import { S } from "./settings.mjs";
const [cmd, ...args] = process.argv.slice(2);
const UA = { "User-Agent": S.userAgent }, API = "https://commons.wikimedia.org/w/api.php?action=query&format=json&";
const strip = (x) => (x || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (q) => { const r = await fetch(API + q, { headers: UA }); if (!r.ok) throw new Error(`Commons answered ${r.status}`); return r.json(); };
const row = (i, title) => { const m = i.extmetadata || {}; return `${i.width}x${i.height} | ${title} | ${strip(m.Artist?.value).slice(0, 60)} | ${m.LicenseShortName?.value} | ${strip(m.ImageDescription?.value).slice(0, 160)}`; };
if (cmd === "search") {
  for (const [n, q] of args.entries()) {
    if (n) await wait(6000);
    console.log("\n## " + q);
    const j = await api("generator=search&gsrnamespace=6&gsrlimit=14&prop=imageinfo&iiprop=size|extmetadata&gsrsearch=" + encodeURIComponent(q + " filetype:bitmap"));
    for (const p of Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index)) console.log(row(p.imageinfo[0], p.title.slice(5)));
  }
} else if (cmd === "get") {
  fs.mkdirSync("design/src", { recursive: true });
  let failed = 0;
  for (const a of args) {
    const at = a.indexOf("="), name = a.slice(0, at), title = a.slice(at + 1).replace(/^File:/, "");
    if (at < 1 || !/^[\w-]+$/.test(name)) { console.log("SKIPPED (want name=\"File title.jpg\")", a); failed++; continue; }
    const p = Object.values((await api("prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=3840&titles=" + encodeURIComponent("File:" + title))).query.pages)[0];
    if (!p.imageinfo) { console.log("MISSING", title); failed++; continue; }
    const i = p.imageinfo[0], out = `design/src/${name}.jpg`;
    console.log(`${name}: ${row(i, title)} | ${i.descriptionurl}`);
    if (!/\.jpe?g$/i.test(title)) console.log("  note: not a JPEG; check the saved file opens");
    if (fs.existsSync(out)) continue;
    await wait(4000);
    const r = await fetch(i.width > 3840 || /\.tiff?$/i.test(title) ? i.thumburl : i.url, { headers: UA });
    if (!r.ok) { console.log("  FAIL", r.status); failed++; continue; }
    fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  }
  process.exitCode = failed ? 1 : 0;
} else { console.error('usage: node scripts/commons.mjs search "words" | get name="File title.jpg"'); process.exitCode = 1; }
