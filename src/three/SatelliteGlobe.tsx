import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { latLngToVector3 } from '../lib/geo'
import { subsolarPoint } from '../lib/sun'
import { ATMO_RADIUS, GLOBE_RADIUS } from './constants'

const VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// Day/night blended from the live sun direction. Textures are sRGB so we
// linearize on sample and let the renderer re-encode on output.
const FRAG = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform vec3 uSun;
  varying vec2 vUv;
  varying vec3 vNormalW;
  vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
  void main() {
    float d = dot(normalize(vNormalW), normalize(uSun));
    float dayAmt = smoothstep(-0.12, 0.22, d);
    vec3 day = lin(texture2D(dayMap, vUv).rgb);
    vec3 night = lin(texture2D(nightMap, vUv).rgb) * vec3(1.5, 1.25, 0.85) * 1.7;
    vec3 col = mix(night, day, dayAmt);
    // warm glow along the terminator
    float term = smoothstep(0.0, 0.16, d) * (1.0 - smoothstep(0.16, 0.55, d));
    col += vec3(0.30, 0.15, 0.06) * term;
    gl_FragColor = vec4(col, 1.0);
  }
`

const ATMO_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const ATMO_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(1.0 - abs(dot(vNormal, vView)), 3.0);
    gl_FragColor = vec4(uColor, 1.0) * rim;
  }
`

export function SatelliteGlobe() {
  // BASE_URL keeps these resolvable when the app is served from a subpath
  // (e.g. a GitHub Pages project site at /seisma/).
  const [dayMap, nightMap] = useTexture([
    `${import.meta.env.BASE_URL}textures/earth-day.jpg`,
    `${import.meta.env.BASE_URL}textures/earth-night.png`,
  ])
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const sunVec = useRef(new THREE.Vector3(1, 0, 0))

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        dayMap: { value: dayMap },
        nightMap: { value: nightMap },
        uSun: { value: new THREE.Vector3(1, 0, 0) },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    })
  }, [dayMap, nightMap])

  const atmoMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color('#6ec1ff') } },
        vertexShader: ATMO_VERT,
        fragmentShader: ATMO_FRAG,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useFrame(() => {
    if (!matRef.current) return
    const { lat, lon } = subsolarPoint(Date.now())
    latLngToVector3(lat, lon, 1, sunVec.current)
    matRef.current.uniforms.uSun.value.copy(sunVec.current)
  })

  return (
    <group>
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 96, 96]} />
        <primitive object={material} ref={matRef} attach="material" />
      </mesh>
      <mesh material={atmoMat}>
        <sphereGeometry args={[ATMO_RADIUS, 64, 64]} />
      </mesh>
    </group>
  )
}
