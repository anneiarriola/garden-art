import assert from "node:assert/strict"
import test from "node:test"
import { createMoonflowerScene } from "../src/art/moonflower.ts"
import { createForestScene } from "../src/art/forest.ts"
import { createSpellGardenScene } from "../src/features/ascii-garden/compositions/spellGardens.ts"
import { createDecorativeOverlay } from "../src/features/ascii-garden/compositions/decorativeOverlay.ts"
import { DECORATION_CATALOG } from "../src/features/ascii-garden/decorativeElements.ts"
import type { SpellGardenId } from "../src/features/ascii-garden/types.ts"

test("scene frames preserve the requested grid dimensions and matching color plane", () => {
  const frame = createMoonflowerScene(84, 36, 11)(0)
  assert.equal(typeof frame, "object")
  if (typeof frame === "string") return

  const rows = frame.text.split("\n")
  const colorRows = frame.color.split("\n")
  assert.equal(rows.length, 36)
  assert.equal(colorRows.length, 36)
  assert.ok(rows.every((row) => [...row].length === 84))
  assert.ok(colorRows.every((row) => [...row].length === 84))
})

test("seeded scenes are repeatable and regeneration changes the composition", () => {
  const original = createMoonflowerScene(72, 32, 7)(0)
  const repeated = createMoonflowerScene(72, 32, 7)(0)
  const regenerated = createMoonflowerScene(72, 32, 8)(0)

  assert.deepEqual(repeated, original)
  assert.notDeepEqual(regenerated, original)
})

test("time, wind, and density affect frames without changing their shape", () => {
  const draw = createMoonflowerScene(80, 34, 3)
  const still = draw(0, { density: 100, effects: true, windX: 0.5, burst: null })
  const later = draw(3.5, { density: 100, effects: true, windX: 0.9, burst: null })
  const sparse = draw(0, { density: 25, effects: true, windX: 0.5, burst: null })
  const ripple = draw(0, {
    density: 100,
    effects: true,
    windX: 0.5,
    burst: { x: 40, y: 12, at: 0 },
  })

  assert.notDeepEqual(later, still)
  assert.notDeepEqual(sparse, still)
  assert.notDeepEqual(ripple, still)
  for (const frame of [still, later, sparse, ripple]) {
    assert.equal(typeof frame, "object")
    if (typeof frame !== "string") {
      assert.equal(frame.text.split("\n").length, 34)
      assert.equal(frame.color.split("\n").length, 34)
    }
  }
})

test("turning ambient effects off freezes time-based scenery", () => {
  const draw = createMoonflowerScene(80, 34, 3)
  const first = draw(0, { density: 72, effects: false, windX: 0.1, burst: null })
  const later = draw(8, { density: 72, effects: false, windX: 0.9, burst: null })
  assert.deepEqual(later, first)
})

test("forest scene frames preserve the grid and animate the campfire", () => {
  const draw = createForestScene(84, 36, 11)
  const first = draw(0)
  const later = draw(0.5)
  assert.equal(typeof first, "object")
  assert.equal(typeof later, "object")
  if (typeof first === "string" || typeof later === "string") return

  const rows = first.text.split("\n")
  const colorRows = first.color.split("\n")
  assert.equal(rows.length, 36)
  assert.equal(colorRows.length, 36)
  assert.ok(rows.every((row) => [...row].length === 84))
  assert.ok(colorRows.every((row) => [...row].length === 84))
  assert.notDeepEqual(later, first)
})

test("each spell garden renders a distinct animated ASCII composition", () => {
  const ids: SpellGardenId[] = [
    "carnation-garden",
    "starry-night",
    "moonlit-garden",
    "wildflower-meadow",
    "cherry-blossom",
    "rose-garden",
  ]
  const frames = ids.map((id) => {
    const draw = createSpellGardenScene(id, 84, 36, 11)
    const first = draw(0)
    const later = draw(2.4)
    assert.deepEqual(draw(0), first)
    assert.notDeepEqual(later, first)
    assert.equal(typeof first, "object")
    if (typeof first === "string") throw new Error("Spell garden frames include color planes.")
    assert.equal(first.text.split("\n").length, 36)
    assert.equal(first.color.split("\n").length, 36)
    assert.ok(first.text.split("\n").every((line) => [...line].length === 84))
    return first.text
  })
  assert.equal(new Set(frames).size, ids.length)
})

test("the reusable decoration catalog overlays animated elements without changing grid dimensions", () => {
  const decorations = DECORATION_CATALOG.map(({ id }) => id)
  const overlay = createDecorativeOverlay(84, 36, 11, decorations)
  const base = createMoonflowerScene(84, 36, 11)(0)
  const first = overlay(base, 0, true)
  const later = overlay(base, 2.2, true)
  assert.notDeepEqual(later, first)
  for (const frame of [first, later]) {
    assert.equal(typeof frame, "object")
    if (typeof frame === "string") throw new Error("Decorative overlays include color planes.")
    assert.equal(frame.text.split("\n").length, 36)
    assert.equal(frame.color.split("\n").length, 36)
    assert.ok(frame.text.split("\n").every((line) => [...line].length === 84))
    assert.ok(frame.color.split("\n").every((line) => [...line].length === 84))
  }
})
