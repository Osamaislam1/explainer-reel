# Voice, effects and music

## Choosing a voice

Set `voice.provider` in `reel-settings.json`. The rest of the pipeline is the same for all three.

| Provider | Cost | Runs | Good for | Needs |
|---|---|---|---|---|
| `elevenlabs` | Paid plan | Online | The most expressive narration | An API key and a voice ID |
| `edge` (edge-tts) | Free, no key | Online | The most natural free voice: `en-US-AndrewNeural` at `+5%` | `pip install edge-tts` |
| `kokoro` | Free, open model | Offline | Private scripts, no internet, no limits: `am_liam` at 1.12, or `am_michael` | Python 3.10+, `pip install kokoro-onnx soundfile` |

- If the person has no ElevenLabs key or has run out of credits, offer the two free ones and record the hook in both so they can choose by ear. Don't switch providers silently, and never mix voices in one video.
- edge-tts isn't local. It's an unofficial client for Microsoft Edge's read-aloud service, so the script text goes to Microsoft and the service can change or fail. Suggest the person checks Microsoft's terms before monetised use. Kokoro avoids all of this.
- Free voices are flatter, so help them with the writing: shorter sentences, and commas where a breath belongs.
- Update `voice.name` when you change provider. It goes into the script and credits.

**Whisper doesn't make voices.** It's a free local transcriber, used here to check that the narration says what the script says. It works with any provider. Word timings come from `hyperframes transcribe`, which uses Parakeet if it's installed and Whisper otherwise; both run locally.

## Recording

- One text file per line. `...` becomes a half-second pause with ElevenLabs. With the free voices, use a full stop or a comma.
- Each recording differs. If a line drags, merges sentences or swaps a word, record that line again.
- `voice.sh` prints what the first transcriber heard. `bash scripts/whisper.sh <ids>` adds two more opinions (it needs Python with `faster-whisper` and takes minutes on a CPU, so run it in the background while you build).
- A line passes when every transcriber agrees with the script, apart from words that sound the same ("pour" and "pore").
- If a name is misread, respell it in the `.txt` only ("Grow Mee-shell") and keep the true spelling in `captions.source.json`. Then listen, or ask the person to listen: a transcriber can guess the right name from a wrong pronunciation.
- If the transcriber skips a word that is clearly there, add its timing by hand in `<id>.words.json`.

## Effects

- One cue per visible action: a plaque landing, a cut, a thing moving. In practice that's 40–65 cues.
- Cue on the same named times as the picture, and label each cue with what's on screen.
- Typical asked volumes: cuts 0.12–0.14, ticks and pops 0.18–0.22, stamps 0.26–0.34, the subject's own sounds 0.3–0.46. `build-index.mjs` lines each peak up with its picture and lowers any cue that gets within 9 dB of the voice.
- Pass `raw` as the last argument for long sounds (water, wind, engines). They start at the time given and sit further down.
- The subject's own sounds make the video feel real. Describe them in `sounds.json` and run `node scripts/el-sound.mjs`. This uses ElevenLabs credits, and existing files are skipped. Without ElevenLabs, use the bundled sounds and CC0 recordings from Freesound, and add each new one to `assets/sfx/CREDITS.md`.
- A respectful moment, such as a death, gets no hit and no stamp, and the music dips.

## Music

Instrumental, about 100–108 bpm, with instruments that suit the subject. The prompt always ends: "steady energy, starts immediately, no big drops, no vocals, instrumental, leaves room for narration". Save it as `assets/music/bed.mp3`; the build places it at 0.13. Add two or three `dips` just before the biggest reveals, so the reveal lands in near-silence.

Without ElevenLabs, use a track whose licence covers social video and credit it, or leave the music out. Voice plus effects works well on its own, and the build simply skips a missing bed.

## Mix check

`bash scripts/mix.sh` lists places where effects and music come within 6 dB of the voice. Hits in the gaps between lines are fine. A hit on a spoken word isn't: lower that cue.

`finalize.sh` brings the render to −15 LUFS and prints the result. Expect about −15 LUFS and a true peak below −1.5 dB.
