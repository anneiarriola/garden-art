import { AmbientLight, Color, PointLight } from "three"
import type { SpellExperience } from "../types/spell"
import { createParticles, driftParticles } from "../effects/createParticles"

export function createSpell(): SpellExperience {
  const stars = createParticles(1200, 7, "#b8d7f0", 0.024)
  const moonGlow = new PointLight("#c9d8e8", 5, 15)
  let time = 0

  return {
    id: "nox",
    activate({ scene, reducedMotion, animations }) {
      scene.background = new Color("#02040a")
      const ambient = new AmbientLight("#d7dfeb", 1.15)
      scene.add(ambient, moonGlow, stars.points)
      if (reducedMotion) {
        ambient.intensity = 0.025
        moonGlow.intensity = 0.05
        stars.material.opacity = 0.7
      } else {
        stars.material.opacity = 0
        animations.timeline()
          .to(ambient, { intensity: 0.025, duration: 2.8, ease: "sine.inOut" }, 0)
          .to(moonGlow, { intensity: 0.05, duration: 2.8, ease: "sine.inOut" }, 0)
          .to(stars.material, { opacity: 0.72, duration: 2.2, ease: "sine.out" }, 1.1)
      }
    },
    update(delta) {
      time += delta
      driftParticles(stars, delta * 0.45, 7)
      stars.points.rotation.y = Math.sin(time * 0.08) * 0.06
      stars.points.position.y = Math.sin(time * 0.3) * 0.06
      moonGlow.position.set(-3.2, 1.8, 1)
    },
    deactivate() {
      time = 0
    },
    dispose() {},
  }
}
