# __TITLE__

A vertical explainer Reel built with [HyperFrames](https://hyperframes.heygen.com). Use the `explainer-reel` skill for the workflow and house rules, and the `hyperframes` skill before changing how compositions work.

- `SCRIPT.md` holds the approved words, the fact check and the sources. Don't change a spoken or on-screen claim without updating it.
- `compositions/`, `index.html`, `cues.json`, `dark.json` and `music.json` are generated. Edit `scripts/build-scene.mjs` and `project.config.mjs`, then run `bash scripts/build.sh`.
- After every build: `bash scripts/check.sh`, then look at frames with `bash scripts/sheet.sh design/look.png 6x2 0,5,10`.
- Compositions must be deterministic: no `Date.now()`, no `Math.random()`, no network requests.
