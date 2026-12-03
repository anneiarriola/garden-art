import type { SpellId, SpellLoader } from "../types/spell"
import type { GardenScene } from "../../../App"
import type { DecorationId } from "../../ascii-garden/decorativeElements"
import type { CustomSpellDefinition } from "../types/customSpell"
import { validateCustomSpell } from "../types/customSpell.ts"
import { DEFAULT_DECORATIONS } from "../../ascii-garden/decorativeElements.ts"

export type SpellMetadata = {
  name: string
  description: string
  composition: GardenScene
  duration: number
  technology: string
  decorations: readonly DecorationId[]
  animation: string
  speed: number
  effects: boolean
  transition: string
  customSpell?: CustomSpellDefinition
}

const spellLoaders: Record<string, { load: SpellLoader; metadata: Partial<SpellMetadata> }> = {
  alohomora: { load: () => import("../spells/alohomora"), metadata: { name: "Alohomora", description: "Un portal se abre hacia un jardín de claveles.", composition: "carnation-garden", duration: 10_000, animation: "portal", transition: "portal" } },
  lumos: { load: () => import("../spells/lumos"), metadata: { name: "Lumos", description: "Una luz revela una pradera bajo las estrellas.", composition: "starry-night", duration: 6_000, animation: "glow", transition: "fade" } },
  nox: { load: () => import("../spells/nox"), metadata: { name: "Nox", description: "Un jardín lunar emerge de la oscuridad.", composition: "moonlit-garden", duration: 5_000, animation: "starlight", transition: "fade" } },
  accio: { load: () => import("../spells/accio"), metadata: { name: "Accio", description: "Pétalos silvestres se reúnen desde la pradera.", composition: "wildflower-meadow", duration: 5_000, animation: "petals", transition: "bloom" } },
  expecto: { load: () => import("../spells/expecto"), metadata: { name: "Expecto", description: "Un cerezo luminoso se forma entre partículas.", composition: "cherry-blossom", duration: 12_000, animation: "starlight", transition: "bloom" } },
  floreus: { load: () => import("../spells/floreus"), metadata: { name: "Floreus", description: "Un jardín de rosas despierta en floración.", composition: "rose-garden", duration: 7_000, animation: "bloom", transition: "bloom" } },
}

export class SpellRegistry {
  private readonly loaders = new Map<string, { id: SpellId; load: SpellLoader; metadata: SpellMetadata }>()

  constructor() {
    for (const [command, entry] of Object.entries(spellLoaders)) {
      this.register(command, entry.load, entry.metadata)
    }
  }

  register(command: string, load: SpellLoader, metadata: Partial<SpellMetadata> = {}) {
    const normalized = normalizeCommand(command)
    if (!normalized) throw new Error("Spell commands must not be empty.")
    if (this.loaders.has(normalized)) {
      throw new Error(`A spell is already registered for "${normalized}".`)
    }
    const id = normalized.toLowerCase()
    this.loaders.set(normalized, { id, load, metadata: completeMetadata(command, metadata) })
  }

  resolve(command: string) {
    return this.loaders.get(normalizeCommand(command))?.id ?? null
  }

  load(id: SpellId) {
    const entry = [...this.loaders.values()].find((spell) => spell.id === id)
    if (!entry) throw new Error(`No experience is registered for "${id}".`)
    return entry.load()
  }

  getMetadata(id: SpellId) {
    const entry = [...this.loaders.values()].find((spell) => spell.id === id)
    if (!entry) throw new Error(`No experience is registered for "${id}".`)
    return entry.metadata
  }

  registerCustom(definition: CustomSpellDefinition) {
    if (!validateCustomSpell(definition)) {
      throw new Error("Custom spell definition is invalid.")
    }
    const command = normalizeCommand(definition.keyword)
    if (!command) throw new Error("Spell commands must not be empty.")
    if (this.loaders.has(command)) {
      throw new Error(`A spell is already registered for "${command}".`)
    }
    this.loaders.set(command, {
      id: command.toLowerCase(),
      load: async () => {
        const { createCustomSpellModule } = await import("../spells/customSpell.ts")
        return createCustomSpellModule(definition)
      },
      metadata: {
        name: definition.name,
        description: definition.description,
        composition: definition.composition,
        duration: definition.duration,
        technology: definition.technology,
        decorations: definition.decorations,
        animation: definition.animation,
        speed: definition.speed,
        effects: definition.effects,
        transition: definition.transition,
        customSpell: definition,
      },
    })
  }

  removeCustom(id: SpellId) {
    const entry = [...this.loaders.entries()].find(([, spell]) => spell.id === id)
    if (!entry || !entry[1].metadata.customSpell) return false
    return this.loaders.delete(entry[0])
  }
}

function completeMetadata(command: string, metadata: Partial<SpellMetadata>): SpellMetadata {
  return {
    name: metadata.name ?? command,
    description: metadata.description ?? "Una experiencia en el jardín.",
    composition: metadata.composition ?? "moonlit-garden",
    duration: metadata.duration ?? 6_000,
    technology: metadata.technology ?? "Three.js + GSAP",
    decorations: metadata.decorations ?? DEFAULT_DECORATIONS,
    animation: metadata.animation ?? "glow",
    speed: metadata.speed ?? 1,
    effects: metadata.effects ?? true,
    transition: metadata.transition ?? "fade",
    ...(metadata.customSpell ? { customSpell: metadata.customSpell } : {}),
  }
}

export function normalizeCommand(command: string) {
  return command.trim().normalize("NFKC").toLocaleUpperCase("en-US")
}
