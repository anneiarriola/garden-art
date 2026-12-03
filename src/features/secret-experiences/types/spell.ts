import type {
  PerspectiveCamera,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three"
import type { SpellEventBus } from "../services/SpellEventBus"
import type { GardenSnapshot } from "./events"

export type SpellId = string

export type SpellContext = {
  scene: Scene
  camera: PerspectiveCamera
  renderer: WebGLRenderer
  pointer: Vector2
  reducedMotion: boolean
  events: SpellEventBus
  garden: GardenSnapshot
  animations: {
    timeline(): GSAPTimeline
  }
}

export interface SpellExperience {
  readonly id: SpellId
  activate(context: SpellContext): void | Promise<void>
  update(delta: number, context: SpellContext): void
  deactivate(): void
  dispose(): void
}

export type SpellModule = {
  createSpell(): SpellExperience
}

export type SpellLoader = () => Promise<SpellModule>
