export type MoonflowerPalette = Record<string, string>

export type GardenFrame =
  | string
  | { text: string; color: string; palette?: MoonflowerPalette }
