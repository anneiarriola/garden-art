import { useCallback, useEffect, useState } from "react"
import type { CSSProperties } from "react"
import { GardenCanvas } from "./components/GardenCanvas"
import "./App.css"

export type GardenStyle =
  | "ascii"
  | "dense"
  | "dots"
  | "binary"
  | "blocks"
  | "dither"
  | "monochrome"

export type GardenPalette = "moonlit" | "aurora" | "wildfire"

const styles: { id: GardenStyle; label: string }[] = [
  { id: "ascii", label: "Classic ASCII" },
  { id: "dense", label: "Dense ASCII" },
  { id: "dots", label: "Halftone dots" },
  { id: "binary", label: "Binary" },
  { id: "blocks", label: "Blocks" },
  { id: "dither", label: "Dither" },
  { id: "monochrome", label: "Monochrome" },
]

const palettes: { id: GardenPalette; label: string; colors: string[] }[] = [
  { id: "moonlit", label: "Lunar blue", colors: ["#6e94d4", "#d9d3ad", "#a4c9bd"] },
  { id: "aurora", label: "Aurora", colors: ["#55b8a8", "#c5e0b5", "#b8a8ed"] },
  { id: "wildfire", label: "Wildflower", colors: ["#e6a76d", "#e7b6c4", "#b8d09d"] },
]

function App() {
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [style, setStyle] = useState<GardenStyle>("ascii")
  const [palette, setPalette] = useState<GardenPalette>("moonlit")
  const [density, setDensity] = useState(72)
  const [brightness, setBrightness] = useState(58)
  const [effects, setEffects] = useState(true)
  const [seed, setSeed] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )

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

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch (fullscreenError) {
      console.error("Fullscreen could not be changed.", fullscreenError)
    }
  }, [])

  const regenerate = useCallback(() => {
    setSeed((current) => current + 1)
  }, [])

  const motionDisabled = reducedMotion || !playing

  return (
    <main id="garden" className="moonflower" aria-label="Moonflower animated ASCII garden">
      <GardenCanvas
        seed={seed}
        playing={playing}
        speed={speed}
        style={style}
        paletteName={palette}
        density={density}
        brightness={brightness}
        effects={effects}
        motionDisabled={motionDisabled}
      />

      <header className="masthead">
        <a className="wordmark" href="#garden" aria-label="Moonflower home">
          <span className="wordmark-mark" aria-hidden="true">✳</span>
          <span>moonflower</span>
        </a>
        <div className="night-label">
          <span className="live-dot" aria-hidden="true" />
          <span>{reducedMotion ? "STILL NIGHT" : "FIELD NOTES · 01"}</span>
        </div>
      </header>

      <section className="scene-title" aria-label="Scene introduction">
        <p>AFTER THE LAST LIGHT</p>
        <h1>A garden for the moon.</h1>
        <span>Tap the night to wake the fireflies</span>
      </section>

      <section className="control-dock" aria-label="Garden controls">
        <div className="dock-primary">
          <button
            className="round-button play-button"
            type="button"
            aria-label={
              reducedMotion
                ? "Animation paused for reduced motion"
                : playing ? "Pause animation" : "Play animation"
            }
            title={
              reducedMotion
                ? "Animation paused for reduced motion"
                : playing ? "Pause animation" : "Play animation"
            }
            disabled={reducedMotion}
            onClick={() => setPlaying((current) => !current)}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
          </button>
          <label className="speed-control">
            <span className="control-label">BREEZE</span>
            <input
              aria-label="Animation speed"
              type="range"
              min="0.35"
              max="1.8"
              step="0.05"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
            <span className="speed-value">{speed.toFixed(1)}×</span>
          </label>
          <div className="dock-divider" />
          <label className="select-control">
            <span className="control-label">GLYPH</span>
            <select
              aria-label="ASCII style"
              value={style}
              onChange={(event) => setStyle(event.target.value as GardenStyle)}
            >
              {styles.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="dock-secondary">
          <fieldset className="palette-control">
            <legend className="control-label">MOONLIGHT</legend>
            <div className="palette-swatches">
              {palettes.map((item) => (
                <button
                  key={item.id}
                  className={`palette-swatch${palette === item.id ? " selected" : ""}`}
                  type="button"
                  aria-label={`${item.label} palette`}
                  aria-pressed={palette === item.id}
                  title={item.label}
                  onClick={() => setPalette(item.id)}
                  style={{ "--swatch-a": item.colors[0], "--swatch-b": item.colors[1], "--swatch-c": item.colors[2] } as CSSProperties}
                />
              ))}
            </div>
          </fieldset>
          <label className="range-control">
            <span className="control-label">DENSITY</span>
            <input
              aria-label="Character density"
              type="range"
              min="25"
              max="100"
              value={density}
              onChange={(event) => setDensity(Number(event.target.value))}
            />
          </label>
          <label className="range-control">
            <span className="control-label">GLOW</span>
            <input
              aria-label="Brightness"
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
            <span aria-hidden="true">✧</span> Atmosphere
          </button>
          <button className="text-button" type="button" onClick={regenerate}>
            <span aria-hidden="true">↻</span> New night
          </button>
          <button
            className="round-button fullscreen-button"
            type="button"
            aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
            title={isFullscreen ? "Exit full screen" : "Enter full screen"}
            onClick={() => void toggleFullscreen()}
          >
            <span aria-hidden="true">{isFullscreen ? "⤢" : "⛶"}</span>
          </button>
        </div>

        <div className="motion-note" aria-live="polite">
          {reducedMotion
            ? "Reduced motion · still frame"
            : !effects
              ? playing ? "Atmosphere at rest" : "A quiet moment"
              : playing ? "Gently in motion" : "A quiet moment"}
        </div>
      </section>
    </main>
  )
}

export default App
