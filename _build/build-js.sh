#!/bin/sh
# Builds the published 3D scripts from the readable sources in _src/.
#   Sources (edit these):  _src/city3d.js  _src/studio3d.js  _src/interiors.js  _src/daylight.js  _src/three.*.js
#   Output (published):    city3d.js  studio3d.js  chunks/*.js   (minified, unused Three.js code removed)
# Run from the repository root:  sh _build/build-js.sh      (needs Node.js; downloads esbuild 0.25.0 once)
set -e
cd "$(dirname "$0")/.."
rm -rf chunks city3d.js studio3d.js
npx -y esbuild@0.25.0 _src/city3d.js _src/studio3d.js \
  --bundle --splitting --format=esm --minify --target=es2020 --legal-comments=none \
  --outdir=. --outbase=_src --entry-names=[name] --chunk-names=chunks/[name] --log-level=warning
echo "built:"; ls -l city3d.js studio3d.js chunks/*.js | awk '{print "  " $5 " bytes  " $9}'
