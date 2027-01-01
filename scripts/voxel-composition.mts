// Portable, deterministic build plans from original authored box geometry.
import * as T from 'three'
import { MAX_PIECES, type Composition, type Vec3 } from '../sdk/voxel-composition.mjs'
const round = (n: number) => +n.toFixed(6)
const vec = (v: T.Vector3): Vec3 => [round(v.x), round(v.y), round(v.z)]
export function captureComposition(group: T.Group, id: string, name: string): Composition {
  if (group.children.length > MAX_PIECES) throw Error('Too many voxel pieces')
  const bounds = new T.Box3().setFromObject(group),
    center = bounds.getCenter(new T.Vector3())
  const offset = new T.Vector3(-center.x, -bounds.min.y, -center.z),
    palette: Composition['palette'] = {}
  const pieces = group.children.map((m, i) => {
    if (
      !(m instanceof T.Mesh) ||
      !(m.material instanceof T.MeshStandardMaterial) ||
      m.geometry.type !== 'BoxGeometry' ||
      m.rotation.x ||
      m.rotation.y ||
      m.rotation.z
    )
      throw Error('Expected unrotated box')
    const material = m.material.name.replace(/^stage-pixel-/, '')
    if (!material) throw Error('Missing material')
    palette[material] = {
      color: '#' + m.material.color.getHexString(),
      texture: `stage-pixel-${material}`,
    }
    return { id: `b${i}`, material, position: vec(m.position.clone().add(offset)), size: vec(m.scale) }
  })
  // Order by bottom face, then original recipe order. Trim/fractional blocks
  // are preserved, not rounded to unit cells or inferred from merged meshes.
  pieces.sort(
    (a, b) =>
      round(a.position[1] - a.size[1] / 2) - round(b.position[1] - b.size[1] / 2) ||
      Number(a.id.slice(1)) - Number(b.id.slice(1)),
  )
  return {
    version: 1,
    kind: 'stage-voxel-composition',
    id,
    name,
    unit: 'block',
    origin: 'ground-center',
    palette,
    pieces,
  }
}
