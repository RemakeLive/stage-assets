// SPDX-License-Identifier: MIT
// Stage Characters interpolates XYZ angles in degrees and time in milliseconds.
// Each keyed group owns a rigid, pivot-local GLB. Keep geometry out of the keys.
import type { Node, ParsedGLB, Primitive } from '../types.mjs'
import type { DraftGLB } from './glb.mjs'
import type {
  Action,
  StageRig,
  StageOptions,
  TransformKey,
  StageObject,
  JointGroup,
  StageScene,
} from './types.mjs'
export type { StageRig, StageOptions, TransformKey, StageObject, JointGroup, StageScene } from './types.mjs'
interface Frame {
  at: number
  bounds: Box3
}
import { Box3, Matrix4, Quaternion, Vector3 } from 'three'
import { appendTo, parseGLB } from './glb.mjs'

const radians = Math.PI / 180
// JSON serializes negative zero as 0. Canonicalize it before returning props.
const round = (n: number) => Math.round(n * 1e7) / 1e7 + 0
const vector = (v: Vector3) => v.toArray().map(round)

function base64(bytes: Uint8Array) {
  if (bytes.byteLength > 8 * 1024 ** 2) throw RangeError('Stage models must fit in 8 MiB')
  let raw = ''
  for (let i = 0; i < bytes.length; i += 16384) raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
  return btoa(raw)
}

// Copy only the views used by this rigid subtree, including static children
// such as the dog's ears. The joint transform itself lives on the Stage group.
function splitModel({ json: src, binary }: ParsedGLB, joint: number, joints: Set<number>) {
  const doc: DraftGLB = {
    asset: src.asset,
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
    materials: src.materials,
    textures: src.textures,
    samplers: src.samplers,
    extensionsUsed: src.extensionsUsed,
    extensionsRequired: src.extensionsRequired,
  }
  const offsets = new Map<number, number>(),
    accessors = new Map<number, number>()
  const output = appendTo(doc)
  function view(index: number) {
    const cached = offsets.get(index)
    if (cached != null) return cached
    const v = src.bufferViews[index]
    if (!v || v.buffer !== 0 || v.extensions || (v.byteOffset ?? 0) + v.byteLength > binary.length)
      throw Error('Expected an embedded, uncompressed buffer view')
    const { byteOffset = 0, byteLength, byteStride, target } = v
    const local = output.append(binary.subarray(byteOffset, byteOffset + byteLength), { byteStride, target })
    offsets.set(index, local)
    return local
  }
  function accessor(index: number) {
    const cached = accessors.get(index)
    if (cached != null) return cached
    const a = src.accessors[index]
    if (a.sparse) throw Error('Sparse attributes are unsupported')
    const local = doc.accessors.push({ ...a, bufferView: view(a.bufferView) }) - 1
    accessors.set(index, local)
    return local
  }
  function primitive(p: Primitive) {
    if (p.extensions || p.targets) throw Error('Expected rigid, uncompressed primitives')
    const attributes: Record<string, number> = {}
    for (const [name, i] of Object.entries(p.attributes)) attributes[name] = accessor(i)
    return { ...p, attributes, indices: p.indices === undefined ? undefined : accessor(p.indices) }
  }
  function node(i: number): number {
    const n = src.nodes[i]
    if (n.skin !== undefined) throw Error('Expected rigid geometry')
    const local: Node = i === joint ? { name: n.name } : { ...n }
    const index = doc.nodes.push(local) - 1
    if (n.mesh !== undefined) {
      const mesh = src.meshes[n.mesh]
      local.mesh = doc.meshes.push({ ...mesh, primitives: mesh.primitives.map(primitive) }) - 1
    }
    const children = (n.children ?? []).filter((id) => !joints.has(id))
    local.children = children.length ? children.map(node) : undefined
    return index
  }
  node(joint)
  if (!doc.meshes.length) throw Error('Joint has no rigid geometry')
  doc.images = src.images?.map((image) => ({ ...image, bufferView: view(image.bufferView) }))
  return base64(output.finish())
}

// Pick the closest of the two equivalent XYZ solutions and unwrap each axis.
// This avoids a long spin when yaw crosses 90° or a component crosses ±180°.
function degrees(q: Quaternion, previous?: number[]) {
  // Keep the sign of cos(y) encoded in x,z until the actual singularity.
  // At exactly ±90°, reuse the last roll and solve the remaining pitch.
  const m = new Matrix4().makeRotationFromQuaternion(q).elements
  const cy = Math.hypot(m[0], m[4])
  const y = Math.atan2(m[8], cy) / radians
  const z = cy < 1e-9 ? (previous?.[2] ?? 0) : Math.atan2(-m[4], m[0]) / radians
  const x =
    cy < 1e-9 ? Math.atan2(m[6], m[5]) / radians - Math.sign(y) * z : Math.atan2(-m[9], m[10]) / radians
  const a = [x, y, z]
  if (!previous) return a.map(round)
  const near = (values: number[]) => values.map((v, i) => v + 360 * Math.round((previous[i] - v) / 360))
  const distance = (values: number[]) => values.reduce((s, v, i) => s + (v - previous[i]) ** 2, 0)
  const first = near(a),
    second = near([a[0] + 180, 180 - a[1], a[2] + 180])
  return (distance(first) <= distance(second) ? first : second).map(round)
}

function key(matrix: Matrix4, at: number, previous?: TransformKey): TransformKey {
  const p = new Vector3(),
    q = new Quaternion(),
    s = new Vector3()
  matrix.decompose(p, q, s)
  const position = vector(p),
    rotation = degrees(q, previous?.rotation),
    scale = vector(s)
  if (![...position, ...rotation, ...scale].every(Number.isFinite) || scale.some((n) => n <= 0))
    throw Error('Stage requires finite transforms with positive scale')
  return { at, position, rotation, scale, interpolation: 'linear' }
}

// Frame the whole cycle, sliding the camera along the overall path without
// following individual paw strokes or vertical body motion.
function cameras(frames: Frame[]) {
  const last = frames[frames.length - 1]
  const travel = last.bounds.getCenter(new Vector3()).sub(frames[0].bounds.getCenter(new Vector3()))
  travel.y = 0
  if (travel.length() < 1e-6) travel.set(0, 0, 0)
  const bounds = new Box3()
  for (const { at, bounds: box } of frames)
    bounds.union(box.clone().translate(travel.clone().multiplyScalar(-at / last.at)))
  const center = bounds.getCenter(new Vector3())
  const direction = new Vector3(0.86, 0.2, 0.48).normalize()
  const view = new Matrix4().lookAt(direction, new Vector3(), new Vector3(0, 1, 0)).invert()
  const size = bounds.applyMatrix4(view).getSize(new Vector3())
  const fov = 32
  const distance = size.z / 2 + (0.6 * Math.max(size.y, (size.x * 9) / 16)) / Math.tan((fov * radians) / 2)
  return (travel.lengthSq() ? frames : [frames[0]]).map(({ at }) => {
    const to = center.clone().addScaledVector(travel, at / last.at)
    return { at, from: vector(to.clone().addScaledVector(direction, distance)), to: vector(to), fov }
  })
}

/** Data-only Characters props. The last key gives the scene duration in ms. */
export function stageScene(
  rig: StageRig,
  action: Action,
  { fps = 24, cycles = 1, travel = true, id = 'animal' }: StageOptions = {},
): StageScene {
  if (
    !Number.isFinite(fps) ||
    fps <= 0 ||
    !Number.isSafeInteger(cycles) ||
    cycles < 1 ||
    typeof travel !== 'boolean'
  )
    throw RangeError('Expected positive fps, whole cycles and boolean travel')
  if (typeof id !== 'string' || !id.trim() || id.length > 64) throw Error('Invalid Stage group ID')
  const period = rig.clip(action).duration
  const seconds = period * cycles
  const duration = Math.round(seconds * 1000)
  const steps = Math.ceil(seconds * fps)
  if (!Number.isSafeInteger(duration) || duration < 16 || duration > 3600000)
    throw RangeError('Stage scenes must be 16–3600000 ms')
  if (steps < 1 || steps > 1023 || steps > duration)
    throw RangeError('Stage permits 1024 keys per track with unique millisecond timestamps')
  // Include touchdown and release so interpolation never spans a whole
  // contact boundary. Stage stores time in integer milliseconds.
  const times = new Set(Array.from({ length: steps + 1 }, (_, i) => Math.round((duration * i) / steps)))
  for (const event of rig.events?.(action) ?? []) {
    if (!Number.isFinite(event) || event < 0 || event > period) throw RangeError('Invalid contact time')
    for (let i = 0; i < cycles; i++) {
      times.add(Math.round(1000 * (event + i * period)))
      if (times.size > 1024) throw RangeError('Contact keys exceed the 1024-key Stage limit')
    }
  }
  const source = parseGLB(rig.source)
  const { json } = source
  const roots = json.scenes[json.scene ?? 0].nodes
  const joints = new Set(rig.joints)
  if (!joints.size || joints.size !== rig.joints.length || joints.size > 1023)
    throw Error('Invalid Stage joints')
  const name = json.nodes[roots[0]].name ?? id
  const objects: StageObject[] = [{ id, name: name.slice(0, 100), kind: 'group', position: [0, 0, 0] }]
  const tracks = new Map<number, JointGroup>()
  for (const i of joints) {
    const name = (json.nodes[i].name ?? 'Joint ' + i).slice(0, 100)
    const group: JointGroup = { id: id + '-joint-' + i, name, kind: 'group', parent: id, keys: [] }
    tracks.set(i, group)
    objects.push(group, {
      id: id + '-mesh-' + i,
      name: (name + ' mesh').slice(0, 100),
      kind: 'model',
      parent: group.id,
      position: [0, 0, 0],
      glb: splitModel(source, i, joints),
    })
  }
  const boxes = json.meshes.map((mesh) => {
    const box = new Box3()
    for (const primitive of mesh.primitives) {
      const positions = json.accessors[primitive.attributes.POSITION]
      if (!positions.min || !positions.max) throw Error('Missing position bounds')
      box.expandByPoint(new Vector3(...positions.min)).expandByPoint(new Vector3(...positions.max))
    }
    return box
  })
  const frames = []
  for (const at of [...times].sort((a, b) => a - b)) {
    const { nodes } = rig.sample(action, at === duration ? seconds : at / 1000, { travel })
    const bounds = new Box3()
    function visit(i: number, parent: Matrix4) {
      const { translation, rotation, scale } = nodes[i]
      if (scale.some((n) => !(n > 0))) throw Error('Stage requires positive scale')
      const world = new Matrix4().compose(
        new Vector3(...translation),
        new Quaternion(...rotation),
        new Vector3(...scale),
      )
      world.premultiply(parent)
      const group = tracks.get(i)
      if (group) {
        const k = key(world, at, group.keys.at(-1))
        group.keys.push(k)
        if (at === 0)
          Object.assign(group, { position: [...k.position], rotation: [...k.rotation], scale: [...k.scale] })
      }
      const n = json.nodes[i]
      if (n.mesh !== undefined) bounds.union(boxes[n.mesh].clone().applyMatrix4(world))
      for (const child of n.children ?? []) visit(child, world)
    }
    for (const i of roots) visit(i, new Matrix4())
    frames.push({ at, bounds })
  }
  return { actors: [], shots: cameras(frames), objects }
}
