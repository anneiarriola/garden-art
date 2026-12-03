import assert from "node:assert/strict"
import test from "node:test"
import { createMoonflowerScene } from "../src/art/moonflower.ts"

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
