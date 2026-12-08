#!/usr/bin/env bash
# Usage: bash scripts/mix.sh   Mixes voice and effects apart, then lists every place an effect or the music is too close to the voice.
. scripts/env.sh
set -e
node scripts/mixcheck.mjs .mixcheck
node scripts/mix300.mjs .mixcheck
cat .mix-report.txt
