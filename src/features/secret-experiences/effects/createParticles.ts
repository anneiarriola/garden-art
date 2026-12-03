import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Points,
  PointsMaterial,
} from "three"

export function createParticles(
  count: number,
  spread: number,
  color: string,
  size = 0.035,
) {
  const positions = new Float32Array(count * 3)
  const velocities = new Float32Array(count * 3)
  const targets = new Float32Array(count * 3)
  for (let index = 0; index < count; index += 1) {
    const offset = index * 3
    positions[offset] = (Math.random() - 0.5) * spread * 2
    positions[offset + 1] = (Math.random() - 0.5) * spread * 2
    positions[offset + 2] = (Math.random() - 0.5) * spread
    velocities[offset] = (Math.random() - 0.5) * 0.16
    velocities[offset + 1] = (Math.random() - 0.5) * 0.2
    velocities[offset + 2] = (Math.random() - 0.5) * 0.08
    targets[offset] = positions[offset]
    targets[offset + 1] = positions[offset + 1]
    targets[offset + 2] = positions[offset + 2]
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  const material = new PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: AdditiveBlending,
    sizeAttenuation: true,
  })
  return { points: new Points(geometry, material), positions, velocities, targets, geometry, material }
}

export function driftParticles(
  field: ReturnType<typeof createParticles>,
  delta: number,
  spread: number,
) {
  for (let index = 0; index < field.positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const bounds = axis === 2 ? spread * 0.5 : spread
      const position = index + axis
      field.positions[position] += field.velocities[position] * delta
      if (field.positions[position] > bounds) field.positions[position] -= bounds * 2
      if (field.positions[position] < -bounds) field.positions[position] += bounds * 2
    }
  }
  field.geometry.attributes.position.needsUpdate = true
}
