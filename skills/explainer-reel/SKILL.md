---
name: explainer-reel
description: Makes fact-checked vertical explainer Reels (Instagram, Facebook, YouTube Shorts, TikTok) of 45-60 seconds with HyperFrames, from topic ideas to the finished MP4 and post caption. Covers topic choice, research, an approved script, real licensed photos, drawn diagrams and maps, narration, word-synced captions, sound design, checks and render. Use it whenever someone wants a Reel, Short or vertical video that explains a surprising fact about science, history, geography, engineering or everyday things, asks for Reel topics or a Reel script, or wants to continue or fix a Reel made this way, even if they only say "make a video about X".
---

# Explainer Reel

One surprising, true idea in 45–60 seconds, told with real photos, one memorable drawn "signature shot", a warm narrator, and a sound on everything that moves. The viewer should learn how something works, and nothing in the video should fall apart when a specialist comments.

`<skill>` below means the folder this file is in. Run every command from the folder named in the step. Shell scripts are for bash (Git Bash on Windows).

## Before you start

- Read the `hyperframes` skill before writing compositions. If it isn't installed, tell the person how to get it (`npx hyperframes skills update`) and wait.
- Look for `reel-settings.json` in the videos folder or a parent. It holds the channel name, audience, units, voice and tool paths. If there isn't one, copy `<skill>/assets/reel-settings.example.json` there and fill it in with the person. ElevenLabs is optional and paid. Without it, set `voice.provider` to `kokoro` (free, offline) or `edge` (free, online); `references/sound.md` compares them.
- The API key is read from a file or `ELEVENLABS_API_KEY` at run time. Never print it, paste it into a project or commit it.

## Workflow

Stop at the two approval points. A change to the script after the voice and scenes exist costs hours; a change to a Markdown table costs nothing.

1. **Topic.** List the existing folders first so nothing repeats. Offer about five ideas, each with its hook line, why people will care, and whether strong real photos exist. Recommend one.
2. **Research and script.** Read `references/script.md`. Make a folder holding only `SCRIPT.md` (start from `<skill>/assets/project/SCRIPT.md`) and fill in all six sections.
   **→ Stop: show the hook, the script table and anything uncertain, and wait for approval.**
3. **Scaffold.** From the videos folder: `node <skill>/scripts/new-project.mjs <slug> "<Title>"`. It keeps the approved `SCRIPT.md`. Work inside the new folder from here on.
4. **Voice.** Read `references/sound.md`. Write one `assets/voice/<id>.txt` per line, then `bash scripts/voice.sh <ids>`. Compare what each transcriber heard with the script. Set `ORDER` in `project.config.mjs` and the lines in `captions.source.json`, then run `node scripts/timing.mjs` for the total length. Fix the length now: trim gaps, or change words only with approval.
5. **Pictures.** `node scripts/commons.mjs search "…"`, then `get name="File title.jpg"`. Open every image before using it. Save crops to `assets/img` and log each one in `ASSET_CREDITS.md`.
6. **Build.** Read `references/visuals.md`. Set the palette and caption highlight words in `project.config.mjs`, write the scenes in `scripts/build-scene.mjs`, and run `bash scripts/build.sh`.
7. **Check.** `bash scripts/check.sh` until it's clean. `bash scripts/sheet.sh design/look.png 6x3 <times>` with at least two times per shot plus the middle of each transition, and look at the picture. `bash scripts/mix.sh` for the sound. Go through the quality bar below.
8. **Preview.** `npx --yes hyperframes@0.9.26 preview --background`, and give the link.
   **→ Stop: wait for "render it".**
9. **Render.** `npx --yes hyperframes@0.9.26 render -o renders/<slug>.mp4`, then `bash scripts/finalize.sh renders/<slug>.mp4`. Check the first frame, the last frame, the length and the loudness of `_final.mp4`. That's the file to deliver.
10. **Post.** Fill in `CAPTION.md`, and add a "Build notes" section to `SCRIPT.md`: what changed from the approved plan, what was simplified, the final length and loudness.

If something fails, look in `references/pitfalls.md` before inventing a fix.

## The format

| | |
|---|---|
| Frame | 1080×1920, 30 fps, 45–60 s |
| Script | 115–165 words in 8–9 lines; measure the voice, since narrators differ in pace |
| Shots | a new picture or a clear change every 2–3 s |
| Voice | one narrator, conversational, about 1.08× speed |
| Sound | music bed at 0.13; 40–65 cues; final loudness −15 LUFS, true peak under −1.5 dB |
| Key content | y 250–1180, because the app's own buttons cover the top and bottom |
| Captions, footer | captions y 1318–1474, channel name at y 1506 |

## Quality bar

Check every scene before the preview.

1. **Frame 0 works as a poster.** A full picture and a 3–5 word claim, with no fade-in.
2. **Every shot fills all four edges.** No bars, borders or empty bands. The picture runs on behind the captions.
3. **Photos carry the story.** A drawing appears only where a photo can't explain the step.
4. **There is one signature shot** that someone would describe to a friend: a wilt spreading through a field of clones, a card waking up in a magnetic field.
5. **Pictures change on the word that names them,** taken from the voice timings.
6. **Nothing is ever still,** and each scene has one centrepiece.
7. **Text belongs to the picture.** Captions melt into a gradient in the scene's own tones. Headlines sit on a soft glow, and labels on plaques.
8. **Drawings are honest.** Sizes are to scale, or the screen says SIMPLIFIED, NOT TO SCALE, SLOWED DOWN or COMPOSITE.
9. **Every visible action makes a sound,** and none covers a word.
10. **The end is the beginning.** The last frame matches frame 0, after a question that's easy to answer in one word.
