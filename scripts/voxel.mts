import type { Build, Recipe } from './recipe.mjs'
import * as T from 'three'
export function voxelPack() {
  const defs: Recipe[] = []
  const colors: Record<string, string[]> = {
    grass: ['#609742', '#73a849', '#4c873e'],
    dirt: ['#87603e', '#9b6f45', '#765336'],
    stone: ['#8d9999', '#a7adac', '#788486'],
    wood: ['#80532f', '#a57041', '#694728'],
    leaf: ['#45854b', '#599e55', '#377644'],
    sand: ['#d9bf83', '#e8ce92', '#c8ad72'],
    planks: ['#c49a5e', '#b5894e', '#d2aa70'],
    roof: ['#8e493d', '#a55a49', '#783d38'],
    water: ['#3879a1', '#448fb3', '#30688e'],
    glass: ['#9fd8db', '#bde8e6', '#7db7c5'],
    gold: ['#f9c35b', '#ffd57a', '#e2a347'],
  }
  const mats = new Map<string, T.MeshStandardMaterial>(),
    boxGeo = new T.BoxGeometry(1, 1, 1)
  const rand = (x: number, y: number, z: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
    return n - Math.floor(n)
  }
  const mat = (color: string) => {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.87, flatShading: true }))
    return mats.get(color)!
  }
  function box(g: T.Group, c: string, x: number, y: number, z: number, w = 1, h = 1, d = 1) {
    const p = colors[c] ?? [c]
    const m = new T.Mesh(boxGeo, mat(p[Math.floor(rand(x + 1, y + 3, z + 9) * p.length)]))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    g.add(m)
  }
  const tile = (g: T.Group, c: string, x = 0, y = 0.0625, z = 0) => box(g, c, x, y, z, 1, 0.125, 1)
  function texture(
    g: T.Group,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    face = 'front',
  ) {
    const palette = colors[c]
    if (!palette) return
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 6; i++)
        if (rand(i, j, z + 2) > 0.53) {
          const tint = palette[(i + j) % palette.length]
          const u = ((i - 2.5) * w) / 6,
            v = ((j - 2) * h) / 5
          if (face === 'front') box(g, tint, x + u, y + v, z + d / 2 + 0.001, w / 6, h / 5, 0.004)
          else if (face === 'top')
            box(g, tint, x + u, y + h / 2 + 0.001, z + ((j - 2) * d) / 5, w / 6, 0.004, d / 5)
        }
  }
  function block(g: T.Group, c: string, x: number, y: number, z: number) {
    box(g, c, x, y, z)
    texture(g, c, x, y, z, 1, 1, 1)
    texture(g, c, x, y, z, 1, 1, 1, 'top')
  }
  function log(g: T.Group, x: number, y: number, z: number) {
    box(g, 'wood', x, y, z, 0.56, 1, 0.56)
    for (const u of [-0.19, 0.02, 0.18]) box(g, '#694728', x + u, y, z + 0.282, 0.065, 0.92, 0.006)
  }
  function tree(g: T.Group, pine = false) {
    for (let y = 0; y < 3; y++) log(g, 0, y + 0.5, 0)
    if (pine) {
      for (let level = 0; level < 4; level++) {
        const radius = level < 2 ? 2 - level : 0
        for (let i = -radius; i <= radius; i++)
          for (let j = -radius; j <= radius; j++)
            if (Math.abs(i) + Math.abs(j) <= radius + 1)
              box(g, 'leaf', i * 0.55, 2.2 + level * 0.58, j * 0.55, 0.56, 0.58, 0.56)
      }
    } else {
      for (let x = -1; x <= 1; x++)
        for (let z = -1; z <= 1; z++)
          for (let y = 0; y < 2; y++)
            if (!(y === 1 && Math.abs(x) + Math.abs(z) === 2))
              box(g, 'leaf', x * 0.76, 2.8 + y * 0.73, z * 0.76, 0.77, 0.74, 0.77)
      box(g, 'leaf', 0, 4.25, 0, 0.75, 0.74, 0.75)
    }
  }
  function house(g: T.Group, w = 4, h = 3, d = 3) {
    for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) box(g, 'stone', x, 0.17, z, 1, 0.34, 1)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++)
        for (const z of [0, d - 1]) {
          if (z === d - 1 && x === 1 && y < 2) continue
          if (y === 1 && x === w - 1 && z === d - 1) {
            box(g, 'glass', x, y + 0.84, z, 0.85, 0.8, 0.18)
            continue
          }
          box(g, 'planks', x, y + 0.84, z, 1, 1, 0.32)
        }
      for (let z = 1; z < d - 1; z++)
        for (const x of [0, w - 1]) box(g, 'planks', x, y + 0.84, z, 0.32, 1, 1)
    }
    for (const x of [0, w - 1])
      for (const z of [0, d - 1]) box(g, 'wood', x, h / 2 + 0.34, z, 0.35, h, 0.35)
    box(g, 'wood', 1, 1.3, d - 1 + 0.2, 0.75, 1.94, 0.13)
    box(g, 'gold', 1.25, 1.3, d - 1 + 0.29, 0.08, 0.08, 0.04)
    for (let x = 0; x < w; x++) {
      const height = h + 0.42 + Math.min(x, w - 1 - x) * 0.65
      box(g, 'roof', x, height, (d - 1) / 2, 1.04, 0.5, d + 0.62)
      if (x > 0 && x < w - 1) {
        box(g, 'planks', x, h + 0.24, (d - 1) / 2, 0.99, 0.43, d - 0.45)
      }
    }
    box(g, 'stone', w - 1, h + 0.9, 0.2, 0.48, 1, 0.48)
  }
  const add = (id: string, name: string, category: string, fn: Build) =>
    defs.push(['voxel-' + id, name, category, fn, 'Voxel / Block world'])
  add('grass', 'Grass block', 'Blocks', (g) => {
    box(g, 'dirt', 0, 0.45, 0, 1, 0.9, 1)
    box(g, 'grass', 0, 0.95, 0, 1, 0.1, 1)
    texture(g, 'dirt', 0, 0.45, 0, 1, 0.9, 1)
    texture(g, 'grass', 0, 0.95, 0, 1, 0.1, 1, 'top')
  })
  add('dirt', 'Dirt block', 'Blocks', (g) => block(g, 'dirt', 0, 0.5, 0))
  add('stone', 'Stone block', 'Blocks', (g) => block(g, 'stone', 0, 0.5, 0))
  add('sand', 'Sand block', 'Blocks', (g) => block(g, 'sand', 0, 0.5, 0))
  add('planks', 'Plank block', 'Blocks', (g) => {
    block(g, 'planks', 0, 0.5, 0)
    for (let y = 0; y < 5; y++) box(g, 'wood', 0, 0.1 + y * 0.2, 0.503, 1, 0.018, 0.004)
  })
  add('log', 'Timber block', 'Blocks', (g) => {
    block(g, 'wood', 0, 0.5, 0)
    for (let i = 0; i < 3; i++) box(g, '#694728', -0.3 + i * 0.3, 0.5, 0.504, 0.06, 1, 0.004)
    for (let i = 0; i < 3; i++) {
      const size = 0.82 - i * 0.24
      box(g, i % 2 ? 'wood' : 'planks', 0, 1.006 + i * 0.001, 0, size, 0.004, size)
    }
  })
  add('cobble', 'Cobblestone block', 'Blocks', (g) => {
    box(g, '#596563', 0, 0.5, 0)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        box(g, 'stone', (i - 1.5) * 0.25, (j + 0.5) * 0.25, 0.503, 0.225, 0.225, 0.012)
        box(g, 'stone', (i - 1.5) * 0.25, 1.003, (j - 1.5) * 0.25, 0.225, 0.012, 0.225)
      }
  })
  add('water', 'Pond water', 'Blocks', (g) => {
    tile(g, 'water')
    for (let i = 0; i < 5; i++)
      box(g, '#75b7ce', -0.35 + i * 0.16, 0.13, Math.sin(i) * 0.27, 0.18, 0.01, 0.045)
  })
  add('oak', 'Block oak', 'Nature', (g) => tree(g))
  add('pine', 'Block spruce', 'Nature', (g) => tree(g, true))
  add('bush', 'Block hedge', 'Nature', (g) => {
    for (let i = -1; i <= 1; i++) box(g, 'leaf', i * 0.5, 0.3, 0, 0.51, 0.6, 0.6)
    box(g, 'leaf', 0, 0.8, 0, 0.6, 0.4, 0.55)
  })
  add('flowers', 'Pixel flowers', 'Nature', (g) => {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.25
      box(g, 'leaf', x, 0.25, 0, 0.06, 0.5, 0.06)
      box(g, i % 2 ? '#f5d359' : '#df7761', x, 0.51, 0, 0.2, 0.18, 0.18)
    }
  })
  add('cottage', 'Block cottage', 'Buildings', (g) => house(g))
  add('lodge', 'Block lodge', 'Buildings', (g) => house(g, 5, 4, 4))
  add('tower', 'Watchtower', 'Buildings', (g) => {
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 2; x++)
        for (let z = 0; z < 2; z++) {
          if (y === 4 && z === 1 && x === 0) continue
          box(g, 'stone', x, y + 0.5, z, 1, 1, 1)
        }
    for (let x = -1; x < 3; x++)
      for (let z = -1; z < 3; z++)
        if (x === -1 || x === 2 || z === -1 || z === 2) box(g, 'stone', x, 6.25, z, 1, 0.5, 1)
  })
  add('market', 'Market stall', 'Buildings', (g) => {
    for (const x of [-1, 1]) for (const z of [-0.65, 0.65]) box(g, 'wood', x, 1.2, z, 0.15, 2.4, 0.15)
    box(g, 'planks', 0, 0.65, 0, 2.2, 0.24, 1.5)
    for (let i = 0; i < 7; i++)
      box(g, i % 2 ? '#d08a51' : '#ead7a1', (i - 3) * 0.35, 2.4, 0, 0.35, 0.2, 1.9)
    for (let i = 0; i < 5; i++) box(g, 'gold', (i - 2) * 0.27, 0.89, 0, 0.18, 0.18, 0.18)
  })
  add('fence', 'Block fence', 'Village', (g) => {
    for (const x of [-1, 1]) box(g, 'wood', x, 0.6, 0, 0.24, 1.2, 0.24)
    for (const y of [0.4, 0.85]) box(g, 'planks', 0, y, 0, 2, 0.18, 0.16)
  })
  add('lamp', 'Block lantern', 'Village', (g) => {
    box(g, 'stone', 0, 0.15, 0, 0.6, 0.3, 0.6)
    box(g, 'wood', 0, 1.15, 0, 0.23, 2, 0.23)
    box(g, 'gold', 0, 2.2, 0, 0.55, 0.55, 0.55)
    for (const y of [1.89, 2.52]) box(g, 'wood', 0, y, 0, 0.7, 0.12, 0.7)
    for (const x of [-0.29, 0.29])
      for (const z of [-0.29, 0.29]) box(g, 'wood', x, 2.2, z, 0.08, 0.55, 0.08)
  })
  add('crate', 'Pixel crate', 'Props', (g) => {
    box(g, 'planks', 0, 0.5, 0, 1, 1, 1)
    for (const x of [-0.43, 0.43]) box(g, 'wood', x, 0.5, 0.505, 0.13, 1, 0.02)
    for (const y of [0.07, 0.93]) box(g, 'wood', 0, y, 0.505, 1, 0.13, 0.02)
    for (let i = 0; i < 7; i++) box(g, 'wood', (i - 3) * 0.123, (i + 0.5) / 7, 0.516, 0.14, 0.14, 0.01)
  })
  add('chest', 'Treasure chest', 'Props', (g) => {
    box(g, 'wood', 0, 0.35, 0, 1.15, 0.7, 0.8)
    box(g, 'planks', 0, 0.77, 0, 1.16, 0.15, 0.81)
    for (const x of [-0.42, 0.42]) box(g, '#4f4d4b', x, 0.4, 0.405, 0.11, 0.8, 0.025)
    box(g, 'gold', 0, 0.62, 0.425, 0.2, 0.22, 0.07)
  })
  add('sign', 'Pixel sign', 'Village', (g) => {
    box(g, 'wood', 0, 0.65, 0, 0.13, 1.3, 0.13)
    box(g, 'planks', 0, 1.25, 0, 1.12, 0.55, 0.12)
    for (let i = 0; i < 3; i++) box(g, '#6b4c31', 0, 1.1 + i * 0.15, 0.064, 0.65 - i * 0.12, 0.035, 0.01)
  })
  add('well', 'Block well', 'Village', (g) => {
    for (let x = -1; x <= 1; x++)
      for (let z = -1; z <= 1; z++)
        if (Math.abs(x) === 1 || Math.abs(z) === 1)
          box(g, 'stone', x * 0.55, 0.32, z * 0.55, 0.55, 0.64, 0.55)
    box(g, 'water', 0, 0.1, 0, 0.55, 0.08, 0.55)
    for (const x of [-0.77, 0.77]) box(g, 'wood', x, 1, 0, 0.13, 2, 0.13)
    box(g, 'roof', 0, 2, 0, 2, 0.2, 1)
  })
  add('steps', 'Block stairs', 'Terrain', (g) => {
    for (let i = 0; i < 3; i++)
      box(g, 'stone', 0, (i + 1) * 0.16, (i - 1) * 0.52, 1, (i + 1) * 0.32, 0.52)
  })
  add('path', 'Pixel path tile', 'Terrain', (g) => {
    box(g, 'dirt', 0, 0.1, 0, 2, 0.2, 2)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++)
        box(g, 'stone', (i - 2) * 0.39, 0.21, (j - 2) * 0.39, 0.36, 0.035, 0.36)
  })
  return defs
}
