import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Group as CostaGroup } from 'three'
import * as T from 'three'
import { ground, edgeX, edgeZ } from './alto-land.mjs'
import { finish, seed } from './street-kit.mjs'

// The inner contour shares every sample with the site mesh. Later contours
// move outwards in the same order to avoid mismatched seams at the corners.
const perimeter = [
  ...edgeX.slice(0, -1).map((x) => [x, -17]),
  ...edgeZ.slice(0, -1).map((z) => [19, z]),
  ...edgeX
    .slice(1)
    .reverse()
    .map((x) => [x, 17]),
  ...edgeZ
    .slice(1)
    .reverse()
    .map((z) => [-19, z]),
]
const { cos, sin, atan2 } = Math
function valley(root: CostaGroup) {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    count = perimeter.length
  const base = new T.Color(0x708449),
    far = new T.Color(0x2f555e)
  function ring(r: number, i: number) {
    for (const [j, [x, z]] of perimeter.entries()) {
      const theta = atan2(z, x),
        k = 1 + r / Math.hypot(x, z)
      const a =
        0.56 +
        0.43 * cos(5 * theta + r * 0.105) +
        0.15 * sin(17 * theta - r * 0.34) +
        0.047 * sin(39 * theta + r)
      const front = Math.max(0, sin(theta))
      const valleys =
        2 +
        Math.min(1, r / 51) * a * 19 -
        front * 20 * Math.max(0, 1 - r / 73) +
        2.9 * sin(3 * theta + r * 0.05) +
        1.4 * sin(11 * theta + r * 0.22)
      const h = T.MathUtils.lerp(ground(x, z), valleys, Math.min(1, r / 29))
      positions.push(x * k, h, z * k)
      colors.push(
        ...base
          .clone()
          .lerp(far, Math.min(1, r / 25))
          .multiplyScalar(1 + 0.17 * sin(j * 21 + i * 9))
          .toArray(),
      )
      if (!i) continue
      const b = count * i + j,
        c = count * i + ((j + 1) % count)
      indices.push(b - count, c, b, b - count, c - count, c)
    }
  }
  const distances = [0, 2, 4, 6, 9, 13, 17, 21, 26, 31, 37, 43, 49, 55, 62, 70, 78, 88, 105]
  distances.forEach(ring)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  root.add(new T.Mesh(geo, finish('Cloud forest', 0xffffff, 0.92, 0, 'canopy', { vertexColors: true })))
  cloudForest(root, positions, count, root.children[0])
}
export const altoValley: CostaDefinition = [
  'costa-alto-valley',
  'Alto · mountain horizon',
  'Landscape',
  valley,
  { height: 0 },
]

// Each canopy cluster grows from a sample on the actual ridgeline. Keep a
// low foreground to allow descending aerial cameras in the valley sector.
function cloudForest(root: CostaGroup, points: number[], count: number, terrain: T.Object3D) {
  const rng = seed(747),
    p = [],
    rgb = [],
    normals: number[] = []
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
  const crown = new T.IcosahedronGeometry(1, 0).attributes.position
  for (let i = 0; i < 535; i++) {
    const row = 1 + Math.floor(rng() * 12)
    const idx = row * count + Math.floor(rng() * count)
    const [x, , z] = points.slice(idx * 3, idx * 3 + 3)
    if (z > 0 && Math.abs(x) < z * 1.12) continue
    const height = 2 + rng() * 3.3
    for (let k = 0; k < 4; k++) {
      const a = k * 2.4 + i,
        rad = k ? height * 0.58 : 0
      const u = x + rad * sin(a),
        v = z + rad * cos(a)
      ray.ray.origin.set(u, 60, v)
      const y = ray.intersectObject(terrain)[0]?.point.y
      if (y === undefined) continue
      const width = height * (k ? 0.31 + 0.21 * rng() : 0.61)
      const h = height * (k ? 0.64 + 0.25 * rng() : 1)
      const pigment = new T.Color(
        [0x375c38, 0x426945, 0x687f42, 0x334e3d, 0x4a692e][Math.floor(rng() * 5)],
      ).lerp(new T.Color(0x244c51), row / 15)
      for (let j = 0; j < crown.count; j++) {
        const x0 = crown.getX(j),
          y0 = crown.getY(j),
          z0 = crown.getZ(j)
        const angle = 0.617 + 0.24 * sin(i + 4 * k),
          x1 = x0 * cos(angle) - y0 * sin(angle)
        const dx = x1 * cos(a) - z0 * sin(a),
          dy = y0 * cos(angle) + x0 * sin(angle),
          dz = x1 * sin(a) + z0 * cos(a)
        const variation = 1 + 0.136 * sin(7 * a + dx * 23 + dz * 11 + dy)
        normals.push(...new T.Vector3(dx, dy * 0.61, dz).normalize().toArray())
        p.push(u + dx * width * variation, y + h * (0.18 + 0.765 * dy), v + dz * width * variation)
        rgb.push(
          ...pigment
            .clone()
            .multiplyScalar(0.82 + 0.42 * dy)
            .toArray(),
        )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  root.add(new T.Mesh(geo, finish('Upper crowns', 0xffffff, 0.89, 0, null, { vertexColors: true })))
}
