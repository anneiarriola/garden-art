import type { GardenSnapshot, SpellEventMap } from "../types/events"

type EventName = keyof SpellEventMap

export class SpellEventBus {
  private readonly subscribers: {
    "garden:snapshot": Set<(payload: GardenSnapshot) => void>
    "experience:started": Set<(payload: SpellEventMap["experience:started"]) => void>
    "experience:finished": Set<(payload: SpellEventMap["experience:finished"]) => void>
    "experience:ended": Set<(payload: SpellEventMap["experience:ended"]) => void>
  } = {
    "garden:snapshot": new Set(),
    "experience:started": new Set(),
    "experience:finished": new Set(),
    "experience:ended": new Set(),
  }

  on<K extends EventName>(event: K, listener: (payload: SpellEventMap[K]) => void) {
    const listeners = this.subscribers[event] as Set<(payload: SpellEventMap[K]) => void>
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  emit<K extends EventName>(event: K, payload: SpellEventMap[K]) {
    const listeners = this.subscribers[event] as Set<(payload: SpellEventMap[K]) => void>
    for (const listener of listeners) listener(payload)
  }
}
