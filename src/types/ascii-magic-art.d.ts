declare module "ascii-magic-art/lib/kit.js" {
  export class Grid {
    cols: number
    rows: number
    constructor(cols: number, rows: number)
    clear(character?: string, color?: string): this
    set(x: number, y: number, character: string, color?: string): void
    frame(): string | { text: string; color: string }
  }
}

declare module "ascii-magic-art/runtime/glyphs.js" {
  export function restyle(
    frame: import("./ascii").GardenFrame,
    palette: import("./ascii").MoonflowerPalette,
    options: { look?: string; all?: boolean; mono?: boolean; gamma?: number },
  ): import("./ascii").GardenFrame
}

declare module "ascii-magic-art/runtime/canvas.js" {
  export class GlyphAtlas {
    key: string
    reset(cw: number, ch: number, dpr: number): void
  }

  export function cellAspect(meta?: { cell?: string }): number
  export function frameFor(
    frame: import("./ascii").GardenFrame,
    palette: import("./ascii").MoonflowerPalette,
    meta: { cell?: string },
    look?: { look?: string; mono?: boolean; all?: boolean; gamma?: number },
  ): {
    frame: import("./ascii").GardenFrame
    mode: "text" | "circle" | "square" | "dither"
  }
  export function paint(
    context: CanvasRenderingContext2D,
    frame: import("./ascii").GardenFrame,
    palette: import("./ascii").MoonflowerPalette,
    options: {
      x: number
      y: number
      cw: number
      ch: number
      ink: string
      mode: "text" | "circle" | "square" | "dither"
      look: string
      mono: boolean
      gamma: number
      density: number
      size: number
      dpr: number
      atlas: GlyphAtlas
    },
  ): void
}
