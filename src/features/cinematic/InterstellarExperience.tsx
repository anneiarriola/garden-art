import { useEffect, useRef, useState } from "react"
import {
  AdditiveBlending,
  AmbientLight,
  ACESFilmicToneMapping,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshStandardMaterial,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  PlaneGeometry,
  RingGeometry,
  Scene,
  ShaderMaterial,
  PCFShadowMap,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  SRGBColorSpace,
} from "three"
import type { Material, Texture } from "three"
import { ProceduralAudio } from "./ProceduralAudio"

const scenarios = [
  { id: "gargantua", index: 0, label: "Gargantúa", subtitle: "Horizonte de sucesos", camera: [0, 3.2, 15] },
  { id: "saturn", index: 1, label: "Saturno", subtitle: "Ecos del sistema externo", camera: [0, 3.5, 27] },
  { id: "wormhole", index: 2, label: "Gusano", subtitle: "Cruce espacial", camera: [0, 0, 16] },
  { id: "miller", index: 3, label: "Miller", subtitle: "Un océano bajo el cielo", camera: [0, 4.7, 10] },
  { id: "tesseract", index: 4, label: "Teseracto", subtitle: "El tiempo hecho lugar", camera: [0, 0, 20] },
] as const

type Props = { reducedMotion: boolean; onClose: () => void }
type World = { groups: Group[]; update: (time: number, delta: number, animate: boolean) => void; dispose: () => void }
type CameraInteraction = { yaw: number; pitch: number; zoom: number; dragging: boolean; pinchDistance: number; pointers: Map<number, Vector2> }

function cameraTarget(index: number) {
  return index === 3 ? new Vector3(0, -0.1, -15) : new Vector3(0, 0, 0)
}

function cameraAngles(index: number) {
  const target = cameraTarget(index)
  const preset = scenarios[index].camera
  const x = preset[0] - target.x
  const y = preset[1] - target.y
  const z = preset[2] - target.z
  const distance = Math.hypot(x, y, z)
  return { yaw: Math.atan2(x, z), pitch: Math.asin(y / distance) }
}

function canvasTexture(paint: (ctx: CanvasRenderingContext2D, width: number, height: number) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = 2048
  canvas.height = 1024
  const context = canvas.getContext("2d")!
  paint(context, canvas.width, canvas.height)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function makeStars(scene: Scene, amount = 2200, spread = 110) {
  const positions = new Float32Array(amount * 3)
  const colors = new Float32Array(amount * 3)
  for (let i = 0; i < amount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread
    positions[i * 3 + 1] = (Math.random() - 0.5) * spread
    positions[i * 3 + 2] = -Math.random() * spread
    const tint = new Color().setHSL(0.55 + Math.random() * 0.12, 0.18 + Math.random() * 0.35, 0.6 + Math.random() * 0.4)
    colors[i * 3] = tint.r
    colors[i * 3 + 1] = tint.g
    colors[i * 3 + 2] = tint.b
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("color", new BufferAttribute(colors, 3))
  const stars = new Points(geometry, new PointsMaterial({ size: 0.075, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.9 }))
  scene.add(stars)
}

function createSaturnTexture() {
  return canvasTexture((ctx, w, h) => {
    const image = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      const latitude = y / h
      const band = Math.sin(latitude * 112 + Math.sin(latitude * 26) * 1.1) * 0.5 + Math.sin(latitude * 278) * 0.08
      for (let x = 0; x < w; x++) {
        const longitude = x / w
        const flow = Math.sin(longitude * 34 + Math.sin(latitude * 28) * 1.2) * 1.5 + Math.sin(longitude * 13 - latitude * 19) * 0.8
        const storm = Math.exp(-(((longitude - 0.57) / 0.055) ** 2 + ((latitude - 0.36) / 0.025) ** 2))
        const i = (y * w + x) * 4
        const base = 179 + band * 14 + flow + storm * 18
        image.data[i] = base * 1.01
        image.data[i + 1] = base * 0.98
        image.data[i + 2] = base * 0.86
        image.data[i + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
    const haze = ctx.createLinearGradient(0, 0, 0, h)
    haze.addColorStop(0, "rgba(255,244,218,.14)")
    haze.addColorStop(0.5, "rgba(255,255,255,0)")
    haze.addColorStop(1, "rgba(132,112,82,.12)")
    ctx.fillStyle = haze
    ctx.fillRect(0, 0, w, h)
  })
}

function createSaturnRingTexture() {
  const canvas = document.createElement("canvas")
  canvas.width = 1024
  canvas.height = 1024
  const context = canvas.getContext("2d")!
  const image = context.createImageData(canvas.width, canvas.height)
  const smooth = (start: number, end: number, value: number) => {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
    return t * t * (3 - 2 * t)
  }
  const band = (radius: number, inner: number, outer: number, feather: number) => smooth(inner, inner + feather, radius) * (1 - smooth(outer - feather, outer, radius))
  const cColor = [192, 185, 168], bColor = [212, 204, 183], aColor = [186, 181, 168], fColor = [201, 193, 174]
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const u = (x / canvas.width) * 2 - 1
      const v = (y / canvas.height) * 2 - 1
      const radius = Math.sqrt(u * u + v * v)
      const angle = Math.atan2(v, u)
      const grain = (Math.random() - 0.5) * 10
      const fine = Math.sin(radius * 760 + Math.sin(angle * 5) * 1.1 + Math.sin(angle * 17) * 0.3) * 5
      const broad = Math.sin(radius * 94 + Math.sin(angle * 5) * 0.5) * 6
      const cRing = band(radius, 4.02 / 7.62, 4.97 / 7.62, 0.008)
      const bRing = band(radius, 4.97 / 7.62, 6.34 / 7.62, 0.006)
      const aRing = band(radius, 6.57 / 7.62, 7.38 / 7.62, 0.006)
      const fRing = band(radius, 7.54 / 7.62, 7.61 / 7.62, 0.002)
      const regionDensity = cRing * 0.42 + bRing * 0.9 + aRing * 0.72 + fRing * 0.48
      const density = Math.max(0, Math.min(1, regionDensity * (0.9 + (fine + broad + grain) / 180)))
      const variation = 1 + (fine + broad + grain) / 420
      const i = (y * canvas.width + x) * 4
      image.data[i] = (cColor[0] * cRing + bColor[0] * bRing + aColor[0] * aRing + fColor[0] * fRing) * variation
      image.data[i + 1] = (cColor[1] * cRing + bColor[1] * bRing + aColor[1] * aRing + fColor[1] * fRing) * variation
      image.data[i + 2] = (cColor[2] * cRing + bColor[2] * bRing + aColor[2] * aRing + fColor[2] * fRing) * variation
      image.data[i + 3] = radius > 1 ? 0 : density * 255
    }
  }
  context.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function cubeVertices(halfSize: number) {
  return Array.from({ length: 8 }, (_, index) => new Vector3(
    index & 1 ? halfSize : -halfSize,
    index & 2 ? halfSize : -halfSize,
    index & 4 ? halfSize : -halfSize,
  ))
}

function cubeEdges(vertices: Vector3[]) {
  const points: number[] = []
  for (let index = 0; index < 8; index++) {
    for (const bit of [1, 2, 4]) {
      if (index & bit) continue
      const a = vertices[index]
      const b = vertices[index | bit]
      points.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3))
  return geometry
}

function connectVertices(outer: Vector3[], inner: Vector3[]) {
  const points: number[] = []
  const colors: number[] = []
  for (let index = 0; index < 8; index++) {
    const a = outer[index]
    const b = inner[index]
    const colorA = new Color(0x92c3cf).multiplyScalar(0.52 + (index % 4) * 0.11)
    const colorB = new Color(0xdcc493).multiplyScalar(0.62 + (index % 3) * 0.1)
    points.push(a.x, a.y, a.z, b.x, b.y, b.z)
    colors.push(colorA.r, colorA.g, colorA.b, colorB.r, colorB.g, colorB.b)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3))
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3))
  return geometry
}

function createLensedStarArc() {
  const count = 620
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const sourceRadius = 0.15 + Math.random() * 7.8
    const imageRadius = (sourceRadius + Math.sqrt(sourceRadius * sourceRadius + 4 * 2.1 * 2.1)) * 0.5
    const angle = Math.random() * Math.PI * 2
    positions[i * 3] = Math.cos(angle) * imageRadius
    positions[i * 3 + 1] = Math.sin(angle) * imageRadius
    positions[i * 3 + 2] = -0.12 - Math.random() * 0.16
    const warm = Math.random() > 0.76
    colors[i * 3] = warm ? 1 : 0.66
    colors[i * 3 + 1] = warm ? 0.75 : 0.82
    colors[i * 3 + 2] = warm ? 0.48 : 1
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("color", new BufferAttribute(colors, 3))
  return new Points(geometry, new PointsMaterial({ size: 0.07, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.8, depthWrite: false }))
}

function createAccretionDisk() {
  const radialSegments = 224
  const angularSegments = 384
  const rowSize = angularSegments + 1
  const rowCount = radialSegments + 1
  const layerSize = rowSize * rowCount
  const vertexCount = layerSize * 2
  const positions = new Float32Array(vertexCount * 3)
  const radii = new Float32Array(vertexCount)
  const angles = new Float32Array(vertexCount)
  const sides = new Float32Array(vertexCount)
  const innerRadius = 2.16
  const outerRadius = 6.8

  for (let layer = 0; layer < 2; layer++) {
    for (let radial = 0; radial <= radialSegments; radial++) {
      const radius = innerRadius + (outerRadius - innerRadius) * radial / radialSegments
      for (let angular = 0; angular <= angularSegments; angular++) {
        const angle = angular / angularSegments * Math.PI * 2
        const index = layer * layerSize + radial * rowSize + angular
        positions[index * 3] = Math.cos(angle) * radius
        positions[index * 3 + 1] = layer === 0 ? 0.11 + radius * 0.018 : -0.11 - radius * 0.018
        positions[index * 3 + 2] = Math.sin(angle) * radius
        radii[index] = radius
        angles[index] = angle
        sides[index] = layer === 0 ? 1 : -1
      }
    }
  }

  const indices: number[] = []
  for (let radial = 0; radial < radialSegments; radial++) {
    for (let angular = 0; angular < angularSegments; angular++) {
      const a = radial * rowSize + angular
      const b = a + rowSize
      const c = a + 1
      const d = b + 1
      indices.push(a, c, b, c, d, b)
      const lowerA = a + layerSize
      const lowerB = b + layerSize
      const lowerC = c + layerSize
      const lowerD = d + layerSize
      indices.push(lowerA, lowerB, lowerC, lowerC, lowerB, lowerD)
    }
  }
  for (let angular = 0; angular < angularSegments; angular++) {
    const innerTop = angular
    const innerBottom = innerTop + layerSize
    const innerTopNext = innerTop + 1
    const innerBottomNext = innerTopNext + layerSize
    indices.push(innerTop, innerBottom, innerTopNext, innerTopNext, innerBottom, innerBottomNext)
    const outerTop = radialSegments * rowSize + angular
    const outerBottom = outerTop + layerSize
    const outerTopNext = outerTop + 1
    const outerBottomNext = outerTopNext + layerSize
    indices.push(outerTop, outerTopNext, outerBottom, outerTopNext, outerBottomNext, outerBottom)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("aRadius", new BufferAttribute(radii, 1))
  geometry.setAttribute("aAngle", new BufferAttribute(angles, 1))
  geometry.setAttribute("aSide", new BufferAttribute(sides, 1))
  geometry.setIndex(indices)
  const material = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    side: DoubleSide,
    vertexShader: `attribute float aRadius; attribute float aAngle; attribute float aSide; uniform float uTime; varying float vRadius; varying float vAngle; varying float vLensedBack; void main(){ float radius=aRadius; float spin=uTime*0.54/pow(radius,1.5); float angle=aAngle+spin; float back=smoothstep(0.08,0.9,-sin(aAngle)); float bend=exp(-pow((radius-2.72)/1.32,2.0)); float turbulence=sin(aAngle*7.0+radius*1.7+uTime*0.16)*0.035; float thickness=0.11+radius*0.018; vec3 p=vec3(cos(angle)*radius, back*bend*0.92+turbulence+aSide*thickness, sin(angle)*radius); vRadius=radius; vAngle=angle; vLensedBack=back*bend; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `varying float vRadius; varying float vAngle; varying float vLensedBack; float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y); } float fbm(vec2 p){ float value=0.0; float amplitude=0.52; for(int i=0;i<4;i++){ value+=noise(p)*amplitude; p=p*2.03+13.1; amplitude*=0.5; } return value; } void main(){ float radialHeat=1.0-smoothstep(2.25,6.8,vRadius); float turbulence=fbm(vec2(vAngle*7.0+vRadius*1.8,vRadius*5.5-vAngle*1.7)); float filaments=pow(max(0.0,sin(vAngle*38.0+vRadius*12.0+turbulence*9.0)),5.0); vec3 outer=vec3(0.22,0.018,0.003); vec3 red=vec3(1.05,0.105,0.012); vec3 gold=vec3(1.3,0.36,0.06); vec3 whiteHot=vec3(1.45,0.92,0.42); vec3 color=mix(outer,red,smoothstep(0.03,0.58,radialHeat)); color=mix(color,gold,smoothstep(0.48,0.82,radialHeat)); color=mix(color,whiteHot,smoothstep(0.86,1.0,radialHeat)*0.58); float mottling=0.5+turbulence*0.9+filaments*0.34; float lensBrightness=1.0+vLensedBack*0.28; color*=mottling*lensBrightness; color+=whiteHot*filaments*radialHeat*0.16; gl_FragColor=vec4(color,1.0); }`,
  })
  const disk = new Mesh(geometry, material)
  disk.frustumCulled = false
  return { disk, material }
}

function atmosphereMaterial(color: number, intensity: number) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uColor: { value: new Color(color) }, uIntensity: { value: intensity } },
    vertexShader: `varying vec3 vNormal; varying vec3 vView; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uIntensity; varying vec3 vNormal; varying vec3 vView; void main(){ float rim=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),3.2); gl_FragColor=vec4(uColor, rim*uIntensity); }`,
  })
}

function createWorld(scene: Scene): World {
  const add = (group: Group) => { scene.add(group); return group }
  const groups: Group[] = []
  const lights = new Group()
  lights.add(new AmbientLight(0x9bafc5, 0.24))
  const sun = new DirectionalLight(0xfff0d4, 3.1)
  sun.position.set(-8, -6, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -18
  sun.shadow.camera.right = 18
  sun.shadow.camera.top = 18
  sun.shadow.camera.bottom = -18
  sun.shadow.bias = -0.00008
  lights.add(sun)
  scene.add(lights)
  const starLayer = new Group()
  makeStars(starLayer as unknown as Scene, window.innerWidth < 700 ? 1000 : 2200)
  scene.add(starLayer)

  const gargantua = add(new Group())
  groups.push(gargantua)
  const hole = new Mesh(new SphereGeometry(2.08, 128, 96), new MeshBasicMaterial({ color: 0x000103 }))
  gargantua.add(hole)
  const lensedStars = createLensedStarArc()
  gargantua.add(lensedStars)
  const disk = createAccretionDisk()
  gargantua.add(disk.disk)

  const saturn = add(new Group())
  groups.push(saturn)
  const saturnMap = createSaturnTexture()
  const saturnRingTexture = createSaturnRingTexture()
  const globe = new Mesh(new SphereGeometry(3.25, 128, 96), new MeshStandardMaterial({ map: saturnMap, roughness: 0.96, metalness: 0.01 }))
  globe.rotation.x = 0.9
  globe.castShadow = true
  globe.receiveShadow = true
  saturn.add(globe)
  const rings = new Mesh(
    new RingGeometry(4.0, 7.62, 512, 4),
    new MeshStandardMaterial({ map: saturnRingTexture, alphaTest: 0.035, roughness: 0.94, metalness: 0, side: DoubleSide, transparent: true, opacity: 0.94, depthWrite: false }),
  )
  rings.rotation.x = 0.9
  rings.rotation.z = -0.06
  rings.castShadow = true
  rings.receiveShadow = true
  rings.customDepthMaterial = new MeshDepthMaterial({ map: saturnRingTexture, alphaTest: 0.035, side: DoubleSide })
  saturn.add(rings)
  const atmosphere = new Mesh(new SphereGeometry(3.31, 96, 64), atmosphereMaterial(0xffefd1, 0.07))
  saturn.add(atmosphere)

  const wormhole = add(new Group())
  groups.push(wormhole)
  for (let i = 0; i < 18; i++) {
    const z = -i * 0.72
    const radius = 5.2 - i * 0.19
    const throat = new Mesh(new TorusGeometry(radius, 0.04 + (1 - i / 18) * 0.05, 12, 180), new MeshBasicMaterial({ color: new Color().setHSL(0.61 - i * 0.002, 0.72, 0.48 + (1 - i / 18) * 0.24), transparent: true, opacity: 0.075 + (1 - i / 18) * 0.065, blending: AdditiveBlending, depthWrite: false }))
    throat.position.z = z
    throat.scale.set(1, 0.82 + Math.sin(i * 0.42) * 0.07, 1)
    throat.rotation.z = i * 0.025
    wormhole.add(throat)
  }
  const mouth = new Mesh(new SphereGeometry(1.8, 64, 48), new MeshBasicMaterial({ color: 0x416f9b, transparent: true, opacity: 0.1, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }))
  mouth.position.z = -13
  mouth.scale.set(1, 1.08, 0.3)
  wormhole.add(mouth)

  const miller = add(new Group())
  groups.push(miller)
  const waveGeometry = new PlaneGeometry(150, 110, 240, 160)
  waveGeometry.rotateX(-Math.PI / 2)
  const waveMat = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `uniform float uTime; varying vec3 vWorld; varying vec3 vNormal; varying float vHeight; void main(){ vec3 p=position; float x=p.x; float z=p.z; float a=x*0.22+uTime*0.48; float b=z*0.28-uTime*0.36; float c=(x+z)*0.14+uTime*0.23; float d=x*0.62+z*0.47+uTime*0.31; float h=sin(a)*0.72+sin(b)*0.48+sin(c)*0.78+sin(d)*0.14; float dx=cos(a)*0.1584+cos(c)*0.1092+cos(d)*0.0868; float dz=cos(b)*0.1344+cos(c)*0.1092+cos(d)*0.0658; p.y+=h; vNormal=normalize(vec3(-dx,1.0,-dz)); vec4 world=modelMatrix*vec4(p,1.0); vWorld=world.xyz; vHeight=h; gl_Position=projectionMatrix*viewMatrix*world; }`,
    fragmentShader: `varying vec3 vWorld; varying vec3 vNormal; varying float vHeight; void main(){ vec3 n=normalize(vNormal); vec3 v=normalize(cameraPosition-vWorld); vec3 l=normalize(vec3(-0.48,0.78,0.42)); float diffuse=max(dot(n,l),0.0); float fresnel=pow(1.0-max(dot(n,v),0.0),4.0); float waveA=sin(vWorld.x*0.42+vWorld.z*0.18); float waveB=sin(vWorld.z*0.76-vWorld.x*0.12); float glint=pow(max(dot(reflect(-l,n),v),0.0),72.0); float nearWater=1.0-smoothstep(-78.0,-28.0,vWorld.z); vec3 deep=vec3(0.012,0.065,0.082); vec3 sea=vec3(0.055,0.19,0.22); vec3 color=mix(deep,sea,nearWater*0.82); color+=vec3(0.028,0.09,0.105)*(diffuse*0.55+max(vHeight,0.0)*0.12); float crest=smoothstep(0.82,0.98,waveA*waveB+vHeight*0.18); color+=vec3(0.045,0.12,0.13)*crest; color+=vec3(0.64,0.78,0.79)*(glint*0.72+fresnel*0.24); gl_FragColor=vec4(color,1.0); }`,
  })
  const waves = new Mesh(waveGeometry, waveMat)
  waves.position.set(0, -0.3, -12)
  miller.add(waves)
  const giantWave = new Mesh(new SphereGeometry(8, 96, 64), new MeshStandardMaterial({ color: 0x315b63, emissive: 0x0a1b20, emissiveIntensity: 0.55, roughness: 0.24, metalness: 0.12 }))
  giantWave.scale.set(2.05, 0.22, 0.42)
  giantWave.position.set(-4.5, 0.5, -39)
  miller.add(giantWave)
  const sunGlow = new Mesh(new SphereGeometry(0.5, 32, 24), new MeshBasicMaterial({ color: 0xffd8a0 }))
  sunGlow.position.set(-11, 8, -30)
  miller.add(sunGlow)
  const oceanLight = new DirectionalLight(0xa1d8e8, 1.1)
  oceanLight.position.set(2, 8, 2)
  miller.add(oceanLight)

  const tesseract = add(new Group())
  groups.push(tesseract)
  const outerVertices = cubeVertices(4.05)
  const innerRaw = cubeVertices(1.82)
  const yaw = 0.58, pitch = 0.38
  const innerVertices = innerRaw.map((vertex) => {
    const x = Math.cos(yaw) * vertex.x + Math.sin(yaw) * vertex.z
    const z = -Math.sin(yaw) * vertex.x + Math.cos(yaw) * vertex.z
    return new Vector3(x, Math.cos(pitch) * vertex.y - Math.sin(pitch) * z, Math.sin(pitch) * vertex.y + Math.cos(pitch) * z)
  })
  const outerFrame = new LineSegments(cubeEdges(outerVertices), new LineBasicMaterial({ color: 0xc7aa76, transparent: true, opacity: 0.68, toneMapped: false }))
  const innerFrame = new LineSegments(cubeEdges(innerVertices), new LineBasicMaterial({ color: 0x83bbcf, transparent: true, opacity: 0.78, toneMapped: false }))
  const connectors = new LineSegments(connectVertices(outerVertices, innerVertices), new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72, toneMapped: false }))
  const deepProjection = new Group()
  deepProjection.position.set(0.24, -0.16, -1.1)
  const projectionVertices = cubeVertices(1.03)
  deepProjection.add(new LineSegments(cubeEdges(projectionVertices), new LineBasicMaterial({ color: 0xd5cfbd, transparent: true, opacity: 0.26, toneMapped: false })))
  tesseract.add(outerFrame, innerFrame, connectors, deepProjection)

  groups.forEach((group, index) => { group.visible = index === 0 })
  return {
    groups,
    update(time, delta, animate) {
      if (animate) {
        globe.rotation.y += delta * 0.035
        gargantua.rotation.y = Math.sin(time * 0.08) * 0.022
        disk.material.uniforms.uTime.value = time
        wormhole.children.forEach((child, index) => { child.rotation.z += delta * (0.004 + index * 0.0005) })
        tesseract.rotation.set(Math.sin(time * 0.09) * 0.1, time * 0.035, Math.sin(time * 0.07) * 0.06); deepProjection.rotation.y = time * 0.025; deepProjection.scale.setScalar(1 + Math.sin(time * 0.3) * 0.035)
        waveMat.uniforms.uTime.value = time
        giantWave.position.y = 0.5 + Math.sin(time * 0.22) * 0.28
      }
    },
    dispose() {
      const materials = new Set<Material>()
      const geometries = new Set<BufferGeometry>()
      const textures = new Set<Texture>()
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof Points) {
          geometries.add(object.geometry as BufferGeometry)
          const list = Array.isArray(object.material) ? object.material : [object.material]
          list.forEach((material) => {
            materials.add(material)
            Object.values(material).forEach((value) => { if (value && typeof value === "object" && "isTexture" in value) textures.add(value as Texture) })
          })
          if ("customDepthMaterial" in object && object.customDepthMaterial) materials.add(object.customDepthMaterial)
        }
      })
      materials.forEach((material) => material.dispose())
      geometries.forEach((geometry) => geometry.dispose())
      textures.forEach((texture) => texture.dispose())
    },
  }
}

export function InterstellarExperience({ reducedMotion, onClose }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [sceneIndex, setSceneIndex] = useState(0)
  const [sound, setSound] = useState(false)
  const [volume, setVolume] = useState(0.65)
  const [quality, setQuality] = useState<"high" | "balanced" | "low">(window.innerWidth < 700 ? "balanced" : "high")
  const [hiddenUi, setHiddenUi] = useState(false)
  const [autoRotate, setAutoRotate] = useState(true)
  const [tesseractView, setTesseractView] = useState(0)
  const audioRef = useRef<ProceduralAudio | null>(null)
  const sceneIndexRef = useRef(sceneIndex)
  const autoRotateRef = useRef(autoRotate)
  const interactionRef = useRef<CameraInteraction>({ ...cameraAngles(0), zoom: 1, dragging: false, pinchDistance: 0, pointers: new Map() })
  useEffect(() => { sceneIndexRef.current = sceneIndex }, [sceneIndex])
  useEffect(() => { autoRotateRef.current = autoRotate }, [autoRotate])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const renderer = new WebGLRenderer({ antialias: quality !== "low", powerPreference: "high-performance", alpha: false })
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.9
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    const ratio = quality === "low" ? 0.75 : quality === "balanced" ? 1 : Math.min(window.devicePixelRatio || 1, host.clientWidth < 700 ? 1.2 : 1.75)
    renderer.setPixelRatio(ratio)
    host.appendChild(renderer.domElement)
    const scene = new Scene()
    scene.background = new Color(0x02050b)
    scene.fog = new FogExp2(0x02050b, 0.0019)
    const camera = new PerspectiveCamera(host.clientWidth < 700 ? 52 : 38, 1, 0.1, 260)
    const initialCamera = scenarios[sceneIndexRef.current].camera
    const initialZoom = host.clientWidth < 700 ? (sceneIndexRef.current === 0 ? 0.56 : sceneIndexRef.current === 1 ? 0.65 : sceneIndexRef.current === 4 ? 0.72 : 1) : 1
    Object.assign(interactionRef.current, { ...cameraAngles(sceneIndexRef.current), zoom: initialZoom, pointers: new Map(), dragging: false, pinchDistance: 0 })
    camera.position.set(initialCamera[0], initialCamera[1], initialCamera[2] * initialZoom)
    camera.lookAt(0, 0, 0)
    const world = createWorld(scene)
    world.groups.forEach((group, index) => { group.visible = index === sceneIndexRef.current })
    let currentScene = sceneIndexRef.current
    const resize = () => { const width = host.clientWidth, height = host.clientHeight; if (quality === "high") renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 1.2 : 1.75)); renderer.setSize(width, height, false); camera.aspect = width / Math.max(1, height); camera.fov = width < 700 ? (sceneIndexRef.current === 1 ? 66 : 52) : 38; camera.updateProjectionMatrix() }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    let frame = 0
    let visible = true
    let previous = performance.now()
    const startedAt = previous
    const render = () => {
      const now = performance.now(), time = reducedMotion ? 0 : (now - startedAt) / 1000
      if (visible) {
        const delta = Math.min(0.05, (now - previous) / 1000)
        previous = now
        world.update(time, reducedMotion ? 0 : delta, !reducedMotion && autoRotateRef.current && !interactionRef.current.dragging)
        const selected = sceneIndexRef.current
        if (selected !== currentScene) {
          world.groups[currentScene].visible = false; world.groups[selected].visible = true; currentScene = selected
          camera.fov = host.clientWidth < 700 ? (selected === 1 ? 66 : 52) : 38
          camera.updateProjectionMatrix()
          const mobileZoom = host.clientWidth < 700 ? (selected === 0 ? 0.56 : selected === 1 ? 0.65 : selected === 4 ? 0.72 : 1) : 1
          Object.assign(interactionRef.current, { ...cameraAngles(currentScene), zoom: mobileZoom, dragging: false, pinchDistance: 0, pointers: new Map() })
        }
        const state = interactionRef.current
        const target = cameraTarget(currentScene)
        const preset = scenarios[currentScene].camera
        const distance = Math.hypot(preset[0] - target.x, preset[1] - target.y, preset[2] - target.z) / state.zoom
        const desired = new Vector3(target.x + Math.sin(state.yaw) * Math.cos(state.pitch) * distance, target.y + Math.sin(state.pitch) * distance, target.z + Math.cos(state.yaw) * Math.cos(state.pitch) * distance)
        camera.position.lerp(desired, 0.035)
        camera.lookAt(target)
        renderer.render(scene, camera)
      }
      frame = window.requestAnimationFrame(render)
    }
    const canvas = renderer.domElement
    canvas.style.touchAction = "none"
    const distanceBetween = (points: Map<number, Vector2>) => { const values = [...points.values()]; return values.length < 2 ? 0 : values[0].distanceTo(values[1]) }
    const onPointerDown = (event: PointerEvent) => { if (event.button !== 0 && event.pointerType === "mouse") return; event.preventDefault(); canvas.setPointerCapture(event.pointerId); const state = interactionRef.current; state.pointers.set(event.pointerId, new Vector2(event.clientX, event.clientY)); state.dragging = true; state.pinchDistance = distanceBetween(state.pointers) }
    const onPointerMove = (event: PointerEvent) => { const state = interactionRef.current; const previous = state.pointers.get(event.pointerId); if (!previous) return; const next = new Vector2(event.clientX, event.clientY); if (state.pointers.size >= 2) { state.pointers.set(event.pointerId, next); const distance = distanceBetween(state.pointers); if (state.pinchDistance > 0 && distance > 0) state.zoom = Math.max(0.55, Math.min(2.5, state.zoom * distance / state.pinchDistance)); state.pinchDistance = distance } else { const dx = next.x - previous.x, dy = next.y - previous.y; state.yaw -= dx * 0.006; state.pitch = Math.max(-1.12, Math.min(1.12, state.pitch + dy * 0.005)); state.pointers.set(event.pointerId, next) } }
    const onPointerUp = (event: PointerEvent) => { const state = interactionRef.current; state.pointers.delete(event.pointerId); state.dragging = state.pointers.size > 0; state.pinchDistance = distanceBetween(state.pointers) }
    const onWheel = (event: WheelEvent) => { event.preventDefault(); const state = interactionRef.current; state.zoom = Math.max(0.55, Math.min(2.5, state.zoom * (event.deltaY > 0 ? 0.92 : 1.08))) }
    const onVisibility = () => { visible = document.visibilityState === "visible" }
    const onKey = (event: KeyboardEvent) => { if (event.key === "ArrowRight") setSceneIndex((value) => (value + 1) % scenarios.length); if (event.key === "ArrowLeft") setSceneIndex((value) => (value - 1 + scenarios.length) % scenarios.length); if (event.key.toLowerCase() === "h") setHiddenUi((value) => !value); if (event.key.toLowerCase() === "p") setAutoRotate((value) => !value); if (event.key === "Home" || event.key === "0") Object.assign(interactionRef.current, { ...cameraAngles(sceneIndexRef.current), zoom: 1 }); if (event.key === "Escape") onClose() }
    canvas.addEventListener("pointerdown", onPointerDown)
    canvas.addEventListener("pointermove", onPointerMove)
    canvas.addEventListener("pointerup", onPointerUp)
    canvas.addEventListener("pointercancel", onPointerUp)
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false })
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("keydown", onKey)
    render()
    return () => { window.cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("keydown", onKey); canvas.removeEventListener("pointerdown", onPointerDown); canvas.removeEventListener("pointermove", onPointerMove); canvas.removeEventListener("pointerup", onPointerUp); canvas.removeEventListener("pointercancel", onPointerUp); canvas.removeEventListener("wheel", onWheel); world.dispose(); renderer.dispose(); canvas.remove() }
  }, [quality, reducedMotion, onClose])

  useEffect(() => { const audio = new ProceduralAudio(); audioRef.current = audio; return () => audio.dispose() }, [])
  useEffect(() => { audioRef.current?.setVolume(volume) }, [volume])
  useEffect(() => { if (sound) void audioRef.current?.start("space") }, [sound])
  const toggleSound = async () => { const audio = audioRef.current; if (!audio) return; if (sound) { audio.stop(); setSound(false) } else { await audio.start("space"); audio.setVolume(volume); setSound(true) } }
  const toggleFullscreen = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen() } catch (error) { console.error("No se pudo cambiar el modo de pantalla completa.", error) } }
  const current = scenarios[sceneIndex]
  const resetCamera = () => { Object.assign(interactionRef.current, { ...cameraAngles(sceneIndex), zoom: window.innerWidth < 700 && sceneIndex === 1 ? 0.65 : window.innerWidth < 700 && sceneIndex === 0 ? 0.56 : window.innerWidth < 700 && sceneIndex === 4 ? 0.72 : 1 }); setTesseractView(0) }
  const setView = (index: number) => { const views = [[0, 0.12], [0.85, 0.24], [-0.9, 0.4]]; const [yaw, pitch] = views[index]; Object.assign(interactionRef.current, { yaw, pitch }); setTesseractView(index) }
  return (
    <section className={`interstellar${hiddenUi ? " ui-hidden" : ""}`} aria-label="Interstellar Beyond the Event Horizon">
      <div className="interstellar-renderer" ref={hostRef} />
      <header className="interstellar-heading"><p>BEYOND THE EVENT HORIZON</p><h1>{current.label}</h1><span>{current.subtitle}</span></header>
      <nav className="interstellar-scenes" aria-label="Escenarios de Interstellar">{scenarios.map((item) => <button type="button" key={item.id} aria-pressed={item.index === sceneIndex} onClick={() => setSceneIndex(item.index)}><span>{String(item.index + 1).padStart(2, "0")}</span>{item.label}</button>)}</nav>
      {(sceneIndex === 1 || sceneIndex === 4) && <nav className="interstellar-object-controls" aria-label={`Controles de ${current.label}`}>
        {sceneIndex === 4 && <><button type="button" aria-pressed={tesseractView === 0} onClick={() => setView(0)}>Estructura</button><button type="button" aria-pressed={tesseractView === 1} onClick={() => setView(1)}>Interior</button><button type="button" aria-pressed={tesseractView === 2} onClick={() => setView(2)}>Perspectiva</button></>}
        <button type="button" onClick={resetCamera}>Reiniciar vista</button><button type="button" aria-pressed={autoRotate} onClick={() => setAutoRotate((value) => !value)}>{autoRotate ? "Pausar giro" : "Reanudar giro"}</button>
      </nav>}
      <nav className="cinematic-toolbar interstellar-toolbar" aria-label="Controles de Interstellar"><button type="button" onClick={onClose}>Jardín</button><button type="button" aria-pressed={hiddenUi} onClick={() => setHiddenUi((value) => !value)}>Ocultar UI</button><button type="button" aria-pressed={sound} onClick={() => void toggleSound()}>{sound ? "Silencio" : "Ambiente"}</button><label>Volumen<input aria-label="Volumen ambiente" type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></label><select aria-label="Calidad gráfica" value={quality} onChange={(event) => setQuality(event.target.value as "high" | "balanced" | "low")}><option value="high">Alta</option><option value="balanced">Equilibrada</option><option value="low">Ahorro</option></select><button type="button" onClick={() => void toggleFullscreen()}>Pantalla completa</button></nav>
      {sceneIndex !== 1 && sceneIndex !== 4 && <p className="interstellar-hint">ARRASTRAR · EXPLORAR · P · PAUSAR GIRO · PINCH / RUEDA · ZOOM</p>}
    </section>
  )
}
