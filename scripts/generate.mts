import type { Build, Recipe } from './recipe.mjs'
import { architecturePack } from './voxel-architecture.mjs'
import { embedPixelTextures } from './pixel-glb.mjs'
import { voxelPack } from './voxel.mjs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
if (!globalThis.FileReader)
  Object.assign(globalThis, {
    FileReader: class {
      result?: string | ArrayBuffer
      onloadend?: () => void
      async readAsArrayBuffer(blob: Blob) {
        this.result = await blob.arrayBuffer()
        this.onloadend?.()
      }
      async readAsDataURL(blob: Blob) {
        this.result =
          'data:' + blob.type + ';base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64')
        this.onloadend?.()
      }
    },
  })
const root = new URL('../public/assets/', import.meta.url)
await mkdir(root, { recursive: true })
const palette: Record<string, string> = {
  wood: '#896045',
  dark: '#503a30',
  plank: '#ba9166',
  stone: '#a1a8a2',
  leaf: '#58795c',
  leaf2: '#829765',
  roof: '#a75d49',
  cream: '#e3cfaa',
  metal: '#56696b',
  water: '#70a3ae',
  gold: '#e6ba65',
  earth: '#98856b',
}
const cache = new Map<string, T.MeshStandardMaterial>()
function mat(c: string) {
  if (!cache.has(c))
    cache.set(
      c,
      new T.MeshStandardMaterial({ color: palette[c] ?? c, roughness: 0.88, flatShading: true }),
    )
  return cache.get(c)!
}
function mesh(
  g: T.Group,
  geo: T.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const m = new T.Mesh(geo, mat(color))
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  g.add(m)
  return m
}
const box = (
  g: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rz = 0,
) => mesh(g, new T.BoxGeometry(w, h, d), c, x, y, z, 0, 0, rz)
const cyl = (
  g: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  rt: number,
  rb: number,
  h: number,
  n = 8,
) => mesh(g, new T.CylinderGeometry(rt, rb, h, n), c, x, y, z)
const rock = (
  g: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
) => {
  const m = mesh(g, new T.IcosahedronGeometry(1, 0), c, x, y, z, 0.2, 0.4, 0)
  m.scale.set(sx, sy, sz)
  return m
}
const tree = (g: T.Group, pine = false) => {
  cyl(g, 'wood', 0, 0.8, 0, 0.13, 0.21, 1.6, 6)
  if (pine) {
    for (let i = 0; i < 3; i++)
      cyl(g, i === 1 ? 'leaf2' : 'leaf', 0, 1.25 + i * 0.58, 0, 0, 0.85 - i * 0.16, 1.15, 7)
  } else {
    rock(g, 'leaf', 0, 2, 0, 0.83, 1, 0.8)
    rock(g, 'leaf2', -0.48, 1.8, 0.1, 0.48, 0.55, 0.45)
    rock(g, 'leaf', 0.45, 1.85, 0.13, 0.55, 0.7, 0.52)
  }
}
const house = (g: T.Group, color = 'roof', tall = false) => {
  const h = tall ? 2.4 : 1.7
  box(g, 'stone', 0, 0.15, 0, 2.4, 0.3, 1.9)
  box(g, 'cream', 0, h / 2 + 0.3, 0, 2.15, h, 1.65)
  for (const x of [-1.02, 1.02])
    for (const z of [-0.83, 0.83]) box(g, 'wood', x, h / 2 + 0.3, z, 0.15, h, 0.15)
  box(g, 'dark', 0, 0.7, 0.84, 0.46, 0.91, 0.08)
  for (const x of [-0.65, 0.65]) {
    box(g, 'wood', x, 1.33, 0.85, 0.43, 0.45, 0.07)
    box(g, 'water', x, 1.33, 0.895, 0.32, 0.34, 0.03)
  }
  const shape = new T.Shape()
  shape.moveTo(-1.36, 0)
  shape.lineTo(1.36, 0)
  shape.lineTo(0, 1)
  shape.closePath()
  const roofGeo = new T.ExtrudeGeometry(shape, { depth: 1.95, bevelEnabled: false })
  roofGeo.translate(0, 0, -0.975)
  mesh(g, roofGeo, color, 0, h + 0.3, 0)
  box(g, 'stone', 0.65, h + 0.8, -0.3, 0.32, 0.8, 0.32)
}
const barrel = (g: T.Group) => {
  cyl(g, 'wood', 0, 0.5, 0, 0.35, 0.31, 1, 10)
  for (const y of [0.17, 0.83]) cyl(g, 'metal', 0, y, 0, 0.36, 0.36, 0.09, 10)
  cyl(g, 'plank', 0, 1.01, 0, 0.31, 0.31, 0.04, 10)
}
const crate = (g: T.Group) => {
  box(g, 'wood', 0, 0.45, 0, 0.9, 0.9, 0.9)
  for (const x of [-0.4, 0.4]) for (const z of [-0.45, 0.45]) box(g, 'plank', x, 0.45, z, 0.1, 0.9, 0.05)
  box(g, 'plank', 0, 0.45, 0.47, 1.12, 0.1, 0.04, 0.7)
}
const fence = (g: T.Group) => {
  for (const x of [-0.9, 0.9]) box(g, 'wood', x, 0.55, 0, 0.16, 1.1, 0.16)
  for (const y of [0.35, 0.75]) box(g, 'plank', 0, y, 0, 1.8, 0.13, 0.1)
}
const lamp = (g: T.Group) => {
  cyl(g, 'stone', 0, 0.11, 0, 0.24, 0.28, 0.22, 8)
  cyl(g, 'metal', 0, 1.1, 0, 0.055, 0.09, 2.1, 8)
  box(g, 'gold', 0, 2.2, 0, 0.32, 0.4, 0.32)
  box(g, 'metal', 0, 2.46, 0, 0.42, 0.11, 0.42)
  box(g, 'metal', 0, 1.95, 0, 0.42, 0.11, 0.42)
  for (const x of [-0.18, 0.18])
    for (const z of [-0.18, 0.18]) box(g, 'metal', x, 2.2, z, 0.04, 0.46, 0.04)
}
const definitions: Recipe[] = [
  ['oak', 'Oak tree', 'Nature', (g) => tree(g)],
  ['pine', 'Pine tree', 'Nature', (g) => tree(g, true)],
  [
    'birch',
    'Birch tree',
    'Nature',
    (g) => {
      tree(g)
      if (g.children[0] instanceof T.Mesh) g.children[0].material = mat('cream')
      for (const y of [0.35, 0.7, 1.15]) cyl(g, 'dark', 0, y, 0, 0.16, 0.18, 0.08, 6)
    },
  ],
  ['boulder', 'Field boulder', 'Nature', (g) => rock(g, 'stone', 0, 0.35, 0, 0.8, 0.65, 0.68)],
  [
    'stones',
    'Stone cluster',
    'Nature',
    (g) => {
      for (const [x, z, s] of [
        [-0.45, -0.25, 0.35],
        [0.2, 0.1, 0.5],
        [0.65, -0.3, 0.22],
      ])
        rock(g, 'stone', x, s * 0.4, z, s, s * 0.7, s)
    },
  ],
  [
    'bush',
    'Shrub',
    'Nature',
    (g) => {
      rock(g, 'leaf', 0, 0.43, 0, 0.65, 0.5, 0.55)
      rock(g, 'leaf2', -0.4, 0.27, 0.05, 0.37, 0.34, 0.32)
    },
  ],
  [
    'flowers',
    'Wildflowers',
    'Nature',
    (g) => {
      for (let i = 0; i < 7; i++) {
        const x = Math.sin(i * 2.4) * 0.38,
          z = Math.cos(i * 2.4) * 0.38,
          h = 0.28 + (i % 3) * 0.07
        cyl(g, 'leaf', x, h / 2, z, 0.015, 0.015, h, 5)
        rock(g, i % 2 ? 'gold' : 'cream', x, h, z, 0.07, 0.06, 0.07)
      }
    },
  ],
  [
    'mushroom',
    'Mushroom cluster',
    'Nature',
    (g) => {
      for (const [x, z, h] of [
        [-0.3, 0, 0.42],
        [0.2, 0.12, 0.56],
        [0.4, -0.2, 0.28],
      ]) {
        cyl(g, 'cream', x, h / 2, z, 0.045, 0.065, h, 6)
        cyl(g, 'roof', x, h, z, 0.05, h * 0.4, h * 0.26, 8)
      }
    },
  ],
  ['cottage', 'Village cottage', 'Buildings', (g) => house(g)],
  ['townhouse', 'Tall townhouse', 'Buildings', (g) => house(g, 'metal', true)],
  [
    'workshop',
    'Workshop',
    'Buildings',
    (g) => {
      house(g, 'wood')
      box(g, 'plank', 0, 0.34, 1.45, 1.7, 0.1, 0.75)
      for (const x of [-0.65, 0.65]) box(g, 'wood', x, 0.95, 1.61, 0.12, 1.8, 0.12)
      box(g, 'roof', 0, 1.85, 1.25, 1.8, 0.13, 0.8)
    },
  ],
  [
    'well',
    'Stone well',
    'Village',
    (g) => {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5
        box(g, 'stone', Math.cos(a) * 0.53, 0.32, Math.sin(a) * 0.53, 0.31, 0.64, 0.31)
      }
      for (const x of [-0.57, 0.57]) box(g, 'wood', x, 0.95, 0, 0.13, 1.9, 0.13)
      box(g, 'roof', 0, 1.9, 0, 1.55, 0.18, 0.65)
      cyl(g, 'water', 0, 0.08, 0, 0.38, 0.38, 0.08)
    },
  ],
  ['fence', 'Fence section', 'Village', fence],
  [
    'gate',
    'Garden gate',
    'Village',
    (g) => {
      fence(g)
      box(g, 'wood', 0, 0.53, 0, 0.13, 1.04, 0.14)
      box(g, 'gold', 0.17, 0.58, 0.08, 0.1, 0.06, 0.06)
    },
  ],
  [
    'bench',
    'Wooden bench',
    'Village',
    (g) => {
      for (const x of [-0.65, 0.65]) {
        box(g, 'dark', x, 0.23, 0, 0.12, 0.46, 0.5)
        box(g, 'dark', x, 0.65, -0.22, 0.1, 0.75, 0.1)
      }
      for (const z of [-0.17, 0.04, 0.23]) box(g, 'plank', 0, 0.5, z, 1.6, 0.1, 0.16)
      box(g, 'plank', 0, 0.83, -0.27, 1.6, 0.2, 0.1)
    },
  ],
  ['lantern', 'Street lantern', 'Village', lamp],
  [
    'signpost',
    'Trail signpost',
    'Village',
    (g) => {
      box(g, 'dark', 0, 0.9, 0, 0.12, 1.8, 0.12)
      box(g, 'plank', 0.2, 1.45, 0, 0.95, 0.2, 0.08)
      box(g, 'plank', -0.2, 1.1, 0, 0.95, 0.2, 0.08)
      box(g, 'gold', 0.2, 1.45, 0.05, 0.5, 0.025, 0.01)
    },
  ],
  ['barrel', 'Storage barrel', 'Props', barrel],
  ['crate', 'Shipping crate', 'Props', crate],
  [
    'stacked-crates',
    'Stacked crates',
    'Props',
    (g) => {
      const a = new T.Group(),
        b = new T.Group()
      crate(a)
      crate(b)
      b.position.set(0.08, 0.93, -0.05)
      b.rotation.y = 0.18
      g.add(a, b)
    },
  ],
  [
    'cart',
    'Hand cart',
    'Props',
    (g) => {
      box(g, 'wood', 0, 0.55, 0, 1.3, 0.5, 1.65)
      box(g, 'plank', 0, 0.83, 0, 1.4, 0.12, 1.7)
      for (const x of [-0.8, 0.8]) {
        const w = cyl(g, 'dark', x, 0.36, 0, 0.36, 0.36, 0.14, 12)
        w.rotation.z = Math.PI / 2
        const hub = cyl(g, 'gold', x, 0.36, 0, 0.09, 0.09, 0.17, 8)
        hub.rotation.z = Math.PI / 2
      }
      box(g, 'wood', 0, 0.57, 1.2, 0.13, 0.12, 1.1)
    },
  ],
  [
    'hay-bale',
    'Hay bale',
    'Props',
    (g) => {
      box(g, 'gold', 0, 0.45, 0, 1.15, 0.9, 0.78)
      for (const x of [-0.36, 0.36]) {
        box(g, 'wood', x, 0.91, 0, 0.07, 0.025, 0.8)
        for (const z of [-0.4, 0.4]) box(g, 'wood', x, 0.45, z, 0.07, 0.9, 0.025)
      }
    },
  ],
  [
    'bridge',
    'Timber footbridge',
    'Terrain',
    (g) => {
      for (let i = 0; i < 9; i++)
        box(g, 'plank', 0, 0.28 + Math.sin((i * Math.PI) / 8) * 0.25, (i - 4) * 0.28, 1.4, 0.12, 0.26)
      for (const x of [-0.65, 0.65]) {
        for (const z of [-1.1, 1.1]) box(g, 'wood', x, 0.48, z, 0.12, 0.96, 0.12)
        box(g, 'wood', x, 0.9, 0, 0.09, 0.09, 2.3)
      }
    },
  ],
  [
    'path-tile',
    'Cobblestone path',
    'Terrain',
    (g) => {
      box(g, 'earth', 0, 0.06, 0, 2, 0.12, 2)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
          box(
            g,
            (i + j) % 2 ? 'stone' : '#bcc0b5',
            (i - 1.5) * 0.49,
            0.135,
            (j - 1.5) * 0.49,
            0.45,
            0.05,
            0.45,
          )
    },
  ],
  [
    'grass-tile',
    'Grass tile',
    'Terrain',
    (g) => {
      box(g, 'earth', 0, 0.12, 0, 2, 0.24, 2)
      box(g, 'leaf2', 0, 0.245, 0, 2, 0.06, 2)
    },
  ],
  [
    'water-tile',
    'Water tile',
    'Terrain',
    (g) => {
      box(g, 'water', 0, 0.06, 0, 2, 0.12, 2)
      for (let i = 0; i < 3; i++)
        box(g, '#acd2ce', -0.4 + i * 0.35, 0.13, -0.35 + i * 0.35, 0.55, 0.015, 0.025)
    },
  ],
]
const exporter = new GLTFExporter(),
  rows = []
const compositions = new Map<string, import('../sdk/voxel-composition.mjs').Composition>(),
  architecture = architecturePack((c) => compositions.set(c.id, c)),
  replaced = new Set(architecture.map((a) => a[0]))
for (const [id, name, category, build, style = 'Village / Low poly'] of [
  ...definitions,
  ...voxelPack().filter((a) => !replaced.has(a[0])),
  ...architecture,
]) {
  const g = new T.Group()
  g.name = name
  build(g)
  const bounds = new T.Box3().setFromObject(g),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3())
  g.position.set(-center.x, -bounds.min.y, -center.z)
  g.updateMatrixWorld(true)
  let triangles = 0
  g.traverse((o) => {
    if (o instanceof T.Mesh)
      triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
  })
  const data = await exporter.parseAsync(g, { binary: true, onlyVisible: true })
  if (!(data instanceof ArrayBuffer)) throw Error('Expected binary export')
  let buffer: Buffer = Buffer.from(data)
  if (replaced.has(id)) buffer = embedPixelTextures(buffer)
  await writeFile(new URL(id + '.glb', root), buffer)
  const composition = compositions.get(id)
  let voxelFields = {}
  if (composition) {
    const file = id + '.stage-voxels.json'
    const data = JSON.stringify({ ...composition, glb: buffer.toString('base64') }) + '\n'
    await writeFile(new URL(file, root), data)
    voxelFields = {
      composition: file,
      blocks: composition.pieces.length,
      compositionSha256: createHash('sha256').update(data).digest('hex'),
    }
  }
  rows.push({
    id,
    name,
    category,
    style,
    ...voxelFields,
    ...(style === 'Voxel / Block world' ? { unit: 'block', metersPerUnit: 1 } : {}),
    license: 'CC0-1.0',
    model: id + '.glb',
    preview: id + '.webp',
    bytes: buffer.length,
    triangles,
    size: size.toArray().map((n) => +n.toFixed(3)),
    sha256: createHash('sha256').update(buffer).digest('hex'),
    ...((category === 'Buildings' || category === 'Architecture')
      ? { modular: `compositions/${id}.stage-composition.json` }
      : {}),
  })
}
await writeFile(
  new URL('catalog.json', root),
  JSON.stringify({ version: 1, assets: rows }, null, 2) + '\n',
)
console.log(
  'Generated',
  rows.length,
  'assets;',
  rows.reduce((n, r) => n + r.bytes, 0),
  'bytes',
)
