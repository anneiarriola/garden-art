import { Grid } from "ascii-magic-art/lib/kit.js"
import type { GardenFrame } from "../types/ascii.ts"
import type { SceneControls } from "./moonflower.ts"

const quietControls: SceneControls = {
  density: 72,
  effects: true,
  windX: 0.5,
  burst: null,
}

export function createForestScene(cols: number, rows: number, seed: number) {
  const grid = new Grid(cols, rows)
  const horizon = Math.round(rows * 0.64)
  const random = (() => {
    let value = Math.sin(seed * 127.1 + cols * 311.7 + rows * 74.7) * 43758.5453
    return () => {
      value += 1
      const sample = Math.sin(value) * 43758.5453
      return sample - Math.floor(sample)
    }
  })()
  const stars = Array.from({ length: Math.floor(cols * rows * 0.012) }, () => ({
    x: Math.floor(random() * cols),
    y: Math.floor(random() * horizon),
    phase: random() * Math.PI * 2,
  }))

  return (time: number, controls: SceneControls = quietControls): GardenFrame => {
    grid.clear()
    for (const star of stars) {
      if (star.y > horizon * 0.85 || randomStarOff(star, time, controls.effects)) continue
      grid.set(star.x, star.y, "✧", "h")
    }

    const treeSpacing = Math.max(5, Math.floor(cols / 10))
    for (let x = -treeSpacing; x < cols + treeSpacing; x += treeSpacing) {
      if (((x * 17 + seed * 13) % 100 + 100) % 100 > controls.density) continue
      const height = 4 + ((x * 7 + seed * 3) % 5 + 5) % 5
      const treeX = x + Math.round(Math.sin(x + seed) * 2)
      for (let row = 0; row < height; row += 1) {
        const y = horizon - height + row
        const half = Math.floor((row + 1) * 0.72)
        for (let offset = -half; offset <= half; offset += 1) {
          if ((row + offset + seed) % 4 !== 0) {
            grid.set(treeX + offset, y, (row + offset) % 3 === 0 ? "^" : "Y", "i")
          }
        }
      }
      grid.set(treeX, horizon, "|", "j")
    }

    for (let x = 0; x < cols; x += 1) {
      const ridge = Math.round(horizon + Math.sin(x * 0.08 + seed) * 1.2)
      grid.set(x, ridge, x % 2 ? "_" : ".", "j")
      for (let y = ridge + 1; y < rows; y += 1) {
        if ((x * 13 + y * 7 + seed) % 5 === 0) grid.set(x, y, y % 2 ? "." : "'", "k")
      }
    }

    const fireX = Math.round(cols * 0.57)
    const fireY = Math.round(rows * 0.77)
    const flicker = controls.effects ? Math.sin(time * 7) : 0
    const flame = flicker > 0.25 ? ["  ^  ", " /|\\ ", "  |  "] : ["  .  ", " \\|/ ", "  |  "]
    flame.forEach((line, row) => {
      for (let col = 0; col < line.length; col += 1) {
        if (line[col] !== " ") grid.set(fireX + col - 2, fireY + row - 2, line[col], row === 0 ? "p" : "g")
      }
    })
    grid.set(fireX - 1, fireY + 1, "/", "f")
    grid.set(fireX, fireY + 1, "=", "f")
    grid.set(fireX + 1, fireY + 1, "\\", "f")
    grid.set(fireX - 3, fireY + 2, "o", "d")
    grid.set(fireX + 3, fireY + 2, "o", "d")

    const girlX = Math.round(cols * 0.46) + Math.round((controls.windX - 0.5) * 2)
    const girlY = fireY
    putLine(grid, girlX - 2, girlY - 5, " _/\\_", "n")
    putLine(grid, girlX - 2, girlY - 4, "(o )", "m")
    putLine(grid, girlX - 2, girlY - 3, " /|\\ ", "n")
    putLine(grid, girlX - 3, girlY - 2, "/_|___", "o")
    putLine(grid, girlX - 3, girlY - 1, "  /  \\", "o")
    putLine(grid, girlX - 3, girlY, " /  / ", "o")

    if (controls.effects) {
      for (let spark = 0; spark < 5; spark += 1) {
        const y = fireY - 4 - ((Math.floor(time * 3 + spark * 2) + spark) % 5)
        const x = fireX + Math.round(Math.sin(time * 2 + spark) * (1 + spark))
        grid.set(x, y, spark % 2 ? "." : "*", "p")
      }
    }

    if (controls.burst && time - controls.burst.at < 1.3) {
      const age = Math.max(0, time - controls.burst.at)
      const radius = 2 + age * 10
      for (let i = 0; i < 18; i += 1) {
        const angle = (i / 18) * Math.PI * 2 + age * 0.4
        grid.set(
          Math.round(controls.burst.x + Math.cos(angle) * radius),
          Math.round(controls.burst.y + Math.sin(angle) * radius * 0.55),
          i % 3 ? "." : "*",
          "p",
        )
      }
    }

    return grid.frame() as GardenFrame
  }
}

function putLine(grid: Grid, x: number, y: number, line: string, color: string) {
  for (let index = 0; index < line.length; index += 1) {
    if (line[index] !== " ") grid.set(x + index, y, line[index], color)
  }
}

function randomStarOff(
  star: { phase: number },
  time: number,
  effects: boolean,
) {
  return effects && Math.sin(time * 1.2 + star.phase) < -0.5
}
