import type { GardenPalette, GardenScene } from "../../../App"
import { isDecorationId } from "../../ascii-garden/decorativeElements.ts"
import type { DecorationId } from "../../ascii-garden/decorativeElements.ts"

export type CustomAnimation = "bloom" | "starlight" | "petals" | "glow"

export type CustomSpellDefinition = {
  id: string
  name: string
  keyword: string
  description: string
  composition: GardenScene
  palette: {
    background: string
    flower: string
    leaves: string
    glow: string
  }
  decorations: DecorationId[]
  animation: CustomAnimation
  speed: number
  duration: number
  effects: boolean
  transition: "portal" | "fade" | "bloom"
  technology: "Three.js + GSAP"
}

export const USER_SPELL_STORAGE_KEY = "secret-garden:custom-spells"

export const DEFAULT_CUSTOM_PALETTE: CustomSpellDefinition["palette"] = {
  background: "#17243a",
  flower: "#e9c7d0",
  leaves: "#446b55",
  glow: "#e9d585",
}

export const BASE_PALETTE_FOR: Record<GardenPalette, CustomSpellDefinition["palette"]> = {
  moonlit: DEFAULT_CUSTOM_PALETTE,
  aurora: { background: "#101f32", flower: "#b9e8d0", leaves: "#39705c", glow: "#e8dfa0" },
  wildfire: { background: "#251d35", flower: "#e7a5aa", leaves: "#596747", glow: "#f5d490" },
}

export const BASE_COMPOSITIONS: readonly GardenScene[] = [
  "carnation-garden",
  "starry-night",
  "moonlit-garden",
  "wildflower-meadow",
  "cherry-blossom",
  "rose-garden",
  "moonflower",
  "forest",
]

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value)
}

export function validateCustomSpell(value: unknown): value is CustomSpellDefinition {
  if (!value || typeof value !== "object") return false
  const spell = value as Partial<CustomSpellDefinition>
  return (
    typeof spell.id === "string" &&
    /^[a-z0-9-]{2,36}$/.test(spell.id) &&
    typeof spell.name === "string" &&
    spell.name.trim().length > 0 &&
    spell.name.length <= 48 &&
    typeof spell.keyword === "string" &&
    /^[a-zA-Z0-9-]{2,24}$/.test(spell.keyword) &&
    typeof spell.description === "string" &&
    spell.description.length <= 180 &&
    BASE_COMPOSITIONS.includes(spell.composition as GardenScene) &&
    ["bloom", "starlight", "petals", "glow"].includes(String(spell.animation)) &&
    ["portal", "fade", "bloom"].includes(String(spell.transition)) &&
    spell.technology === "Three.js + GSAP" &&
    typeof spell.speed === "number" &&
    spell.speed >= 0.5 &&
    spell.speed <= 1.8 &&
    typeof spell.duration === "number" &&
    spell.duration >= 2500 &&
    spell.duration <= 15000 &&
    typeof spell.effects === "boolean" &&
    Array.isArray(spell.decorations) &&
    spell.decorations.length <= 26 &&
    spell.decorations.every(isDecorationId) &&
    !!spell.palette &&
    isHexColor(spell.palette.background) &&
    isHexColor(spell.palette.flower) &&
    isHexColor(spell.palette.leaves) &&
    isHexColor(spell.palette.glow)
  )
}
