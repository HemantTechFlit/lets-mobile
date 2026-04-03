/**
 * Shared palette — use these instead of repeating the same hex across screens.
 * Counts are from a project-wide scan (normalized #rgb → #rrggbb).
 */
export const AppColors = {
  primary: "#36b37e",

  white: "#fff",
  black: "#000",

  border: "#dfe1e6",
  borderLight: "#e5e7eb",

  /** Schedule / media modals — deep slate heading */
  textNavy: "#1a2d42",
  /** Jira-style screens (attendance, dropdowns, login labels) */
  textDark: "#172b4d",

  textMuted: "#6b778c",
  slate500: "#64748b",
  gray500: "#6b7280",
  gray400: "#9ca3af",

  /** Links, attendance clock actions, login CTA */
  interactiveBlue: "#0052cc",

  screenBg: "#f3f4f6",
  surfaceSelected: "#eaebef",
  switchTrack: "#ececf0",

  iconGray: "#747485",
  chevronMuted: "#b8b8c0",

  red500: "#f44336",
  blue500: "#3b82f6",
  green500: "#22c55e",
  destructive: "#de360b",

  surfaceSubtle: "#fafafa",
  slate400: "#94a3b8",
  slate800: "#1e293b",

  textSubtle: "#717182",

  placeholderMuted: "#b3bac5",
  gray800: "#1f2937",
  gray700: "#374151",

  successGreen: "#0a6640",

  tintBlue: "#0a7ea4",
  iconDefault: "#687076",
  iconDefaultDark: "#9ba1a6",

  /** Generic neutral border (language toggle, etc.) */
  borderNeutral: "#ccc",
} as const;
