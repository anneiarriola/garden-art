import { useEffect, useRef, useState } from "react"
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
  PlaneGeometry,
  Mesh,
  OrthographicCamera,
  SRGBColorSpace,
} from "three"
import { ProceduralAudio } from "./ProceduralAudio"

const vertexShader = `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const fragmentShader = `
precision highp float;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uEffects;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.17;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= uResolution.x / uResolution.y;
  p -= uPointer * vec2(0.018, 0.012);

  float horizon = -0.06;
  float skyT = smoothstep(horizon - 0.16, 0.95, p.y);
  vec3 skyTop = vec3(0.018, 0.055, 0.115);
  vec3 skyLow = vec3(0.10, 0.18, 0.26);
  vec3 color = mix(skyLow, skyTop, skyT);

  vec2 moonUv = p - vec2(0.72, 0.48);
  float moonDist = length(moonUv);
  float moon = 1.0 - smoothstep(0.075, 0.084, moonDist);
  float halo = exp(-moonDist * 8.5);
  color += vec3(0.36, 0.42, 0.34) * halo * 0.36;
  color = mix(color, vec3(0.96, 0.90, 0.68), moon);

  float cloud = fbm(vec2(p.x * 1.1 + uTime * 0.018, p.y * 2.4));
  cloud *= smoothstep(-0.02, 0.42, p.y);
  cloud *= 0.18;
  color += vec3(0.34, 0.42, 0.48) * cloud;

  float stars = step(0.992, hash(floor((uv + 0.001 * uTime) * uResolution / 2.0)));
  stars *= smoothstep(horizon, 0.2, p.y);
  color += vec3(0.58, 0.68, 0.72) * stars * (0.5 + 0.5 * sin(uTime + uv.x * 100.0));

  float ground = smoothstep(horizon + 0.08, horizon - 0.04, p.y);
  vec3 groundColor = mix(vec3(0.018, 0.055, 0.045), vec3(0.035, 0.085, 0.065), smoothstep(horizon, -1.0, p.y));
  color = mix(color, groundColor, ground);

  vec2 field = vec2(p.x / max(0.08 + p.y - horizon, 0.08), 1.0 / max(p.y - horizon, 0.06));
  float bladeMask = 0.0;
  float daisies = 0.0;
  float depth = max(0.0, 1.0 - field.y * 0.035);
  for (int i = 0; i < 28; i++) {
    float fi = float(i);
    float row = fi * 0.137;
    vec2 grid = vec2(field.x + row * 1.73, field.y + row * 3.1);
    vec2 id = floor(grid * vec2(20.0, 10.0));
    vec2 gv = fract(grid * vec2(20.0, 10.0)) - 0.5;
    float seed = hash(id);
    gv.x += sin(uTime * 0.42 + seed * 19.0) * 0.025 * uEffects;
    float stem = exp(-abs(gv.x) * 52.0) * smoothstep(-0.5, 0.45, gv.y);
    bladeMask += stem * (0.18 + seed * 0.42);
    if (seed > 0.73) {
      float flowerDist = length(gv - vec2(sin(seed * 15.0) * 0.12, 0.18));
      float petals = 1.0 - smoothstep(0.018 + depth * 0.025, 0.032 + depth * 0.045, flowerDist);
      daisies += petals;
    }
  }

  color = mix(color, vec3(0.18, 0.31, 0.19), clamp(bladeMask * ground, 0.0, 0.85));
  color = mix(color, vec3(0.93, 0.91, 0.76), clamp(daisies * ground, 0.0, 0.9));
  vec2 seedUv = floor(gl_FragCoord.xy / 3.0);
  float dither = (hash(seedUv) - 0.5) / 255.0;
  color += dither * uEffects;
  gl_FragColor = vec4(color, 1.0);
}
`

type Props = {
  reducedMotion: boolean
  onClose: () => void
}

export function EternalMeadowExperience({ reducedMotion, onClose }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [sound, setSound] = useState(false)
  const [volume, setVolume] = useState(0.7)
  const [ascii, setAscii] = useState(false)
  const [quality, setQuality] = useState<"high" | "balanced" | "low">(
    window.innerWidth < 700 ? "balanced" : "high",
  )
  const audioRef = useRef<ProceduralAudio | null>(null)
  const pointerRef = useRef(new Vector2())

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const renderer = new WebGLRenderer({ antialias: quality !== "low", powerPreference: "high-performance" })
    renderer.outputColorSpace = SRGBColorSpace
    const ratio = quality === "low" ? 0.7 : quality === "balanced" ? 1 : Math.min(window.devicePixelRatio, 1.5)
    renderer.setPixelRatio(ratio)
    host.appendChild(renderer.domElement)
    const scene = new Scene()
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uResolution: { value: new Vector2() },
        uPointer: { value: pointerRef.current },
        uTime: { value: 0 },
        uEffects: { value: reducedMotion ? 0.25 : 1 },
      },
    })
    scene.add(new Mesh(new PlaneGeometry(2, 2), material))

    const fireflyCount = quality === "low" ? 180 : quality === "balanced" ? 280 : 460
    const fireflyPositions = new Float32Array(fireflyCount * 3)
    for (let i = 0; i < fireflyCount; i += 1) {
      fireflyPositions[i * 3] = (Math.random() - 0.5) * 14
      fireflyPositions[i * 3 + 1] = -1.2 + Math.random() * 5.5
      fireflyPositions[i * 3 + 2] = -1 - Math.random() * 8
    }
    const fireflyGeometry = new BufferGeometry()
    fireflyGeometry.setAttribute("position", new BufferAttribute(fireflyPositions, 3))
    const fireflyMaterial = new PointsMaterial({
      color: new Color("#e9de9a"),
      size: quality === "low" ? 0.018 : 0.028,
      transparent: true,
      opacity: 0.82,
      blending: AdditiveBlending,
      depthWrite: false,
    })
    const fireflies = new Points(fireflyGeometry, fireflyMaterial)
    scene.add(fireflies)

    const resize = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      renderer.setSize(width, height, false)
      material.uniforms.uResolution.value.set(width * ratio, height * ratio)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    const startedAt = performance.now()
    let elapsedTime = 0
    let frame = 0
    let visible = true
    const render = () => {
      if (visible) {
        elapsedTime = (performance.now() - startedAt) / 1000
        material.uniforms.uTime.value = reducedMotion ? 0 : elapsedTime
        fireflies.rotation.y += reducedMotion ? 0 : 0.00035
        const positions = fireflyGeometry.attributes.position as BufferAttribute
        if (!reducedMotion) {
          for (let i = 0; i < positions.count; i += 1) {
            const x = positions.getX(i)
            positions.setY(i, positions.getY(i) + Math.sin(elapsedTime * 0.45 + i) * 0.0008)
            positions.setX(i, x + Math.sin(elapsedTime * 0.22 + i * 0.31) * 0.0005)
          }
          positions.needsUpdate = true
        }
        renderer.render(scene, camera)
      }
      frame = window.requestAnimationFrame(render)
    }
    const onPointer = (event: PointerEvent) => {
      const bounds = renderer.domElement.getBoundingClientRect()
      pointerRef.current.set(
        (event.clientX - bounds.left) / bounds.width * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height * 2 - 1),
      )
    }
    const onVisibility = () => { visible = document.visibilityState === "visible" }
    renderer.domElement.addEventListener("pointermove", onPointer)
    document.addEventListener("visibilitychange", onVisibility)
    render()

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      renderer.domElement.removeEventListener("pointermove", onPointer)
      fireflyGeometry.dispose()
      fireflyMaterial.dispose()
      material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [quality, reducedMotion])

  useEffect(() => {
    const audio = new ProceduralAudio()
    audioRef.current = audio
    return () => audio.dispose()
  }, [])

  useEffect(() => {
    audioRef.current?.setVolume(volume)
  }, [volume])

  const toggleSound = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (sound) {
      audio.stop()
      setSound(false)
    } else {
      await audio.start("meadow")
      audio.setVolume(volume)
      setSound(true)
    }
  }

  return (
    <section className={`eternal-meadow${ascii ? " ascii-filter" : ""}`} aria-label="Prado eterno cinematográfico">
      <div className="eternal-meadow-renderer" ref={hostRef} />
      <header className="cinematic-heading">
        <p>THE ETERNAL MEADOW</p>
        <h1>Después de la última luz</h1>
      </header>
      <nav className="cinematic-toolbar" aria-label="Controles del prado eterno">
        <button type="button" onClick={onClose}>Jardín</button>
        <button type="button" aria-pressed={ascii} onClick={() => setAscii((value) => !value)}>ASCII</button>
        <button type="button" aria-pressed={sound} onClick={() => void toggleSound()}>{sound ? "Silencio" : "Ambiente"}</button>
        <label>
          Volumen
          <input aria-label="Volumen ambiente" type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
        </label>
        <select aria-label="Calidad gráfica" value={quality} onChange={(event) => setQuality(event.target.value as "high" | "balanced" | "low")}>
          <option value="high">Alta</option>
          <option value="balanced">Equilibrada</option>
          <option value="low">Ahorro</option>
        </select>
      </nav>
    </section>
  )
}
