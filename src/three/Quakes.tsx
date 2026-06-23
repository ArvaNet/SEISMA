import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { Quake } from '../types'
import { magColorRgb } from '../lib/format'
import { latLngToVector3 } from '../lib/geo'
import { QUAKE_RADIUS } from './constants'

const VERT = /* glsl */ `
  attribute float aMag;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aRecency;
  uniform float uTime;
  uniform float uScale;
  varying vec3 vColor;
  varying float vRecency;
  void main() {
    vColor = aColor;
    vRecency = aRecency;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float basePx = (0.55 + aMag * 0.8) * 0.02;
    float pulse = 1.0 + aRecency * 0.7 * (0.5 + 0.5 * sin(uTime * 3.0 + aPhase));
    float size = basePx * pulse * (uScale / -mv.z);
    gl_PointSize = clamp(size, 2.0, 70.0);
    gl_Position = projectionMatrix * mv;
  }
`

const FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vRecency;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    float ring = smoothstep(0.5, 0.42, d) * 0.6; // crisp outer edge
    float alpha = max(core * 0.95, ring);
    vec3 col = vColor * (0.65 + 0.5 * core) + vRecency * 0.2;
    gl_FragColor = vec4(col, alpha);
  }
`

interface Props {
  quakes: Quake[]
  onSelect: (q: Quake) => void
  /** Timestamp of the current dataset — drives marker "freshness" without per-frame recompute. */
  refTime: number
}

export function Quakes({ quakes, onSelect, refTime }: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const gl = useThree((s) => s.gl)

  const geometry = useMemo(() => {
    const n = quakes.length
    const positions = new Float32Array(n * 3)
    const colors = new Float32Array(n * 3)
    const mags = new Float32Array(n)
    const phases = new Float32Array(n)
    const recency = new Float32Array(n)
    const now = refTime
    const v = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      const q = quakes[i]
      latLngToVector3(q.lat, q.lon, QUAKE_RADIUS, v)
      positions[i * 3] = v.x
      positions[i * 3 + 1] = v.y
      positions[i * 3 + 2] = v.z
      const [r, g, b] = magColorRgb(q.mag)
      colors[i * 3] = r
      colors[i * 3 + 1] = g
      colors[i * 3 + 2] = b
      mags[i] = q.mag
      phases[i] = (i * 1.6180339) % 6.2831853
      recency[i] = Math.exp(-(now - q.time) / (20 * 60 * 1000)) // 20-min glow decay
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
    g.setAttribute('aMag', new THREE.BufferAttribute(mags, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    g.setAttribute('aRecency', new THREE.BufferAttribute(recency, 1))
    return g
  }, [quakes, refTime])

  // dispose the previous geometry when the feed updates
  useEffect(() => () => geometry.dispose(), [geometry])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uScale: { value: 700 } },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.NormalBlending,
      }),
    [],
  )

  useFrame((state) => {
    if (!matRef.current) return
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    // keep point sizes stable across DPR / viewport height
    matRef.current.uniforms.uScale.value = gl.domElement.height * 0.5
  })

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.index == null || e.index >= quakes.length) return
    e.stopPropagation()
    onSelect(quakes[e.index])
  }

  const handleOver = () => {
    document.body.style.cursor = 'pointer'
  }
  const handleOut = () => {
    document.body.style.cursor = 'auto'
  }

  if (quakes.length === 0) return null

  return (
    <points
      geometry={geometry}
      onClick={handleClick}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
    >
      <primitive object={material} ref={matRef} attach="material" />
    </points>
  )
}
