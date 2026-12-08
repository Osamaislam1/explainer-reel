# Look, scenes and motion

## Colour and type

- Drawn scenes sit on light paper, never on dark blue. Photos keep their own tones.
- Take the main colour from the subject. Use amber for numbers, red for alarms, and at most one extra colour with a fixed meaning (rust always means the fungus).
- Three typefaces: Playfair Display for headlines, Courier Prime for labels and numbers, Inter for captions. Text is 28 px or larger; image credits may be 24 px.

## Photos

- Crop for 9:16 around the subject and keep it inside y 250–1180. `full()` in `scripts/lib/kit.mjs` places the image. Its fourth argument is where the paper fade starts; pass `null` for no fade.
- Every photo moves for its whole shot: `push` (slow zoom) or `pan`. Make the image larger than its travel, so an edge never shows.
- For a small original, look for a larger version first. Otherwise cut out the subject and place it over a full-frame background, or put it on a `mat` over one.
- Credit each photo on screen for as long as it shows: `PHOTO: NAME · CC BY-SA 4.0`. Add COMPOSITE, RECOLOURED or BLURRED if you changed it.

## Dark photos

The normal caption wash is light paper. Over a night sky it turns into a grey band. List the dark stretches in `dark.json` (written by `build-scene.mjs`), and captions, fade and footer switch to cream on near-black. Set `MAIN_LT` in the config so highlighted words stay readable there. Switch when a transition has crossed the caption band, about 0.22 s after a push starts.

## Drawings

- Draw one thing large. A known object (a person, a kettle, a card) gives the size.
- Compute positions from real values: wavelengths on a scale, coordinates on a map, bars on one axis.
- Reuse the same drawing when the idea returns. The second time, it carries meaning.
- Maps: `makeMap()` uses Natural Earth borders. Size the map to the whole frame and move the camera, not the label size.

### Moving drawings

Use GSAP helpers for text, photos and plaques. For anything with many parts (a field of plants, particles, gears), write one function that draws the whole state for a given time, and drive it from the timeline:

```js
function renderAll(t) { /* set attributes from t alone */ }
var drv = { p: 0 };
tl.to(drv, { p: 1, duration: END, ease: "none", onUpdate: function () { renderAll(this.time()); } }, 0);
renderAll(0);
```

The renderer jumps to frames in any order, so the picture has to depend only on `t`: no counters, no state from the previous frame, no `Math.random()`. Use `seeded()` at build time and store the numbers.

In `build-scene.mjs`, write `renderAll` as a normal function and insert it with `${renderAll.toString()}`, along with its data as `var K = ${JSON.stringify(K)}`.

## Time

Collect every key moment at the top of the scene file, then build on those names:

```js
const t = { fungus: g("hook", "fungus"), last: g("hook", "last") }; // spoken words
const c = { ship: L.before.start, gros: r2(t.name - 0.3) };         // cuts
```

A re-recorded line then moves its pictures, captions and sounds by itself. `g(id, word, 1)` finds the second time a word is said. It matches what the transcriber wrote, so a respelt name needs the respelling.

## Transitions

| Use | For |
|---|---|
| Match cut | two things with the same shape: a ringed shell and a ringed burst |
| `pushT(out, in, at, "up" or "left")` | the next step in a sequence |
| A wipe made from the subject, such as a leaf | chapter changes; the same wipe each time |
| Circle reveal | going inside or closer |

Cut slightly before the word (0.1–0.3 s), so the picture has landed when the word is heard. Things leave faster (0.2 s) than they arrive (0.35–0.6 s).

## CTA and loop

Bring the hook picture back. The question sits as a headline, each choice pops on its own word, then the share line. About 2.4 s before the end everything leaves and the hook title returns, so the final frame matches frame 0, including the position and zoom of the photo.
