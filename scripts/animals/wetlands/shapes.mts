// SPDX-License-Identifier: MIT
import * as T from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { finish, group, mesh } from '../../../sdk/shared/geometry.mjs'
export type WetKit = ReturnType<typeof sculpt>
export type Axis = 'x' | 'y' | 'z'

// Use a single vertex-coloured finish per animal. Coordinates in the recipes
// are relative to the torso, +Y up and +Z towards the nose. Bake them into
// local space before the shared SDK batches each rigid part.
export function sculpt(root: T.Group, voxel: boolean, axis: Axis, meters: number) {
  const paint = finish('Wildlife', 0xffffff, 0.88, 0, undefined, { vertexColors: true })
  const parents = new Map<string, string>()
  function part(name: string, x: number, y: number, z: number, parent = 'Body') {
    if (name !== 'Body') parents.set(name, parent)
    return group(root, name, x, y, z)
  }
  function add(to: T.Group, color: number, geo: T.BufferGeometry) {
    if (geo.attributes.position.array.some(Number.isNaN)) throw Error(to.name)
    const rgb = new T.Color(color).toArray().map((n) => Math.round(n * 255))
    const data = new Uint8Array(geo.attributes.position.count * 3)
    for (let i = 0; i < data.length; i += 3) data.set(rgb, i)
    geo.setAttribute('color', new T.Uint8BufferAttribute(data, 3, true))
    geo.translate(...to.position.clone().negate().toArray())
    mesh(to, paint, geo)
  }
  function block(to: T.Group, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    add(to, c, new T.BoxGeometry(w, h, d).translate(x, y, z))
  }
  function hull(to: T.Group, c: number, points: number[][]) {
    add(to, c, new ConvexGeometry(points.map((p) => new T.Vector3(...p))))
  }
  function oval(to: T.Group, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    if (voxel) return block(to, c, x, y, z, w, h, d)
    add(to, c, new T.IcosahedronGeometry(1, 0).scale(w * 0.588, h * 0.588, d * 0.588).translate(x, y, z))
  }
  // Sections run along Z, with a vertical centre and full width/height.
  // The voxel interpretation tessellates consecutive stepped cross sections.
  function loft(to: T.Group, c: number, x: number, sections: number[][]) {
    if (voxel) {
      for (let i = 0; i < sections.length - 1; i++) {
        const [a, y, w, h] = sections[i],
          [b, v, s, t] = sections[i + 1]
        block(to, c, x, (y + v) / 2, (a + b) / 2, (w + s) / 2, (h + t) / 2, b - a)
      }
      return
    }
    const points = []
    for (const [z, y, w, h] of sections) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        points.push([x + w * 0.5 * Math.cos(a), y + h * 0.5 * Math.sin(a), z])
      }
    }
    hull(to, c, points)
  }
  function limb(to: T.Group, c: number, a: number[], b: number[], r: number, end = r) {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b)
    const diff = B.clone().sub(A)
    if (voxel) {
      const length = Math.max(...diff.toArray().map(Math.abs))
      const steps =
        diff.toArray().filter((v) => Math.abs(v) > 0.1).length > 1
          ? Math.min(4, Math.ceil(length / (r * 2)))
          : 1
      for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps
        const dims = diff.toArray().map((v) => Math.abs(v) / steps + 2 * (r + (end - r) * t))
        block(to, c, ...A.clone().lerp(B, t).toArray(), dims[0], dims[1], dims[2])
      }
      return
    }
    const geo = new T.CylinderGeometry(end, r, diff.length(), 6).toNonIndexed()
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), diff.normalize()))
    geo.translate(...A.lerp(B, 0.5).toArray())
    geo.computeVertexNormals()
    add(to, c, geo)
  }
  function complete() {
    const factor = meters / new T.Box3().setFromObject(root, true).getSize(new T.Vector3())[axis]
    if (!Number.isFinite(factor)) throw Error(root.name + ' invalid ' + axis + meters)
    for (const p of root.children) {
      p.position.multiplyScalar(factor)
      for (const child of p.children) {
        if (!(child instanceof T.Mesh)) throw new Error('Expected a mesh for ' + p.name)
        child.geometry.scale(factor, factor, factor)
      }
    }
    return parents
  }
  return { part, block, hull, oval, limb, loft, voxel, complete }
}

export const sides = [
  [-1, 'R'],
  [1, 'L'],
] as const
export const ink = 0x191e2b,
  ivory = 0xfff7dc
