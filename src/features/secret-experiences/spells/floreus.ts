import {
  AdditiveBlending,
  AmbientLight,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
} from "three"
import type { SpellExperience } from "../types/spell"
import { createParticles, driftParticles } from "../effects/createParticles"

type Bloom = { flower: Group; stem: Mesh; leaves: Mesh[]; phase: number }

export function createSpell(): SpellExperience {
  const garden = new Group()
  const blooms: Bloom[] = []
  const pollen = createParticles(900, 6, "#e5d797", 0.025)
  let time = 0

  for (let index = 0; index < 17; index += 1) {
    const x = (Math.random() - 0.5) * 10
    const z = (Math.random() - 0.5) * 4
    const height = 1.5 + Math.random() * 2.5
    const stem = new Mesh(
      new CylinderGeometry(0.035, 0.06, height, 8),
      new MeshStandardMaterial({ color: "#52775a", roughness: 0.72 }),
    )
    stem.position.set(x, -2.7 + height / 2, z)
    stem.scale.y = 0.001
    garden.add(stem)

    const flower = new Group()
    flower.position.set(x, -2.7 + height, z)
    const petalMaterial = new MeshStandardMaterial({
      color: ["#f1d8b8", "#e7b6c4", "#d9c6ed", "#eee1ae"][index % 4],
      roughness: 0.42,
      emissive: "#c5a981",
      emissiveIntensity: 0.12,
    })
    for (let petal = 0; petal < 7; petal += 1) {
      const angle = (petal / 7) * Math.PI * 2
      const bloomPetal = new Mesh(new SphereGeometry(0.24, 16, 12), petalMaterial)
      bloomPetal.position.set(Math.cos(angle) * 0.28, Math.sin(angle) * 0.28, 0)
      bloomPetal.scale.set(0.72, 0.42, 0.24)
      bloomPetal.rotation.z = angle
      bloomPetal.scale.multiplyScalar(0.001)
      flower.add(bloomPetal)
    }
    const heart = new Mesh(
      new SphereGeometry(0.13, 16, 12),
      new MeshBasicMaterial({ color: "#f6d88d" }),
    )
    heart.scale.setScalar(0.001)
    flower.add(heart)
    garden.add(flower)

    const leaves: Mesh[] = []
    for (const direction of [-1, 1]) {
      const leaf = new Mesh(
        new SphereGeometry(0.32, 14, 10),
        new MeshStandardMaterial({ color: "#82a778", roughness: 0.68, side: 2 }),
      )
      leaf.position.set(x + direction * 0.2, -2.2 + height * 0.48, z)
      leaf.scale.set(0.001, 0.14, 0.04)
      leaf.rotation.z = direction * -0.5
      garden.add(leaf)
      leaves.push(leaf)
    }
    blooms.push({ flower, stem, leaves, phase: Math.random() * Math.PI * 2 })
  }

  const glow = new Mesh(
    new SphereGeometry(4.5, 32, 24),
    new MeshBasicMaterial({ color: "#d8cc9a", transparent: true, opacity: 0.035, blending: AdditiveBlending, depthWrite: false }),
  )

  return {
    id: "floreus",
    activate({ scene, reducedMotion, animations }) {
      scene.add(new AmbientLight("#d2d6d1", 0.42))
      const light = new DirectionalLight("#ffe4bb", 2)
      light.position.set(-3, 5, 7)
      scene.add(light, glow, garden, pollen.points)
      if (reducedMotion) {
        for (const bloom of blooms) {
          bloom.stem.scale.y = 1
          for (const leaf of bloom.leaves) leaf.scale.x = 0.75
          bloom.flower.children.slice(0, 7).forEach((petal) => petal.scale.multiplyScalar(1000))
          bloom.flower.children[7].scale.setScalar(1)
        }
        pollen.material.opacity = 0.38
      } else {
        const timeline = animations.timeline()
        blooms.forEach((bloom, index) => {
          const delay = index * 0.13
          timeline.to(bloom.stem.scale, { y: 1, duration: 1.1 + index % 4 * 0.12, ease: "power2.out" }, delay)
          timeline.to(bloom.leaves.map((leaf) => leaf.scale), { x: 0.75, duration: 0.75, stagger: 0.12, ease: "back.out(1.7)" }, delay + 0.38)
          timeline.to(bloom.flower.children.slice(0, 7).map((petal) => petal.scale), { x: 1, y: 1, z: 1, duration: 0.85, stagger: 0.06, ease: "back.out(1.8)" }, delay + 0.7)
        })
        timeline.to(pollen.material, { opacity: 0.56, duration: 2.3 }, 0.5)
        timeline.to(glow.material, { opacity: 0.09, duration: 2.8 }, 0.7)
      }
    },
    update(delta) {
      time += delta
      driftParticles(pollen, delta * 0.4, 6)
      for (const bloom of blooms) {
        bloom.flower.rotation.z = Math.sin(time * 0.42 + bloom.phase) * 0.08
        bloom.stem.rotation.z = Math.sin(time * 0.28 + bloom.phase) * 0.025
      }
      garden.position.x = Math.sin(time * 0.13) * 0.12
      glow.position.y = 0.5 + Math.sin(time * 0.3) * 0.16
    },
    deactivate() {
      time = 0
    },
    dispose() {},
  }
}
