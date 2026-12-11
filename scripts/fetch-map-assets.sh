#!/usr/bin/env bash
# Downloads self-hosted map assets into public/map/:
#   region.pmtiles  vector tiles for the county bbox (from the Protomaps daily planet build)
#   fonts/, sprites/ basemap glyphs and icons
# Usage: scripts/fetch-map-assets.sh <county-id> [maxzoom]
# Requires: curl, tar, node. Downloads the pmtiles CLI if not on PATH.
set -euo pipefail
COUNTY="${1:?county id, e.g. santa-clara}"
MAXZOOM="${2:-15}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/map"
mkdir -p "$OUT"

BBOX=$(node -e '
  const y = require("js-yaml"); const fs = require("fs");
  const c = y.load(fs.readFileSync(process.argv[1], "utf8"));
  if (!c.bbox) { console.error("county.yaml has no bbox"); process.exit(1); }
  console.log(c.bbox.join(","));' "$ROOT/data/counties/$COUNTY/county.yaml")

PMTILES="$(command -v pmtiles || true)"
if [ -z "$PMTILES" ]; then
  VER="1.31.2"
  TMP="$(mktemp -d)"
  curl -fsSL "https://github.com/protomaps/go-pmtiles/releases/download/v${VER}/go-pmtiles_${VER}_Linux_x86_64.tar.gz" | tar xz -C "$TMP"
  PMTILES="$TMP/pmtiles"
fi

BUILD=$(curl -fsSL https://build-metadata.protomaps.dev/builds.json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const b=JSON.parse(s);console.log(b[b.length-1].key)})')
echo "Extracting $BBOX (z0-$MAXZOOM) from $BUILD"
"$PMTILES" extract "https://build.protomaps.com/$BUILD" "$OUT/region.pmtiles" --bbox="$BBOX" --maxzoom="$MAXZOOM"

echo "Fetching fonts and sprites"
TMP2="$(mktemp -d)"
curl -fsSL https://github.com/protomaps/basemaps-assets/archive/refs/heads/main.tar.gz | tar xz -C "$TMP2"
rm -rf "$OUT/fonts" "$OUT/sprites"
cp -r "$TMP2"/basemaps-assets-main/fonts "$OUT/fonts"
cp -r "$TMP2"/basemaps-assets-main/sprites/v4 "$OUT/sprites"
du -sh "$OUT"
echo "Done. Build with: PUBLIC_MAP_TILES=map/region.pmtiles npm run build"
