import { useMemo } from 'react'
import * as THREE from 'three'
import { borderSegments, graticuleSegments } from '../lib/geo'
import {
  ATMO_RADIUS,
  BORDER_RADIUS,
  GLOBE_RADIUS,
  GRATICULE_RADIUS,
} from './constants'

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
    float rim = pow(1.0 - abs(dot(vNormal, vView)), 3.2);
    gl_FragColor = vec4(uColor, 1.0) * rim;
  }
`

export function Globe() {
  const borderGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(borderSegments(BORDER_RADIUS), 3),
    )
    return g
  }, [])

  const gratGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(graticuleSegments(GRATICULE_RADIUS), 3),
    )
    return g
  }, [])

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

  return (
    <group>
      {/* solid sphere — occludes the far hemisphere so markers read correctly */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 96, 96]} />
        <meshStandardMaterial
          color="#0a1426"
          emissive="#060d1c"
          roughness={0.9}
          metalness={0.0}
        />
      </mesh>

      {/* faint instrument graticule */}
      <lineSegments geometry={gratGeo}>
        <lineBasicMaterial
          color="#6ec1ff"
          transparent
          opacity={0.07}
          depthWrite={false}
        />
      </lineSegments>

      {/* coastlines + political borders */}
      <lineSegments geometry={borderGeo}>
        <lineBasicMaterial
          color="#6ec1ff"
          transparent
          opacity={0.34}
          depthWrite={false}
        />
      </lineSegments>

      {/* atmosphere rim glow */}
      <mesh material={atmoMat}>
        <sphereGeometry args={[ATMO_RADIUS, 64, 64]} />
      </mesh>
    </group>
  )
}
