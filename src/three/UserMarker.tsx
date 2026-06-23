import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import { greatCircleArc, latLngToVector3 } from '../lib/geo'
import { GLOBE_RADIUS, QUAKE_RADIUS } from './constants'
import { Ripple } from './Markers'

interface Props {
  lat: number
  lon: number
  nearest: { lat: number; lon: number } | null
}

export function UserMarker({ lat, lon, nearest }: Props) {
  const group = useRef<THREE.Group>(null)

  const pos = useMemo(() => latLngToVector3(lat, lon, QUAKE_RADIUS), [lat, lon])
  const arc = useMemo(
    () =>
      nearest
        ? greatCircleArc(lat, lon, nearest.lat, nearest.lon, GLOBE_RADIUS * 1.02, 48, 0.12)
        : null,
    [lat, lon, nearest],
  )

  useFrame((state) => {
    if (!group.current) return
    const facing = pos.clone().normalize().dot(state.camera.position.clone().normalize())
    group.current.visible = facing > -0.1
  })

  return (
    <group>
      {arc && (
        <Line points={arc} color="#dff1ff" lineWidth={1.2} transparent opacity={0.5} dashed dashScale={40} />
      )}
      <group ref={group} position={pos}>
        <mesh>
          <sphereGeometry args={[0.009, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <Ripple position={new THREE.Vector3(0, 0, 0)} color="#dff1ff" speed={0.7} maxScale={0.08} intensity={0.8} />
        <Html position={[0, 0.035, 0]} center distanceFactor={2.6} pointerEvents="none">
          <div
            style={{
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: 10,
              letterSpacing: '0.2em',
              color: '#ffffff',
              textShadow: '0 0 8px rgba(255,255,255,0.7)',
              whiteSpace: 'nowrap',
              userSelect: 'none',
            }}
          >
            YOU
          </div>
        </Html>
      </group>
    </group>
  )
}
