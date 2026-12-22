#!/usr/bin/env bash
# Builds everything section 1 shows, from nothing. Needs Blender 5.3; about half an hour on a laptop.
#   bash model/build.sh          the lot
#   bash model/build.sh house    only the house and its light (after a change to house.py or materials.json)
#   bash model/build.sh rough    the same with quick, grainy light (3 minutes)
set -e
cd "$(dirname "$0")/.."
BL="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
PY="$(ls -d "$(dirname "$BL")"/*/python/bin/python.exe | head -1)"
blend() { "$BL" -b "$@" 2>&1 | grep -E "BUILT|UNWRAP|HIDDEN|TREE|GLB|BAKE|LAND|SOFT|Error|Traceback|line " || true; }
if [ -z "$1" ]; then
  "$PY" model/textures.py; node model/leaves.cjs; "$PY" model/sky.py
  blend --factory-startup --python model/soft.py
  blend --factory-startup --python model/land.py -- front 1 32
  blend --factory-startup --python model/land.py -- rest 1 32
fi
blend --factory-startup --python model/house.py
blend model/out/house.blend --python model/unwrap.py -- sort
blend model/out/lit.blend --python model/bake.py -- 1024 6 in out goods     # only to find what is never seen
blend model/out/lit.blend --python model/unwrap.py -- final
if [ "$1" = rough ]; then blend model/out/lit.blend --python model/bake.py -- 1024 12 in out goods ground
else blend model/out/lit.blend --python model/bake.py -- 2048 40 in out goods ground; fi
"$PY" model/pack.py; node model/pack.cjs
