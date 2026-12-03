import type { SpellId } from "../../secret-experiences/types/spell.ts"
import { SpellDetector } from "../../secret-experiences/services/SpellDetector.ts"
import { SpellRegistry } from "../../secret-experiences/services/SpellRegistry.ts"
import {
  ExperienceStateMachine,
} from "../state-machine/ExperienceStateMachine.ts"

export class ExperienceOrchestrator {
  readonly machine = new ExperienceStateMachine()
  private readonly detector: SpellDetector
  private readonly registry: SpellRegistry

  constructor(
    detector: SpellDetector,
    registry: SpellRegistry,
  ) {
    this.detector = detector
    this.registry = registry
  }

  submit(command: string): SpellId | null {
    if (!this.machine.dispatch({ type: "SUBMIT", command })) return null
    const id = this.detector.detect(command)
    if (!id) {
      this.machine.dispatch({ type: "INVALID" })
      return null
    }
    this.machine.dispatch({ type: "VALID", spellId: id })
    return id
  }

  compositionFor(id: SpellId) {
    return this.registry.getMetadata(id).composition
  }

  animationDuration(id: SpellId) {
    return this.registry.getMetadata(id).duration
  }

  transitionFor(id: SpellId) {
    return this.registry.getMetadata(id).transition
  }
}
