# Pitfalls

Each of these cost time on a real build.

**Animation**
- Don't put a CSS `transform` on an element GSAP moves. Wrap it and transform the wrapper.
- Use `fromTo` with `immediateRender: false` for anything that appears after time 0.
- Don't scale SVG groups with `transformOrigin` or `svgOrigin` in a `fromTo`; they land in the wrong place. Set the `transform` attribute in `renderAll`, or fade instead.
- A zoomed or rocking image needs a clipping wrapper and an oversized crop, or its edge shows.
- Look at frames in the middle of transitions. Gaps and hard edges hide there.

**Check warnings**
- "Line unread": text leaves too soon after it appears. Give the last line a gap of about 3.5 s, and show the returning title for at least 2 s.
- Intended overflow, such as a camera layer larger than the frame, needs `data-layout-allow-overflow`.
- A clean check says nothing about how it looks. Always look at the frames.

**Maps**
- Borders that cross the date line must be unwrapped, not skipped, or Russia disappears. `makeMap` does this.
- Use `thinTol` 0.04 for continents and 0.003 for close views.

**Sound**
- Generated effects sometimes come back nearly silent. `el-sound.mjs` prints each peak and flags the quiet ones.
- Encoding straight from the loudness filter can create a spike. `finalize.sh` goes through a WAV file for this reason.

**Tools**
- Wikimedia limits bursts of requests. `commons.mjs` waits between them, so don't run several copies at once.
- Never put a personal email address in a User-Agent or any request. `userAgent` in the settings is a plain name.
- Shell one-liners eat backslashes in regular expressions. Edit `CAPTION_HILITE` in an editor.
- Only one preview runs per project. Stop the old one with `npx --yes hyperframes@0.9.26 preview --stop`.
- `design/src` holds the untouched originals, including anything you blurred for privacy. Don't publish that folder.
