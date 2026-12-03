import {
  ACESFilmicToneMapping,
  Color,
  PerspectiveCamera,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three"
import type { SpellContext } from "../types/spell"
import type { GardenSnapshot } from "../types/events"
import type { SpellEventBus } from "../services/SpellEventBus"
import { disposeObjectTree } from "../effects/disposeObject"

export class ThreeSceneManager {
  private renderer: WebGLRenderer | null = null
  private webglUnavailable = false
  private scene: Scene | null = null
  private camera: PerspectiveCamera | null = null
  private context: SpellContext | null = null
  private resizeObserver: ResizeObserver | null = null
  private frameId = 0
  private previousFrame = 0
  private readonly pointer = new Vector2()
  private readonly handlePointerMove = (event: PointerEvent) => {
    const renderer = this.renderer
    if (!renderer) return
    const bounds = renderer.domElement.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    this.pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    )
  }

  initialize(
    container: HTMLElement,
    reducedMotion: boolean,
    animations: SpellContext["animations"],
    events: SpellEventBus,
    garden: GardenSnapshot,
  ): SpellContext {
    if (this.context) throw new Error("A Three.js experience is already initialized.")
    if (this.webglUnavailable) throw new Error("WebGL is unavailable in this browser.")
    if (!this.renderer) {
      try {
        this.renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" })
      } catch (error) {
        this.webglUnavailable = true
        throw error
      }
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      this.renderer.toneMapping = ACESFilmicToneMapping
      this.renderer.toneMappingExposure = 1.15
      this.renderer.setClearColor(new Color("#05070c"), 0)
    }
    container.appendChild(this.renderer.domElement)
    this.scene = new Scene()
    this.camera = new PerspectiveCamera(38, 1, 0.1, 100)
    this.camera.position.set(0, 0, 12)
    this.context = {
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      pointer: this.pointer,
      reducedMotion,
      events,
      garden,
      animations,
    }
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.renderer.domElement.addEventListener("pointermove", this.handlePointerMove, { passive: true })
    this.resize()
    return this.context
  }

  start(update: (delta: number) => void, context: SpellContext) {
    if (!this.renderer || !this.scene) throw new Error("Three.js must be initialized before rendering.")
    const camera = this.camera
    if (!camera) throw new Error("Three.js camera is not initialized.")
    this.previousFrame = 0
    const render = (now: number) => {
      if (!this.renderer || !this.scene) return
      const delta = this.previousFrame ? Math.min((now - this.previousFrame) / 1000, 0.1) : 0
      this.previousFrame = now
      update(delta)
      this.renderer.render(this.scene, camera)
      this.frameId = window.requestAnimationFrame(render)
    }
    if (context.reducedMotion) {
      update(0)
      this.renderer.render(this.scene, camera)
      return
    }
    this.frameId = window.requestAnimationFrame(render)
  }

  stop() {
    if (this.frameId) window.cancelAnimationFrame(this.frameId)
    this.frameId = 0
    this.previousFrame = 0
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    this.renderer?.domElement.removeEventListener("pointermove", this.handlePointerMove)
    if (this.scene) disposeObjectTree(this.scene)
    this.renderer?.renderLists.dispose()
    this.scene = null
    this.camera = null
    this.context = null
    this.pointer.set(0, 0)
  }

  dispose() {
    this.stop()
    this.renderer?.dispose()
    this.renderer?.domElement.remove()
    this.renderer = null
  }

  private resize() {
    if (!this.renderer || !this.camera) return
    const container = this.renderer.domElement.parentElement
    if (!container) return
    const { clientWidth: width, clientHeight: height } = container
    if (!width || !height) return
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }
}
