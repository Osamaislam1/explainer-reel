#!/usr/bin/env bash
# Usage: bash scripts/finalize.sh renders/<name>.mp4
# Normalises the render to -15 LUFS (true peak under -1.5 dB) without touching the picture -> <name>_final.mp4
. scripts/env.sh
set -e
IN="$1"; OUT="${IN%.mp4}_final.mp4"; ST="${IN%.mp4}_stage.wav"; FN="${IN%.mp4}_norm.wav"
ffmpeg -v error -y -i "$IN" -vn -af "acompressor=threshold=-24dB:ratio=2.5:attack=8:release=120:makeup=1,volume=6.6dB,alimiter=limit=0.5:level=disabled" -ar 48000 "$ST"
M=$(ffmpeg -hide_banner -i "$ST" -af loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
v() { echo "$M" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)[process.argv[1]]))' "$1"; }
ffmpeg -v error -y -i "$ST" -af "loudnorm=I=-15:TP=-1.5:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true,alimiter=limit=0.8:attack=1:release=60:level=disabled" -ar 48000 "$FN"
ffmpeg -v error -y -i "$IN" -i "$FN" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart "$OUT"
rm -f "$ST" "$FN"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+I:|Peak:" | tail -2
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
echo "wrote $OUT"
