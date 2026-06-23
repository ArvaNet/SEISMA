import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** Orient a child so its local +Z points radially outward (tangent ring on the surface). */
function useTangent(ref: React.RefObject<THREE.Object3D | null>, position: THREE.Vector3) {
  useLayoutEffect(() => {
    ref.current?.lookAt(position.clone().multiplyScalar(2))
  }, [ref, position])
}

interface RippleProps {
  position: THREE.Vector3
  color: THREE.ColorRepresentation
  speed?: number
  maxScale?: number
  intensity?: number
  animate?: boolean
}

/** Expanding seismic ripple — a ring that grows and fades, looping. */
export function Ripple({
  position,
  color,
  speed = 0.55,
  maxScale = 0.22,
  intensity = 0.9,
  animate = true,
}: RippleProps) {
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useTangent(mesh, position)

  useFrame((state) => {
    if (!mesh.current || !mat.current) return
    if (!animate) {
      mesh.current.scale.setScalar(maxScale * 0.6)
      mat.current.opacity = intensity * 0.5
      return
    }
    const t = (state.clock.elapsedTime * speed) % 1
    mesh.current.scale.setScalar(THREE.MathUtils.lerp(0.03, maxScale, t))
    mat.current.opacity = (1 - t) * intensity
  })

  return (
    <mesh ref={mesh} position={position}>
      <ringGeometry args={[0.72, 1, 56]} />
      <meshBasicMaterial
        ref={mat}
        color={color}
        transparent
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  )
}

/** Static targeting reticle for the selected event. */
export function Reticle({ position }: { position: THREE.Vector3 }) {
  const group = useRef<THREE.Group>(null)
  useTangent(group, position)
  useFrame((state) => {
    if (group.current) group.current.rotation.z = state.clock.elapsedTime * 0.4
  })
  return (
    <group ref={group} position={position}>
      <mesh>
        <ringGeometry args={[0.05, 0.056, 64]} />
        <meshBasicMaterial color="#6ec1ff" transparent opacity={0.9} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* four tick marks at the ring edge */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
          <mesh position={[0, 0.05, 0]}>
            <planeGeometry args={[0.004, 0.022]} />
            <meshBasicMaterial color="#6ec1ff" transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
