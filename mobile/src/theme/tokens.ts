export const colors = {
  light: {
    background: "#f7f8f6", surface: "#ffffff", surfaceAlt: "#f0f2ef",
    text: "#111211", muted: "#626e66", border: "#e4e6e3",
    primary: "#3d7e32", primarySoft: "#dcfce7", danger: "#b42318",
    success: "#15803d", warning: "#854d0e",
  },
  dark: {
    background: "#111211", surface: "#1a1c1a", surfaceAlt: "#242724",
    text: "#f7f8f6", muted: "#a7ada5", border: "#30332f",
    primary: "#c5f57a", primarySoft: "#25351d", danger: "#fca5a5",
    success: "#86efac", warning: "#fde68a",
  },
} as const;
export const radius = { sm: 8, md: 10, lg: 14, xl: 20, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;