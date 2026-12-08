#!/usr/bin/env bash
# Usage: bash scripts/build.sh   Rebuilds the scene, captions and index.html, in that order.
. scripts/env.sh
set -e
node scripts/build-scene.mjs
node scripts/build-captions.mjs
node scripts/build-index.mjs
