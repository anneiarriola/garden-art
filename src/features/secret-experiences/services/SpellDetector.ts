import type { SpellId } from "../types/spell"
import { SpellRegistry } from "./SpellRegistry.ts"

const editableSelector = [
  "input",
  "textarea",
  "select",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='textbox']",
].join(",")

export class SpellDetector {
  private readonly registry: SpellRegistry

  constructor(registry: SpellRegistry) {
    this.registry = registry
  }

  detect(command: string): SpellId | null {
    return this.registry.resolve(command)
  }

  canOpenFrom(target: EventTarget | null) {
    if (!target || !("closest" in target) || typeof target.closest !== "function") return true
    return !target.closest(editableSelector)
  }
}
