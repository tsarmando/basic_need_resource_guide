# Map & geocoding

## Positions (geocoding)

`npm run geocode -- <county> [--verify]` looks up each `locations[].address` with OpenStreetMap Nominatim (1 request/second) and writes `geo: { lat, lng, precision }` into the YAML, so builds never need the network.

- `precision: address | street | city | manual`. `city`-level points are **not** shown on the map (they'd be misleading).
- `--verify` flags stored pins more than 20 km from their city — review those by hand.
- To fix a pin manually, edit the numbers and set `precision: manual` (the geocoder won't touch it).

## Tiles

Two modes, chosen at build time:

1. **Default — opt-in OpenStreetMap tiles.** The map shows a "Load map" button explaining that tiles come from openstreetmap.org. Nothing is requested until the user agrees. Fine for low traffic; OSM's [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) discourages heavy use.
2. **Recommended for production — self-hosted vector tiles.** No third-party requests at all, works offline in the apps.

   ```sh
   scripts/fetch-map-assets.sh santa-clara   # downloads a region extract + fonts/sprites into public/map/
   PUBLIC_MAP_TILES=map/region.pmtiles npm run build
   ```

   The script uses the [`pmtiles`](https://github.com/protomaps/go-pmtiles) CLI to cut the county's bounding box out of the latest [Protomaps](https://protomaps.com) planet build (tens of MB at zoom 15). `public/map/` is git-ignored; in CI, run the script before building (cache it with `actions/cache`) or host the file on your cloud bucket and set `PUBLIC_MAP_TILES` to its URL.

Map data © OpenStreetMap contributors (ODbL). Attribution is shown on the map.
