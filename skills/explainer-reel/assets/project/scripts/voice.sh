#!/usr/bin/env bash
# Usage: bash scripts/voice.sh id [id...]
# Reads assets/voice/<id>.txt, records it (ElevenLabs, Kokoro or edge-tts: voice.provider in reel-settings.json), applies a light broadcast EQ at
# 48 kHz, trims silence, and writes word timings to <id>.words.json. Prints what the transcriber heard: compare it with the script.
. scripts/env.sh
V=assets/voice; bad=0
case "$VOICE_PROVIDER" in elevenlabs|edge) ext=mp3;; kokoro) ext=wav;; *) echo "voice.provider must be elevenlabs, kokoro or edge (it is '$VOICE_PROVIDER')"; exit 1;; esac
record() { # text file, output
  case "$VOICE_PROVIDER" in
    elevenlabs) node scripts/el-tts.mjs "$1" "$2";;
    edge) "$EDGE_PYTHON" -m edge_tts --voice "$EDGE_VOICE" --rate="$EDGE_RATE" --file "$1" --write-media "$2" >/dev/null 2>.voice-error.txt;;
    kokoro) $HF_AUDIO tts "$1" -v "$KOKORO_VOICE" -s "$KOKORO_SPEED" -o "$2" >.voice-error.txt 2>&1;;
  esac
}
for id in "$@"; do
  raw="$V/$id.raw.$ext"
  for try in 1 2 3; do
    rm -f "$raw"
    record "$V/$id.txt" "$raw" && [ -s "$raw" ] && break
    sleep 2
  done
  if [ ! -s "$raw" ]; then echo "$id FAILED: $VOICE_PROVIDER made no audio"; tail -n 3 .voice-error.txt 2>/dev/null; bad=1; continue; fi
  ffmpeg -v error -y -i "$raw" -af "highpass=f=70,equalizer=f=155:t=q:w=1.1:g=1.5,equalizer=f=4200:t=q:w=1.6:g=-1.2,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.06,areverse" -ar 48000 -ac 1 "$V/$id.wav"
  rm -f "$raw"
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V/$id.wav")
  W=.voicetmp/$id; mkdir -p "$W"
  $HF_AUDIO transcribe "$V/$id.wav" -d "$W" >/dev/null 2>&1
  if [ ! -s "$W/transcript.json" ]; then echo "$id [$d s] FAILED: no transcript"; bad=1; continue; fi
  txt=$(node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));const w=Array.isArray(j)?j:j.words;console.log(w.map(x=>x.text).join(" "))' "$W/transcript.json")
  echo "$id [$d s] heard: $txt"
  mv "$W/transcript.json" "$V/$id.words.json"
  rm -rf "$W"
done
rmdir .voicetmp 2>/dev/null; rm -f .voice-error.txt
exit $bad
