import type { Build, Recipe } from './recipe.mjs'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { captureComposition } from './voxel-composition.mjs'

// All full blocks are 1 × 1 × 1. Fractions are deliberate stairs/slabs,
// panes, shutters, furniture or fences. The architecture is authored here,
// not extracted from any game file.
const palette: Record<string, string> = {
  stone: '#929691',
  moss: '#75836a',
  oak: '#c6a36f',
  log: '#89633f',
  roof: '#a16f42',
  roofEdge: '#795035',
  glass: '#7fbec7',
  door: '#81532d',
  iron: '#6e7275',
  cloth: '#ce6454',
  hay: '#d7b44d',
  soil: '#836347',
  leaf: '#578b49',
  water: '#4a95c0',
  white: '#ded5c3',
  dark: '#504538',
  gold: '#d3a954',
  coal: '#4c5352',
}
const mat = new Map<string, T.MeshStandardMaterial>(),
  geo = new T.BoxGeometry(1, 1, 1)
const material = (key: string) => {
  if (!mat.has(key)) {
    const m = new T.MeshStandardMaterial({
      name: 'stage-pixel-' + key,
      color: palette[key],
      roughness: 0.94,
      flatShading: true,
    })
    mat.set(key, m)
  }
  return mat.get(key)!
}
function box(g: T.Group, key: string, x: number, y: number, z: number, w = 1, h = 1, d = 1) {
  const m = new T.Mesh(geo, material(key))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  g.add(m)
}
const cell = (g: T.Group, key: string, x: number, y: number, z: number) =>
  box(g, key, x + 0.5, y + 0.5, z + 0.5)
function wall(
  g: T.Group,
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  box(g, key, x + w / 2, y + h / 2, z + d / 2, w, h, d)
}
function stairs(g: T.Group, key: string, x: number, y: number, z: number, east: boolean) {
  wall(g, key, x, y, z, 1, 0.5, 1)
  wall(g, key, x + (east ? 0.5 : 0), y + 0.5, z, 0.5, 0.5, 1)
}
function doorway(g: T.Group, x: number, z: number, y = 1) {
  box(g, 'door', x + 0.5, y + 0.97, z + 0.13, 0.88, 1.94, 0.2)
  box(g, 'dark', x + 0.2, y + 1, z + 0.245, 0.075, 1.86, 0.025)
  box(g, 'gold', x + 0.77, y + 1, z + 0.26, 0.13, 0.12, 0.05)
}
function window(g: T.Group, x: number, y: number, z: number, axis = 'z') {
  if (axis === 'z') {
    box(g, 'glass', x + 0.5, y + 0.5, z + 0.5, 0.82, 0.82, 0.12)
    box(g, 'log', x + 0.5, y + 0.5, z + 0.5, 0.07, 0.84, 0.14)
    box(g, 'log', x + 0.5, y + 0.5, z + 0.5, 0.84, 0.07, 0.14)
  } else {
    box(g, 'glass', x + 0.5, y + 0.5, z + 0.5, 0.12, 0.82, 0.82)
    box(g, 'log', x + 0.5, y + 0.5, z + 0.5, 0.14, 0.84, 0.07)
    box(g, 'log', x + 0.5, y + 0.5, z + 0.5, 0.14, 0.07, 0.84)
  }
}
function torch(g: T.Group, x: number, y: number, z: number) {
  box(g, 'log', x, y, z, 0.13, 0.6, 0.13)
  box(g, 'gold', x, y + 0.32, z, 0.18, 0.22, 0.18)
}
function bed(g: T.Group, x: number, y: number, z: number) {
  wall(g, 'log', x, y, z, 1, 0.25, 2)
  wall(g, 'cloth', x, y + 0.25, z, 1, 0.28, 1.35)
  wall(g, 'white', x, y + 0.25, z + 1.35, 1, 0.28, 0.65)
}
function buildHouse(
  g: T.Group,
  { w = 5, d = 5, wallHeight = 3, chimney = false, workshop = false, twoFloor = false } = {},
) {
  const wallTop = 1 + wallHeight,
    doorX = Math.floor(w / 2)
  for (let x = 0; x < w; x++)
    for (let z = 0; z < d; z++) cell(g, (x + z) % 7 === 0 ? 'moss' : 'stone', x, 0, z)
  for (let y = 1; y < wallTop; y++)
    for (let x = 0; x < w; x++)
      for (let z = 0; z < d; z++) {
        const front = z === d - 1,
          back = z === 0,
          left = x === 0,
          right = x === w - 1
        if (!front && !back && !left && !right) continue
        const corner = (front || back) && (left || right)
        if (front && x === doorX && y <= 2) continue
        if (
          y === 2 &&
          !corner &&
          ((front && Math.abs(x - doorX) >= 2) ||
            (back && x === doorX) ||
            ((left || right) && z === Math.floor(d / 2)))
        ) {
          window(g, x, y, z, front || back ? 'z' : 'x')
          continue
        }
        if (
          twoFloor &&
          y === 5 &&
          !corner &&
          (((front || back) && x === doorX) || ((left || right) && z === Math.floor(d / 2)))
        ) {
          window(g, x, y, z, front || back ? 'z' : 'x')
          continue
        }
        cell(g, corner ? 'log' : y === 1 && (x + z) % 3 === 0 ? 'stone' : 'oak', x, y, z)
      }
  doorway(g, doorX, d - 1, 1)
  // Front steps meet the one-block foundation. Full eaves extend one block out.
  wall(g, 'stone', doorX, 0, d, 1, 0.5, 1)
  wall(g, 'stone', doorX, 0.5, d, 1, 0.5, 0.5)
  const center = (w - 1) / 2
  for (let x = -1; x <= w; x++) {
    const ridge = Math.max(0, Math.floor(center + 1 - Math.abs(x - center)))
    for (let z = -1; z <= d; z++) {
      if (Math.abs(x - center) < 0.51) wall(g, 'roof', x, wallTop + ridge, z, 1, 0.5, 1)
      else stairs(g, z === -1 || z === d ? 'roofEdge' : 'roof', x, wallTop + ridge, z, x < center)
    }
    if (x >= 0 && x < w)
      for (let y = wallTop; y < wallTop + ridge; y++) {
        cell(g, 'oak', x, y, 0)
        cell(g, 'oak', x, y, d - 1)
      }
  }
  if (chimney) {
    for (let y = 1; y <= wallTop + 3; y++) cell(g, y % 5 === 0 ? 'moss' : 'stone', w - 2, y, 1)
    wall(g, 'stone', w - 2.15, wallTop + 4, 0.85, 1.3, 0.5, 1.3)
  }
  if (twoFloor) {
    for (let x = 1; x < w - 1; x++)
      for (let z = 1; z < d - 1; z++) if (!(x === 1 && z === 1)) wall(g, 'oak', x, 3.85, z, 1, 0.2, 1)
    for (let i = 0; i < 6; i++) wall(g, 'oak', 1, 1 + i * 0.5, 1 + i * 0.4, 1, 0.25, 0.5)
  }
  if (workshop) {
    wall(g, 'stone', 1, 1, 1, 1, 1, 1)
    wall(g, 'iron', 1, 2, 1, 1, 0.25, 1)
    wall(g, 'dark', w - 2, 1, 1, 1, 1, 1)
    wall(g, 'iron', w - 2, 2, 1, 1, 0.25, 1)
  } else {
    bed(g, 1, 1, 1)
    wall(g, 'log', w - 2, 1, 1, 1, 0.8, 1)
  }
  torch(g, doorX - 0.15, 3, d - 0.35)
  torch(g, doorX + 1.15, 3, d - 0.35)
}
function tower(g: T.Group) {
  const w = 5,
    d = 5
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) cell(g, 'stone', x, 0, z)
  for (let y = 1; y < 9; y++)
    for (let x = 0; x < w; x++)
      for (let z = 0; z < d; z++) {
        if (x !== 0 && x !== w - 1 && z !== 0 && z !== d - 1) continue
        if (z === d - 1 && x === 2 && y < 3) continue
        if (
          (y === 3 || y === 6) &&
          ((x === 2 && (z === 0 || z === d - 1)) || (z === 2 && (x === 0 || x === w - 1)))
        ) {
          window(g, x, y, z, x === 2 ? 'z' : 'x')
          continue
        }
        cell(g, (x + y + z) % 9 === 0 ? 'moss' : 'stone', x, y, z)
      }
  doorway(g, 2, 4)
  for (let x = -1; x <= w; x++)
    for (let z = -1; z <= d; z++)
      if (x === -1 || x === w || z === -1 || z === d) {
        cell(g, 'stone', x, 9, z)
        if ((x + z) % 2 === 0) cell(g, 'stone', x, 10, z)
      }
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) cell(g, 'oak', x, 9, z)
}
function farm(g: T.Group) {
  for (let x = 0; x < 9; x++)
    for (let z = 0; z < 7; z++) {
      if (x === 0 || x === 8 || z === 0 || z === 6) cell(g, 'log', x, 0, z)
      else if (x === 4) {
        wall(g, 'water', x, 0, z, 1, 0.83, 1)
      } else {
        wall(g, 'soil', x, 0, z, 1, 0.9, 1)
        for (const dx of [0.27, 0.72]) {
          box(g, 'leaf', x + dx, 1.12, z + 0.28, 0.075, 0.48, 0.075)
          box(g, 'hay', x + dx, 1.47, z + 0.28, 0.13, 0.28, 0.13)
          box(g, 'leaf', x + dx, 1.12, z + 0.72, 0.075, 0.48, 0.075)
          box(g, 'hay', x + dx, 1.47, z + 0.72, 0.13, 0.28, 0.13)
        }
      }
    }
}
function meeting(g: T.Group) {
  for (let x = 0; x < 7; x++)
    for (let z = 0; z < 7; z++) {
      if (x === 0 || x === 6 || z === 0 || z === 6 || x === 3 || z === 3)
        wall(g, 'stone', x, 0, z, 1, 0.25, 1)
    }
  for (const [x, z] of [
    [1, 1],
    [5, 1],
    [1, 5],
    [5, 5],
  ]) {
    wall(g, 'stone', x, 0, z, 1, 0.75, 1)
    box(g, 'log', x + 0.5, 1.75, z + 0.5, 0.25, 2.5, 0.25)
    box(g, 'gold', x + 0.5, 3, z + 0.5, 0.5, 0.5, 0.5)
  }
  for (const x of [2, 4]) wall(g, 'log', x, 0, 3, 1, 3, 1)
  wall(g, 'oak', 2, 3, 3, 3, 0.5, 1)
  box(g, 'gold', 3.5, 2.45, 3.5, 0.75, 0.85, 0.75)
}
function market(g: T.Group) {
  for (const x of [0, 4]) for (const z of [0, 3]) box(g, 'log', x + 0.5, 1.75, z + 0.5, 0.35, 3.5, 0.35)
  wall(g, 'oak', 0, 0, 0, 5, 0.25, 4)
  wall(g, 'oak', 0, 1, 2, 5, 0.6, 1)
  for (let x = 0; x < 5; x++) wall(g, x % 2 === 0 ? 'cloth' : 'white', x, 3.25, -0.25, 1, 0.25, 4.5)
  for (let x = 0; x < 5; x++) box(g, x % 2 ? 'gold' : 'leaf', x + 0.5, 1.8, 2.5, 0.43, 0.4, 0.43)
}
function well(g: T.Group) {
  for (let x = 0; x < 5; x++)
    for (let z = 0; z < 5; z++) {
      if (x === 0 || x === 4 || z === 0 || z === 4) cell(g, 'stone', x, 0, z)
      else wall(g, 'water', x, 0, z, 1, 0.55, 1)
    }
  for (const x of [0, 4]) for (const z of [0, 4]) box(g, 'log', x + 0.5, 2, z + 0.5, 0.35, 2, 0.35)
  wall(g, 'roof', -0.5, 3, -0.5, 6, 0.5, 6)
  wall(g, 'roof', 0.5, 3.5, 0.5, 4, 0.5, 4)
  wall(g, 'roof', 1.5, 4, 1.5, 2, 0.5, 2)
}
function tree(g: T.Group, pine = false) {
  const h = pine ? 5 : 4
  for (let y = 0; y < h; y++) cell(g, 'log', 0, y, 0)
  for (let y = h - 2; y <= h + 1; y++) {
    const r = pine ? Math.max(0, h - y) : y === h + 1 ? 1 : 2
    for (let x = -r; x <= r; x++)
      for (let z = -r; z <= r; z++)
        if (!(x === 0 && z === 0 && y < h) && Math.abs(x) + Math.abs(z) <= r * 1.6)
          cell(g, 'leaf', x, y, z)
  }
}
// Original tutorial-ready layouts. Geometry only: no claim of live game mechanics.
function animalPen(g: T.Group) {
  for (let x = 0; x < 9; x++) for (let z = 0; z < 7; z++) wall(g, 'soil', x, 0, z, 1, 0.25, 1)
  for (let x = 0; x < 9; x++)
    for (const z of [0, 6]) {
      if (z === 6 && x === 4) continue
      wall(g, 'log', x + 0.35, 0.25, z + 0.35, 0.3, 1.3, 0.3)
      for (const y of [0.55, 1.1]) wall(g, 'oak', x, 0.25 + y, z + 0.4, 1, 0.15, 0.2)
    }
  for (let z = 1; z < 6; z++)
    for (const x of [0, 8]) {
      wall(g, 'log', x + 0.35, 0.25, z + 0.35, 0.3, 1.3, 0.3)
      for (const y of [0.55, 1.1]) wall(g, 'oak', x + 0.4, 0.25 + y, z, 0.2, 0.15, 1)
    }
  wall(g, 'hay', 1, 0.25, 1, 2, 1, 1)
  wall(g, 'water', 6, 0.25, 1, 2, 0.25, 1)
  wall(g, 'oak', 6, 0.5, 1, 2, 0.1, 0.15)
}
function caneFarm(g: T.Group) {
  for (let x = 0; x < 11; x++)
    for (let z = 0; z < 7; z++) {
      if (z === 3) {
        wall(g, 'water', x, 0, z, 1, 0.85, 1)
        continue
      }
      cell(g, 'soil', x, 0, z)
      if (z === 2 || z === 4) {
        for (let y = 0; y < 3; y++) wall(g, 'leaf', x + 0.25, 1 + y, z + 0.25, 0.5, 1, 0.5)
      }
    }
  for (let x = 0; x < 11; x++) wall(g, 'stone', x, 0, 7, 1, 0.4, 1)
}
function greenhouse(g: T.Group) {
  for (let x = 0; x < 9; x++)
    for (let z = 0; z < 7; z++) {
      cell(g, 'stone', x, 0, z)
      if (x > 0 && x < 8 && z > 0 && z < 6 && x !== 4) {
        wall(g, 'soil', x, 1, z, 1, 0.3, 1)
        wall(g, 'leaf', x + 0.25, 1.3, z + 0.25, 0.5, 0.45, 0.5)
      }
    }
  for (let x = 0; x < 9; x++)
    for (let z = 0; z < 7; z++) {
      if (x !== 0 && x !== 8 && z !== 0 && z !== 6) continue
      if (x === 4 && z === 6) continue
      for (let y = 1; y < 4; y++) {
        if ((x % 4 === 0 && z % 3 === 0) || y === 3) cell(g, 'log', x, y, z)
        else wall(g, 'glass', x + 0.1, y, z + 0.1, 0.8, 1, 0.8)
      }
    }
  doorway(g, 4, 6)
  for (let x = 0; x < 9; x++)
    for (let z = 0; z < 7; z++) {
      const y = 4 + Math.min(x, 8 - x) * 0.5
      wall(g, x % 4 === 0 ? 'log' : 'glass', x, y, z, 1, 0.4, 1)
    }
}
function merge(g: T.Group) {
  const byMaterial = new Map<T.Material, T.BufferGeometry[]>()
  g.updateMatrixWorld(true)
  for (const o of g.children) {
    if (!(o instanceof T.Mesh)) throw Error('Expected mesh')
    const geometry = o.geometry.clone()
    geometry.applyMatrix4(o.matrix)
    const arr = byMaterial.get(o.material) ?? []
    arr.push(geometry)
    byMaterial.set(o.material, arr)
  }
  g.clear()
  for (const [m, geos] of byMaterial) {
    const merged = mergeGeometries(geos)
    geos.forEach((x) => x.dispose())
    g.add(new T.Mesh(merged, m))
  }
}
export function architecturePack(
  onComposition: (plan: import('../sdk/voxel-composition.mjs').Composition) => void = () => {},
) {
  const p = (id: string, name: string, category: string, fn: Build): Recipe => [
    'voxel-' + id,
    name,
    category,
    (g) => {
      fn(g)
      onComposition(captureComposition(g, 'voxel-' + id, name))
      merge(g)
    },
    'Voxel / Block world',
  ]
  return [
    p('cottage', 'Plains cottage', 'Buildings', (g) => buildHouse(g)),
    p('lodge', 'Plains lodge', 'Buildings', (g) =>
      buildHouse(g, { w: 7, d: 6, wallHeight: 5, twoFloor: true, chimney: true }),
    ),
    p('tower', 'Stone watchtower', 'Buildings', tower),
    p('market', 'Market stall', 'Buildings', market),
    p('well', 'Village well', 'Village', well),
    p('oak', 'Block oak', 'Nature', (g) => tree(g)),
    p('pine', 'Block spruce', 'Nature', (g) => tree(g, true)),
    p('smithy', 'Blacksmith workshop', 'Buildings', (g) =>
      buildHouse(g, { w: 7, d: 5, chimney: true, workshop: true }),
    ),
    p('farm', 'Irrigated wheat farm', 'Terrain', farm),
    p('meeting', 'Bell meeting point', 'Village', meeting),
    p('library', 'Village library', 'Buildings', (g) => {
      buildHouse(g, { w: 7, d: 7 })
      for (let y = 1; y < 4; y++)
        for (let z = 2; z < 5; z++) {
          wall(g, 'log', 1, y, z, 1, 0.15, 1)
          for (let i = 0; i < 4; i++)
            box(
              g,
              ['cloth', 'leaf', 'gold', 'glass'][i],
              1.5,
              y + 0.48,
              z + 0.14 + i * 0.22,
              0.68,
              0.65,
              0.16,
            )
        }
    }),
    p('animal-pen', 'Animal enclosure', 'Farms', animalPen),
    p('cane-farm', 'Irrigated cane rows', 'Farms', caneFarm),
    p('greenhouse', 'Glass greenhouse', 'Farms', greenhouse),
    p('chapel', 'Stone chapel', 'Buildings', (g) => {
      buildHouse(g, { w: 5, d: 7, wallHeight: 4 })
      for (let x = 1; x < 4; x++)
        for (let z = 1; z < 4; z++)
          if (x === 1 || x === 3 || z === 1 || z === 3)
            for (let y = 6; y < 10; y++) cell(g, 'stone', x, y, z)
      wall(g, 'stone', 0.5, 10, 0.5, 4, 0.5, 4)
      wall(g, 'roof', 1, 10.5, 1, 3, 0.5, 3)
      wall(g, 'roof', 1.5, 11, 1.5, 2, 0.5, 2)
      wall(g, 'roof', 2, 11.5, 2, 1, 0.5, 1)
    }),
  ]
}
