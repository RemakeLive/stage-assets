import type { Panel, Point } from './folds.mjs'
import type { Paint } from './glb-types.mjs'
export interface Vertex { panel: Panel; q: Point; face: number }
type Group = ReturnType<typeof group>
type Edge = { panel: Panel; a: Point; b: Point }
import { model } from './glb.mjs'
import { times } from './score.mjs'
import { length, width, panels, turns, point, state, rad, weights } from './folds.mjs'
import { travel } from './flight.mjs'

// A rotation of a point has just two independent basis vectors.
// Earlier hinges have finished by the time the next starts.
export function basis({ panel: p, q, face }: Vertex, normal = false) {
  const angles = [0, 0, 0, 0]
  const sample = () => point(p, q, face, angles, normal)
  const base = sample()
  const vectors = Array.from({ length: 16 }, () => base.clone())
  let start = base
  for (let i = 0; i < 4; i++) {
    const j = i * 2 + (p.side === 1 ? 8 : 0)
    angles[i] = Math.PI
    const diam = sample().sub(start)
    angles[i] = Math.PI / 2
    vectors[j] = base.clone().add(sample().sub(start).addScaledVector(diam, -0.5))
    vectors[j + 1] = base.clone().add(diam)
    angles[i] = turns[i] * rad
    start = sample()
  }
  return [base, ...vectors]
}

const key = ([x, z]: Point, s: number) => [x * s, z].map((v) => Math.round(v * 1e7)).join(',')
const record = (panel: Panel, q: Point, face: number): Vertex => ({ panel, q, face })
function group() {
  const v: Vertex[] = [],
    index: number[] = []
  const add = (o: Vertex) => v.push(o) - 1
  const tri = (a: number, b: number, c: number) => index.push(a, b, c)
  return { v, index, add, tri }
}
function edgeQuad(g: Group, a: Vertex, b: Vertex, c: Vertex, d: Vertex) {
  const i = g.add(a),
    j = g.add(b),
    k = g.add(c),
    l = g.add(d)
  g.tri(i, j, k)
  g.tri(i, k, l)
}
// Close the tiny openings at paper tips where multiple hinge webs meet.
// A vertex belongs to a specific panel and skin, even when it coincides
// with a different one on the unfolded sheet.
export const vertexId = ({ panel, q, face }: Vertex) =>
  [panel.side, panel.mask.map(Number).join(''), face, key(q, panel.side)].join(':')
function caps(groups: Group[], output: Group) {
  const open = new Map<string, [string, string]>(),
    verts = new Map<string, Vertex>()
  for (const { v, index } of groups) {
    for (let i = 0; i < index.length; i++) {
      const a = v[index[i]],
        b = v[index[i % 3 === 2 ? i - 2 : i + 1]]
      const x = vertexId(a),
        y = vertexId(b),
        pair = [x, y].sort().join('/')
      verts.set(x, a)
      if (!open.delete(pair)) open.set(pair, [x, y])
    }
  }
  const boundary = new Map<string, string[]>()
  for (const [x, y] of open.values())
    for (const [u, w] of [
      [x, y],
      [y, x],
    ]) {
      const adjacent = boundary.get(u) ?? []
      adjacent.push(w)
      boundary.set(u, adjacent)
    }
  while (boundary.size) {
    const [first] = boundary.keys()
    const ring = []
    let current = first
    do {
      const edges = boundary.get(current)
      if (edges?.length !== 2) throw Error('Malformed paper boundary')
      boundary.delete(current)
      const vertex = verts.get(current)
      if (!vertex) throw Error('Missing paper vertex')
      ring.push(output.add(vertex))
      current = edges.find((x) => boundary.has(x)) ?? first
    } while (current !== first)
    for (let i = 1; i + 1 < ring.length; i++) output.tri(ring[0], ring[i], ring[i + 1])
  }
}
export function stock() {
  const edges = new Map<string, Edge[]>(),
    folds = group(),
    rim = group(),
    faces = [group(), group()]
  const cells = [...panels(-1), ...panels(1)]
  for (const panel of cells) {
    const { points, side } = panel
    for (const [j, a] of points.entries()) {
      const b = points[(j + 1) % points.length]
      const name = [key(a, side), key(b, side)].sort().join('_')
      const pair = edges.get(name) ?? []
      pair.push({ a, b, panel })
      edges.set(name, pair)
    }
    for (const face of [1, -1]) {
      const g = faces[face === 1 ? 0 : 1]
      const polygon = face > 0 ? points : [...points].reverse()
      const indices = polygon.map((q) => g.add(record(panel, q, face)))
      for (let i = 1; i < indices.length - 1; i++) g.tri(indices[0], indices[i], indices[i + 1])
    }
  }
  // The two skins are separated by one paper caliper. At a crease, bridge
  // the layers instead of leaving the two rotating panels disjoint.
  for (const e of edges.values()) {
    const [{ a, b, panel: p }, other] = e
    if (other) {
      for (const f of [1, -1]) {
        edgeQuad(
          folds,
          record(p, a, f),
          record(p, b, f),
          record(other.panel, other.a, f),
          record(other.panel, other.b, f),
        )
      }
    } else {
      if (!((a[0] === 4 && b[0] === 4) || (a[1] === b[1] && (a[1] === 0 || a[1] === length))))
        throw Error('Unpaired crease')
      edgeQuad(rim, record(p, a, 1), record(p, b, 1), record(p, b, -1), record(p, a, -1))
    }
  }
  const groups = [...faces, folds, rim]
  caps(groups, folds)
  return groups
}
export function dart(print: Buffer, back: Buffer, notice: string, { fixed = false, faceRight = false } = {}) {
  const g = model('Paper dart', notice)
  const root = g.node(
    'Airframe',
    null,
    faceRight ? { rotation: [0, -Math.SQRT1_2, 0, Math.SQRT1_2] } : {},
  )
  const specs: [string, Paint][] = [
    ['Printed face', { texture: print, lit: true, color: 0xfbfaff }],
    ['White reverse', { texture: back, lit: true, color: 0xdadce4, emissive: [0.3, 0.28, 0.25] }],
    ['Crease', { both: true, color: 0xc7bbab, lit: false }],
    ['Cut edge', { both: true, color: 0xd5cabb, lit: false }],
  ]
  for (const [i, { v, index }] of stock().entries()) {
    const [name, options] = specs[i],
      mat = g.material(name, options),
      n = g.node(name, root)
    const pos = v.map((x) => basis(x)),
      norm = v.map((x) => basis(x, true))
    const uv = v.flatMap(({ panel, q }) => [0.5 + (panel.side * q[0]) / width, q[1] / length])
    const samples = pos[0].map((_, j) => ({
      p: pos.flatMap((row) => row[j].toArray()),
      n: norm.flatMap((row) => row[j].toArray()),
    }))
    if (fixed) {
      const pose = (v: Vertex, normal: boolean) => point(v.panel, v.q, v.face, state(540, v.panel.side), normal).toArray()
      g.mesh(
        n,
        mat,
        index,
        [{ p: v.flatMap((x) => pose(x, false)), n: v.flatMap((x) => pose(x, true)) }],
        i < 2 ? uv : null,
      )
    } else {
      g.mesh(n, mat, index, samples, i < 2 ? uv : null)
      g.animate(n, times, (t) => ({ weights: weights(t) }))
    }
  }
  if (!fixed) g.animate(root, times, travel)
  return g.finish()
}
