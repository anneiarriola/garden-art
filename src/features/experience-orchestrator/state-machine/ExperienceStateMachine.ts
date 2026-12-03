import type { SpellId } from "../../secret-experiences/types/spell"

export type ExperienceState =
  | { stage: "SPELL_INPUT"; error: string | null }
  | { stage: "SPELL_VALIDATING"; command: string }
  | { stage: "SPELL_ANIMATION"; spellId: SpellId }
  | { stage: "SPELL_TRANSITION"; spellId: SpellId }
  | { stage: "ASCII_REVEAL"; spellId: SpellId }
  | { stage: "ASCII_EXPERIENCE"; spellId: SpellId }
  | { stage: "RETURNING" }

export type ExperienceAction =
  | { type: "SUBMIT"; command: string }
  | { type: "VALID"; spellId: SpellId }
  | { type: "INVALID" }
  | { type: "ANIMATION_COMPLETE" }
  | { type: "TRANSITION_COMPLETE" }
  | { type: "ASCII_READY" }
  | { type: "RETURN" }
  | { type: "HOME" }

export function transitionExperience(
  state: ExperienceState,
  action: ExperienceAction,
): ExperienceState {
  switch (action.type) {
    case "SUBMIT":
      return state.stage === "SPELL_INPUT" && action.command.trim()
        ? { stage: "SPELL_VALIDATING", command: action.command }
        : state
    case "VALID":
      return state.stage === "SPELL_VALIDATING"
        ? { stage: "SPELL_ANIMATION", spellId: action.spellId }
        : state
    case "INVALID":
      return state.stage === "SPELL_VALIDATING"
        ? { stage: "SPELL_INPUT", error: "El jardín no reconoce ese hechizo." }
        : state
    case "ANIMATION_COMPLETE":
      return state.stage === "SPELL_ANIMATION"
        ? { stage: "SPELL_TRANSITION", spellId: state.spellId }
        : state
    case "TRANSITION_COMPLETE":
      return state.stage === "SPELL_TRANSITION"
        ? { stage: "ASCII_REVEAL", spellId: state.spellId }
        : state
    case "ASCII_READY":
      return state.stage === "ASCII_REVEAL"
        ? { stage: "ASCII_EXPERIENCE", spellId: state.spellId }
        : state
    case "RETURN":
      return state.stage === "SPELL_ANIMATION" ||
        state.stage === "SPELL_TRANSITION" ||
        state.stage === "ASCII_REVEAL" ||
        state.stage === "ASCII_EXPERIENCE"
        ? { stage: "RETURNING" }
        : state
    case "HOME":
      return state.stage === "RETURNING" || state.stage === "SPELL_INPUT"
        ? { stage: "SPELL_INPUT", error: null }
        : state
  }
}

export class ExperienceStateMachine {
  private state: ExperienceState = { stage: "SPELL_INPUT", error: null }
  private readonly listeners = new Set<() => void>()

  getSnapshot = () => this.state

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispatch(action: ExperienceAction) {
    const next = transitionExperience(this.state, action)
    if (next === this.state) return false
    this.state = next
    for (const listener of this.listeners) listener()
    return true
  }
}
