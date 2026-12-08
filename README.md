# Explainer Reel

A Claude skill that makes fact-checked vertical explainer videos of 45–60 seconds with [HyperFrames](https://hyperframes.heygen.com): topic, research, script, narration, pictures, captions, sound, render and post caption. It stops for your approval before it builds and before it renders.

- **[The skill](skills/explainer-reel/SKILL.md)**: the workflow, house style and a project template with all the build scripts.
- **[The master prompt](MASTER-PROMPT.md)**: the same recipe as one prompt, for use without the skill.

## Install

Copy `skills/explainer-reel` into your Claude skills folder:

| System | Folder |
|---|---|
| Windows | `%USERPROFILE%\.claude\skills\` |
| macOS, Linux | `~/.claude/skills/` |

You also need:

- [Node.js](https://nodejs.org) 22 or newer, and [FFmpeg](https://ffmpeg.org)
- bash (on Windows, Git Bash)
- the HyperFrames skills: `npx hyperframes skills update`
- a narrator, from the table below
- optional: `pip install faster-whisper`, a free local check that the narration says what the script says

### Narration: free or paid

| `voice.provider` | Cost | Runs | Set up |
|---|---|---|---|
| `kokoro` (default) | Free | On your computer | `pip install kokoro-onnx soundfile` (Python 3.10+) |
| `edge` | Free, no key | Online, through Microsoft Edge's read-aloud service | `pip install edge-tts` |
| `elevenlabs` | Paid | Online | An [ElevenLabs](https://elevenlabs.io) API key and a voice ID. It can also generate effects and music. |

You can make a complete Reel without paying for anything.

## Set up

Copy `skills/explainer-reel/assets/reel-settings.example.json` to the folder that holds your videos, rename it `reel-settings.json`, and fill it in.

| Setting | What it does |
|---|---|
| `brand`, `hashtag`, `audience` | Channel name in the footer, and who you're writing for |
| `voice` | `provider` is `kokoro`, `edge` or `elevenlabs`, plus the settings for each |
| `elevenLabsKeyFile` | A text file holding only your API key. You can set `ELEVENLABS_API_KEY` instead. |
| `ffmpegDir` | FFmpeg's `bin` folder, if it isn't on your PATH |
| `hyperframesPython`, `edgePython`, `whisperPython` | The Python that has Kokoro, edge-tts or faster-whisper installed, if it isn't your default one |
| `extraSfxDir` | A folder of your own sounds to add to each new project |
| `userAgent` | The name sent to Wikimedia Commons. Don't put an email address in it. |

Paths may be relative to the settings file. **Keep `reel-settings.json` and your key file out of Git.**

## Use

In Claude Code, opened in your videos folder:

> Suggest five Reel topics about everyday science.

> Make a Reel about why the Moon only shows us one face.

## Third-party material

Fonts, sounds, map data and one small library are included under their own licences. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
