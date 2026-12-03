import { Grid } from "ascii-magic-art/lib/kit.js"
import type { GardenFrame } from "../types/ascii.ts"

export type SceneControls = {
  density: number
  effects: boolean
  windX: number
  burst: { x: number; y: number; at: number } | null
}

type Flower = {
  x: number
  y: number
  depth: number
  phase: number
  kind: number
  density: number
}

type Star = { x: number; y: number; phase: number; color: string; density: number }
type Cloud = { x: number; y: number; width: number; phase: number }
type Pine = { x: number; height: number; density: number }
type Grass = { x: number; y: number; height: number; phase: number; color: string; density: number }

const EMPTY_CONTROLS: SceneControls = {
  density: 72,
  effects: true,
  windX: 0.5,
  burst: null,
}

function randomSource(seed: number) {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function moonflowerMoonPosition(cols: number, rows: number, seed: number) {
  const random = randomSource(seed)
  return {
    x: Math.round(cols * (0.73 + random() * 0.1)),
    y: Math.round(rows * 0.38),
  }
}

function putFlower(
  grid: Grid,
  flower: Flower,
  time: number,
  controls: SceneControls,
) {
  if (flower.density > controls.density) return

  const scale = flower.depth
  const sway =
    controls.effects
      ? Math.sin(time * 0.75 + flower.phase) * (0.25 + scale * 1.2) +
        (controls.windX - 0.5) * scale * 2.4
      : 0
  const bloomX = Math.round(flower.x + sway)
  const bloomY = flower.y
  const stemHeight = 2 + Math.round(scale * 6)
  const stemEnd = Math.min(grid.rows - 1, bloomY + stemHeight)
  const stemColor = scale > 0.67 ? "k" : "j"

  for (let y = bloomY + 1; y <= stemEnd; y += 1) {
    const bend = Math.round((y - bloomY) * sway * 0.16)
    grid.set(bloomX + bend, y, Math.abs(sway) > 0.8 ? (sway > 0 ? "\\" : "/") : "|", stemColor)
    if (y === bloomY + Math.ceil(stemHeight * 0.56)) {
      const leaf = sway > 0 ? "/" : "\\"
      grid.set(bloomX - 1, y, leaf, "l")
      grid.set(bloomX + 1, y + 1, leaf, "l")
    }
  }

  if (scale < 0.26) {
    grid.set(bloomX, bloomY, flower.kind % 2 ? "*" : "+", "o")
    return
  }

  const petals =
    scale > 0.69
      ? ["  .-*-.", " (@*O*@)", "  `-*-`"]
      : scale > 0.43
        ? [" .-*-.", "(@*O*@)", " `-*-`"]
        : [" .*. ", "(@O@)", " `-` "]
  const petalColors = ["m", "n", "o", "n", "m"]
  const centerY = bloomY
  for (let row = 0; row < petals.length; row += 1) {
    const line = petals[row]
    for (let col = 0; col < line.length; col += 1) {
      const glyph = line[col]
      if (glyph === " ") continue
      const x = bloomX + col - Math.floor(line.length / 2)
      const y = centerY + row - 1
      const color = glyph === "O" ? "p" : glyph === "*" ? "n" : petalColors[col % petalColors.length]
      grid.set(x, y, glyph, color)
    }
  }
}

function drawMoon(grid: Grid, cx: number, cy: number, radius: number) {
  for (let y = -radius; y <= radius; y += 1) {
    for (let x = -radius; x <= radius; x += 1) {
      const distance = (x * x) / (radius * radius) + (y * y) / (radius * radius * 0.58)
      if (distance > 1) continue
      const crater = (x * 7 + y * 11) % 17 === 0 && distance < 0.7
      const glyph = crater ? "·" : distance > 0.78 ? "░" : distance > 0.43 ? "▒" : "▓"
      grid.set(cx + x, cy + y, glyph, crater ? "e" : distance > 0.7 ? "f" : "g")
    }
  }
  grid.set(cx + Math.floor(radius * 0.38), cy - Math.floor(radius * 0.15), "✧", "h")
}

function drawPines(grid: Grid, pines: Pine[], horizon: number, density: number) {
  const base = Math.round(horizon)
  for (const pine of pines) {
    if (pine.density > density) continue
    const { x, height } = pine
    const top = base - height
    const color = height > 4 ? "i" : "h"
    for (let row = 0; row < height; row += 1) {
      const y = top + row
      const half = Math.floor((row + 1) * 0.58)
      for (let offset = -half; offset <= half; offset += 1) {
        const mark = (x * 19 + y * 31 + offset * 17 + height) % 5
        if (mark !== 0) grid.set(x + offset, y, mark > 2 ? "▲" : "^", color)
      }
    }
    grid.set(x, base, "|", "j")
  }
}

export function createMoonflowerScene(cols: number, rows: number, seed: number) {
  const random = randomSource(seed)
  const grid = new Grid(cols, rows)
  const horizon = Math.round(rows * 0.6)
  const { x: moonX, y: moonY } = moonflowerMoonPosition(cols, rows, seed)
  const moonRadius = Math.max(3, Math.round(rows * 0.074))

  const stars: Star[] = Array.from({ length: Math.floor(cols * rows * 0.018) }, () => ({
    x: Math.floor(random() * cols),
    y: Math.floor(random() * horizon),
    phase: random() * Math.PI * 2,
    color: random() > 0.65 ? "h" : "e",
    density: random() * 100,
  }))
  const clouds: Cloud[] = Array.from({ length: Math.max(2, Math.floor(cols / 75)) }, () => ({
    x: random() * cols,
    y: 3 + random() * Math.max(3, horizon * 0.42),
    width: 7 + Math.floor(random() * 8),
    phase: random() * Math.PI * 2,
  }))
  const flowers: Flower[] = Array.from({ length: Math.max(26, Math.floor(cols * 0.49)) }, () => {
    const depth = 0.08 + random() * 0.92
    return {
      x: Math.floor(random() * cols),
      y: Math.min(rows - 8, horizon + Math.floor(depth * (rows - horizon - 3))),
      depth,
      phase: random() * Math.PI * 2,
      kind: Math.floor(random() * 5),
      density: random() * 100,
    }
  }).sort((a, b) => a.depth - b.depth)
  const grass: Grass[] = Array.from({ length: cols * 2 }, () => ({
    x: Math.floor(random() * cols),
    y: horizon + Math.floor(random() * (rows - horizon)),
    height: 1 + Math.floor(random() * 4),
    phase: random() * Math.PI * 2,
    color: random() > 0.68 ? "l" : "k",
    density: random() * 100,
  }))
  const pines: Pine[] = Array.from({ length: Math.ceil(cols / 2) }, (_, index) => ({
    x: index * 2 - 2,
    height: 2 + Math.floor(random() * 5),
    density: random() * 100,
  }))

  return (time: number, controls: SceneControls = EMPTY_CONTROLS): GardenFrame => {
    grid.clear()
    for (let y = 0; y < horizon; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const dx = (x - moonX) / (moonRadius * 2.8)
        const dy = (y - moonY) / (moonRadius * 2.5)
        const lunarGlow = Math.max(0, 1 - Math.hypot(dx, dy))
        const chance = 0.035 + lunarGlow * 0.22 + (y / horizon) * 0.035
        const hash = ((x * 19 + y * 31 + seed * 17) % 97) / 97
        if (hash < chance) {
          const glyph = hash < chance * 0.2 ? "·" : hash < chance * 0.55 ? "." : " "
          if (glyph !== " ") grid.set(x, y, glyph, lunarGlow > 0.48 ? "d" : y < horizon * 0.45 ? "a" : "b")
        }
      }
    }

    drawPines(grid, pines, horizon, controls.density)
    for (const star of stars) {
      const twinkle = Math.sin((controls.effects ? time * 1.4 : 0) + star.phase)
      if (twinkle < -0.5 || star.density > controls.density) continue
      grid.set(star.x, star.y, twinkle > 0.72 ? "✦" : twinkle > 0.16 ? "✧" : "·", star.color)
    }

    const cloudGlyphs = ["~", "≈", "∿", "﹏", "～"]
    for (const cloud of clouds) {
      const drift = controls.effects ? time * (0.55 + cloud.phase * 0.05) : 0
      const x = ((Math.floor(cloud.x + drift) % cols) + cols) % cols
      const y = Math.floor(cloud.y + (controls.effects ? Math.sin(time * 0.22 + cloud.phase) : 0))
      for (let i = 0; i < cloud.width; i += 1) {
        const offset = (x + i) % cols
        grid.set(offset, y, cloudGlyphs[(i + Math.floor(cloud.phase)) % cloudGlyphs.length], "c")
        if (i % 3 === 1) grid.set(offset, y + 1, "·", "b")
      }
    }

    drawMoon(grid, moonX, moonY, moonRadius)
    for (let x = 0; x < cols; x += 1) {
      const ridge = Math.round(horizon + Math.sin(x * 0.055 + seed) * 1.2)
      grid.set(x, ridge, x % 3 === 0 ? "—" : "_", "i")
      if (ridge + 1 < rows) grid.set(x, ridge + 1, x % 2 ? "." : "·", "j")
    }

    for (const flower of flowers) putFlower(grid, flower, time, controls)
    for (const blade of grass) {
      if (blade.density > controls.density) continue
      const sway = controls.effects ? Math.sin(time * 1.6 + blade.phase) : 0
      const lean = controls.effects
        ? Math.round(sway * blade.height * 0.42 + (controls.windX - 0.5) * blade.height)
        : 0
      for (let step = 0; step < blade.height; step += 1) {
        const x = blade.x + Math.round((step / blade.height) * lean)
        const y = blade.y - step
        grid.set(x, y, lean < 0 ? "/" : lean > 0 ? "\\" : "|", blade.color)
      }
    }

    if (controls.effects) {
      for (let i = 0; i < Math.floor(cols * 0.1); i += 1) {
        const x = (Math.floor(i * 83 + time * (2 + i % 3)) % cols + cols) % cols
        const y = horizon + Math.floor((0.2 + ((i * 17) % 73) / 100) * (rows - horizon))
        if (Math.sin(time * 2 + i * 1.7) > 0.42) grid.set(x, y, "·", "p")
      }
    }

    if (controls.burst && time - controls.burst.at < 1.3) {
      const age = Math.max(0, time - controls.burst.at)
      const radius = 2 + age * 11
      for (let i = 0; i < 22; i += 1) {
        const angle = (i / 22) * Math.PI * 2 + age * 0.4
        const x = Math.round(controls.burst.x + Math.cos(angle) * radius)
        const y = Math.round(controls.burst.y + Math.sin(angle) * radius * 0.55)
        if (Math.sin(age * 8 + i) > -0.15) grid.set(x, y, i % 3 ? "·" : "✧", "p")
      }
    }

    return grid.frame() as GardenFrame
  }
}

export const moonflowerMeta = {
  cols: 120,
  rows: 48,
  fps: 24,
  cell: "text",
}
