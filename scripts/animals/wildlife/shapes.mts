// SPDX-License-Identifier: MIT
import * as T from 'three'
import { finish, group, mesh } from '../../../sdk/shared/geometry.mjs'

export type Kit = ReturnType<typeof shapes>
export const sides = [-1, 1]
export const ink = 0x211e28,
  bone = 0xffedcf,
  snow = 0xfffaf0
export const side = (s: number) => (s > 0 ? 'Left' : 'Right')

// Recipes use absolute centimetres, +Z forward. Each moving assembly stores
// vertices relative to its own joint. The SDK bakes the scale into the mesh.
export function shapes(root: T.Group, voxel: boolean) {
  const coat = finish('Coat', 0xffffff, 0.89, 0, null, { vertexColors: true })
  function part(name: string, x: number, y: number, z: number) {
    const pivot = group(root, name, x / 100, y / 100, z / 100)
    function add(geometry: T.BufferGeometry, color: number, a: number, b: number, c: number) {
      if (!geometry.attributes.color) {
        const rgb = new T.Color(color).toArray().map((c) => Math.round(c * 255))
        const colors = new Uint8Array(geometry.attributes.position.count * 3)
        for (let i = 0; i < colors.length; i += 3) colors.set(rgb, i)
        geometry.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
      }
      const item = mesh(pivot, coat, geometry, (a - x) / 100, (b - y) / 100, (c - z) / 100)
      item.scale.setScalar(0.01)
      return item
    }
    function box(color: number, a: number, b: number, c: number, w: number, h: number, d: number) {
      add(new T.BoxGeometry(w * 2, h * 2, d * 2), color, a, b, c)
    }
    // Half extents. Small details use a single icosahedron.
    function form(
      color: number,
      a: number,
      b: number,
      c: number,
      w: number,
      h: number,
      d: number,
      tilt = 0,
      small = false,
    ) {
      if (voxel) {
        if (!small && ['Body', 'Head', 'Neck'].includes(name) && w > 0.55 * h && d > 0.6 * h) {
          box(color, a, b, c, w, 0.69 * h, d)
          for (const s of sides) box(color, a, b + s * h * 0.845, c, 0.83 * w, 0.155 * h, 0.84 * d)
        } else box(color, a, b, c, w, h, d)
        return
      }
      const g = small ? new T.IcosahedronGeometry(1, 0) : new T.SphereGeometry(1, 8, 4).toNonIndexed()
      g.scale(w, h, d).rotateX(tilt)
      g.computeVertexNormals()
      add(g, color, a, b, c)
    }
    function detail(
      color: number,
      a: number,
      b: number,
      c: number,
      w: number,
      h: number,
      d: number,
      tilt = 0,
    ) {
      form(color, a, b, c, w, h, d, tilt, true)
    }

    // Sweep octagons along a centreline. The optional fifth field on each
    // knot sets the colour of the following span (e.g. tail rings).
    function stroke(color: number, ...knots: number[][]) {
      const points = knots.map((k) => new T.Vector3(...k))
      if (voxel) {
        for (let i = 1; i < points.length; i++) {
          const from = points[i - 1],
            to = points[i]
          const delta = to.clone().sub(from)
          const axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z']
          const axis = axes.sort((a, b) => Math.abs(delta[b]) - Math.abs(delta[a]))[0]
          const r = knots[i - 1][3],
            end = knots[i][3]
          const steps = Math.max(
            1,
            Math.ceil(
              Math.max(...axes.filter((k) => k !== axis).map((k) => Math.abs(delta[k])), Math.abs(r - end)) /
                (0.6 * (r + end)),
            ),
          )
          for (let j = 0; j < steps; j++) {
            const t = (j + 0.5) / steps,
              mid = from.clone().lerp(to, t)
            const size = new T.Vector3().setScalar(r + (end - r) * t)
            size[axis] = Math.abs(delta[axis]) / (2 * steps)
            // At a change of axis, extend the last span into the elbow.
            if (j === steps - 1 && i < points.length - 1) {
              const next = points[i + 1].clone().sub(to)
              if (Math.abs(next[axis]) < Math.max(...next.toArray().map(Math.abs))) {
                size[axis] += end * 0.4
                mid[axis] += Math.sign(delta[axis]) * end * 0.4
              }
            }
            box(knots[i - 1][4] ?? color, ...mid.toArray(), ...size.toArray())
          }
        }
        return
      }
      const pos: number[] = [],
        colors: number[] = []
      function tri(rgb: number[], ...vs: T.Vector3[]) {
        for (const v of vs) {
          pos.push(...v.toArray())
          colors.push(...rgb)
        }
      }
      let u = new T.Vector3(1, 0, 0),
        last: T.Vector3[] | undefined
      for (let i = 0; i < points.length; i++) {
        const center = points[i],
          radius = knots[i][3]
        const dir = points[Math.min(i + 1, points.length - 1)]
          .clone()
          .sub(points[Math.max(i - 1, 0)])
          .normalize()
        if (Math.abs(u.dot(dir)) > 0.99) u.set(0, 0, 1)
        const v = new T.Vector3().crossVectors(dir, u).normalize()
        u.crossVectors(v, dir)
        const ring = Array.from({ length: 8 }, (_, n) =>
          center
            .clone()
            .addScaledVector(u, radius * Math.cos((n * Math.PI) / 4))
            .addScaledVector(v, radius * Math.sin((n * Math.PI) / 4)),
        )
        const rgb = new T.Color(knots[Math.max(0, i - 1)][4] ?? color)
          .toArray()
          .map((c) => Math.round(c * 255))
        for (let n = 0; n < 8; n++) {
          const j = (n + 1) % 8
          if (i === 0) tri(rgb, center, ring[j], ring[n])
          if (i === points.length - 1) tri(rgb, center, ring[n], ring[j])
          if (last) {
            tri(rgb, last[n], last[j], ring[n])
            tri(rgb, ring[n], last[j], ring[j])
          }
        }
        last = ring
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
      g.computeVertexNormals()
      add(g, color, 0, 0, 0)
    }
    function eyes(w: number, h: number, d: number, r: number) {
      for (const s of sides) {
        detail(ink, s * w, h, d, r * 0.87, r * 1.08, r)
        detail(snow, s * (w + 0.46 * r), h + 0.4 * r, d + 0.71 * r, r * 0.29, r * 0.29, r * 0.29)
      }
    }
    // Paint a polygon directly onto the coat, clipping each boundary to
    // existing facets. The small lift keeps it clear at grazing angles.
    function patch(color: number, y0: number, z0: number, height: number, depth: number, targets = 1) {
      for (const target of pivot.children.slice(0, targets)) paint(target, color, y0, z0, height, depth)
    }
    function paint(target: T.Object3D, color: number, y0: number, z0: number, height: number, depth: number) {
      if (!(target instanceof T.Mesh)) throw Error('Expected a mesh for coat paint')
      const pos: number[] = [],
        p = new T.Vector3()
      const g = target.geometry,
        attr = g.attributes.position
      target.updateMatrix()
      const n = voxel ? 4 : 7,
        phase = voxel ? Math.PI / 4 : 0,
        scale = voxel ? Math.SQRT2 : 1
      const corners = Array.from({ length: n }, (_, i) => {
        const a = phase + (i * Math.PI * 2) / n
        return [y0 + scale * height * Math.cos(a), z0 + scale * depth * Math.sin(a)]
      })
      for (let j = 0; j < (g.index?.count ?? attr.count); j += 3) {
        let poly: T.Vector3[] = []
        for (let k = 0; k < 3; k++) {
          p.fromBufferAttribute(attr, g.index ? g.index.getX(j + k) : j + k)
            .applyMatrix4(target.matrix)
            .multiplyScalar(100)
          poly.push(new T.Vector3(p.x + x, p.y + y, p.z + z))
        }
        const norm = new T.Triangle(...poly).getNormal(new T.Vector3())
        if (Math.abs(norm.x) < 0.2) continue
        for (let i = 0; i < n && poly.length; i++) {
          const [a, b] = corners[i],
            [c, d] = corners[(i + 1) % n]
          const distance = (v: T.Vector3) => (c - a) * (v.z - b) - (d - b) * (v.y - a)
          const clipped: T.Vector3[] = []
          for (let k = 0; k < poly.length; k++) {
            const start = poly[k],
              end = poly[(k + 1) % poly.length],
              u = distance(start),
              v = distance(end)
            if (u >= 0) clipped.push(start)
            if (u * v < 0) clipped.push(start.clone().lerp(end, u / (u - v)))
          }
          poly = clipped
        }
        for (let k = 2; k < poly.length; k++) {
          const face = [poly[0], poly[k - 1], poly[k]]
          if (new T.Triangle(...face).getArea() < 1e-4) continue
          for (const v of face) pos.push(v.x + Math.sign(norm.x) * 0.075, v.y, v.z)
        }
      }
      if (pos.length) {
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
        geo.computeVertexNormals()
        add(geo, color, 0, 0, 0)
      }
    }
    return { box, form, stroke, detail, eyes, patch }
  }
  return { part, voxel }
}
