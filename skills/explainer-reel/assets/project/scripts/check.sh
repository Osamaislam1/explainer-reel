#!/usr/bin/env bash
# Usage: bash scripts/check.sh   Runs the HyperFrames check and prints every error and warning.
. scripts/env.sh
touch .check-start
timeout 590 $HF check --json > .check.json 2>&1
node scripts/check-report.mjs
