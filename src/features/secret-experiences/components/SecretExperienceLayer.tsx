import { useEffect, useRef, useState } from "react"
import type { RefObject } from "react"
import type { SpellId } from "../types/spell"
import type { GardenSnapshot } from "../types/events"
import { AnimationManager } from "../engine/AnimationManager"
import { ThreeSceneManager } from "../engine/ThreeSceneManager"
import { ExperienceManager } from "../services/ExperienceManager"
import { SpellEventBus } from "../services/SpellEventBus"

type Props = {
  id: SpellId
  reducedMotion: boolean
  manager: ExperienceManager
  events: SpellEventBus
  garden: GardenSnapshot
  sceneManagerRef: RefObject<ThreeSceneManager | null>
  onClose: () => void
  onReady: () => void
}

export function SecretExperienceLayer({
  id,
  reducedMotion,
  manager,
  events,
  garden,
  sceneManagerRef,
  onClose,
  onReady,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const exitRef = useRef<HTMLButtonElement>(null)
  const reducedMotionRef = useRef(reducedMotion)
  const webglUnavailableRef = useRef(false)
  const [webglUnavailable, setWebglUnavailable] = useState(false)

  useEffect(() => {
    reducedMotionRef.current = reducedMotion
  }, [reducedMotion])

  useEffect(() => {
    exitRef.current?.focus()
    const host = hostRef.current
    if (!host) return

    let cancelled = false
    const animations = new AnimationManager()
    const sceneManager = sceneManagerRef.current ?? new ThreeSceneManager()
    sceneManagerRef.current = sceneManager

    const run = async () => {
      if (webglUnavailableRef.current) {
        setWebglUnavailable(true)
        onReady()
        return
      }
      try {
        if (manager.active === null) manager.begin(id, false)
        if (manager.active !== id) throw new Error("Ya hay otra experiencia secreta en curso.")
        const context = sceneManager.initialize(
          host,
          reducedMotionRef.current,
          { timeline: () => animations.timeline() },
          events,
          garden,
        )
        await manager.activate(id, context)
        if (cancelled) return
        sceneManager.start((delta) => manager.update(delta, context), context)
        onReady()
      } catch (error) {
        webglUnavailableRef.current = true
        console.warn("WebGL no está disponible; se usará la alternativa visual.", error)
        animations.dispose()
        sceneManager.stop()
        if (!cancelled) {
          setWebglUnavailable(true)
          onReady()
        }
      }
    }

    void run()
    return () => {
      cancelled = true
      animations.dispose()
      manager.deactivate(false)
      sceneManager.stop()
    }
  }, [events, garden, id, manager, onReady, sceneManagerRef])

  return (
    <section
      className={`secret-experience${webglUnavailable ? " is-fallback" : ""}${reducedMotion ? " is-still" : ""}`}
      data-spell={id}
      aria-label="Experiencia visual secreta"
      aria-modal="true"
      role="dialog"
    >
      <div className="secret-experience-renderer" ref={hostRef} />
      {webglUnavailable && <div className="secret-fallback-orb" aria-hidden="true" />}
      <p className="secret-experience-hint">ESC <span aria-hidden="true">·</span> VOLVER AL JARDÍN</p>
      <button ref={exitRef} className="secret-experience-exit" type="button" onClick={onClose} aria-label="Volver al jardín">
        <span aria-hidden="true">×</span>
        <span className="sr-only">Volver al jardín</span>
      </button>
      {webglUnavailable && (
        <p className="secret-experience-fallback-note" role="status">
          La noche responde de una forma más sutil.
        </p>
      )}
    </section>
  )
}
