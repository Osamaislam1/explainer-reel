#!/usr/bin/env bash
# Usage: bash scripts/sheet.sh <out.png> <cols>x<rows> t1,t2,...   Snapshots those seconds and tiles them into one picture to look at.
. scripts/env.sh
mkdir -p design "$(dirname "$1")"; rm -rf design/snap
$HF snapshot --no-end --at "$3" -o design/snap >/dev/null 2>&1
k=0; for f in design/snap/frame-*.png; do [ -e "$f" ] || { echo "no snapshots were made"; exit 1; }; ffmpeg -v error -y -i "$f" -vf scale=480:-2 "design/snap/z$(printf %02d $k).png"; k=$((k+1)); done
ffmpeg -v error -y -i "design/snap/z%02d.png" -vf "tile=$2:padding=6" -frames:v 1 "$1"; echo "$k frames -> $1"
