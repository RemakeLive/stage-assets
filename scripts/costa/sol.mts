import { must, type Definition } from '../../sdk/shared/types.mjs'
// Compose two manual LODs from the same survey plan. The editable prefab
// uses the separate full-resolution models, including the previous stop 07.
import * as T from 'three'
import { solCafe, lightCafe } from './sol-cafe.mjs'
import { solRoad, lightRoad } from './sol-road.mjs'
import { solCars, lightMarea, lightSavia } from './sol-cars.mjs'
import { solBlock, perimeter, portal, squares } from './sol-block.mjs'
import { terrace } from './sol-terrace.mjs'
import { solParts } from './sol-plan.mjs'
import { grove, simplify } from './district.mjs'
import { transit } from './transit.mjs'
import { street } from './street.mjs'
import { group, beam, mesh, finish, m } from './street-kit.mjs'

const pi = Math.PI
const legacy = new Map<string, (root: T.Group) => void>()
for (const [id, , , build] of [...street, ...transit]) {
  if (typeof id !== 'string' || typeof build !== 'function') throw Error('Invalid street model')
  legacy.set(id.slice(6), build)
}
function tree(g: T.Object3D) {
  const colors = [0x688444, 0x748b41, 0x506b38].map((c) => finish('Fig', c))
  beam(g, m.end, [0, 0, 0], [0.06, 3.06, 0.03], 0.16, 0.087, 8)
  for (let i = 0; i < 9; i++) {
    const x = Math.cos(i * 2.4) * 0.9,
      z = Math.sin(i * 2.4) * 0.91,
      y = 3.019 + i * 0.112
    beam(g, m.end, [0, 1.87, 0], [x, y, z], 0.078, 0.038, 5)
    mesh(g, colors[i % 3], new T.IcosahedronGeometry(1, 1), x, y, z).scale.set(0.98, 0.822, 0.89)
  }
}
function blocks(root: T.Group, far: boolean) {
  const survey = group(root, 'Survey')
  const custom: Partial<Record<string, (root: T.Group) => void>> = {
    miga: (g) => lightCafe(g, far),
    cruce: lightRoad,
    savia: lightSavia,
    marea: lightMarea,
    mesa: (g) => terrace(g, true),
    alameda: (g) => squares(g, true),
    portal: (g) => portal(g, true),
    horizonte: (g) => perimeter(g, far, true),
  }
  const palette = new Map<string, T.MeshStandardMaterial>(),
    zones = new Map<string, T.Group>()
  function material(m: T.MeshStandardMaterial) {
    const texture = ['asphalt', 'stone', 'concrete', 'oak', 'walnut', 'grass'].includes(m.userData.surface)
      ? m.userData.surface
      : null
    const surface = far && texture !== 'asphalt' ? null : texture
    const glass = m.transparent && m.opacity < 0.85
    const lit = m.emissive.getHex() !== 0
    const metal = m.metalness > 0.29
    const key = glass ? 'Glazing' : lit ? 'Light' : (surface ?? (metal ? 'Metal' : 'Diffuse'))
    const id = key + ' ' + m.side
    if (!palette.has(id)) {
      const extra = { vertexColors: true, side: m.side }
      if (glass) Object.assign(extra, { transparent: true, opacity: 0.28, depthWrite: false })
      if (lit) Object.assign(extra, { emissive: 0xffdfae, emissiveIntensity: 0.49 })
      palette.set(
        id,
        finish(id, 0xffffff, glass ? 0.15 : metal ? 0.36 : 0.77, metal ? 0.42 : 0, surface, extra),
      )
    }
    return must(palette.get(id), id)
  }
  for (const [slug, x, y, z, angle = 0, scale = 1] of solParts) {
    if (['miga-bakery', 'cruce-signals'].includes(slug)) continue
    if (far && ['cycle', 'bench'].includes(slug)) continue
    const obj = group(survey, slug, x, y, z, (angle * pi) / 180)
    obj.scale.setScalar(scale)
    const source = group(obj, 'Source')
    const construct = custom[slug]
    if (construct) construct(source)
    else {
      must(legacy.get(slug), slug)(source)
      const box = new T.Box3().setFromObject(source, true)
      const center = box.getCenter(new T.Vector3())
      source.position.set(-center.x, -box.min.y, -center.z)
      if (slug === 'palm' || slug === 'fig') {
        const replacement = group(obj, 'Crown', ...source.position.toArray())
        if (slug === 'palm') grove(replacement, far, source)
        else tree(replacement)
        source.removeFromParent()
      }
    }
    if (solCars.some(([id]) => id === 'costa-' + slug)) {
      const bounds = new T.Box3().setFromObject(source, true)
      const center = bounds.getCenter(new T.Vector3())
      source.position.set(-center.x, -bounds.min.y, -center.z)
    }
    obj.updateMatrixWorld(true)
    const zone = far
      ? 'Block'
      : slug === 'horizonte'
        ? 'Context'
        : slug === 'miga' || slug === 'mesa'
          ? 'Miga'
          : slug === 'portal'
            ? 'Arcades'
            : 'Avenue'
    if (!zones.has(zone)) zones.set(zone, group(root, zone))
    obj.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      if (!(o.material instanceof T.MeshStandardMaterial)) throw Error('Expected a PBR material for ' + slug)
      const original = o.geometry
      // The thin-tube filter removes the bicycle's frame and the route
      // number. Keep these coherent assemblies intact at the medium stop.
      const simplifyPart =
        slug === 'bench' || (slug === 'shelter' && (far || o.parent?.name !== 'Route totem'))
      const reduced = simplifyPart ? simplify(o, 'costa-' + slug, far) : original
      if (!reduced) return
      const geo = reduced.clone()
      // Simplified foliage can leave unused vertices without normals.
      const normals = geo.attributes.normal
      if (normals)
        for (let j = 0; j < normals.count; j++) {
          if (normals.getX(j) ** 2 + normals.getY(j) ** 2 + normals.getZ(j) ** 2 < 1e-12)
            normals.setXYZ(j, 0, 1, 0)
        }
      const color = o.material.color.clone(),
        mat = material(o.material)
      if (o.material.userData.surface && !mat.userData.surface) color.multiplyScalar(0.86)
      const rgb = color.toArray().map((c) => Math.round(c * 255))
      const colors = new Uint8Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) colors.set(rgb, i)
      geo.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
      const item = mesh(must(zones.get(zone), zone), mat, geo)
      item.matrixAutoUpdate = false
      item.matrix.copy(o.matrixWorld)
    })
  }
  survey.removeFromParent()
}
export const sol: Definition[] = [
  ...[...solCafe, ...solRoad, ...solBlock].map((row): Definition => [...row, { height: 0 }]),
  ...solCars,
  ...['medium', 'distant'].map(
    (level): Definition => [
      'costa-sol-' + level,
      'Cruce del Sol · ' + level,
      'Streets',
      (root) => blocks(root, level === 'distant'),
      { height: 0, source: 'costa-sol', level },
    ],
  ),
]
