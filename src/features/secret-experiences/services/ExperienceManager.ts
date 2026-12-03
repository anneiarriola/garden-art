import type { SpellContext, SpellExperience, SpellId } from "../types/spell"
import { SpellEventBus } from "./SpellEventBus.ts"
import { SpellRegistry } from "./SpellRegistry.ts"

export class ExperienceManager {
  private activeId: SpellId | null = null
  private activeExperience: SpellExperience | null = null
  private generation = 0
  private readonly registry: SpellRegistry
  private readonly events: SpellEventBus

  constructor(registry: SpellRegistry, events: SpellEventBus) {
    this.registry = registry
    this.events = events
    this.events.on("experience:finished", ({ id }) => {
      if (this.activeId === id) this.deactivate()
    })
  }

  get active() {
    return this.activeId
  }

  begin(id: SpellId, notify = true) {
    if (this.activeId !== null) return false
    this.generation += 1
    this.activeId = id
    if (notify) this.events.emit("experience:started", { id })
    return true
  }

  async activate(id: SpellId, context: SpellContext) {
    const generation = this.generation
    if (this.activeId !== id) {
      throw new Error("The requested experience has not been reserved.")
    }

    const module = await this.registry.load(id)
    if (this.activeId !== id || this.generation !== generation) return

    const experience = module.createSpell()
    if (experience.id !== id) {
      experience.dispose()
      throw new Error(`Experience module "${id}" returned a mismatched id.`)
    }
    this.activeExperience = experience
    try {
      await experience.activate(context)
    } catch (error) {
      this.deactivate()
      throw error
    }
  }

  update(delta: number, context: SpellContext) {
    this.activeExperience?.update(delta, context)
  }

  deactivate(notify = true) {
    this.generation += 1
    const endedId = this.activeId
    this.activeId = null
    if (notify && endedId) this.events.emit("experience:ended", { id: endedId })
    const experience = this.activeExperience
    this.activeExperience = null
    if (!experience) return

    try {
      experience.deactivate()
    } catch (error) {
      console.error("Secret experience deactivation failed.", error)
    } finally {
      try {
        experience.dispose()
      } catch (error) {
        console.error("Secret experience disposal failed.", error)
      }
    }
  }
}
