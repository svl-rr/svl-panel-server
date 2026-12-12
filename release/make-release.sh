#!/bin/bash
# Builds the generic panel server release: the shared panel code, a starter
# template and the README, with none of the SVL panels, address lists or
# layout configuration. Usage: release/make-release.sh [version]
set -euo pipefail

VERSION="${1:-dev}"
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(dirname "$HERE")"
SRC="$REPO/static/web/svg"
NAME="panel-server-$VERSION"
OUT="$REPO/dist/$NAME"

rm -rf "$OUT"
mkdir -p "$OUT/web/svg/core" "$OUT/web/svg/userPanels"

# Shared code and the three diagnostic panels.
for f in ServerComms.js PanelCommon.js FieldPanelCommon.js \
         TurnoutTester.js TurnoutTester.svg SensorTester.js SensorTester.svg \
         TurnoutToggler.js TurnoutToggler.svg; do
  cp "$SRC/core/$f" "$OUT/web/svg/core/$f"
done
# The testers live in core/ and hard-code /web/svg/core/ paths; make them
# relative so they work wherever the folder is served from.
sed -i.bak 's#xlink:href="/web/svg/core/#xlink:href="#' "$OUT"/web/svg/core/*.svg
rm "$OUT"/web/svg/core/*.bak

# Starter template and panel index.
cp "$HERE"/template/* "$OUT/web/svg/userPanels/"

cp "$HERE/README.md" "$OUT/README.md"
cp "$HERE/LICENSE" "$OUT/LICENSE"

LEAK="silicon valley|Cavanaugh|Dispatch(North|South)|svl\.png|svl-config"
# Safety net: refuse to ship anything that looks like one of our panels.
if grep -rliE "$LEAK" "$OUT" \
     --exclude=LICENSE --exclude=README.md >/dev/null; then
  echo "Release contains layout-specific content:" >&2
  grep -rliE "$LEAK" "$OUT" \
     --exclude=LICENSE --exclude=README.md >&2
  exit 1
fi

( cd "$REPO/dist" && rm -f "$NAME.zip" && zip -qr "$NAME.zip" "$NAME" )
echo "Built $REPO/dist/$NAME.zip"
find "$OUT" -type f | sed "s#$OUT/##" | sort
