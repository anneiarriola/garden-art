import {
  AmbientLight,
  AdditiveBlending,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three"
import type { SpellExperience } from "../types/spell"
import { createParticles, driftParticles } from "../effects/createParticles"

export function createSpell(): SpellExperience {
  const id = "alohomora"
  const lock = new Group()
  const portal = new Group()
  const transformedGarden = new Group()
  const particles = createParticles(720, 5.2, "#e5c27e", 0.038)
  const keyhole = new Mesh(
    new CircleGeometry(0.13, 24),
    new MeshBasicMaterial({ color: "#17110b" }),
  )
  let phase = 0

  return {
    id,
    activate(nextContext) {
      const { scene, reducedMotion } = nextContext
      scene.background = new Color("#020308")
      scene.add(new AmbientLight("#a69a79", 0.5))
      const keyLight = new DirectionalLight("#f0d7a0", 2.2)
      keyLight.position.set(-4, 5, 7)
      scene.add(keyLight)

      const lockShape = new Shape()
      lockShape.moveTo(-0.88, -0.78)
      lockShape.lineTo(0.88, -0.78)
      lockShape.quadraticCurveTo(1.06, -0.78, 1.06, -0.58)
      lockShape.lineTo(1.06, 0.42)
      lockShape.quadraticCurveTo(1.06, 0.62, 0.88, 0.62)
      lockShape.lineTo(-0.88, 0.62)
      lockShape.quadraticCurveTo(-1.06, 0.62, -1.06, 0.42)
      lockShape.lineTo(-1.06, -0.58)
      lockShape.quadraticCurveTo(-1.06, -0.78, -0.88, -0.78)
      const body = new Mesh(
        new ExtrudeGeometry(lockShape, { depth: 0.25, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 }),
        new MeshStandardMaterial({ color: "#b28a4b", metalness: 0.8, roughness: 0.28 }),
      )
      body.position.z = -0.1
      lock.add(body)
      const shackle = new Mesh(
        new TorusGeometry(0.62, 0.115, 14, 64, Math.PI),
        new MeshStandardMaterial({ color: "#d8bd7a", metalness: 0.85, roughness: 0.2 }),
      )
      shackle.position.y = 0.5
      lock.add(shackle)
      keyhole.position.set(0, -0.05, 0.19)
      lock.add(keyhole)
      scene.add(lock)

      const portalFace = new Mesh(
        new CircleGeometry(1.56, 80),
        new MeshBasicMaterial({ color: "#4b8f91", transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }),
      )
      const portalFaceMaterial = portalFace.material
      portal.add(portalFace)
      const ringMaterials: MeshBasicMaterial[] = []
      for (let ring = 0; ring < 3; ring += 1) {
        const ringMaterial = new MeshBasicMaterial({
          color: ring === 1 ? "#b9e2d1" : "#dfbd82",
          transparent: true,
          opacity: 0,
          blending: AdditiveBlending,
        })
        const halo = new Mesh(
          new TorusGeometry(1.62 + ring * 0.11, 0.035 - ring * 0.006, 8, 96),
          ringMaterial,
        )
        halo.position.z = ring * 0.04
        portal.add(halo)
        ringMaterials.push(ringMaterial)
      }
      portal.position.z = -1.1
      portal.scale.setScalar(reducedMotion ? 1 : 0.03)
      scene.add(portal)

      scene.add(particles.points)
      const portalLight = new PointLight("#8ce5db", 0, 7)
      portalLight.position.z = 1
      portal.add(portalLight)

      for (let flower = 0; flower < 23; flower += 1) {
        const x = (Math.random() - 0.5) * 9
        const height = 0.55 + Math.random() * 1.15
        const stem = new Mesh(
          new CylinderGeometry(0.018, 0.035, height, 7),
          new MeshStandardMaterial({ color: "#739779", roughness: 0.6 }),
        )
        stem.position.set(x, -2.35 + height * 0.5, -2.5 + Math.random() * 0.5)
        transformedGarden.add(stem)
        const bloom = new Group()
        bloom.position.set(x, -2.35 + height, stem.position.z)
        const color = ["#ead8aa", "#d9c4e7", "#e7b6c4"][flower % 3]
        for (let petal = 0; petal < 6; petal += 1) {
          const angle = (petal / 6) * Math.PI * 2
          const petalMesh = new Mesh(
            new CircleGeometry(0.12, 16),
            new MeshBasicMaterial({ color, side: DoubleSide, transparent: true, opacity: 0.86 }),
          )
          petalMesh.position.set(Math.cos(angle) * 0.13, Math.sin(angle) * 0.13, 0)
          bloom.add(petalMesh)
        }
        bloom.add(new Mesh(
          new SphereGeometry(0.055, 12, 8),
          new MeshStandardMaterial({ color: "#f4d18c", emissive: "#c99246", emissiveIntensity: 0.25 }),
        ))
        transformedGarden.add(bloom)
      }
      transformedGarden.position.z = -1.6
      transformedGarden.scale.setScalar(reducedMotion ? 1 : 0.001)
      scene.add(transformedGarden)

      if (reducedMotion) {
        lock.scale.setScalar(0.7)
        portalFaceMaterial.opacity = 0.58
        ringMaterials.forEach((material) => { material.opacity = 0.7 })
        portalLight.intensity = 4
        lock.position.x = -2.4
      } else {
        const sequence = nextContext.animations.timeline()
        sequence
          .fromTo(lock.scale, { x: 0.35, y: 0.35, z: 0.35 }, { x: 0.72, y: 0.72, z: 0.72, duration: 1.7, ease: "power2.out" }, 0)
          .to(lock.rotation, { y: Math.PI * 2, duration: 5.4, ease: "sine.inOut" }, 0.3)
          .to(lock.position, { x: -2.4, duration: 1.6, ease: "power3.inOut" }, 4.7)
          .to(portal.scale, { x: 1, y: 1, z: 1, duration: 2.4, ease: "expo.out" }, 4.7)
          .to(portalLight, { intensity: 4.5, duration: 1.4 }, 5.5)
          .to(portalFaceMaterial, { opacity: 0.62, duration: 1.3 }, 5.2)
          .to(ringMaterials, { opacity: 0.76, duration: 1.1, stagger: 0.12 }, 5.2)
          .to(transformedGarden.scale, { x: 1, y: 1, z: 1, duration: 3.2, ease: "power2.out" }, 6.1)
        phase = 1
      }
    },
    update(delta, activeContext) {
      driftParticles(particles, delta * 0.55, 5.2)
      if (phase) lock.rotation.z += delta * 0.07
      portal.rotation.z += delta * 0.035
      portal.position.x += (activeContext.pointer.x * 0.24 - portal.position.x) * Math.min(delta * 2, 1)
    },
    deactivate() {
      phase = 0
    },
    dispose() {},
  }
}
