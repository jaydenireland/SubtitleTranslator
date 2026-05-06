#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

VERSION=$(node -p "require('./manifest.json').version" 2>/dev/null \
  || python3 -c "import json; print(json.load(open('manifest.json'))['version'])")

OUT="dist/subtitle-translator-${VERSION}.zip"
rm -rf dist
mkdir -p dist

zip -r "$OUT" \
  manifest.json \
  src \
  icons \
  LICENSE \
  PRIVACY.md \
  -x "*.DS_Store" -x "icons/icon.svg"

echo
echo "Built $OUT"
echo "Size: $(du -h "$OUT" | cut -f1)"
ls -la "$OUT"
