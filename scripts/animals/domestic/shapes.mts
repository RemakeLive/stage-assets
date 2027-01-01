// SPDX-License-Identifier: MIT
import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Draw, Part } from '../../../sdk/fauna/types.mjs'
type Face = (color: number, vertices: number[][]) => void
type Grid = Map<string, { p: number[]; color: number }>

// A section is [height, center X, center Z, width, depth] in design cells.
// Flat facets use chamfered rings. The voxel skin samples the same loft on
// integer layers. Later fills replace earlier ones inside a rigid part.
const corners = [
  [-0.5, -0.22],
  [-0.22, -0.5],
  [0.22, -0.5],
  [0.5, -0.22],
  [0.5, 0.22],
  [0.22, 0.5],
  [-0.22, 0.5],
  [-0.5, 0.22],
]

function facets(face: Face, color: number, sections: number[][]) {
  const rings = sections.map(([y, x, z, w, d]) => corners.map(([u, v]) => [x + u * w, y, z + v * d]))
  face(color, rings[0])
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1],
      b = rings[i]
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8
      face(color, [a[j], b[j], b[k], a[k]])
    }
  }
  face(color, rings[rings.length - 1].slice().reverse())
}

const snap = (n: number) => Math.sign(n) * Math.floor(Math.abs(n) + 0.5)
function fill(grid: Grid, color: number, sections: number[][]) {
  const first = snap(sections[0][0])
  const end = Math.max(first + 1, snap(sections[sections.length - 1][0]))
  for (let y = first; y < end; y++) {
    let i = 1
    while (i < sections.length - 1 && sections[i][0] < y + 0.5) i++
    const a = sections[i - 1],
      b = sections[i]
    const t = T.MathUtils.clamp((y + 0.5 - a[0]) / (b[0] - a[0]), 0, 1)
    const [, cx, cz, w, d] = a.map((v, j) => v + (b[j] - v) * t)
    const startX = snap(cx - w / 2),
      startZ = snap(cz - d / 2)
    for (let x = startX; x < Math.max(startX + 1, snap(cx + w / 2)); x++)
      for (let z = startZ; z < Math.max(startZ + 1, snap(cz + d / 2)); z++)
        grid.set([x, y, z].join(), { p: [x, y, z], color })
  }
}

// Merge equal exposed cells into rectangles, retaining closed joint surfaces
// so that rotating a leg or wing doesn't expose holes in the neighboring part.
function voxelFaces(face: Face, grid: Grid) {
  for (let axis = 0; axis < 3; axis++)
    for (const sign of [-1, 1]) {
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3
      const cells = new Map<string, number>()
      for (const [id, { p, color }] of grid) {
        const neighbor = p.slice()
        neighbor[axis] += sign
        if (!grid.has(neighbor.join())) cells.set(id, color)
      }
      for (const [id, color] of cells) {
        const cell = grid.get(id)
        if (!cell) throw new Error('Unknown voxel ' + id)
        const p = cell.p
        function point(i: number, j: number) {
          const q = p.slice()
          q[u] += i
          q[v] += j
          return q
        }
        const same = (i: number, j: number) => cells.get(point(i, j).join()) === color
        let w = 1,
          h = 1
        while (same(w, 0)) w++
        next: while (true) {
          for (let i = 0; i < w; i++) if (!same(i, h)) break next
          h++
        }
        for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) cells.delete(point(i, j).join())
        const quad = [point(0, 0), point(w, 0), point(w, h), point(0, h)]
        if (sign > 0) for (const q of quad) q[axis]++
        else quad.reverse()
        face(color, quad)
      }
    }
}

export function sculpt(recipe: Draw, voxel: boolean, meters: number) {
  const material = new T.MeshStandardMaterial({ name: 'Coat', vertexColors: true, roughness: 0.92 })
  const root = new T.Group()
  const colors = new Map<number, number[]>()
  const occupied = new Map<string, number>()
  function part(
    name: string,
    pivot: number[],
    draw: Parameters<Part>[2],
    parent: T.Object3D = root,
    parentPivot = [0, 0, 0],
  ) {
    const positions: number[] = [],
      rgb: number[] = [],
      grid: Grid = new Map()
    const geometry = new T.BufferGeometry()
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.position.fromArray(pivot.map((n, i) => (n - parentPivot[i]) * meters))
    parent.add(mesh)
    function face(color: number, vertices: number[][]) {
      let tint = colors.get(color)
      if (!tint) {
        tint = new T.Color(color).toArray().map((v) => Math.round(v * 255))
        colors.set(color, tint)
      }
      for (let i = 2; i < vertices.length; i++) {
        for (const p of [vertices[0], vertices[i - 1], vertices[i]]) {
          for (let j = 0; j < 3; j++) positions.push((p[j] - pivot[j]) * meters)
          rgb.push(...tint)
        }
      }
    }
    function loft(color: number, ...sections: number[][]) {
      if (voxel) fill(grid, color, sections)
      else facets(face, color, sections)
    }
    function oval(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
      // Hold the full width for more of the height on the block models.
      const k = voxel ? 0.34 : 0.21
      loft(
        color,
        [y - h * 0.5, x, z, w * 0.58, d * 0.58],
        [y - h * k, x, z, w, d],
        [y + h * k, x, z, w, d],
        [y + h * 0.5, x, z, w * 0.58, d * 0.58],
      )
    }
    function slab(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
      loft(color, [y - h * 0.5, x, z, w, d], [y + h * 0.5, x, z, w, d])
    }
    draw({ loft, oval, slab, voxel, child: (id, p, f) => part(id, p, f, mesh, pivot) })
    if (voxel) {
      // Where two rigid pieces meet, share the coat color to avoid flicker
      // from touching faces without breaking either closed voxel volume.
      for (const [key, cell] of grid) {
        const coat = occupied.get(key)
        if (coat !== undefined) cell.color = coat
        else occupied.set(key, cell.color)
      }
      voxelFaces(face, grid)
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Uint8BufferAttribute(rgb, 3, true))
    geometry.computeVertexNormals()
    mesh.geometry = mergeVertices(geometry, 1e-6)
    geometry.dispose()
  }
  recipe(part)
  const bounds = new T.Box3().setFromObject(root, true)
  const center = bounds.getCenter(new T.Vector3())
  // Leave the root transform at identity. Offset only its immediate children.
  center.y = bounds.min.y
  for (const child of root.children) child.position.sub(center)
  root.updateMatrixWorld()
  return root
}
