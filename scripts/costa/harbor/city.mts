// SPDX-License-Identifier: MIT
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadPrefab } from '../../../src/prefab.js'
import { release } from '../../../src/studio.js'
import { offsetZ, streetY, waterY } from './camera.mjs'
import { strand, headlands } from './setting.mjs'

const assets = '../assets/'
const street = 'costa-paseo-medium'

// One coordinate change for all cameras and sets, never a fit to bounds.
export async function city(env: ReturnType<typeof import('./setting.mjs').morning>) {
  const loader = new GLTFLoader()
  const model = async (id: string) => (await loader.loadAsync(assets + id + '.glb')).scene
  const root = new T.Group()
  const streetSet = new T.Group(),
    villa = new T.Group(),
    apartment = new T.Group()
  root.add(streetSet, villa, apartment)
  const [catalog, bay, avenue, rooms, garden, tree, suite] = await Promise.all([
    fetch(assets + 'catalog.json').then((r) => r.json() as Promise<import('../contracts.mjs').Library>),
    model('costa-bay'),
    env.light ? model(street) : loadPrefab(assets + 'costa-paseo.stage-prefab.json'),
    model('costa-villa'),
    model('costa-garden'),
    model('costa-fig'),
    model('costa-ola-residence'),
  ])
  if (env.light) avenue.position.fromArray(catalog.assets.find((a) => a.id === street)!.lod!.position)
  streetSet.position.set(0, streetY, offsetZ)
  streetSet.add(avenue, approaches(env.light, tree))
  villa.position.copy(streetSet.position)
  garden.position.set(0, -0.196, 0)
  tree.position.set(-8.79, 0, -2.36)
  villa.add(rooms, garden, tree)
  apartment.position.set(0, streetY + 6.75, offsetZ)
  apartment.add(suite)

  // Keep the original sailboats. The live bed, hills and sea take the place
  // of the portable islands and flat water in this render alone.
  bay.position.set(0, -waterY, offsetZ)
  bay.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.visible = ['Lacquered hull', 'Mainsail', 'Ochre jib'].includes(o.material.name)
    if (!o.visible) return
    // The bay surrounds an island, but this beach only faces south. Exclude
    // the two inland skiffs from the batched primitives in this instance.
    const g: T.BufferGeometry = o.geometry,
      p = g.attributes.position
    if (!g.index) throw Error('Missing bay indices')
    const indices = Array.from(g.index.array).filter((i) => p.getZ(i) + offsetZ > 0)
    if (indices.length * 2 !== g.index.count) throw Error('Unexpected Costa bay layout')
    g.setIndex(indices)
  })
  root.add(bay)
  const materials = new Map<T.Material, number>()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const mat: T.MeshStandardMaterial = o.material
    o.castShadow = !mat.transparent
    o.receiveShadow = true
    // glTF textures can finish in any order. Sorting the opaque batches by
    // Three material IDs changes which coplanar trim wins after a reload.
    // Use the prefab traversal order and keep depth sorting for glazing.
    const firstUse = !materials.has(mat)
    if (firstUse) materials.set(mat, materials.size + 1)
    if (!mat.transparent) o.renderOrder = materials.get(mat)!
    if (!firstUse) return
    if (mat.transparent) mat.depthWrite = false
    if (/glaz|glass|guard/i.test(mat.name)) {
      mat.roughness = 0.095
      mat.envMapIntensity = 2.6
    }
    if (/alloy|steel|metal|bronze|chrome/i.test(mat.name)) mat.envMapIntensity = 1.65
    if (mat.map) mat.map.anisotropy = env.light ? 2 : 8
  })
  root.add(strand(env), headlands(env.light))
  return {
    root,
    show(id = street) {
      streetSet.visible = id === street
      villa.visible = id === 'costa-villa'
      apartment.visible = id === 'costa-ola-residence'
    },
    dispose() {
      root.removeFromParent()
      root.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose()
      })
      release(root)
    },
  }
}

// Continue the 7.2 m carriageway beyond the original 60 m tile. The verge
// and the distant canopy screen the end of the set from the rooftop.
function approaches(light: boolean, fig: T.Group) {
  const out = new T.Group()
  const template = new T.BoxGeometry()
  function strip(
    color: T.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const surface = new T.Mesh(template, new T.MeshStandardMaterial({ color }))
    surface.scale.set(w, h, d)
    surface.position.set(x, y, z)
    out.add(surface)
  }
  for (const sign of [-1, 1]) {
    const x = sign * 63
    strip('#444447', x, 0.01, 3, 66, 0.18, 7.2)
    for (const edge of [-1, 1]) strip('#bdb6ac', x, 0.07, 3 + edge * 4.8, 66, 0.36, 2.4)
    for (let i = 0; i < 10; i++) strip('#eee7dc', sign * (33 + i * 6), 0.102, 3, 3, 0.004, 0.105)
    for (let i = 0; i < (light ? 2 : 5); i++) {
      const tree = fig.clone()
      tree.scale.setScalar(1.12 + 0.26 * (i % 3))
      tree.position.set(sign * (34 + 7 * i), -0.05, -4.8 - 1.9 * Math.cos(i * 4))
      out.add(tree)
    }
  }
  return out
}
