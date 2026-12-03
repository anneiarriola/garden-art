import { useEffect, useMemo, useRef, useState } from "react"
import type { PointerEvent } from "react"
import {
  cellAspect,
  frameFor,
  GlyphAtlas,
  paint,
} from "ascii-magic-art/runtime/canvas.js"
import {
  createMoonflowerScene,
  moonflowerMeta,
  moonflowerMoonPosition,
} from "../art/moonflower"
import type { GardenPalette, GardenStyle } from "../App"
import type { SceneControls } from "../art/moonflower"
import type { GardenFrame, MoonflowerPalette } from "../types/ascii"

type Props = {
  seed: number
  playing: boolean
  speed: number
  style: GardenStyle
  paletteName: GardenPalette
  density: number
  brightness: number
  effects: boolean
  motionDisabled: boolean
}

type CanvasSize = { width: number; height: number; cols: number; rows: number; dpr: number }
type Interaction = {
  windX: number
  burst: { x: number; y: number; at: number } | null
}

const palettes: Record<GardenPalette, MoonflowerPalette> = {
  moonlit: {
    a: "#17243a", b: "#213652", c: "#435d7c", d: "#687f9b",
    e: "#a6bfd1", f: "#d8d1b3", g: "#f6e8be", h: "#caddec",
    i: "#2b3d4d", j: "#405749", k: "#446b55", l: "#a7bd83",
    m: "#f3e7dd", n: "#e9c7d0", o: "#d8c5e8", p: "#e9d585",
  },
  aurora: {
    a: "#101f32", b: "#183b4b", c: "#286b72", d: "#4b9b91",
    e: "#a5c9ca", f: "#c5e0bb", g: "#e0f1cd", h: "#c5e7db",
    i: "#243c47", j: "#34554d", k: "#39705c", l: "#a3d2a0",
    m: "#dff0dc", n: "#b9e8d0", o: "#c9c4ed", p: "#e8dfa0",
  },
  wildfire: {
    a: "#251d35", b: "#3d2d49", c: "#66445a", d: "#956070",
    e: "#cf9c9b", f: "#dfbd98", g: "#f3d9aa", h: "#f1cbb4",
    i: "#3e3044", j: "#4d4a3e", k: "#596747", l: "#b3c486",
    m: "#f1e0cf", n: "#e7a5aa", o: "#d9b8cb", p: "#f5d490",
  },
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

function paintMoonOverlay(
  context: CanvasRenderingContext2D,
  cols: number,
  rows: number,
  seed: number,
  cellWidth: number,
  cellHeight: number,
  palette: MoonflowerPalette,
  mono: boolean,
  time: number,
) {
  const moon = moonflowerMoonPosition(cols, rows, seed)
  const lines = [
    "     .------.     ",
    "   .'########'.   ",
    "  /###.#####.###\\ ",
    " |###############| ",
    " |######.########| ",
    "  \\###'#####'###/ ",
    "   '.########.'   ",
    "     '------'     ",
  ]
  const fontSize = cellWidth / 0.602
  context.save()
  const centerX = (moon.x + 0.5) * cellWidth
  const centerY = (moon.y + 0.5) * cellHeight
  const halo = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, fontSize * 16)
  const glow = 7 + (1 + Math.sin(time * 0.24)) * 2
  halo.addColorStop(0, `rgb(246 232 190 / ${glow}%)`)
  halo.addColorStop(1, "rgb(246 232 190 / 0%)")
  context.fillStyle = halo
  context.fillRect(centerX - fontSize * 16, centerY - fontSize * 16, fontSize * 32, fontSize * 32)
  context.font = `${fontSize}px Menlo, Consolas, "DejaVu Sans Mono", monospace`
  context.textAlign = "center"
  context.textBaseline = "middle"
  context.fillStyle = mono ? "#e5e3d9" : palette.g
  context.shadowColor = context.fillStyle
  context.shadowBlur = fontSize * 1.5
  lines.forEach((line, index) => {
    context.fillText(
      line,
      centerX,
      (moon.y + index - (lines.length - 1) / 2 + 0.5) * cellHeight,
    )
  })
  context.restore()
}

export function GardenCanvas({
  seed,
  playing,
  speed,
  style,
  paletteName,
  density,
  brightness,
  effects,
  motionDisabled,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const elapsedRef = useRef(0)
  const interactionRef = useRef<Interaction>({ windX: 0.5, burst: null })
  const [canvasSize, setCanvasSize] = useState<CanvasSize | null>(null)
  const [visible, setVisible] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const cols = canvasSize?.cols ?? 0
  const rows = canvasSize?.rows ?? 0
  const drawScene = useMemo(
    () => cols && rows
      ? createMoonflowerScene(cols, rows, seed)
      : null,
    [cols, rows, seed],
  )

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const resize = () => {
      const { width, height } = stage.getBoundingClientRect()
      if (!width || !height) return
      const cols = clamp(Math.floor(width / 8.4), width < 600 ? 42 : 86, 156)
      const viewportAspect = width / height
      const fittedRows = Math.round((cols * 0.602) / (cellAspect(moonflowerMeta) * viewportAspect))
      const rows = clamp(fittedRows, 24, 80)
      const fontSize = Math.min(15, width / (cols * 0.602), height / (rows * cellAspect(moonflowerMeta)))
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      setCanvasSize({
        width: cols * fontSize * 0.602,
        height: rows * fontSize * cellAspect(moonflowerMeta),
        cols,
        rows,
        dpr,
      })
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible")
    updateVisibility()
    document.addEventListener("visibilitychange", updateVisibility)
    return () => document.removeEventListener("visibilitychange", updateVisibility)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    elapsedRef.current = 0
    interactionRef.current = { windX: 0.5, burst: null }
  }, [seed, canvasSize?.cols, canvasSize?.rows])

  useEffect(() => {
    if (!canvasSize) return
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext("2d", { alpha: false })
    if (!context) {
      console.error("Moonflower could not create a 2D canvas context.")
      return
    }

    const pixelWidth = Math.max(1, Math.round(canvasSize.width * canvasSize.dpr))
    const pixelHeight = Math.max(1, Math.round(canvasSize.height * canvasSize.dpr))
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight
    canvas.style.width = `${canvasSize.width}px`
    canvas.style.height = `${canvasSize.height}px`

    if (!drawScene) return
    const palette = palettes[paletteName]
    const atlas = new GlyphAtlas()
    const look = style === "monochrome" ? "ascii" : style
    const mono = style === "monochrome"
    const redrawAll = style === "binary" || style === "blocks"
    const ink = palette.g
    const logicalWidth = canvas.width / canvasSize.dpr
    const logicalHeight = canvas.height / canvasSize.dpr
    const cellWidth = logicalWidth / canvasSize.cols
    const cellHeight = logicalHeight / canvasSize.rows
    const gamma = 1.35 - (brightness / 100) * 1.0
    const densityScale = 0.45 + density / 100 * 1.45
    const shouldAnimate = playing && !motionDisabled && effects

    const drawFrame = (time: number) => {
      const controls: SceneControls = {
        density,
        effects,
        windX: interactionRef.current.windX,
        burst: interactionRef.current.burst,
      }
      const source = drawScene(time, controls)
      const { frame, mode } = frameFor(source, palette, moonflowerMeta, {
        look,
        mono,
        all: redrawAll,
        gamma,
      })
      context.setTransform(canvasSize.dpr, 0, 0, canvasSize.dpr, 0, 0)
      context.fillStyle = palette.a
      context.fillRect(0, 0, logicalWidth, logicalHeight)
      paint(context, frame as GardenFrame, palette, {
        x: 0,
        y: 0,
        cw: cellWidth,
        ch: cellHeight,
        ink,
        mode,
        look,
        mono,
        gamma,
        density: densityScale,
        size: 0.86,
        dpr: canvasSize.dpr,
        atlas,
      })
      paintMoonOverlay(
        context,
        canvasSize.cols,
        canvasSize.rows,
        seed,
        cellWidth,
        cellHeight,
        palette,
        mono,
        time,
      )
    }

    let requestId = 0
    let lastFrameAt = 0
    const frameInterval = 1000 / Math.min(24, moonflowerMeta.fps)
    const animate = (now: number) => {
      if (!lastFrameAt || now - lastFrameAt >= frameInterval) {
        const delta = lastFrameAt ? Math.min((now - lastFrameAt) / 1000, 0.1) : 0
        if (shouldAnimate) elapsedRef.current += delta * speed
        drawFrame(elapsedRef.current)
        lastFrameAt = now
      }
      requestId = window.requestAnimationFrame(animate)
    }

    if (!visible || !pageVisible) {
      drawFrame(elapsedRef.current)
      return
    }
    drawFrame(elapsedRef.current)
    if (shouldAnimate) requestId = window.requestAnimationFrame(animate)

    return () => window.cancelAnimationFrame(requestId)
  }, [
    canvasSize,
    drawScene,
    seed,
    playing,
    speed,
    style,
    paletteName,
    density,
    brightness,
    effects,
    motionDisabled,
    visible,
    pageVisible,
  ])

  const updateInteraction = (event: PointerEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const bounds = canvas.getBoundingClientRect()
    const x = clamp((event.clientX - bounds.left) / bounds.width, 0, 1)
    const y = clamp((event.clientY - bounds.top) / bounds.height, 0, 1)
    interactionRef.current.windX = x
    if (event.type === "pointerdown" && canvasSize) {
      interactionRef.current.burst = {
        x: Math.round(x * (canvasSize.cols - 1)),
        y: Math.round(y * (canvasSize.rows - 1)),
        at: elapsedRef.current,
      }
      if (!playing || motionDisabled) {
        const staticFrame = createMoonflowerScene(canvasSize.cols, canvasSize.rows, seed)
        const burstAt = elapsedRef.current
        const updated = staticFrame(burstAt, {
          density,
          effects,
          windX: x,
          burst: {
            x: Math.round(x * (canvasSize.cols - 1)),
            y: Math.round(y * (canvasSize.rows - 1)),
            at: burstAt,
          },
        })
        drawStaticBurst(updated, burstAt)
      }
    }
  }

  const drawStaticBurst = (frame: GardenFrame, time: number) => {
    const canvas = canvasRef.current
    if (!canvas || !canvasSize) return
    const context = canvas.getContext("2d")
    if (!context) return
    const palette = palettes[paletteName]
    const look = style === "monochrome" ? "ascii" : style
    const mono = style === "monochrome"
    const redrawAll = style === "binary" || style === "blocks"
    const { frame: styled, mode } = frameFor(frame, palette, moonflowerMeta, {
      look,
      mono,
      all: redrawAll,
      gamma: 1.35 - (brightness / 100),
    })
    context.setTransform(canvasSize.dpr, 0, 0, canvasSize.dpr, 0, 0)
    context.fillStyle = palette.a
    context.fillRect(0, 0, canvas.width / canvasSize.dpr, canvas.height / canvasSize.dpr)
    paint(context, styled, palette, {
      x: 0,
      y: 0,
      cw: canvas.width / canvasSize.dpr / canvasSize.cols,
      ch: canvas.height / canvasSize.dpr / canvasSize.rows,
      ink: palette.g,
      mode,
      look,
      mono,
      gamma: 1.35 - (brightness / 100),
      density: 0.45 + density / 100 * 1.45,
      size: 0.86,
      dpr: canvasSize.dpr,
      atlas: new GlyphAtlas(),
    })
    context.setTransform(canvasSize.dpr, 0, 0, canvasSize.dpr, 0, 0)
    paintMoonOverlay(
      context,
      canvasSize.cols,
      canvasSize.rows,
      seed,
      canvas.width / canvasSize.dpr / canvasSize.cols,
      canvas.height / canvasSize.dpr / canvasSize.rows,
      palette,
      mono,
      time,
    )
  }

  return (
    <div
      className="garden-stage"
      ref={stageRef}
      aria-label="Animated moonlit ASCII flower field. Tap or click to scatter fireflies."
      onPointerMove={updateInteraction}
      onPointerDown={updateInteraction}
    >
      <canvas
        ref={canvasRef}
        className="garden-canvas"
        role="img"
        aria-label="A moonlit field of ASCII daisies, stars, clouds and fireflies"
      />
      <span className="sr-only" aria-live="polite">
        {playing && !motionDisabled && effects ? "The garden is moving" : "The garden is still"}
      </span>
    </div>
  )
}
