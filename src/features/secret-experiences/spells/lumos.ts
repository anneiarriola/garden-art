import {
  AdditiveBlending,
  AmbientLight,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  SphereGeometry,
} from "three"
import type { Vector2 } from "three"
import type { SpellExperience } from "../types/spell"
import { createParticles, driftParticles } from "../effects/createParticles"

export function createSpell(): SpellExperience {
  const orb = new Mesh(
    new SphereGeometry(0.34, 48, 32),
    new MeshBasicMaterial({ color: "#fff2c4" }),
  )
  const halo = new Mesh(
    new SphereGeometry(0.95, 32, 24),
    new MeshBasicMaterial({ color: "#f5d992", transparent: true, opacity: 0.11, blending: AdditiveBlending, depthWrite: false }),
  )
  const light = new PointLight("#ffe7ae", 0, 16, 1.7)
  const particles = createParticles(640, 5, "#f5d992", 0.026)
  let time = 0
  let pointer: Vector2 | null = null

  return {
    id: "lumos",
    activate({ scene, reducedMotion, animations, pointer: activePointer }) {
      pointer = activePointer
      scene.add(new AmbientLight("#9aa7b8", 0.18), light, halo, orb, particles.points)
      if (reducedMotion) {
        light.intensity = 85
        halo.scale.setScalar(1.25)
        particles.material.opacity = 0.55
      } else {
        animations.timeline()
          .to(light, { intensity: 85, duration: 1.8, ease: "sine.out" }, 0)
          .fromTo(halo.scale, { x: 0.4, y: 0.4, z: 0.4 }, { x: 1.2, y: 1.2, z: 1.2, duration: 2, ease: "power2.out" }, 0)
          .to(particles.material, { opacity: 0.7, duration: 2 }, 0.3)
      }
    },
    update(delta) {
      time += delta
      driftParticles(particles, delta, 5)
      const targetX = 4.1 * (pointer?.x ?? 0)
      const targetY = 2.6 * (pointer?.y ?? 0) + Math.sin(time * 0.8) * 0.22
      orb.position.x += (targetX - orb.position.x) * Math.min(delta * 1.7, 1)
      orb.position.y += (targetY - orb.position.y) * Math.min(delta * 1.7, 1)
      halo.position.copy(orb.position)
      light.position.copy(orb.position)
      halo.scale.setScalar(1.15 + Math.sin(time * 1.4) * 0.08)
    },
    deactivate() {
      time = 0
      pointer = null
    },
    dispose() {},
  }
}
