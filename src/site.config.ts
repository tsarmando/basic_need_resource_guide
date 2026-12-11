// Deploy-time settings. Override with environment variables in CI.
export const REPO_URL: string = import.meta.env.PUBLIC_REPO_URL ?? "https://github.com/tsarmando/basic_need_resource_guide";
// Optional self-hosted vector tiles (see docs/MAP.md). Empty = opt-in OpenStreetMap raster tiles.
export const MAP_TILES: string = import.meta.env.PUBLIC_MAP_TILES ?? "";
