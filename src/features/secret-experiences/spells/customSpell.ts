import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  Points,
  PointsMaterial,
  RingGeometry,
  SphereGeometry,
} from "three"
import type { SpellExperience, SpellModule } from "../types/spell"
import type { CustomSpellDefinition } from "../types/customSpell"

export function createCustomSpellModule(definition: CustomSpellDefinition): SpellModule {
  return {
    createSpell: () => createCustomExperience(definition),
  }
}

function createCustomExperience(definition: CustomSpellDefinition): SpellExperience {
  const group = new Group()
  const orbMaterial = new MeshBasicMaterial({ color: definition.palette.glow })
  const orb = new Mesh(
    new SphereGeometry(0.42, 32, 24),
    orbMaterial,
  )
  const ringMaterial = new MeshBasicMaterial({
    color: definition.palette.flower,
    transparent: true,
    opacity: 0.3,
    side: DoubleSide,
    blending: AdditiveBlending,
  })
  const ring = new Mesh(
    new RingGeometry(0.68, 0.72, 64),
    ringMaterial,
  )
  const light = new PointLight(definition.palette.glow, 0, 15, 1.8)
  const count = definition.effects ? 520 : 180
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const flower = new Color(definition.palette.flower)
  const glow = new Color(definition.palette.glow)
  for (let index = 0; index < count; index += 1) {
    const radius = 1.2 + Math.random() * 4.5
    const angle = Math.random() * Math.PI * 2
    positions[index * 3] = Math.cos(angle) * radius
    positions[index * 3 + 1] = (Math.random() - 0.5) * 5
    positions[index * 3 + 2] = (Math.random() - 0.5) * 4
    const color = index % 4 === 0 ? flower : glow
    colors[index * 3] = color.r
    colors[index * 3 + 1] = color.g
    colors[index * 3 + 2] = color.b
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("color", new BufferAttribute(colors, 3))
  const pointsMaterial = new PointsMaterial({
    size: 0.045,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const points = new Points(geometry, pointsMaterial)
  let time = 0

  group.add(orb, ring, light, points)

  return {
    id: definition.id,
    activate({ scene, reducedMotion, animations }) {
      scene.add(new AmbientLight(definition.palette.leaves, 0.16), group)
      if (reducedMotion) {
        orb.scale.setScalar(1)
        light.intensity = 58
        pointsMaterial.opacity = definition.effects ? 0.6 : 0.25
        return
      }

      const duration = 1.6 / definition.speed
      const timeline = animations.timeline()
      if (definition.animation === "petals") {
        timeline.fromTo(points.rotation, { z: 0 }, { z: Math.PI * 2, duration: duration * 3, ease: "none" }, 0)
      } else if (definition.animation === "starlight") {
        timeline.fromTo(points.scale, { x: 0.28, y: 0.28, z: 0.28 }, { x: 1, y: 1, z: 1, duration, ease: "power2.out" }, 0)
      } else if (definition.animation === "bloom") {
        timeline.fromTo(ring.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: 1.45, y: 1.45, z: 1, duration, ease: "power2.out" }, 0)
      } else {
        timeline.fromTo(orb.scale, { x: 0.25, y: 0.25, z: 0.25 }, { x: 1, y: 1, z: 1, duration, ease: "power2.out" }, 0)
      }
      timeline.to(orb.scale, { x: 1.12, y: 1.12, z: 1.12, duration: duration * 0.7, yoyo: true, repeat: -1, ease: "sine.inOut" }, 0)
        .to(light, { intensity: 58, duration }, 0)
        .to(pointsMaterial, { opacity: definition.effects ? 0.62 : 0.28, duration }, 0)
        .to(ring.rotation, { z: Math.PI * 2, duration: duration * 4, repeat: -1, ease: "none" }, 0)
    },
    update(delta, context) {
      time += delta
      points.rotation.y += delta * 0.025
      const targetX = (context.pointer.x * 2.4)
      const targetY = (context.pointer.y * 1.5) + Math.sin(time * 0.6) * 0.12
      orb.position.x += (targetX - orb.position.x) * Math.min(delta * 1.5, 1)
      orb.position.y += (targetY - orb.position.y) * Math.min(delta * 1.5, 1)
      light.position.copy(orb.position)
    },
    deactivate() {
      time = 0
    },
    dispose() {
      geometry.dispose()
      pointsMaterial.dispose()
      orb.geometry.dispose()
      orbMaterial.dispose()
      ring.geometry.dispose()
      ringMaterial.dispose()
    },
  }
}
