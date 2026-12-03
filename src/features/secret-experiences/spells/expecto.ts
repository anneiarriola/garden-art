import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from "three"
import type { SpellExperience } from "../types/spell"

const PARTICLE_COUNT = 4600

export function createSpell(): SpellExperience {
  const initial = new Float32Array(PARTICLE_COUNT * 3)
  const target = new Float32Array(PARTICLE_COUNT * 3)
  const positions = new Float32Array(PARTICLE_COUNT * 3)
  const progress = { value: 0 }
  const geometry = new BufferGeometry()
  const material = new PointsMaterial({
    color: "#b8f5e8",
    size: 0.036,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: AdditiveBlending,
    sizeAttenuation: true,
  })
  const apparition = new Points(geometry, material)
  let time = 0

  for (let index = 0; index < PARTICLE_COUNT; index += 1) {
    const offset = index * 3
    const side = index % 2 === 0 ? -1 : 1
    const wing = Math.random()
    const span = 0.25 + Math.random() * 3.2
    const feather = (Math.random() - 0.5) * (0.25 + wing * 1.05)
    const sweep = Math.sin(wing * Math.PI) * 0.8
    const isBody = index % 9 === 0
    target[offset] = isBody ? (Math.random() - 0.5) * 0.32 : side * span
    target[offset + 1] = isBody
      ? -1.7 + Math.random() * 3.2
      : 0.25 + sweep + feather - wing * 0.65
    target[offset + 2] = (Math.random() - 0.5) * (isBody ? 0.35 : 0.7)
    initial[offset] = (Math.random() - 0.5) * 12
    initial[offset + 1] = (Math.random() - 0.5) * 9
    initial[offset + 2] = (Math.random() - 0.5) * 8
    positions[offset] = initial[offset]
    positions[offset + 1] = initial[offset + 1]
    positions[offset + 2] = initial[offset + 2]
  }
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setDrawRange(0, 0)

  return {
    id: "expecto",
    activate(nextContext) {
      const { scene, reducedMotion, animations } = nextContext
      scene.add(apparition)
      if (reducedMotion) {
        progress.value = 1
        positions.set(target)
        geometry.setDrawRange(0, PARTICLE_COUNT)
        geometry.attributes.position.needsUpdate = true
      } else {
        animations.timeline()
          .to(progress, { value: 1, duration: 4.2, ease: "power2.inOut" }, 0)
          .to(progress, { value: 0, duration: 2.4, ease: "power2.in" }, 9)
          .to(material, {
            opacity: 0,
            duration: 1.6,
            ease: "sine.in",
            onComplete: () => nextContext.events.emit("experience:finished", { id: "expecto" }),
          }, 10)
      }
    },
    update(delta, context) {
      time += delta
      const activeCount = Math.ceil(PARTICLE_COUNT * progress.value)
      geometry.setDrawRange(0, activeCount)
      for (let index = 0; index < activeCount * 3; index += 3) {
        positions[index] = initial[index] + (target[index] - initial[index]) * progress.value
        positions[index + 1] = initial[index + 1] + (target[index + 1] - initial[index + 1]) * progress.value
        positions[index + 2] = initial[index + 2] + (target[index + 2] - initial[index + 2]) * progress.value
      }
      geometry.attributes.position.needsUpdate = true
      apparition.position.x += (context.pointer.x * 0.42 - apparition.position.x) * Math.min(delta, 1)
      apparition.position.y += (context.pointer.y * 0.28 + Math.sin(time * 0.65) * 0.12 - apparition.position.y) * Math.min(delta, 1)
      apparition.rotation.y = Math.sin(time * 0.24) * 0.08
      apparition.rotation.z = Math.sin(time * 0.32) * 0.025
    },
    deactivate() {
      progress.value = 0
      time = 0
    },
    dispose() {},
  }
}
