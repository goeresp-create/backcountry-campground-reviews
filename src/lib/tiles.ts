/**
 * Map tile layers. openstreetmap.org tiles are fine for low-traffic use with attribution
 * (OSMF Tile Usage Policy) but a production launch should switch to a tile provider with an
 * appropriate plan — see DECISIONS.md. Override with NEXT_PUBLIC_TILE_URL / NEXT_PUBLIC_TILE_ATTRIBUTION.
 */
export const TILE_LAYERS = {
  standard: {
    name: "Map",
    url: process.env.NEXT_PUBLIC_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      process.env.NEXT_PUBLIC_TILE_ATTRIBUTION ||
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  topo: {
    name: "Topographic",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution:
      'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)',
    maxZoom: 17,
  },
};
