import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { IssData, Quake } from '../types'
import { latLngToVector3 } from '../lib/geo'
import { magHex } from '../lib/format'
import { Globe } from './Globe'
import { SatelliteGlobe } from './SatelliteGlobe'
import { Quakes } from './Quakes'
import { Iss } from './Iss'
import { UserMarker } from './UserMarker'
import { Ripple, Reticle } from './Markers'
import {
  INITIAL_DISTANCE,
  MAX_DISTANCE,
  MIN_DISTANCE,
  QUAKE_RADIUS,
} from './constants'

interface SceneProps {
  quakes: Quake[]
  selected: Quake | null
  onSelect: (q: Quake) => void
  issEnabled: boolean
  iss: IssData | null
  trail: IssData[]
  reducedMotion: boolean
  dataTime: number
  userLocation: { lat: number; lon: number } | null
  nearestPoint: { lat: number; lon: number } | null
  view: 'instrument' | 'satellite'
}

/** Eases the camera to a selected epicenter and slow-rotates the globe when idle. */
function CameraRig({
  focus,
  allowAutoRotate,
}: {
  focus: THREE.Vector3 | null
  allowAutoRotate: boolean
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controls = useThree((s) => s.controls) as any
  const interacting = useRef(false)
  const lastInteract = useRef(0)
  const focusing = useRef(false)
  const focusRef = useRef<THREE.Vector3 | null>(null)

  useEffect(() => {
    focusRef.current = focus
    if (focus) focusing.current = true
  }, [focus])

  useEffect(() => {
    if (!controls) return
    const onStart = () => {
      interacting.current = true
      focusing.current = false
    }
    const onEnd = () => {
      interacting.current = false
      lastInteract.current = performance.now()
    }
    controls.addEventListener('start', onStart)
    controls.addEventListener('end', onEnd)
    return () => {
      controls.removeEventListener('start', onStart)
      controls.removeEventListener('end', onEnd)
    }
  }, [controls])

  useFrame((_, delta) => {
    if (!controls) return
    const f = focusRef.current
    if (focusing.current && f) {
      const az = controls.getAzimuthalAngle()
      const pol = controls.getPolarAngle()
      const tAz = Math.atan2(f.x, f.z)
      const tPol = Math.acos(THREE.MathUtils.clamp(f.y, -1, 1))
      let dAz = tAz - az
      dAz = Math.atan2(Math.sin(dAz), Math.cos(dAz))
      const dPol = tPol - pol
      const k = 1 - Math.exp(-delta * 5)
      controls.setAzimuthalAngle(az + dAz * k)
      controls.setPolarAngle(pol + dPol * k)
      if (Math.abs(dAz) < 0.008 && Math.abs(dPol) < 0.008) focusing.current = false
    } else if (
      allowAutoRotate &&
      !interacting.current &&
      performance.now() - lastInteract.current > 4000
    ) {
      controls.setAzimuthalAngle(controls.getAzimuthalAngle() + delta * 0.05)
    }
    controls.update()
  })

  return null
}

export function Scene({
  quakes,
  selected,
  onSelect,
  issEnabled,
  iss,
  trail,
  reducedMotion,
  dataTime,
  userLocation,
  nearestPoint,
  view,
}: SceneProps) {
  const newest = quakes[0] ?? null

  const selectedVec = useMemo(
    () =>
      selected
        ? latLngToVector3(selected.lat, selected.lon, QUAKE_RADIUS)
        : null,
    [selected],
  )
  const newestVec = useMemo(
    () => (newest ? latLngToVector3(newest.lat, newest.lon, QUAKE_RADIUS) : null),
    [newest],
  )
  const focusDir = useMemo(
    () =>
      selected
        ? latLngToVector3(selected.lat, selected.lon, 1).normalize()
        : null,
    [selected],
  )

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0.7, 0.5, INITIAL_DISTANCE], fov: 38, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      raycaster={{
        params: { Mesh: {}, Line: { threshold: 1 }, LOD: {}, Points: { threshold: 0.02 }, Sprite: {} },
      }}
    >
      <color attach="background" args={['#060810']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 2.5, 4]} intensity={1.4} color="#bcd6ff" />

      <Stars radius={60} depth={40} count={2200} factor={3} saturation={0} fade speed={0.4} />

      {view === 'satellite' ? (
        <Suspense fallback={<Globe />}>
          <SatelliteGlobe />
        </Suspense>
      ) : (
        <Globe />
      )}
      <Quakes quakes={quakes} onSelect={onSelect} refTime={dataTime} />

      {newestVec && (!selected || newest?.id !== selected.id) && (
        <Ripple
          position={newestVec}
          color={newest ? magHex(newest.mag) : '#ffffff'}
          maxScale={0.16}
          intensity={0.7}
          animate={!reducedMotion}
        />
      )}

      {selectedVec && (
        <>
          <Ripple position={selectedVec} color="#6ec1ff" maxScale={0.2} intensity={0.95} animate={!reducedMotion} />
          <Reticle position={selectedVec} />
        </>
      )}

      {issEnabled && iss && <Iss iss={iss} trail={trail} />}

      {userLocation && (
        <UserMarker lat={userLocation.lat} lon={userLocation.lon} nearest={nearestPoint} />
      )}

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.1}
        rotateSpeed={0.85}
        zoomSpeed={1.0}
        minDistance={MIN_DISTANCE}
        maxDistance={MAX_DISTANCE}
      />
      <CameraRig focus={focusDir} allowAutoRotate={!reducedMotion} />
    </Canvas>
  )
}
