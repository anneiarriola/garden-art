import type { Object3D, Texture } from "three"

export function disposeObjectTree(root: Object3D) {
  root.traverse((object) => {
    const renderable = object as Object3D & {
      geometry?: { dispose(): void }
      material?: { dispose(): void } | Array<{ dispose(): void }>
    }
    renderable.geometry?.dispose()
    const materials = Array.isArray(renderable.material)
      ? renderable.material
      : renderable.material ? [renderable.material] : []
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (isTexture(value)) value.dispose()
      }
      material.dispose()
    }
  })
}

function isTexture(value: unknown): value is Texture {
  return typeof value === "object" && value !== null && "isTexture" in value
}
