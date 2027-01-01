import { composeGLB } from './compose-glb.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const root = new URL('../public/assets/', import.meta.url)
const catalog: {
  assets: {
    id: string
    name: string
    model: string
    prefab?: string
    triangles: number
    size: number[]
  }[]
} = JSON.parse(await readFile(new URL('catalog.json', root), 'utf8'))
const original = catalog.assets.filter((x) => !x.prefab),
  byId = new Map(original.map((x) => [x.id, x]))
const node = (asset: string, x: number, y: number, z: number, rotation = 0, scale = 1) => ({
  asset: 'voxel-' + asset,
  position: [x, y, z],
  rotation: [0, rotation, 0],
  scale: [scale, scale, scale],
})
const defs: [string, string, ReturnType<typeof node>[]][] = [
  [
    'cottage-yard',
    'Cottage homestead',
    [
      node('cottage', 0, 0, -2),
      node('fence', -5, 0, 2, 90),
      node('fence', 5, 0, 2, 90),
      node('fence', -3, 0, 6),
      node('fence', 3, 0, 6),
      node('flowers', -3, 0, 3),
      node('flowers', 3, 0, 3),
      node('lamp', 4, 0, 5),
      node('path', 0, 0, 4),
      node('oak', -6, 0, -4),
    ],
  ],
  [
    'market-square',
    'Market square',
    [
      node('meeting', 0, 0, 0),
      node('market', -8, 0, -6, 90),
      node('market', 8, 0, -6, 270),
      node('market', 0, 0, 8, 180),
      node('lamp', -4, 0, 5),
      node('lamp', 4, 0, 5),
      node('crate', -6, 0, -2),
      node('chest', 6, 0, -2),
    ],
  ],
  [
    'watchtower-gate',
    'Watchtower gate',
    [
      node('tower', -6, 0, -1),
      node('tower', 6, 0, -1),
      node('fence', -10, 0, -1),
      node('fence', 10, 0, -1),
      node('lamp', -3, 0, 4),
      node('lamp', 3, 0, 4),
      node('path', 0, 0, 2),
      node('path', 0, 0, 4),
    ],
  ],
  [
    'garden-farm',
    'Farm garden',
    [
      node('cottage', -6, 0, -4),
      node('farm', 4, 0, 0),
      node('fence', -1, 0, 4),
      node('fence', 9, 0, 4),
      node('crate', -2, 0, 4),
      node('oak', -10, 0, 3),
      node('lamp', 0, 0, 4),
    ],
  ],
  [
    'river-crossing',
    'River crossing',
    [
      ...Array.from({ length: 12 }, (_, i) => node('water', (i % 4) - 1.5, 0, Math.floor(i / 4) - 1)),
      ...Array.from({ length: 4 }, (_, i) => node('planks', 0, 0.1, i - 1.5)),
      node('fence', -0.7, 1.1, 0, 90, 1.4),
      node('fence', 0.7, 1.1, 0, 90, 1.4),
      node('lamp', -2, 0, 3),
      node('lamp', 2, 0, -3),
      node('bush', -3, 0, 2),
      node('oak', 5, 0, -4),
    ],
  ],
  [
    'village-street',
    'Village street',
    [
      node('cottage', -7, 0, 6, 90),
      node('lodge', 8, 0, 6, 270),
      node('smithy', -8, 0, -6, 90),
      node('library', 8, 0, -7, 270),
      ...Array.from({ length: 9 }, (_, i) => node('path', 0, 0, i * 2 - 8)),
      node('well', 0, 0, -15),
      node('lamp', -3, 0, 4),
      node('lamp', 3, 0, -4),
      node('oak', -12, 0, -10),
      node('pine', 12, 0, 10),
    ],
  ],
  [
    'forest-camp',
    'Forest camp',
    [
      node('cottage', 0, 0, -4),
      node('pine', -6, 0, -6),
      node('pine', 6, 0, -6),
      node('oak', -6, 0, 4),
      node('oak', 6, 0, 4),
      node('bush', -3, 0, 2),
      node('bush', 3, 0, 2),
      node('crate', -2, 0, 3),
      node('chest', 2, 0, 3),
      node('lamp', 0, 0, 5),
    ],
  ],
  [
    'village-center',
    'Village center',
    [
      node('chapel', 0, 0, -17),
      node('meeting', 0, 0, 0),
      node('cottage', -10, 0, 0, 90),
      node('lodge', 10, 0, 0, 270),
      node('market', -9, 0, 9, 90),
      node('market', 9, 0, 9, 270),
      node('pine', -14, 0, -7),
      node('oak', 14, 0, -7),
      node('lamp', -4, 0, 5),
      node('lamp', 4, 0, 5),
      node('path', 0, 0, 5),
      node('path', 0, 0, 7),
      node('crate', -3, 0, 9),
      node('flowers', 3, 0, 9),
    ],
  ],
]
const rows = []
for (const [slug, name, parts] of defs) {
  const id = 'structure-' + slug,
    objects = [],
    assets: Record<string, string> = {},
    placements = []
  let min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i],
      asset = byId.get(part.asset)
    if (!asset) throw Error(part.asset)
    const bytes = await readFile(new URL(asset.model, root))
    assets[part.asset] ??= bytes.toString('base64')
    const a = (part.rotation[1] * Math.PI) / 180,
      hw = (asset.size[0] * part.scale[0]) / 2,
      hd = (asset.size[2] * part.scale[2]) / 2,
      ext = [
        Math.abs(Math.cos(a)) * hw + Math.abs(Math.sin(a)) * hd,
        asset.size[1] * part.scale[1],
        Math.abs(Math.sin(a)) * hw + Math.abs(Math.cos(a)) * hd,
      ]
    min = [
      Math.min(min[0], part.position[0] - ext[0]),
      Math.min(min[1], part.position[1]),
      Math.min(min[2], part.position[2] - ext[2]),
    ]
    max = [
      Math.max(max[0], part.position[0] + ext[0]),
      Math.max(max[1], part.position[1] + ext[1]),
      Math.max(max[2], part.position[2] + ext[2]),
    ]
    const obj = {
      id: 'part-' + i,
      asset: part.asset,
      name: asset.name,
      position: [...part.position],
      rotation: part.rotation,
      scale: part.scale,
    }
    objects.push(obj)
    placements.push({ ...obj, bytes })
  }
  const offset = [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2]
  for (let i = 0; i < objects.length; i++)
    for (let axis = 0; axis < 3; axis++) objects[i].position[axis] += offset[axis]
  const bytes = composeGLB(placements)
  const prefab = { version: 1, name, assets, objects }
  await writeFile(new URL(id + '.glb', root), bytes)
  await writeFile(new URL(id + '.stage-prefab.json', root), JSON.stringify(prefab, null, 2) + '\n')
  rows.push({
    id,
    name,
    category: 'Structures',
    style: 'Voxel / Block world',
    license: 'CC0-1.0',
    model: id + '.glb',
    prefab: id + '.stage-prefab.json',
    preview: id + '.webp',
    bytes: bytes.length,
    triangles: parts.reduce((n, p) => n + byId.get(p.asset)!.triangles, 0),
    unit: 'block',
    metersPerUnit: 1,
    size: max.map((n, i) => +(n - min[i]).toFixed(3)),
    sha256: createHash('sha256').update(bytes).digest('hex'),
    parts: objects.length,
  })
}
await writeFile(
  new URL('catalog.json', root),
  JSON.stringify({ version: 1, assets: [...original, ...rows] }, null, 2) + '\n',
)
console.log('Generated', rows.length, 'editable structures')
