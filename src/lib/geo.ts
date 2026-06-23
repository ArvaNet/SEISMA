import * as THREE from 'three'
import bordersRaw from '../data/borders.json'

// Bundled coastline + political borders as [lon, lat] polylines (Natural Earth 110m).
const borders = bordersRaw as number[][][]

/**
 * Equirectangular lat/lon → point on a sphere of the given radius.
 * One mapping is reused for borders, graticule, quakes and the ISS so every
 * layer stays registered.
 */
export function latLngToVector3(
  lat: number,
  lon: number,
  radius: number,
  target = new THREE.Vector3(),
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  target.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
  return target
}

/** Flatten all border polylines into GL_LINES segment pairs. */
export function borderSegments(radius: number): Float32Array {
  const pts: number[] = []
  const v = new THREE.Vector3()
  for (const line of borders) {
    for (let i = 0; i < line.length - 1; i++) {
      latLngToVector3(line[i][1], line[i][0], radius, v)
      pts.push(v.x, v.y, v.z)
      latLngToVector3(line[i + 1][1], line[i + 1][0], radius, v)
      pts.push(v.x, v.y, v.z)
    }
  }
  return new Float32Array(pts)
}

function slerp(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 {
  const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1)
  const theta = Math.acos(dot) * t
  const rel = b.clone().sub(a.clone().multiplyScalar(dot))
  if (rel.lengthSq() < 1e-12) return a.clone()
  rel.normalize()
  return a.clone().multiplyScalar(Math.cos(theta)).add(rel.multiplyScalar(Math.sin(theta)))
}

/** Sample a great-circle arc between two lat/lon points, bowed slightly above the surface. */
export function greatCircleArc(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  radius: number,
  segments = 48,
  lift = 0.08,
): THREE.Vector3[] {
  const a = latLngToVector3(lat1, lon1, 1)
  const b = latLngToVector3(lat2, lon2, 1)
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const bow = 1 + lift * Math.sin(Math.PI * t)
    pts.push(slerp(a, b, t).multiplyScalar(radius * bow))
  }
  return pts
}

/** Latitude/longitude grid as segment pairs — the instrument graticule. */
export function graticuleSegments(radius: number): Float32Array {
  const pts: number[] = []
  const v = new THREE.Vector3()
  const step = 4 // sampling resolution in degrees

  // parallels
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let lon = -180; lon < 180; lon += step) {
      latLngToVector3(lat, lon, radius, v)
      pts.push(v.x, v.y, v.z)
      latLngToVector3(lat, lon + step, radius, v)
      pts.push(v.x, v.y, v.z)
    }
  }
  // meridians
  for (let lon = -180; lon < 180; lon += 30) {
    for (let lat = -90; lat < 90; lat += step) {
      latLngToVector3(lat, lon, radius, v)
      pts.push(v.x, v.y, v.z)
      latLngToVector3(lat + step, lon, radius, v)
      pts.push(v.x, v.y, v.z)
    }
  }
  return new Float32Array(pts)
}
