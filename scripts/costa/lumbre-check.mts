import type { Placement, SceneProps } from '../catalog-contract.mjs'
import type { accessor as readAccessor } from '../accessor.mjs'
type GeometryData = Parameters<typeof readAccessor>[0] & {
  nodes: { name?: string; matrix?: number[]; children?: number[]; mesh?: number }[]
  meshes: { primitives: { attributes: { POSITION: number }; indices: number }[] }[]
  scenes: { nodes: number[] }[]
  scene: number
}
type SurveyPart = Pick<Placement, 'kind' | 'name' | 'glb' | 'position' | 'rotation' | 'scale'>
type SurveyView = { at: number | string; from?: number[]; fov?: number }
type SurveyDocument = { scenes: { layers: { props: Pick<SceneProps, 'objects' | 'shots'> }[] }[] }
// Build collision triangles from the actual encoded geometry and authored
// transforms. AABB broad phase followed by triangle tests in world metres.
import assert from 'node:assert/strict'
import * as T from 'three'

export function survey(objects: readonly SurveyPart[], accessor: typeof readAccessor) {
  const geometry: { name: string; bounds: T.Box3; triangles: T.Triangle[] }[] = []
  for (const item of objects) {
    if (item.kind !== 'model') continue
    assert.ok(item.glb && item.rotation && item.scale, item.name)
    const file = Buffer.from(item.glb, 'base64'),
      len = file.readUInt32LE(12)
    const j: GeometryData = JSON.parse(file.subarray(20, 20 + len).toString('utf8')),
      bin = file.subarray(28 + len)
    const root = new T.Matrix4().compose(
      new T.Vector3(...item.position),
      new T.Quaternion().setFromEuler(new T.Euler(...item.rotation.map(T.MathUtils.degToRad))),
      new T.Vector3(...item.scale),
    )
    function visit(i: number, parent: T.Matrix4) {
      const n = j.nodes[i],
        world = parent.clone()
      if (n.matrix) world.multiply(new T.Matrix4().fromArray(n.matrix))
      for (const child of n.children ?? []) visit(child, world)
      if (n.mesh === undefined) return
      for (const p of j.meshes[n.mesh]?.primitives ?? []) {
        const pos = accessor(j, bin, p.attributes.POSITION),
          ix = accessor(j, bin, p.indices)
        const vertices = [],
          bounds = new T.Box3()
        for (let i = 0; i < pos.length; i += 3) {
          const vertex = new T.Vector3().fromArray(pos, i).applyMatrix4(world)
          bounds.expandByPoint(vertex)
          vertices.push(vertex)
        }
        const triangles = []
        for (let i = 0; i < ix.length; i += 3)
          triangles.push(new T.Triangle(vertices[ix[i]], vertices[ix[i + 1]], vertices[ix[i + 2]]))
        geometry.push({ name: item.name + ' / ' + n.name, triangles, bounds })
      }
    }
    for (const id of j.scenes[j.scene].nodes) visit(id, root)
  }
  function clear(label: string, min: number[], max: number[]) {
    const box = new T.Box3(new T.Vector3(...min), new T.Vector3(...max))
    for (const part of geometry) {
      if (!box.intersectsBox(part.bounds)) continue
      for (const tri of part.triangles)
        if (box.intersectsTriangle(tri)) assert.fail(label + ' blocked by ' + part.name + ' at ' + min)
    }
  }
  function contact(x: number, y: number, z: number) {
    const ray = new T.Ray(new T.Vector3(x, y + 0.06, z), new T.Vector3(0, -1, 0))
    const point = new T.Vector3()
    for (const part of geometry) {
      if (!ray.intersectsBox(part.bounds)) continue
      for (const t of part.triangles)
        if (ray.intersectTriangle(t.a, t.b, t.c, false, point) && Math.abs(point.y - y) < 0.005) return true
    }
    return false
  }
  function floor(x: number, y: number, z: number) {
    // A ray centred exactly in a 6 mm paving joint misses the walking
    // surface. Check both sides of the joint across a 4 cm contact patch.
    for (const dx of [-0.02, 0.02])
      for (const dz of [-0.017, 0.017]) assert.ok(contact(x + dx, y, z + dz), 'Floor missing at ' + [x, y, z])
  }
  return { clear, contact, floor }
}

export function checkHouse(document: SurveyDocument, accessor: typeof readAccessor) {
  const { objects, shots } = document.scenes[0].layers[0].props
  const { clear, floor } = survey(objects, accessor)
  clear('Threshold', [-0.63, 0.03, 3.26], [0.63, 2.11, 10.4])
  clear('Ground hall', [-2.06, 0.04, 3.11], [2.13, 2.06, 4.13])
  clear('Terrace door', [-1.7, 0.05, -5.45], [-0.7, 2.1, -3.35])
  clear('Landing and room doors', [-1.84, 3.28, -4.02], [1.95, 5.34, -3.04])
  clear('Bathroom door', [1.59, 3.28, -0.7], [2.53, 5.34, 0.93])
  clear('Bedroom balcony', [-4.06, 3.28, 3.68], [-2.99, 5.34, 5.66])
  for (const x of [-0.38, 0, 0.38]) {
    for (const z of [11.1, 10.15, 9.9, 8.78, 7.33, 6.47, 5.52, 5.381, 4.93, 4.33, 3.18])
      floor(x, -Math.max(0, Math.min(0.18, 0.04 * (z - 5.5))), z)
    for (let i = 0; i < 18; i++) {
      const y = (i + 1) * 0.18,
        z = 2.55 - i * 0.3
      floor(x, y, z)
      clear('Stair ' + (i + 1), [-0.48, y + 0.01, z - 0.136], [0.48, y + 2.05, z + 0.136])
    }
    floor(x, 3.24, -2.81)
    floor(x, 3.24, -3.53)
  }
  for (const x of [-1.71, -1.02, -0.65, 0.65, 1.02, 1.75]) floor(x, 3.24, -3.53)
  for (const z of [-4.89, -4.51, -4.11]) floor(-1.2, 0, z)
  for (const z of [-0.49, 0.12, 0.78]) floor(2.06, 3.24, z)
  for (const z of [3.82, 4.5, 4.74, 4.8, 5.58]) floor(-3.52, 3.24, z)
  checkCameras(shots, clear)
}

export function checkCameras(shots: readonly SurveyView[], clear: ReturnType<typeof survey>['clear']) {
  for (let i = 0; i < shots.length; i += 2) {
    const a = shots[i],
      b = shots[i + 1]
    // At near=.1 m cover the corners of a 16:9 frustum plus a small margin.
    // Sweeping contiguous boxes covers every position, even between frames.
    assert.ok(a.fov && a.from && b.from, 'Missing camera position or field of view')
    const half = 0.1 * Math.tan((a.fov * Math.PI) / 360)
    const radius = Math.hypot(0.1, half, (half * 16) / 9) + 0.01
    const start = new T.Vector3(...a.from),
      end = new T.Vector3(...b.from)
    const count = Math.max(1, Math.ceil(start.distanceTo(end) / 0.075))
    for (let j = 0; j < count; j++) {
      const bounds = new T.Box3()
        .setFromPoints([start.clone().lerp(end, j / count), start.clone().lerp(end, (j + 1) / count)])
        .expandByScalar(radius)
      clear('Camera ' + a.at, bounds.min.toArray(), bounds.max.toArray())
    }
  }
}
