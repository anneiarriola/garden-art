import type { CustomSpellDefinition } from "../types/customSpell.ts"
import {
  USER_SPELL_STORAGE_KEY,
  validateCustomSpell,
} from "../types/customSpell.ts"

export class CustomSpellStorage {
  list() {
    const raw = localStorage.getItem(USER_SPELL_STORAGE_KEY)
    if (raw === null) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every(validateCustomSpell)) {
      throw new Error("Saved spell data is invalid.")
    }
    return parsed as CustomSpellDefinition[]
  }

  save(spells: readonly CustomSpellDefinition[]) {
    if (!spells.every(validateCustomSpell)) throw new Error("Cannot save invalid spells.")
    localStorage.setItem(USER_SPELL_STORAGE_KEY, JSON.stringify(spells))
  }
}
