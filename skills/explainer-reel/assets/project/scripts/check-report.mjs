// Prints the errors and warnings of the check that check.sh just ran, one per line (info is left out).
import fs from "node:fs";
const D = ".hyperframes/artifacts/checks/", since = fs.statSync(".check-start").mtimeMs - 1000;
const d = (fs.existsSync(D) ? fs.readdirSync(D) : []).filter((f) => fs.statSync(D + f).mtimeMs >= since).sort((a, b) => fs.statSync(D + a).mtimeMs - fs.statSync(D + b).mtimeMs).pop();
if (!d) { console.log("check did not finish. Last output:\n" + fs.readFileSync(".check.json", "utf8").slice(-800)); process.exit(1); }
const out = [];
(function walk(o) {
  if (!o || typeof o != "object") return;
  if (o.severity && o.message && o.severity != "info") out.push(o.severity + " | " + (o.code || o.rule || "") + " | " + o.message.slice(0, 200) + (o.time != null ? " @" + o.time : "") + (o.selector ? " " + o.selector : ""));
  for (const k in o) walk(o[k]);
})(JSON.parse(fs.readFileSync(D + d, "utf8")));
console.log(out.length ? [...new Set(out)].join("\n") : "check: no errors or warnings");
