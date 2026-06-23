import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import type { IssData } from '../types'
import { latLngToVector3 } from '../lib/geo'
import { GLOBE_RADIUS, ISS_RADIUS } from './constants'
import { Ripple } from './Markers'

interface Props {
  iss: IssData
  trail: IssData[]
}

export function Iss({ iss, trail }: Props) {
  const group = useRef<THREE.Group>(null)
  const camDir = useRef(new THREE.Vector3())

  const pos = useMemo(
    () => latLngToVector3(iss.lat, iss.lon, ISS_RADIUS),
    [iss.lat, iss.lon],
  )
  const nadir = useMemo(
    () => latLngToVector3(iss.lat, iss.lon, GLOBE_RADIUS * 1.005),
    [iss.lat, iss.lon],
  )

  const trailPts = useMemo(
    () => trail.map((p) => latLngToVector3(p.lat, p.lon, ISS_RADIUS)),
    [trail],
  )

  // Hide the whole rig when the station is behind the Earth.
  useFrame((state) => {
    if (!group.current) return
    camDir.current.copy(state.camera.position).normalize()
    const facing = pos.clone().normalize().dot(camDir.current)
    group.current.visible = facing > -0.1
  })

  return (
    <group ref={group}>
      {trailPts.length > 1 && (
        <Line points={trailPts} color="#6ec1ff" lineWidth={1} transparent opacity={0.4} />
      )}

      {/* nadir line to the ground track */}
      <Line points={[nadir, pos]} color="#6ec1ff" lineWidth={1} transparent opacity={0.25} />

      <group position={pos}>
        <mesh>
          <icosahedronGeometry args={[0.012, 0]} />
          <meshBasicMaterial color="#dff1ff" />
        </mesh>
        <Ripple position={new THREE.Vector3(0, 0, 0)} color="#6ec1ff" speed={0.8} maxScale={0.06} intensity={0.7} />
        <Html position={[0, 0.04, 0]} center distanceFactor={2.6} pointerEvents="none">
          <div
            style={{
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: 10,
              letterSpacing: '0.18em',
              color: '#dff1ff',
              textShadow: '0 0 8px rgba(110,193,255,0.8)',
              whiteSpace: 'nowrap',
              userSelect: 'none',
            }}
          >
            ISS
          </div>
        </Html>
      </group>
    </group>
  )
}
