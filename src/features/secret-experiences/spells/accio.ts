import { Color, PointsMaterial } from "three"
import type { SpellExperience } from "../types/spell"
import { createParticles } from "../effects/createParticles"

export function createSpell(): SpellExperience {
  const field = createParticles(1800, 7, "#efcf9b", 0.032)
  const velocities = field.velocities
  const positions = field.positions
  const targets = field.targets
  const initial = new Float32Array(positions)
  const material = field.material as PointsMaterial
  let time = 0
  velocities.fill(0)

  for (let index = 0; index < positions.length; index += 3) {
    const angle = Math.random() * Math.PI * 2
    const radius = 0.12 + Math.random() * 1.4
    targets[index] = Math.cos(angle) * radius
    targets[index + 1] = Math.sin(angle) * radius
    targets[index + 2] = (Math.random() - 0.5) * 0.9
  }

  return {
    id: "accio",
    activate({ scene, reducedMotion, animations }) {
      scene.add(field.points)
      if (reducedMotion) {
        positions.set(targets)
        field.geometry.attributes.position.needsUpdate = true
        material.opacity = 0.65
      } else {
        material.opacity = 0
        animations.timeline().to(material, { opacity: 0.72, duration: 1.4, ease: "sine.out" }, 0)
      }
    },
    update(delta, context) {
      time += delta
      const pull = Math.min(delta * (1.1 + Math.min(time, 3) * 0.55), 0.12)
      const cursorX = context.pointer.x * 0.42
      const cursorY = context.pointer.y * 0.32
      for (let index = 0; index < positions.length; index += 3) {
        const dx = targets[index] + cursorX - positions[index]
        const dy = targets[index + 1] + cursorY - positions[index + 1]
        velocities[index] = (velocities[index] + dx * pull) * 0.94
        velocities[index + 1] = (velocities[index + 1] + dy * pull) * 0.94
        velocities[index + 2] = (velocities[index + 2] - positions[index + 2] * pull) * 0.94
        positions[index] += velocities[index]
        positions[index + 1] += velocities[index + 1]
        positions[index + 2] += velocities[index + 2]
      }
      field.geometry.attributes.position.needsUpdate = true
      field.points.rotation.z = Math.sin(time * 0.28) * 0.025
      field.points.rotation.y = Math.sin(time * 0.16) * 0.04
      field.points.material.color.copy(new Color("#efcf9b"))
    },
    deactivate() {
      positions.set(initial)
      velocities.fill(0)
      time = 0
    },
    dispose() {},
  }
}
