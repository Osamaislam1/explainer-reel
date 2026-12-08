#!/usr/bin/env bash
# Usage: bash scripts/whisper.sh id [id...]   Second and third opinion on each line (Whisper small.en and medium.en). Slow on a CPU.
. scripts/env.sh
"$WHISPER_PYTHON" -I scripts/whisper-check.py "$@"
