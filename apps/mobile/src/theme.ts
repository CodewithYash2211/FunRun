export const colors = {
  ink: "#252C39",
  navy: "#2E3344",
  ice: "#EEF1F5",
  lime: "#5B9FD6",
  action: "#5B9FD6",
  onAccent: "#1A1E2C",
  coral: "#FF6B57",
  aqua: "#5B9FD6",
  violet: "#EBC68D",
  slate: "#8E94A6",
  secondary: "#8E94A6",
  line: "#3A4050",
  elevated: "#313848",
  muted: "#6B7280",
};
export const brandLime = "#5B9FD6";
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
    tint: "#EEF1F5",
    silver: "#5B9FD6",
    primary: "rgba(255,255,255,0.40)",
    elevated: "rgba(255,255,255,0.62)",
    dock: "rgba(255,255,255,0.45)",
    dialog: "rgba(255,255,255,0.92)",
    border: "rgba(0,0,0,0.06)",
    edge: "rgba(255,255,255,0.86)",
    selection: "rgba(91,159,214,0.18)",
  },
  dark: {
    tint: "#313848",
    silver: "#EEF1F5",
    primary: "rgba(255,255,255,0.06)",
    elevated: "rgba(255,255,255,0.10)",
    dock: "rgba(255,255,255,0.05)",
    dialog: "rgba(18,22,32,0.94)",
    border: "rgba(255,255,255,0.10)",
    edge: "rgba(255,255,255,0.20)",
    selection: "rgba(91,159,214,0.14)",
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
