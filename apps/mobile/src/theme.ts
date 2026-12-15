export const colors = {
  ink: "#62666D",
  navy: "#56595E",
  ice: "#FFFFFF",
  lime: "#FFFFFF",
  action: "#222320",
  onAccent: "#FFFFFF",
  coral: "#FF9A8B",
  aqua: "#82CBC7",
  violet: "#EBC68D",
  slate: "#E7EAED",
  secondary: "#E7EAED",
  line: "#A3A6AA",
  elevated: "#4F5155",
  muted: "#E7EAED",
};
export const brandLime = "#C7FF4A";
export const territoryPalette = {
  owned: brandLime,
  rival: "#FF6B57",
  attack: "#35E0C8",
  defense: "#7A5CFF",
};
export const cartography = {
  canvas: "#EAEDE5",
  roads: "#FFFFFF",
  blocks: "#d6d9cd",
  water: "#b5d7df",
  park: "#bad4af",
  ink: "#182e30",
};
export const tokens = {
  space: [0, 4, 8, 12, 16, 24, 32, 48],
  radius: {
    button: 14,
    sheet: 24,
    capsule: 40,
    pill: 20,
    card: 18,
    control: 14,
  },
  touch: 48,
  icon: 22,
  elevation: 0,
  font: {
    display: "SpaceGrotesk_700Bold",
    body: "Manrope_500Medium",
    strong: "Manrope_700Bold",
  },
};
export const glassPalette = {
  light: {
    tint: "#FAFCFC",
    sheen: 0.22,
    diffusion: 0.32,
    primary: "rgba(250,252,252,0.52)",
    elevated: "rgba(250,252,252,0.64)",
    dock: "rgba(250,252,252,0.48)",
    dialog: "rgba(250,252,252,0.95)",
    border: "rgba(60,89,96,0.16)",
    edge: "rgba(255,255,255,0.78)",
    selection: "#8BCDE1",
    cardShadow: "0px 3px 9px rgba(60,89,96,0.09)",
    dockShadow: "0px 4px 13px rgba(60,89,96,0.16)",
  },
  dark: {
    tint: "#898D94",
    sheen: 0.016,
    diffusion: 0.14,
    primary: "rgba(137,141,148,0.07)",
    elevated: "rgba(79,81,85,0.62)",
    dock: "rgba(66,68,72,0.36)",
    dialog: "rgba(61,63,67,0.95)",
    border: "rgba(221,225,229,0.17)",
    edge: "rgba(221,225,229,0.21)",
    selection: "#222320",
    cardShadow: "0px 3px 9px rgba(34,35,32,0.13)",
    dockShadow: "0px 4px 13px rgba(34,35,32,0.19)",
  },
} as const;
export const logoPalette = {
  light: {
    shield: "#233336",
    detail: "#8BCDE1",
    fun: "#121818",
    run: "#1D718D",
  },
  dark: {
    shield: "#222320",
    detail: "#BCE9F5",
    fun: "#FFFFFF",
    run: "#BCE9F5",
  },
} as const;
export const motion = {
  press: 120,
  selection: 160,
  sheet: 220,
  splash: 700,
  screen: 280,
  territory: 250,
  camera: 400,
  capture: 800,
  shield: 600,
  xp: 700,
  rank: 350,
  achievement: 1000,
  spring: { damping: 22, stiffness: 260, mass: 0.8 },
};
