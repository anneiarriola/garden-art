import { Grid } from "ascii-magic-art/lib/kit.js"
import type { SceneControls } from "../../../art/moonflower"
import type { GardenFrame } from "../../../types/ascii"
import type { SpellGardenId } from "../types"
import {
  DECORATION_CATALOG,
  DEFAULT_DECORATIONS,
  type DecorationId,
} from "../decorativeElements.ts"

type SceneRenderer = (time?: number, controls?: SceneControls) => GardenFrame
type GardenFlower = {
  x: number
  y: number
  rowOffset: number
  scale: number
  phase: number
  kind: "carnation" | "wildflower" | "rose" | "blossom"
}

type FloatingDecoration = {
  x: number
  y: number
  phase: number
  glyph: string
  color: string
  motion: string
  depth: number
}

const paletteKeys = {
  sky: "a",
  distant: "b",
  leaves: "k",
  leafLight: "l",
  stem: "j",
  petal: "n",
  petalLight: "m",
  petalDeep: "o",
  glow: "p",
  moon: "g",
  star: "h",
} as const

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

function drawFlower(
  grid: Grid,
  x: number,
  y: number,
  scale: number,
  time: number,
  phase: number,
  controls: SceneControls,
  kind: "carnation" | "wildflower" | "rose" | "blossom",
) {
  if (scale * 100 > controls.density) return
  const sway = controls.effects
    ? Math.sin(time * 0.8 + phase) * (0.25 + scale) + (controls.windX - 0.5) * scale
    : 0
  const centerX = Math.round(x + sway)
  const stemTop = y + (kind === "carnation" ? 1 : 2)
  const stemBottom = Math.min(grid.rows - 2, stemTop + Math.round(3 + scale * 5))
  grid.line(centerX, stemTop, centerX + Math.round(sway * 0.7), stemBottom, "|", paletteKeys.stem)
  const leafY = stemTop + Math.floor((stemBottom - stemTop) * 0.6)
  grid.set(centerX - 1, leafY, "<", paletteKeys.leaves)
  grid.set(centerX + 1, leafY + 1, ">", paletteKeys.leafLight)

  if (kind === "wildflower" && scale < 0.38) {
    grid.set(centerX, y, ["*", "+", "o"][Math.floor(phase * 17) % 3], paletteKeys.petalLight)
    return
  }

  const petals = kind === "rose"
    ? [" .-.", "( @ )", " `-' "]
    : kind === "blossom"
      ? [" \\|/", "--*--", " /|\\ "]
      : scale > 0.68
        ? [" .-*-.", "(@@@@*)", " `-*-` "]
        : [" .*. ", "(@@)", " `-' "]
  const centerY = kind === "carnation" ? y : y - 1
  for (let row = 0; row < petals.length; row += 1) {
    const line = petals[row]
    for (let col = 0; col < line.length; col += 1) {
      const character = line[col]
      if (character !== " ") {
        const color = character === "@" || character === "*" ? paletteKeys.petal : paletteKeys.petalLight
        grid.set(centerX + col - Math.floor(line.length / 2), centerY + row, character, color)
      }
    }
  }
  if (controls.effects && Math.sin(time + phase) > 0.94) {
    grid.set(centerX + 3, centerY - 2, ".", paletteKeys.glow)
  }
}

function drawHills(grid: Grid, time: number, controls: SceneControls, levels: number) {
  for (let layer = levels - 1; layer >= 0; layer -= 1) {
    const baseline = Math.round(grid.rows * (0.76 + layer * 0.055))
    for (let x = 0; x < grid.cols; x += 1) {
      const wave = controls.effects ? Math.sin(x * 0.095 + layer * 1.7 + time * 0.12) : 0
      const y = Math.round(baseline + wave * (1 + layer * 0.4))
      grid.set(x, y, layer === levels - 1 ? "_" : ".", layer === levels - 1 ? "k" : "b")
      if (layer === levels - 1 && x % 4 === 0) grid.set(x, y + 1, "|", "j")
    }
  }
}

function drawStars(grid: Grid, seed: number, time: number, controls: SceneControls, count: number) {
  const random = randomSource(seed)
  for (let index = 0; index < count; index += 1) {
    const x = Math.floor(random() * grid.cols)
    const y = Math.floor(random() * Math.max(1, grid.rows * 0.58))
    const twinkle = controls.effects && Math.sin(time * 1.4 + index) > 0.35
    grid.set(x, y, twinkle ? "+" : ".", twinkle ? paletteKeys.glow : paletteKeys.star)
  }
}

function drawConstellation(grid: Grid) {
  const points = [
    [0.35, 0.16],
    [0.41, 0.24],
    [0.5, 0.2],
    [0.57, 0.32],
    [0.66, 0.27],
  ] as const
  for (let index = 0; index < points.length - 1; index += 1) {
    const [x0, y0] = points[index]
    const [x1, y1] = points[index + 1]
    grid.line(
      Math.round(grid.cols * x0),
      Math.round(grid.rows * y0),
      Math.round(grid.cols * x1),
      Math.round(grid.rows * y1),
      ".",
      "b",
    )
  }
  for (const [x, y] of points) {
    grid.set(Math.round(grid.cols * x), Math.round(grid.rows * y), "*", "h")
  }
}

function drawMoon(grid: Grid) {
  const radius = Math.max(3, Math.min(7, Math.floor(grid.rows * 0.11)))
  const centerX = Math.floor(grid.cols * 0.78)
  const centerY = Math.floor(grid.rows * 0.25)
  for (let y = -radius; y <= radius; y += 1) {
    for (let x = -radius; x <= radius; x += 1) {
      if (x * x + y * y > radius * radius) continue
      grid.set(centerX + x, centerY + y, x < -radius * 0.35 ? "." : "o", x < -radius * 0.35 ? "f" : "g")
    }
  }
}

function drawVines(grid: Grid, time: number, controls: SceneControls) {
  for (const edge of [2, grid.cols - 3]) {
    for (let y = Math.floor(grid.rows * 0.18); y < grid.rows; y += 1) {
      const drift = controls.effects ? Math.round(Math.sin(time * 0.5 + y * 0.08) * 2) : 0
      const x = edge + (edge < grid.cols / 2 ? drift : -drift)
      grid.set(x, y, y % 4 === 0 ? "@" : y % 2 === 0 ? "~" : "|", "k")
      if (y % 7 === 0) grid.set(x + (edge < grid.cols / 2 ? 1 : -1), y, "<", "l")
    }
  }
}

function drawTrees(grid: Grid, count: number) {
  const positions = [0.08, 0.24, 0.75, 0.92]
  for (let index = 0; index < Math.min(count, positions.length); index += 1) {
    const x = Math.floor(grid.cols * positions[index])
    const height = Math.floor(grid.rows * (0.25 + (index % 2) * 0.1))
    const base = grid.rows - 2
    grid.line(x, base - height, x, base, "|", "j")
    for (let row = 0; row < 4; row += 1) {
      const width = 2 + row * 2
      grid.hline(x - width, x + width, base - height + row * 2, row === 0 ? "^" : "♧", "k")
    }
  }
}

function drawDecorations(
  grid: Grid,
  decorations: readonly FloatingDecoration[],
  time: number,
  controls: SceneControls,
) {
  for (const decoration of decorations) {
    let x = decoration.x
    let y = decoration.y
    if (controls.effects && decoration.motion !== "still") {
      if (decoration.motion === "sway") x += Math.sin(time * 0.7 + decoration.phase) * decoration.depth
      if (decoration.motion === "drift") {
        x += Math.sin(time * 0.32 + decoration.phase) * decoration.depth
        y += Math.sin(time * 0.42 + decoration.phase) * 1.2
      }
      if (decoration.motion === "flutter") {
        x += Math.sin(time * 1.5 + decoration.phase) * decoration.depth * 2
        y += Math.cos(time * 1.2 + decoration.phase) * 1.8
      }
      if (decoration.motion === "fall") {
        y = (y + time * (0.45 + decoration.depth * 0.18)) % Math.max(1, grid.rows - 2)
        x += Math.sin(time * 0.8 + decoration.phase) * 1.2
      }
      if (decoration.motion === "twinkle" && Math.sin(time * 1.6 + decoration.phase) < -0.15) continue
    }
    grid.text(Math.round(x), Math.round(y), decoration.glyph, decoration.color)
  }
}

export function createSpellGardenScene(
  id: SpellGardenId,
  cols: number,
  rows: number,
  seed: number,
  selectedDecorations: readonly DecorationId[] = DEFAULT_DECORATIONS,
): SceneRenderer {
  const random = randomSource(seed)
  const floralDecorations = selectedDecorations
    .map((selected) => DECORATION_CATALOG.find((item) => item.id === selected))
    .filter((item) => item?.group === "flora")
  const dominantKind: GardenFlower["kind"] = id === "carnation-garden"
    ? "carnation"
    : id === "wildflower-meadow"
      ? "wildflower"
      : id === "cherry-blossom"
        ? "blossom"
        : "rose"
  const flowerCount = Math.max(14, Math.floor(cols / (id === "wildflower-meadow" ? 2.7 : 3.8)))
  const flowers: GardenFlower[] = Array.from({ length: flowerCount }, (_, index) => ({
    x: Math.floor((index + 0.5) * cols / flowerCount + (random() - 0.5) * 5),
    y: Math.floor(rows * (0.48 + (index % 3) * 0.12 + random() * 0.07)),
    rowOffset: Math.floor(random() * rows * 0.12),
    scale: 0.32 + (index % 3) * 0.18 + random() * 0.19,
    phase: random() * Math.PI * 2,
    kind: floralDecorations.length
      ? (["carnation", "wildflower", "rose", "blossom"] as const)[
        DECORATION_CATALOG.findIndex((item) => item.id === floralDecorations[index % floralDecorations.length]?.id) % 4
      ]
      : dominantKind,
  }))
  const blossoms = Array.from({ length: 38 }, () => ({
    x: Math.floor(cols * 0.5 + (random() - 0.5) * cols * 0.42),
    y: Math.floor(rows * (0.17 + random() * 0.28)),
    character: random() > 0.45 ? "*" : ".",
    color: random() > 0.5 ? "n" : "m",
  }))
  const selected = new Set(selectedDecorations)
  const decorations: FloatingDecoration[] = []
  for (const definition of DECORATION_CATALOG) {
    if (!selected.has(definition.id)) continue
    const count = Math.min(24, Math.max(3, Math.round(cols * definition.density / 100)))
    for (let index = 0; index < count; index += 1) {
      const upperSky = definition.group === "ambience"
      decorations.push({
        x: random() * cols,
        y: upperSky
          ? random() * rows * 0.56
          : rows * (0.45 + random() * 0.5),
        phase: random() * Math.PI * 2,
        glyph: definition.glyphs[Math.floor(random() * definition.glyphs.length)],
        color: definition.colorKey,
        motion: definition.motion,
        depth: 0.35 + random() * 1.6,
      })
    }
  }
  const hasMoon = selected.has("moon")
  const hasVines = selected.has("vines")
  const treeCount = selected.has("trees") ? 4 : 2
  const mushroomPositions = Array.from({ length: 12 }, () => ({
    x: Math.floor(random() * cols),
    y: Math.floor(rows * (0.82 + random() * 0.14)),
  }))

  return (time = 0, controls = { density: 72, effects: true, windX: 0.5, burst: null }) => {
    const grid = new Grid(cols, rows).clear(" ", paletteKeys.sky)
    if (id === "starry-night" || id === "moonlit-garden" || selected.has("stars")) {
      drawStars(grid, seed, time, controls, Math.floor(cols * 0.34))
    }
    if (id === "starry-night") drawConstellation(grid)
    if (id === "moonlit-garden" || hasMoon) drawMoon(grid)
    drawHills(grid, time, controls, 4)
    drawTrees(grid, treeCount)
    if (hasVines) drawVines(grid, time, controls)

    if (id === "cherry-blossom") {
      const trunkX = Math.floor(cols * 0.5)
      const trunkY = Math.floor(rows * 0.28)
      grid.line(trunkX, trunkY, trunkX - 2, rows - 3, "/", "j")
      grid.line(trunkX, trunkY + 2, trunkX + 3, Math.floor(rows * 0.56), "\\", "j")
      grid.line(trunkX - 1, Math.floor(rows * 0.42), trunkX - 8, Math.floor(rows * 0.32), "/", "j")
      grid.line(trunkX + 2, Math.floor(rows * 0.45), trunkX + 9, Math.floor(rows * 0.34), "\\", "j")
      for (const blossom of blossoms) {
        grid.set(blossom.x, blossom.y, blossom.character, blossom.color)
      }
    }

    if (id === "rose-garden") {
      const archX = Math.floor(cols / 2)
      const archY = Math.floor(rows * 0.32)
      for (let offset = -10; offset <= 10; offset += 1) {
        const archHeight = Math.round(Math.sqrt(Math.max(0, 100 - offset * offset)) * 0.35)
        grid.set(archX + offset, archY - archHeight, offset % 2 ? "/" : "\\", "k")
      }
    }

    for (const flower of flowers) {
      const y = id === "rose-garden" ? Math.floor(rows * 0.58 + flower.rowOffset) : flower.y
      drawFlower(grid, flower.x, y, flower.scale, time, flower.phase, controls, flower.kind)
    }
    if (selected.has("mushrooms")) {
      for (const mushroom of mushroomPositions) {
        grid.text(mushroom.x, mushroom.y, "(o)", "n")
        grid.set(mushroom.x + 1, mushroom.y + 1, "|", "j")
      }
    }
    if (selected.has("shrubs")) {
      for (let x = 0; x < cols; x += 11) {
        const y = Math.floor(rows * (0.81 + Math.sin(x) * 0.025))
        grid.text(x, y, "♣♣", "k")
      }
    }
    drawDecorations(grid, decorations, time, controls)

    if (controls.burst && time - controls.burst.at < 0.8) {
      const radius = Math.round((time - controls.burst.at) * 18)
      grid.circle(controls.burst.x, controls.burst.y, radius, ".", paletteKeys.glow)
    }
    return grid.frame()
  }
}
