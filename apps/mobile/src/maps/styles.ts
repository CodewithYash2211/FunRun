export const mapStyles = {
  Default: "mapbox://styles/mapbox/light-v11",
  Satellite: "mapbox://styles/mapbox/satellite-v9",
  "Satellite streets": "mapbox://styles/mapbox/satellite-streets-v12",
  Dark: "mapbox://styles/mapbox/dark-v11",
} as const;
export type MapStyle = keyof typeof mapStyles;
export function mapStyleForAppearance(style: MapStyle, light: boolean) {
  return style === "Default" && !light ? mapStyles.Dark : mapStyles[style];
}
