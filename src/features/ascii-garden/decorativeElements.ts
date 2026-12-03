export type DecorationGroup = "flora" | "nature" | "ambience"

export type DecorationId =
  | "carnation"
  | "rose"
  | "sunflower"
  | "daisy"
  | "tulip"
  | "cherry-blossom"
  | "lavender"
  | "wisteria"
  | "lily"
  | "wildflower"
  | "butterfly"
  | "hummingbird"
  | "dragonfly"
  | "leaves"
  | "vines"
  | "mushrooms"
  | "trees"
  | "shrubs"
  | "fireflies"
  | "stars"
  | "moon"
  | "mist"
  | "particles"
  | "luminous-dust"
  | "rain"
  | "floating-petals"

export type DecorationDefinition = {
  id: DecorationId
  label: string
  group: DecorationGroup
  glyphs: readonly string[]
  colorKey: "e" | "f" | "g" | "h" | "j" | "k" | "l" | "m" | "n" | "o" | "p"
  density: number
  motion: "sway" | "drift" | "twinkle" | "flutter" | "fall" | "still"
}

export const DECORATION_CATALOG: readonly DecorationDefinition[] = [
  { id: "carnation", label: "Claveles", group: "flora", glyphs: ["@", "*", "·"], colorKey: "n", density: 12, motion: "sway" },
  { id: "rose", label: "Rosas", group: "flora", glyphs: ["@", "O", "o"], colorKey: "o", density: 10, motion: "sway" },
  { id: "sunflower", label: "Girasoles", group: "flora", glyphs: ["*", "O", "°"], colorKey: "g", density: 7, motion: "sway" },
  { id: "daisy", label: "Margaritas", group: "flora", glyphs: ["*", "+", "o"], colorKey: "m", density: 13, motion: "sway" },
  { id: "tulip", label: "Tulipanes", group: "flora", glyphs: ["v", "V", "u"], colorKey: "n", density: 8, motion: "sway" },
  { id: "cherry-blossom", label: "Flores de cerezo", group: "flora", glyphs: ["*", "·", "✿"], colorKey: "m", density: 15, motion: "fall" },
  { id: "lavender", label: "Lavanda", group: "flora", glyphs: ["'", ":", "·"], colorKey: "o", density: 16, motion: "sway" },
  { id: "wisteria", label: "Glicinas", group: "flora", glyphs: ["o", "°", "·"], colorKey: "o", density: 11, motion: "fall" },
  { id: "lily", label: "Lirios", group: "flora", glyphs: ["<", "*", ">"], colorKey: "m", density: 7, motion: "sway" },
  { id: "wildflower", label: "Flores silvestres", group: "flora", glyphs: ["*", "+", "·", "o"], colorKey: "n", density: 20, motion: "sway" },
  { id: "butterfly", label: "Mariposas", group: "nature", glyphs: ["᙭", "><", "ʚ"], colorKey: "p", density: 2, motion: "flutter" },
  { id: "hummingbird", label: "Colibríes", group: "nature", glyphs: ["<^>", "v"], colorKey: "l", density: 1, motion: "flutter" },
  { id: "dragonfly", label: "Libélulas", group: "nature", glyphs: ["-<", "><"], colorKey: "h", density: 2, motion: "flutter" },
  { id: "leaves", label: "Hojas", group: "nature", glyphs: ["<", ">", "/", "\\"], colorKey: "l", density: 16, motion: "sway" },
  { id: "vines", label: "Enredaderas", group: "nature", glyphs: ["~", "/", "\\", "@"], colorKey: "k", density: 5, motion: "sway" },
  { id: "mushrooms", label: "Hongos", group: "nature", glyphs: ["(o)", "♧", "m"], colorKey: "n", density: 3, motion: "still" },
  { id: "trees", label: "Árboles", group: "nature", glyphs: ["♧", "Y", "♠"], colorKey: "k", density: 4, motion: "sway" },
  { id: "shrubs", label: "Arbustos", group: "nature", glyphs: ["♣", "♧", "⁕"], colorKey: "k", density: 7, motion: "sway" },
  { id: "fireflies", label: "Luciérnagas", group: "ambience", glyphs: ["·", "✧", "*"], colorKey: "p", density: 12, motion: "twinkle" },
  { id: "stars", label: "Estrellas", group: "ambience", glyphs: [".", "+", "✧"], colorKey: "h", density: 20, motion: "twinkle" },
  { id: "moon", label: "Luna", group: "ambience", glyphs: ["o", "◔", "◕"], colorKey: "g", density: 1, motion: "still" },
  { id: "mist", label: "Niebla", group: "ambience", glyphs: ["~", "░", "·"], colorKey: "e", density: 10, motion: "drift" },
  { id: "particles", label: "Partículas", group: "ambience", glyphs: ["·", ":", "∙"], colorKey: "f", density: 16, motion: "drift" },
  { id: "luminous-dust", label: "Polvo luminoso", group: "ambience", glyphs: ["·", "✦", "°"], colorKey: "p", density: 8, motion: "drift" },
  { id: "rain", label: "Lluvia", group: "ambience", glyphs: ["'", "|", "·"], colorKey: "h", density: 12, motion: "fall" },
  { id: "floating-petals", label: "Pétalos flotantes", group: "ambience", glyphs: ["*", "·", "❀"], colorKey: "m", density: 8, motion: "fall" },
]

export const DEFAULT_DECORATIONS: readonly DecorationId[] = [
  "carnation",
  "rose",
  "daisy",
  "wildflower",
  "leaves",
  "vines",
  "butterfly",
  "fireflies",
  "particles",
  "stars",
  "floating-petals",
]

export function isDecorationId(value: unknown): value is DecorationId {
  return typeof value === "string" && DECORATION_CATALOG.some((item) => item.id === value)
}
