import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { CSSProperties, FormEvent } from "react"
import { gsap } from "gsap"
import { ExperienceManager } from "./features/secret-experiences/services/ExperienceManager"
import { SpellDetector } from "./features/secret-experiences/services/SpellDetector"
import { SpellEventBus } from "./features/secret-experiences/services/SpellEventBus"
import { SpellRegistry } from "./features/secret-experiences/services/SpellRegistry"
import { CustomSpellStorage } from "./features/secret-experiences/services/CustomSpellStorage"
import type { CustomSpellDefinition } from "./features/secret-experiences/types/customSpell"
import {
  BASE_COMPOSITIONS,
  validateCustomSpell,
} from "./features/secret-experiences/types/customSpell"
import {
  DEFAULT_DECORATIONS,
  isDecorationId,
} from "./features/ascii-garden/decorativeElements"
import type { DecorationId } from "./features/ascii-garden/decorativeElements"
import { CustomSpellWorkshop } from "./features/secret-experiences/components/CustomSpellWorkshop"
import type { ThreeSceneManager } from "./features/secret-experiences/engine/ThreeSceneManager"
import type { SpellGardenId } from "./features/ascii-garden/types"
import { ExperienceOrchestrator } from "./features/experience-orchestrator/services/ExperienceOrchestrator"
import { useExperienceOrchestrator } from "./features/experience-orchestrator/hooks/useExperienceOrchestrator"
import "./features/experience-orchestrator/experience.css"
import "./features/secret-experiences/components/secret-experiences.css"
import "./App.css"

const GardenCanvas = lazy(() =>
  import("./components/GardenCanvas").then((module) => ({ default: module.GardenCanvas })),
)

const SecretExperienceLayer = lazy(() =>
  import("./features/secret-experiences/components/SecretExperienceLayer").then(
    (module) => ({ default: module.SecretExperienceLayer }),
  ),
)

const EternalMeadowExperience = lazy(() =>
  import("./features/cinematic/EternalMeadowExperience").then(
    (module) => ({ default: module.EternalMeadowExperience }),
  ),
)

const InterstellarExperience = lazy(() =>
  import("./features/cinematic/InterstellarExperience").then(
    (module) => ({ default: module.InterstellarExperience }),
  ),
)

export type GardenStyle =
  | "ascii"
  | "dense"
  | "dots"
  | "binary"
  | "blocks"
  | "dither"
  | "monochrome"

export type GardenPalette = "moonlit" | "aurora" | "wildfire"
export type GardenScene = "moonflower" | "forest" | SpellGardenId

const styles: { id: GardenStyle; label: string }[] = [
  { id: "ascii", label: "ASCII clásico" },
  { id: "dense", label: "ASCII denso" },
  { id: "dots", label: "Puntos" },
  { id: "binary", label: "Binario" },
  { id: "blocks", label: "Bloques" },
  { id: "dither", label: "Tramado" },
  { id: "monochrome", label: "Monocromo" },
]

const palettes: { id: GardenPalette; label: string; colors: string[] }[] = [
  { id: "moonlit", label: "Luz lunar", colors: ["#6e94d4", "#d9d3ad", "#a4c9bd"] },
  { id: "aurora", label: "Aurora", colors: ["#55b8a8", "#c5e0b5", "#b8a8ed"] },
  { id: "wildfire", label: "Flores silvestres", colors: ["#e6a76d", "#e7b6c4", "#b8d09d"] },
]

const sceneCopy: Record<GardenScene, { title: string; description: string }> = {
  moonflower: { title: "Un jardín para la luna", description: "Toca el jardín para despertar las luciérnagas." },
  forest: { title: "Fogata en el bosque", description: "Toca el jardín para esparcir chispas entre los pinos." },
  "carnation-garden": { title: "Jardín de claveles", description: "Toca el jardín y despierta sus pequeñas luces." },
  "starry-night": { title: "Noche estrellada", description: "Toca el jardín y despierta sus pequeñas luces." },
  "moonlit-garden": { title: "Jardín a la luz de la luna", description: "Toca el jardín y despierta sus pequeñas luces." },
  "wildflower-meadow": { title: "Pradera en flor", description: "Toca el jardín y despierta sus pequeñas luces." },
  "cherry-blossom": { title: "El cerezo", description: "Toca el jardín y despierta sus pequeñas luces." },
  "rose-garden": { title: "Jardín de rosas", description: "Toca el jardín y despierta sus pequeñas luces." },
}

type SavedGarden = {
  scene: GardenScene
  seed: number
  style: GardenStyle
  palette: GardenPalette
  density: number
  brightness: number
  speed: number
  gridColumns: number
  effects: boolean
  decorations?: DecorationId[]
  customSpellId?: string | null
}

function isSavedGarden(value: unknown): value is SavedGarden {
  if (!value || typeof value !== "object") return false
  const saved = value as Partial<SavedGarden>
  return (
    ["moonflower", "forest", "carnation-garden", "starry-night", "moonlit-garden", "wildflower-meadow", "cherry-blossom", "rose-garden"].includes(String(saved.scene)) &&
    styles.some((item) => item.id === saved.style) &&
    palettes.some((item) => item.id === saved.palette) &&
    Number.isInteger(saved.seed) &&
    Number.isFinite(saved.density) &&
    Number.isFinite(saved.brightness) &&
    Number.isFinite(saved.speed) &&
    Number.isInteger(saved.gridColumns) &&
    typeof saved.effects === "boolean" &&
    typeof saved.density === "number" &&
    saved.density >= 25 &&
    saved.density <= 100 &&
    typeof saved.brightness === "number" &&
    saved.brightness >= 20 &&
    saved.brightness <= 100 &&
    typeof saved.speed === "number" &&
    saved.speed >= 0.35 &&
    saved.speed <= 1.8 &&
    typeof saved.gridColumns === "number" &&
    saved.gridColumns >= 50 &&
    saved.gridColumns <= 150 &&
    (saved.decorations === undefined ||
      (Array.isArray(saved.decorations) && saved.decorations.every(isDecorationId))) &&
    (saved.customSpellId === undefined ||
      saved.customSpellId === null ||
      typeof saved.customSpellId === "string")
  )
}

function App() {
  const [secretServices] = useState(() => {
    const registry = new SpellRegistry()
    const events = new SpellEventBus()
    const detector = new SpellDetector(registry)
    const storage = new CustomSpellStorage()
    const customSpells: CustomSpellDefinition[] = []
    try {
      for (const spell of storage.list()) {
        try {
          registry.registerCustom(spell)
          customSpells.push(spell)
        } catch (error) {
          console.error(`No se pudo registrar el hechizo guardado "${spell.name}".`, error)
        }
      }
    } catch (error) {
      console.error("No se pudieron cargar los hechizos guardados.", error)
    }
    return {
      registry,
      detector,
      orchestrator: new ExperienceOrchestrator(detector, registry),
      experienceManager: new ExperienceManager(registry, events),
      storage,
      customSpells,
      events,
    }
  })
  const sceneManagerRef = useRef<ThreeSceneManager | null>(null)
  const [command, setCommand] = useState("")
  const [customSpells, setCustomSpells] = useState(secretServices.customSpells)
  const [selectedCustomSpell, setSelectedCustomSpell] = useState<CustomSpellDefinition | null>(null)
  const [selectedDecorations, setSelectedDecorations] = useState<readonly DecorationId[]>(DEFAULT_DECORATIONS)
  const [showSettings, setShowSettings] = useState(false)
  const [showWorkshop, setShowWorkshop] = useState(false)
  const [experienceMode, setExperienceMode] = useState<"ascii" | "eternal" | "interstellar">("ascii")

  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [style, setStyle] = useState<GardenStyle>("ascii")
  const [palette, setPalette] = useState<GardenPalette>("moonlit")
  const [scene, setScene] = useState<GardenScene>("moonflower")
  const [density, setDensity] = useState(72)
  const [brightness, setBrightness] = useState(58)
  const [gridColumns, setGridColumns] = useState(108)
  const [restartKey, setRestartKey] = useState(0)
  const [effects, setEffects] = useState(true)
  const [seed, setSeed] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )
  const [gardenMessage, setGardenMessage] = useState("")
  const [gardenRendered, setGardenRendered] = useState(false)
  const [animationReady, setAnimationReady] = useState(false)
  const previousReducedMotionRef = useRef(reducedMotion)
  const { state, submit } = useExperienceOrchestrator(
    secretServices.orchestrator,
    reducedMotion,
    animationReady,
  )
  const isGardenVisible = state.stage === "ASCII_REVEAL" || state.stage === "ASCII_EXPERIENCE"
  const activeSpell = state.stage === "SPELL_ANIMATION" ? state.spellId : null
  const spellId = state.stage === "SPELL_ANIMATION" ||
    state.stage === "SPELL_TRANSITION" ||
    state.stage === "ASCII_REVEAL" ||
    state.stage === "ASCII_EXPERIENCE"
    ? state.spellId
    : null

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReducedMotion(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])

  useEffect(() => {
    const update = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", update)
    return () => document.removeEventListener("fullscreenchange", update)
  }, [])

  useEffect(() => () => {
    secretServices.experienceManager.deactivate(false)
    sceneManagerRef.current?.dispose()
  }, [secretServices])

  useEffect(() => {
    if (state.stage !== "RETURNING") return
    const returnHome = gsap.delayedCall(reducedMotion ? 0.1 : 0.65, () => {
      secretServices.orchestrator.machine.dispatch({ type: "HOME" })
      setCommand("")
      setGardenRendered(false)
      setAnimationReady(false)
      setShowSettings(false)
      setShowWorkshop(false)
    })
    return () => {
      returnHome.kill()
    }
  }, [reducedMotion, secretServices, state])

  useEffect(() => {
    if (state.stage !== "ASCII_REVEAL" || !gardenRendered) return
    const reveal = gsap.delayedCall(reducedMotion ? 0.15 : 1.4, () => {
      secretServices.orchestrator.machine.dispatch({ type: "ASCII_READY" })
    })
    return () => {
      reveal.kill()
    }
  }, [gardenRendered, reducedMotion, secretServices, state])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (showWorkshop) {
        event.preventDefault()
        setShowWorkshop(false)
        return
      }
      if (showSettings) {
        event.preventDefault()
        setShowSettings(false)
        return
      }
      if (experienceMode !== "ascii") {
        event.preventDefault()
        setExperienceMode("ascii")
        return
      }
      if (state.stage === "SPELL_ANIMATION" ||
          state.stage === "SPELL_TRANSITION" ||
          state.stage === "ASCII_REVEAL" ||
          state.stage === "ASCII_EXPERIENCE") {
        event.preventDefault()
        secretServices.orchestrator.machine.dispatch({ type: "RETURN" })
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [experienceMode, secretServices, showSettings, showWorkshop, state])

  useEffect(() => {
    if (
      !previousReducedMotionRef.current &&
      reducedMotion &&
      state.stage === "SPELL_ANIMATION"
    ) {
      secretServices.orchestrator.machine.dispatch({ type: "RETURN" })
    }
    previousReducedMotionRef.current = reducedMotion
  }, [reducedMotion, secretServices, state.stage])

  useEffect(() => {
    if (!activeSpell) return
    const bodyOverflow = document.body.style.overflow
    const documentOverflow = document.documentElement.style.overflow
    document.body.style.overflow = "hidden"
    document.documentElement.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = bodyOverflow
      document.documentElement.style.overflow = documentOverflow
    }
  }, [activeSpell])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch (fullscreenError) {
      console.error("No se pudo cambiar el modo de pantalla completa.", fullscreenError)
    }
  }, [])

  const regenerate = useCallback(() => {
    setSeed((current) => current + 1)
  }, [])

  const motionDisabled = reducedMotion || !playing
  const gardenSnapshot = useMemo(
    () => ({ scene, style, palette, density, brightness, effects, playing, seed }),
    [scene, style, palette, density, brightness, effects, playing, seed],
  )

  useEffect(() => {
    secretServices.events.emit("garden:snapshot", gardenSnapshot)
  }, [gardenSnapshot, secretServices])

  const handleSpellSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const spell = submit(command)
    if (spell) {
      const metadata = secretServices.registry.getMetadata(spell)
      setGardenRendered(false)
      setAnimationReady(false)
      setScene(metadata.composition)
      setSelectedCustomSpell(metadata.customSpell ?? null)
      setSelectedDecorations(metadata.decorations)
      setGardenMessage(metadata.description)
      setCommand("")
    }
  }

  const saveCustomSpell = (spell: CustomSpellDefinition, previousId: string | null) => {
    if (!validateCustomSpell(spell)) return "La definición del hechizo no es válida."
    const collision = secretServices.registry.resolve(spell.keyword)
    if (collision && collision !== previousId) return "Esa palabra de activación ya está en uso."
    const previous = previousId
      ? customSpells.find((entry) => entry.id === previousId) ?? null
      : null
    const next = customSpells.filter((entry) => entry.id !== previousId).concat(spell)
    if (previousId) secretServices.registry.removeCustom(previousId)
    try {
      secretServices.registry.registerCustom(spell)
      secretServices.storage.save(next)
      setCustomSpells(next)
      setGardenMessage(`«${spell.name}» ya está disponible en la pantalla de inicio.`)
      return null
    } catch (error) {
      secretServices.registry.removeCustom(spell.id)
      if (previous) secretServices.registry.registerCustom(previous)
      console.error("No se pudo guardar el hechizo personalizado.", error)
      return "No se pudo guardar el hechizo en este dispositivo."
    }
  }

  const deleteCustomSpell = (id: string) => {
    const previous = customSpells.find((spell) => spell.id === id)
    const next = customSpells.filter((spell) => spell.id !== id)
    secretServices.registry.removeCustom(id)
    try {
      secretServices.storage.save(next)
      setCustomSpells(next)
      if (selectedCustomSpell?.id === id) setSelectedCustomSpell(null)
      setGardenMessage("Hechizo eliminado de este dispositivo.")
      return null
    } catch (error) {
      if (previous) secretServices.registry.registerCustom(previous)
      console.error("No se pudo eliminar el hechizo personalizado.", error)
      return "No se pudo eliminar el hechizo de este dispositivo."
    }
  }

  const restoreGarden = () => {
    try {
      const saved = localStorage.getItem("secret-garden:save")
      if (!saved) {
        setGardenMessage("Todavía no hay un jardín guardado en este dispositivo.")
        return
      }
      const parsed: unknown = JSON.parse(saved)
      if (!isSavedGarden(parsed)) throw new Error("La configuración del jardín guardado no es válida.")
      setScene(parsed.scene)
      setSeed(parsed.seed)
      setStyle(parsed.style)
      setPalette(parsed.palette)
      setDensity(parsed.density)
      setBrightness(parsed.brightness)
      setSpeed(parsed.speed)
      setGridColumns(parsed.gridColumns)
      setEffects(parsed.effects)
      const restoredId = parsed.customSpellId
        ? secretServices.registry.resolve(parsed.customSpellId)
        : null
      const restoredCustom = restoredId
        ? secretServices.registry.getMetadata(restoredId).customSpell ?? null
        : null
      setSelectedCustomSpell(restoredCustom)
      setSelectedDecorations(
        parsed.decorations ??
        restoredCustom?.decorations ??
        DEFAULT_DECORATIONS,
      )
      setGardenMessage("Jardín guardado restaurado.")
    } catch (error) {
      console.error("No se pudo restaurar la configuración del jardín.", error)
      setGardenMessage("No se pudo restaurar el jardín guardado.")
    }
  }

  const onGardenReady = useCallback(() => {
    setGardenRendered(true)
  }, [])

  const onAnimationReady = useCallback(() => {
    setAnimationReady(true)
  }, [])
  const returnHome = useCallback(() => {
    secretServices.orchestrator.machine.dispatch({ type: "RETURN" })
  }, [secretServices])

  const exportGarden = () => {
    const canvas = document.querySelector<HTMLCanvasElement>(".garden-canvas")
    if (!canvas) {
      setGardenMessage("El jardín todavía no está listo para exportar.")
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        setGardenMessage("No se pudo exportar el jardín.")
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `jardin-secreto-${scene}.png`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
      setGardenMessage("Jardín exportado.")
    }, "image/png")
  }

  const saveGarden = () => {
    try {
      localStorage.setItem("secret-garden:save", JSON.stringify({
        scene,
        seed,
        style,
        palette,
        density,
        brightness,
        speed,
        gridColumns,
        effects,
        decorations: [...selectedDecorations],
        customSpellId: selectedCustomSpell?.id ?? null,
      }))
      setGardenMessage("Configuración guardada en este dispositivo.")
    } catch (error) {
      console.error("No se pudo guardar la configuración del jardín.", error)
      setGardenMessage("No se pudo guardar la configuración en este dispositivo.")
    }
  }

  return (
    <main className="moonflower">
      {state.stage === "SPELL_INPUT" || state.stage === "SPELL_VALIDATING" ? (
        <section className="spell-welcome" aria-labelledby="welcome-title">
          <div className="welcome-atmosphere" aria-hidden="true">
            <span className="welcome-orb welcome-orb-one" />
            <span className="welcome-orb welcome-orb-two" />
            <span className="welcome-star">✧</span>
          </div>
          <div className="welcome-content">
            <p className="welcome-kicker">UN RINCÓN ENTRE DOS MUNDOS</p>
              <h1 id="welcome-title">Jardín Secreto</h1>
              <p className="welcome-subtitle">Todo comienza con un hechizo.</p>
            <form className="spell-entry-form" onSubmit={handleSpellSubmit}>
              <label className="sr-only" htmlFor="spell-entry">Ingresa un hechizo</label>
              <input
                autoFocus
                id="spell-entry"
                name="spell"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="Ingresa un hechizo..."
                value={command}
                onChange={(event) => setCommand(event.target.value)}
                disabled={state.stage === "SPELL_VALIDATING"}
              />
              <button type="submit" disabled={!command.trim() || state.stage === "SPELL_VALIDATING"}>
                <span>Invocar</span><span aria-hidden="true">↗</span>
              </button>
            </form>
            <p className="spell-entry-message" role="status" aria-live="polite">
              {state.stage === "SPELL_INPUT" ? state.error : ""}
            </p>
          </div>
          <span className="welcome-footer">JARDÍN BOTÁNICO · N.º 01</span>
        </section>
      ) : null}
      {state.stage === "SPELL_TRANSITION" || state.stage === "RETURNING" ? (
        <div className="spell-transition-curtain" aria-hidden="true" />
      ) : null}
      {isGardenVisible && spellId ? (
      <div
        className={`garden-content${state.stage === "ASCII_REVEAL" ? " is-revealing" : ""}${experienceMode !== "ascii" ? " is-cinematic" : ""}`}
      >
      <section id="garden" className="hero-section" aria-label="Jardín ASCII animado e interactivo">
        <Suspense fallback={<div className="ascii-loading" role="status">El jardín está tomando forma...</div>}>
        {experienceMode === "eternal" ? (
          <EternalMeadowExperience
            reducedMotion={reducedMotion}
            onClose={() => setExperienceMode("ascii")}
          />
        ) : experienceMode === "interstellar" ? (
          <InterstellarExperience
            reducedMotion={reducedMotion}
            onClose={() => setExperienceMode("ascii")}
          />
        ) : (
          <GardenCanvas
            seed={seed}
            playing={playing}
            speed={speed * (selectedCustomSpell?.speed ?? 1)}
            style={style}
            paletteName={palette}
            density={density}
            brightness={brightness}
            effects={effects && (selectedCustomSpell?.effects ?? true)}
            motionDisabled={motionDisabled}
            scene={scene}
            gridColumns={gridColumns}
            restartKey={restartKey}
            decorations={selectedDecorations}
            customPalette={selectedCustomSpell?.palette ?? null}
            selectedCustomComposition={Boolean(
              selectedCustomSpell && (scene === "moonflower" || scene === "forest"),
            )}
            onReady={onGardenReady}
          />
        )}
        </Suspense>

        <header className="masthead">
          <a className="wordmark" href="#garden" aria-label="Inicio del jardín secreto">
            <span className="wordmark-mark" aria-hidden="true">✳</span>
            <span>Jardín Secreto</span>
          </a>
          <div className="night-label">
            <span className="live-dot" aria-hidden="true" />
            <span>{reducedMotion ? "JARDÍN EN CALMA" : "CUADERNO DE CAMPO · 01"}</span>
          </div>
        </header>

        <section className="scene-title" aria-label="Presentación del jardín">
          <p>DESPUÉS DE LA ÚLTIMA LUZ</p>
          <h1>{sceneCopy[scene].title}</h1>
          <span>{sceneCopy[scene].description}</span>
          </section>

          {state.stage === "ASCII_EXPERIENCE" && (
            <nav className="garden-toolbar" aria-label="Herramientas del jardín">
              <button
                type="button"
                aria-pressed={experienceMode === "eternal"}
                onClick={() => setExperienceMode((current) => current === "eternal" ? "ascii" : "eternal")}
              >
                Prado
              </button>
              <button
                type="button"
                aria-pressed={experienceMode === "interstellar"}
                onClick={() => setExperienceMode((current) => current === "interstellar" ? "ascii" : "interstellar")}
              >
                Espacio
              </button>
              <button type="button" onClick={returnHome} aria-label="Volver al inicio">Inicio</button>
              <button type="button" onClick={() => setShowWorkshop(true)} aria-label="Crear un hechizo">Crear</button>
              <button
                type="button"
                aria-pressed={showSettings}
                onClick={() => setShowSettings((open) => !open)}
              >
                Ajustes
              </button>
              <button type="button" onClick={saveGarden} aria-label="Guardar el jardín">Guardar</button>
              <button type="button" onClick={exportGarden} aria-label="Exportar el jardín">Exportar</button>
            </nav>
          )}

          {showSettings && state.stage === "ASCII_EXPERIENCE" && (
            <aside className="garden-settings-panel" aria-label="Personalización del jardín">
              <div className="garden-settings-heading">
                <button type="button" onClick={() => setShowSettings(false)}>Cerrar ajustes ×</button>
              </div>
          <section
            className="control-dock"
            aria-label="Controles del jardín"
          >
          <div className="dock-primary">
          <button
            className="round-button play-button"
            type="button"
            aria-label={
              reducedMotion
                ? "Animación pausada por movimiento reducido"
                : playing ? "Pausar animación" : "Reanudar animación"
            }
            title={
              reducedMotion
                ? "Animación pausada por movimiento reducido"
                : playing ? "Pausar animación" : "Reanudar animación"
            }
            disabled={reducedMotion}
            onClick={() => setPlaying((current) => !current)}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
          </button>
          <label className="speed-control">
            <span className="control-label">BRISA</span>
            <input
              aria-label="Velocidad de animación"
              type="range"
              min="0.35"
              max="1.8"
              step="0.05"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
            <span className="speed-value">{speed.toFixed(1)}×</span>
          </label>
          <label className="select-control">
            <span className="control-label">JARDÍN</span>
            <select
              aria-label="Composición del jardín"
              value={scene}
              onChange={(event) => {
                const nextScene = event.target.value as GardenScene
                setScene(nextScene)
                setSelectedDecorations(nextScene === selectedCustomSpell?.composition
                  ? selectedCustomSpell.decorations
                  : DEFAULT_DECORATIONS)
                if (nextScene !== selectedCustomSpell?.composition) setSelectedCustomSpell(null)
              }}
            >
              {BASE_COMPOSITIONS.map((composition) => (
                <option key={composition} value={composition}>{sceneCopy[composition].title}</option>
              ))}
            </select>
          </label>
          <div className="dock-divider" />
          <label className="select-control">
            <span className="control-label">CARACTERES</span>
            <select
              aria-label="Estilo ASCII"
              value={style}
              onChange={(event) => setStyle(event.target.value as GardenStyle)}
            >
              {styles.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="range-control size-control">
            <span className="control-label">TAMAÑO</span>
            <input
              aria-label="Tamaño del jardín"
              type="range"
              min="50"
              max="150"
              step="1"
              value={gridColumns}
              onChange={(event) => setGridColumns(Number(event.target.value))}
            />
            <span className="speed-value">{gridColumns} ×</span>
          </label>
        </div>

        <div className="dock-secondary">
          <fieldset className="palette-control">
            <legend className="control-label">PALETA</legend>
            <div className="palette-swatches">
              {palettes.map((item) => (
                <button
                  key={item.id}
                  className={`palette-swatch${palette === item.id ? " selected" : ""}`}
                  type="button"
                  aria-label={`Paleta ${item.label}`}
                  aria-pressed={palette === item.id}
                  title={item.label}
                  onClick={() => setPalette(item.id)}
                  style={{ "--swatch-a": item.colors[0], "--swatch-b": item.colors[1], "--swatch-c": item.colors[2] } as CSSProperties}
                />
              ))}
            </div>
          </fieldset>
          <label className="range-control">
            <span className="control-label">DENSIDAD</span>
            <input
              aria-label="Densidad de caracteres"
              type="range"
              min="25"
              max="100"
              value={density}
              onChange={(event) => setDensity(Number(event.target.value))}
            />
          </label>
          <label className="range-control">
            <span className="control-label">BRILLO</span>
            <input
              aria-label="Brillo"
              type="range"
              min="20"
              max="100"
              value={brightness}
              onChange={(event) => setBrightness(Number(event.target.value))}
            />
          </label>
        </div>

        <div className="dock-actions">
          <button
            className={`text-button${effects ? " is-active" : ""}`}
            type="button"
            aria-pressed={effects}
            onClick={() => setEffects((current) => !current)}
          >
            <span aria-hidden="true">✧</span> Ambiente
          </button>
          <button className="text-button" type="button" onClick={regenerate}>
            <span aria-hidden="true">↻</span> Nuevo jardín
          </button>
          <button className="text-button" type="button" onClick={() => setRestartKey((key) => key + 1)}>
            Reiniciar
          </button>
          {state.stage === "ASCII_EXPERIENCE" && (
            <>
              <button className="text-button" type="button" onClick={restoreGarden}>
                Restaurar
              </button>
            </>
          )}
          <button
            className="round-button fullscreen-button"
            type="button"
            aria-label={isFullscreen ? "Salir de pantalla completa" : "Ver en pantalla completa"}
            title={isFullscreen ? "Salir de pantalla completa" : "Ver en pantalla completa"}
            onClick={() => void toggleFullscreen()}
          >
            <span aria-hidden="true">{isFullscreen ? "⤢" : "⛶"}</span>
          </button>
        </div>

        <div className="motion-note" aria-live="polite">
          {reducedMotion
            ? "Movimiento reducido · imagen fija"
            : !effects
              ? playing ? "Ambiente en pausa" : "Un momento de calma"
              : playing ? "Movimiento suave" : "Un momento de calma"}
        </div>
        <div className="garden-message" role="status" aria-live="polite">{gardenMessage}</div>
        </section>
          </aside>
        )}
      </section>
      </div>
      ) : null}
      {showWorkshop && state.stage === "ASCII_EXPERIENCE" && (
        <CustomSpellWorkshop
          spells={customSpells}
          onSave={saveCustomSpell}
          onDelete={deleteCustomSpell}
          onClose={() => setShowWorkshop(false)}
        />
      )}
      {activeSpell && (
        <Suspense fallback={null}>
          <SecretExperienceLayer
            id={activeSpell}
            reducedMotion={reducedMotion}
            manager={secretServices.experienceManager}
            events={secretServices.events}
            garden={gardenSnapshot}
            sceneManagerRef={sceneManagerRef}
            onClose={returnHome}
            onReady={onAnimationReady}
          />
        </Suspense>
      )}
    </main>
  )
}

export default App
