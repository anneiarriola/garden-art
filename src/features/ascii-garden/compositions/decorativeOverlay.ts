import { Grid } from "ascii-magic-art/lib/kit.js"
import type { GardenFrame } from "../../../types/ascii"
import {
  DECORATION_CATALOG,
  type DecorationId,
} from "../decorativeElements.ts"

type FloatingElement = {
  x: number
  y: number
  phase: number
  glyph: string
  color: string
  motion: string
  depth: number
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

export function createDecorativeOverlay(
  cols: number,
  rows: number,
  seed: number,
  selected: readonly DecorationId[],
) {
  const random = randomSource(seed + 47)
  const elements: FloatingElement[] = []
  for (const definition of DECORATION_CATALOG) {
    if (!selected.includes(definition.id)) continue
    const count = Math.min(20, Math.max(2, Math.round(cols * definition.density / 100)))
    for (let index = 0; index < count; index += 1) {
      elements.push({
        x: random() * cols,
        y: definition.group === "ambience"
          ? random() * rows * 0.54
          : rows * (0.46 + random() * 0.5),
        phase: random() * Math.PI * 2,
        glyph: definition.glyphs[Math.floor(random() * definition.glyphs.length)],
        color: definition.colorKey,
        motion: definition.motion,
        depth: 0.4 + random() * 1.4,
      })
    }
  }

  return (frame: GardenFrame, time: number, animate: boolean): GardenFrame => {
    const text = typeof frame === "string" ? frame : frame.text
    const colors = typeof frame === "string" ? "" : frame.color
    const grid = new Grid(cols, rows)
    const textRows = text.split("\n")
    const colorRows = colors.split("\n")
    for (let y = 0; y < Math.min(rows, textRows.length); y += 1) {
      const line = textRows[y]
      const colorLine = colorRows[y] ?? ""
      for (let x = 0; x < Math.min(cols, line.length); x += 1) {
        grid.set(x, y, line[x], colorLine[x] || undefined)
      }
    }

    for (const element of elements) {
      let x = element.x
      let y = element.y
      if (animate) {
        if (element.motion === "sway") x += Math.sin(time * 0.7 + element.phase) * element.depth
        if (element.motion === "drift") {
          x += Math.sin(time * 0.32 + element.phase) * element.depth
          y += Math.sin(time * 0.42 + element.phase) * 1.2
        }
        if (element.motion === "flutter") {
          x += Math.sin(time * 1.5 + element.phase) * element.depth * 2
          y += Math.cos(time * 1.2 + element.phase) * 1.8
        }
        if (element.motion === "fall") {
          y = (y + time * (0.45 + element.depth * 0.18)) % Math.max(1, rows - 2)
          x += Math.sin(time * 0.8 + element.phase) * 1.2
        }
        if (element.motion === "twinkle" && Math.sin(time * 1.6 + element.phase) < -0.15) continue
      }
      grid.text(Math.round(x), Math.round(y), element.glyph, element.color)
    }
    return grid.frame()
  }
}
