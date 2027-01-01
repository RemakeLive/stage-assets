// SPDX-License-Identifier: MIT
import type { Primitive, ParsedGLB } from '../types.mjs'
import type { JointedLeg, Prepared, BindNode } from './types.mjs'
type Vertex = Record<string, number[]>
type Face = Vertex[]
interface Mount {
  name: string
  hip: number
  leg?: JointedLeg
}
import { nodeTRS } from '../glb.mjs'
import { Vector3, Box3 } from 'three'
import { parseGLB, appendTo, readRows, addRows } from './glb.mjs'

const aliases = {
  ForeL: ['ForeL', 'ForelegLeft'],
  ForeR: ['ForeR', 'ForelegRight'],
  HindL: ['HindL', 'HindlegLeft'],
  HindR: ['HindR', 'HindlegRight'],
}
const vec = (a: number[]) => new Vector3().fromArray(a)
const point = (v: Vertex) => vec(v.POSITION)
const bounds = (triangles: Face[]) => new Box3().setFromPoints(triangles.flat().map(point))

function primitiveData(data: ParsedGLB, primitive: Primitive) {
  if ((primitive.mode ?? 4) !== 4 || primitive.indices == null || primitive.targets)
    throw Error('Static indexed triangles required')
  const fields = Object.entries(primitive.attributes).map(([name, i]) => [name, readRows(data, i)] as const)
  const vertices = fields[0][1].map((_, j) => Object.fromEntries(fields.map(([key, rows]) => [key, rows[j]])))
  const indices = readRows(data, primitive.indices).flat(),
    result = []
  for (let i = 0; i < indices.length; i += 3) result.push(indices.slice(i, i + 3).map((j) => vertices[j]))
  return result
}

// Weld only for connected-component detection. Keep the original split normals,
// vertex colors and UV boundaries on the output primitives.
function components(triangles: Face[]) {
  const parents = triangles.map((_, i) => i),
    first = new Map<string, number>()
  function root(i: number) {
    while (i !== parents[i]) i = parents[i] = parents[parents[i]]
    return i
  }
  for (const [i, triangle] of triangles.entries())
    for (const v of triangle) {
      const key = v.POSITION.map((n) => Math.round(n * 1e6)).join(',')
      const owner = first.get(key)
      if (owner !== undefined) parents[root(i)] = root(owner)
      else first.set(key, i)
    }
  const groups = new Map<number, Face[]>()
  triangles.forEach((tri, i) => {
    const index = root(i)
    const group = groups.get(index) ?? []
    group.push(tri)
    groups.set(index, group)
  })
  return [...groups.values()]
}

// One-piece voxel legs need a real cut. Clip across the shaft, keeping the
// source attributes. Fresh flat caps close the two convex cross sections.
function half(triangles: Face[], y: number, sign: number) {
  const out: Face[] = [],
    edges = []
  for (const triangle of triangles) {
    const polygon = [],
      cuts = []
    for (let j = 0; j < 3; j++) {
      const a = triangle[j],
        b = triangle[(j + 1) % 3]
      const da = (a.POSITION[1] - y) * sign,
        db = (b.POSITION[1] - y) * sign
      if (da >= 0) polygon.push(a)
      if (da * db < 0) {
        const t = da / (da - db)
        const v = Object.fromEntries(
          Object.keys(a).map((k) => [k, a[k].map((x, i) => x + t * (b[k][i] - x))]),
        )
        v.POSITION[1] = y
        if (v.NORMAL) v.NORMAL = vec(v.NORMAL).normalize().toArray()
        polygon.push(v)
        cuts.push(v)
      }
    }
    for (let k = 2; k < polygon.length; k++) out.push([polygon[0], polygon[k - 1], polygon[k]])
    if (cuts.length === 2) edges.push(cuts)
  }
  if (edges.length) {
    const center = bounds(edges).getCenter(new Vector3())
    for (const [a, b] of edges) {
      const cross = point(a).sub(center).cross(point(b).sub(center)).y
      if (Math.abs(cross) < 1e-12) continue
      const normal = [0, -sign, 0]
      const cap = (v: Vertex) => ({ ...v, ...(v.NORMAL ? { NORMAL: normal } : {}) })
      out.push([
        cap({ ...a, POSITION: center.toArray() }),
        ...(cross * sign < 0 ? [cap(a), cap(b)] : [cap(b), cap(a)]),
      ])
    }
  }
  return out
}

function separate(tris: Face[], height: number) {
  const groups = components(tris)
  const upper = [],
    shin = [],
    foot = []
  for (const faces of groups) {
    const box = bounds(faces),
      lo = 1 + box.min.y / height,
      hi = 1 + box.max.y / height
    if (hi < 0.28) foot.push(...faces)
    else if (lo > 0.26 && hi > 0.5) upper.push(...faces)
    else shin.push(...faces)
  }
  if (!upper.length || !shin.length || !foot.length) {
    // Leave the bottom 23.5% with the paw. Thick shins can otherwise
    // tilt into the floor. Offset planes to avoid grid-aligned vertices.
    const knee = -0.58713 * height,
      ankle = -0.76517 * height
    return [half(tris, knee, 1), half(half(tris, knee, -1), ankle, 1), half(tris, ankle, -1)]
  }
  return [upper, shin, foot]
}

// Pin the joint at the boundary shared by neighboring sections, accounting
// for native hock offsets. A thigh that encloses the lower leg gets a higher pivot.
function joint(upper: Face[], lower: Face[]) {
  const a = bounds(upper),
    b = bounds(lower),
    y = (a.min.y + b.max.y) / 2
  const vs = lower
    .flat()
    .map(point)
    .filter((p) => p.y > b.max.y - (b.max.y - b.min.y) * 0.075)
  const p = new Box3().setFromPoints(vs).getCenter(new Vector3())
  p.y = y
  return p
}

export function prepare(source: Uint8Array): Prepared {
  const original = parseGLB(source),
    src = original.json
  if (src.animations?.length || src.skins?.length) throw Error('Expected a static quadruped')
  const json = structuredClone(src)
  json.accessors = []
  json.bufferViews = []
  json.meshes = []
  const output = appendTo(json)
  for (const image of json.images ?? []) {
    const block = src.bufferViews[image.bufferView],
      start = block.byteOffset ?? 0
    image.bufferView = output.append(original.binary.subarray(start, start + block.byteLength))
  }
  const originalNodes = json.nodes
  const find = (...aliases: string[]) =>
    originalNodes.findIndex((n) => n.name !== undefined && aliases.includes(n.name))
  const body = find('Body'),
    head = find('Head'),
    tail = find('Tail'),
    neck = find('Neck')
  const parent = originalNodes.findIndex((n) => n.children?.includes(body))
  const children = originalNodes[parent]?.children
  const limbs: Mount[] = Object.entries(aliases).map(([name, names]) => ({ name, hip: find(...names) }))
  const joints = [body, head, ...[tail, neck].filter((i) => i >= 0), ...limbs.map((l) => l.hip)]
  if (parent < 0 || !children || joints.some((i) => i < 0 || !children.includes(i)))
    throw Error('Missing named quadruped pivots or common root')
  const roots = json.scenes?.[json.scene ?? 0]?.nodes
  if (
    roots?.length !== 1 ||
    roots[0] !== parent ||
    originalNodes[parent].mesh != null ||
    children.some((i) => !joints.includes(i))
  )
    throw Error('Expected a single container with only named quadruped pivots')
  const nodes: BindNode[] = originalNodes.map((node) => {
    const pose = nodeTRS(node)
    if (
      pose.rotation.slice(0, 3).some((v) => Math.abs(v) > 1e-6) ||
      pose.scale.some((v) => Math.abs(v - 1) > 1e-6)
    )
      throw Error('Use translation-only rest transforms')
    delete node.matrix
    return Object.assign(node, pose)
  })
  const normalized = Object.assign(json, { nodes })
  const root = vec(nodes[parent].translation)
  const world = (i: number) => vec(nodes[i].translation).add(root)
  const byMesh = new Map<number, Mount>()
  for (const leg of limbs) {
    const node = nodes[leg.hip]
    const target = node.mesh != null ? leg.hip : node.children?.[0]
    if (
      target == null ||
      nodes[target]?.mesh == null ||
      (node.children?.length ?? 0) > 1 ||
      (target !== leg.hip && vec(nodes[target].translation).length() > 1e-6)
    )
      throw Error('Expected one pivot-local leg mesh')
    byMesh.set(target, leg)
  }
  function writePrimitive(template: Primitive, triangles: Face[], pivot = new Vector3()) {
    if (!triangles.length) throw Error('Empty limb segment')
    const vs: Vertex[] = [],
      map = new Map<Vertex, number>(),
      indices = []
    for (const triangle of triangles)
      for (const v of triangle) {
        let id = map.get(v)
        if (id == null) {
          id = vs.length
          map.set(v, id)
          vs.push(v)
        }
        indices.push([id])
      }
    const attributes: Record<string, number> = {}
    for (const [key, id] of Object.entries(template.attributes)) {
      const rows = vs.map((v) => (key === 'POSITION' ? point(v).sub(pivot).toArray() : v[key]))
      attributes[key] = addRows(json, output, rows, src.accessors[id])
    }
    const index = addRows(
      json,
      output,
      indices,
      { type: 'SCALAR', componentType: vs.length > 65534 ? 5125 : 5123 },
      true,
    )
    return { ...template, indices: index, attributes }
  }
  for (const [i, node] of src.nodes.entries()) {
    if (node.mesh == null) continue
    const mesh = src.meshes[node.mesh],
      leg = byMesh.get(i)
    if (!leg) {
      const primitives = mesh.primitives.map((p) => writePrimitive(p, primitiveData(original, p)))
      nodes[i].mesh = json.meshes.push({ ...mesh, primitives }) - 1
      continue
    }
    if (mesh.primitives.length !== 1) throw Error('One material per leg is required')
    const primitive = mesh.primitives[0],
      faces = primitiveData(original, primitive)
    const origin = world(leg.hip),
      height = origin.y
    if (!(height > 0) || Math.abs(bounds(faces).min.y + height) > 0.002 * height)
      throw Error('Leg must reach the ground in the neutral pose')
    const [upper, shin, foot] = separate(faces, height)
    const knee = joint(upper, shin),
      ankle = joint(shin, foot)
    const footBox = bounds(foot)
    ankle.x = 0
    ankle.z = 0
    // Centre the ankle inside the hoof. The backward bend belongs to the hock.
    ankle.y = Math.min(ankle.y, footBox.min.y + (footBox.max.y - footBox.min.y) * 0.84)
    const save = (name: string, faces: Face[], pivot = new Vector3()) =>
      json.meshes.push({ name, primitives: [writePrimitive(primitive, faces, pivot)] }) - 1
    nodes[i].mesh = save(mesh.name ?? leg.name, upper)
    const segment = (suffix: string, faces: Face[], pivot: Vector3) => {
      const name = leg.name + suffix
      const idx =
        nodes.push({
          name,
          mesh: save(name, faces, pivot),
          translation: origin.clone().add(pivot).sub(root).toArray(),
          rotation: [0, 0, 0, 1],
          scale: [1, 1, 1],
        }) - 1
      children.push(idx)
      joints.push(idx)
      return idx
    }
    const shinIndex = segment('Shin', shin, knee)
    const footIndex = segment('Foot', foot, ankle)
    const distal = ankle.clone().sub(knee),
      sole = height + ankle.y
    const bend = (leg.name.startsWith('Fore') ? 1 : -1) * (knee.y < -0.5 * height ? 1 : -1)
    leg.leg = {
      name: leg.name,
      hip: leg.hip,
      shin: shinIndex,
      foot: footIndex,
      origin,
      height,
      proximal: knee,
      distal,
      sole,
      bend,
    }
    if (sole <= 0 || knee.y >= 0 || distal.y >= 0) throw Error('Unrecognized quadruped anatomy')
  }
  const bytes = output.finish()
  const legs = limbs.map(({ leg }) => {
    if (!leg) throw Error('Missing leg geometry')
    return leg
  })
  return { source: bytes, json: normalized, root, body, head, neck, tail, joints, legs, base: world(body) }
}
