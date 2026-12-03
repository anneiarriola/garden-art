import assert from "node:assert/strict"
import test from "node:test"
import type { SpellContext, SpellId, SpellModule } from "../src/features/secret-experiences/types/spell.ts"
import { ExperienceManager } from "../src/features/secret-experiences/services/ExperienceManager.ts"
import { SpellDetector } from "../src/features/secret-experiences/services/SpellDetector.ts"
import { SpellEventBus } from "../src/features/secret-experiences/services/SpellEventBus.ts"
import { SpellRegistry } from "../src/features/secret-experiences/services/SpellRegistry.ts"
import { validateCustomSpell } from "../src/features/secret-experiences/types/customSpell.ts"
import type { CustomSpellDefinition } from "../src/features/secret-experiences/types/customSpell.ts"
import { ExperienceOrchestrator } from "../src/features/experience-orchestrator/services/ExperienceOrchestrator.ts"
import { ExperienceStateMachine } from "../src/features/experience-orchestrator/state-machine/ExperienceStateMachine.ts"

const spellCommands = ["ALOHOMORA", "LUMOS", "NOX", "ACCIO", "EXPECTO", "FLOREUS"]
const customSpell: CustomSpellDefinition = {
  id: "dawn-garden",
  name: "Dawn Garden",
  keyword: "DAWN-GARDEN",
  description: "A meadow wakes in gentle light.",
  composition: "wildflower-meadow",
  palette: {
    background: "#17243a",
    flower: "#e9c7d0",
    leaves: "#446b55",
    glow: "#e9d585",
  },
  decorations: ["daisy", "fireflies"],
  animation: "bloom",
  speed: 1,
  duration: 6000,
  effects: true,
  transition: "portal",
  technology: "Three.js + GSAP",
}

test("the detector accepts each registered command case-insensitively", () => {
  const detector = new SpellDetector(new SpellRegistry())
  for (const command of spellCommands) {
    assert.equal(detector.detect(command.toLowerCase()), command.toLowerCase())
    assert.equal(detector.detect(`  ${command}  `), command.toLowerCase())
  }
})

test("the registry maps each spell to its requested garden composition", () => {
  const registry = new SpellRegistry()
  const compositions = {
    alohomora: "carnation-garden",
    lumos: "starry-night",
    nox: "moonlit-garden",
    accio: "wildflower-meadow",
    expecto: "cherry-blossom",
    floreus: "rose-garden",
  }
  for (const [spell, composition] of Object.entries(compositions)) {
    assert.equal(registry.getMetadata(spell).composition, composition)
  }
})

test("the detector ignores unknown and partial commands", () => {
  const detector = new SpellDetector(new SpellRegistry())
  assert.equal(detector.detect("not-a-command"), null)
  assert.equal(detector.detect("LUM"), null)
  assert.equal(detector.detect("LUMOS PLEASE"), null)
})

test("the orchestrator validates a spell before starting its associated ASCII reveal", () => {
  const registry = new SpellRegistry()
  const detector = new SpellDetector(registry)
  const orchestrator = new ExperienceOrchestrator(detector, registry)
  assert.equal(orchestrator.machine.getSnapshot().stage, "SPELL_INPUT")
  assert.equal(orchestrator.submit("not-a-spell"), null)
  assert.deepEqual(orchestrator.machine.getSnapshot(), {
    stage: "SPELL_INPUT",
    error: "El jardín no reconoce ese hechizo.",
  })
  assert.equal(orchestrator.submit("  LUMOS "), "lumos")
  assert.equal(orchestrator.machine.getSnapshot().stage, "SPELL_ANIMATION")
  assert.equal(orchestrator.compositionFor("lumos"), "starry-night")
})

test("the orchestrator rejects repeated spells while an experience is active", () => {
  const registry = new SpellRegistry()
  const orchestrator = new ExperienceOrchestrator(new SpellDetector(registry), registry)
  assert.equal(orchestrator.submit("lumos"), "lumos")
  assert.equal(orchestrator.submit("nox"), null)
  assert.equal(orchestrator.machine.getSnapshot().stage, "SPELL_ANIMATION")
  if (orchestrator.machine.getSnapshot().stage === "SPELL_ANIMATION") {
    assert.equal(orchestrator.machine.getSnapshot().spellId, "lumos")
  }
})

test("the central state machine enforces spell, transition, reveal, and return ordering", () => {
  const machine = new ExperienceStateMachine()
  assert.equal(machine.dispatch({ type: "ANIMATION_COMPLETE" }), false)
  machine.dispatch({ type: "SUBMIT", command: "NOX" })
  machine.dispatch({ type: "VALID", spellId: "nox" })
  assert.equal(machine.getSnapshot().stage, "SPELL_ANIMATION")
  machine.dispatch({ type: "ANIMATION_COMPLETE" })
  assert.equal(machine.getSnapshot().stage, "SPELL_TRANSITION")
  machine.dispatch({ type: "TRANSITION_COMPLETE" })
  assert.equal(machine.getSnapshot().stage, "ASCII_REVEAL")
  machine.dispatch({ type: "ASCII_READY" })
  assert.equal(machine.getSnapshot().stage, "ASCII_EXPERIENCE")
  machine.dispatch({ type: "RETURN" })
  machine.dispatch({ type: "HOME" })
  assert.deepEqual(machine.getSnapshot(), { stage: "SPELL_INPUT", error: null })
})

test("the hidden shortcut is suppressed for editable targets", () => {
  const detector = new SpellDetector(new SpellRegistry())
  const editableTarget = new EventTarget() as EventTarget & {
    closest: (selector: string) => Element | null
  }
  editableTarget.closest = (selector) => selector.includes("textarea") ? {} as Element : null
  assert.equal(detector.canOpenFrom(editableTarget), false)
  assert.equal(detector.canOpenFrom(new EventTarget()), true)
  assert.equal(detector.canOpenFrom(null), true)
})

test("only one experience can be reserved at a time", () => {
  const manager = new ExperienceManager(new SpellRegistry(), new SpellEventBus())
  assert.equal(manager.begin("lumos"), true)
  assert.equal(manager.begin("nox"), false)
  assert.equal(manager.active, "lumos")
  manager.deactivate()
  assert.equal(manager.active, null)
  assert.equal(manager.begin("nox"), true)
})

test("deactivation during a lazy import prevents stale activation", async () => {
  const registry = new SpellRegistry()
  let finishLoading: ((module: SpellModule) => void) | undefined
  let activationCount = 0
  registry.register("WAIT", () => new Promise((resolve) => { finishLoading = resolve }))
  const manager = new ExperienceManager(registry, new SpellEventBus())
  manager.begin("wait")
  const activation = manager.activate("wait", {} as SpellContext)
  manager.deactivate()
  finishLoading?.({
    createSpell: () => ({
      id: "wait",
      activate: () => { activationCount += 1 },
      update: () => undefined,
      deactivate: () => undefined,
      dispose: () => undefined,
    }),
  })
  await activation
  assert.equal(activationCount, 0)
  assert.equal(manager.active, null)
})

test("experience deactivation disposes resources and permits a later activation", async () => {
  const registry = new SpellRegistry()
  const calls = { activate: 0, update: 0, deactivate: 0, dispose: 0 }
  const id: SpellId = "testspell"
  registry.register(id, async () => ({
    createSpell: () => ({
      id,
      activate: () => { calls.activate += 1 },
      update: () => { calls.update += 1 },
      deactivate: () => { calls.deactivate += 1 },
      dispose: () => { calls.dispose += 1 },
    }),
  }))
  const manager = new ExperienceManager(registry, new SpellEventBus())
  assert.equal(manager.begin(id), true)
  await manager.activate(id, {} as SpellContext)
  manager.update(0.1, {} as SpellContext)
  manager.deactivate()
  assert.deepEqual(calls, { activate: 1, update: 1, deactivate: 1, dispose: 1 })
  assert.equal(manager.begin(id), true)
})

test("a completed experience releases its active slot and disposes resources", async () => {
  const registry = new SpellRegistry()
  const events = new SpellEventBus()
  let disposed = 0
  registry.register("FINISH", async () => ({
    createSpell: () => ({
      id: "finish",
      activate: () => undefined,
      update: () => undefined,
      deactivate: () => undefined,
      dispose: () => { disposed += 1 },
    }),
  }))
  const manager = new ExperienceManager(registry, events)
  manager.begin("finish")
  await manager.activate("finish", {} as SpellContext)
  events.emit("experience:finished", { id: "finish" })
  assert.equal(manager.active, null)
  assert.equal(disposed, 1)
})

test("the registry supports adding another lazily loaded experience", async () => {
  const registry = new SpellRegistry()
  registry.register("HIDDEN-TEST", async () => ({
    createSpell: () => ({
      id: "hidden-test",
      activate: () => undefined,
      update: () => undefined,
      deactivate: () => undefined,
      dispose: () => undefined,
    }),
  }))
  assert.equal(registry.resolve(" hidden-test "), "hidden-test")
  assert.equal(typeof (await registry.load("hidden-test")).createSpell, "function")
})

test("custom spell definitions validate data and reject unsupported values", () => {
  assert.equal(validateCustomSpell(customSpell), true)
  assert.equal(validateCustomSpell({ ...customSpell, keyword: "bad keyword" }), false)
  assert.equal(validateCustomSpell({ ...customSpell, decorations: ["run-arbitrary-code"] }), false)
  assert.equal(validateCustomSpell({ ...customSpell, palette: { ...customSpell.palette, glow: "red" } }), false)
})

test("the registry lazily loads, resolves, and removes custom spells without changing its core", async () => {
  const registry = new SpellRegistry()
  registry.registerCustom(customSpell)
  assert.equal(registry.resolve(" dawn-garden "), "dawn-garden")
  assert.equal(registry.getMetadata("dawn-garden").composition, "wildflower-meadow")
  const experience = (await registry.load("dawn-garden")).createSpell()
  assert.equal(experience.id, "dawn-garden")
  experience.dispose()
  assert.equal(registry.removeCustom("dawn-garden"), true)
  assert.equal(registry.resolve("dawn-garden"), null)
  assert.throws(() => registry.registerCustom({ ...customSpell, keyword: "LUMOS" }))
})

test("the typed event bus reports snapshots and experience lifecycle", () => {
  const events = new SpellEventBus()
  const received: string[] = []
  const removeSnapshotListener = events.on("garden:snapshot", (snapshot) => received.push(snapshot.scene))
  events.on("experience:started", ({ id }) => received.push(`start:${id}`))
  events.on("experience:ended", ({ id }) => received.push(`end:${id}`))
  events.emit("garden:snapshot", {
    scene: "moonflower",
    style: "ascii",
    palette: "moonlit",
    density: 72,
    brightness: 58,
    effects: true,
    playing: true,
    seed: 1,
  })
  const manager = new ExperienceManager(new SpellRegistry(), events)
  manager.begin("lumos")
  manager.deactivate()
  removeSnapshotListener()
  assert.deepEqual(received, ["moonflower", "start:lumos", "end:lumos"])
})
