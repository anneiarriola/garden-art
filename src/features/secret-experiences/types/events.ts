export type GardenSnapshot = Readonly<{
  scene: string
  style: "ascii" | "dense" | "dots" | "binary" | "blocks" | "dither" | "monochrome"
  palette: "moonlit" | "aurora" | "wildfire"
  density: number
  brightness: number
  effects: boolean
  playing: boolean
  seed: number
}>

export type SpellEventMap = {
  "garden:snapshot": GardenSnapshot
  "experience:started": { id: string }
  "experience:finished": { id: string }
  "experience:ended": { id: string }
}
