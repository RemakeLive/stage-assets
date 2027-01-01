import type { Part as CostaPart, Definition, Builder } from '../../sdk/shared/types.mjs'
import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
import { facadePlan } from '../../src/patio-bays.js'
// Patio Sur · four storeys above the entrance hall, plus the west arcade.
// Survey coordinates are metres. Both buildings use a four-metre front bay.
import { display, sideEntry } from './patio-upper-shops.mjs'
import { box, post, group, halfPi } from './urban-kit.mjs'
import {
  teal,
  stone,
  ivory,
  terracotta,
  brass,
  dusk,
  cool,
  blind,
  sky,
  clay,
  glass,
  lamp,
  pane,
  drape,
  trough,
} from './patio-upper-kit.mjs'
import { panel } from './patio-upper-panels.mjs'
import { clubhouse, coping } from './patio-upper-roof.mjs'
import { landing } from './patio-upper-access.mjs'

function deck(g: CostaObject3D, w: number, d: number, y: number, opening: boolean) {
  const block = (a: number, b: number, c: number, e: number) =>
    box(g, stone, (a + b) / 2, y - 0.105, (c + e) / 2, b - a, 0.21, e - c)
  if (!opening) return block(-w / 2, w / 2, -d, 0)
  // Local front z=0 is survey z=-2, so the opening is exactly
  // x -3.8…-.75 and z -13.8…-7.8, without an overhanging floor finish.
  block(-12, -3.8, -12, 0)
  block(-0.75, 12, -12, 0)
  block(-3.8, -0.75, -12, -11.8)
  block(-3.8, -0.75, -5.8, 0)
}

// The corridor and stair end lights are open to daylight. A recessed
// shadow lining in the private bays keeps the two facades visually separate.
function windows(
  g: CostaObject3D,
  w: number,
  n: number,
  level: number,
  lite: CostaDetail | undefined,
  side: boolean,
  open: number,
) {
  const spacing = w / n
  if (lite === 'distant') box(g, ivory, 0, 1.495, -0.103, w, 2.99, 0.192)
  for (let i = 0; i < n; i++) {
    const see = i === open
    const shift = see && !side ? 0.275 : 0
    const x = (i - (n - 1) * 0.5) * spacing + shift
    const sill = see ? 0.732 : side ? 0.803 : 0.966
    const head = 2.511,
      h = head - sill,
      y = (head + sill) / 2
    const a = spacing * (side ? 0.631 : 0.655)
    const warm = (i + level * 2) % 5 === 1 && !see
    const fin = (i + 2 * level) % 3 === 1
    if (lite === 'distant') {
      box(g, warm ? dusk : sky, x, y, 0.001, a, h, 0.025)
      if (fin) box(g, terracotta, x - a * 0.45, y, 0.07, a * 0.27, h + 0.154, 0.147)
      continue
    }
    const outer = side && i === 0 ? terracotta : ivory
    for (const s of [-1, 1]) {
      box(
        g,
        outer,
        x + (s * (spacing + a)) / 4 - shift / 2,
        1.495,
        -0.1,
        (spacing - a) / 2 - s * shift,
        2.99,
        0.2,
      )
    }
    box(g, outer, x, sill * 0.5, -0.1, a, sill, 0.2)
    box(g, outer, x, (head + 2.99) * 0.5, -0.1, a, 2.99 - head, 0.2)
    box(g, stone, x, sill - 0.031, 0.044, a + 0.2, 0.08, 0.331)
    if (!see) box(g, warm ? dusk : cool, x, y, -0.195, a, h, 0.019)
    pane(g, glass, x, y, -0.071, a, h)
    box(g, teal, x + 0.107, y, -0.072, 0.042, h, 0.105)
    if (lite) {
      if (fin) box(g, terracotta, x - a * 0.397, y, 0.133, a * 0.263, h + 0.111, 0.145)
      continue
    }
    for (const s of [-1, 1]) {
      box(g, teal, x + s * (a * 0.5 - 0.025), y, -0.079, 0.051, h, 0.109)
      box(g, teal, x, y + s * (h * 0.5 - 0.025), -0.081, a - 0.101, 0.051, 0.117)
    }
    if (see) {
      for (const dy of [0.98, 1.122]) box(g, brass, x, dy, 0.154, a + 0.189, 0.032, 0.043)
      for (const s of [-1, 1]) box(g, teal, x + s * (a * 0.5 + 0.067), 0.93, 0.139, 0.038, 0.424, 0.059)
    } else {
      const sw = (i + level) % 2 ? -0.253 : 0.253
      drape(g, x + a * sw, sill + 0.047, -0.137, a * 0.337, h - 0.094, 11)
      const drop = 0.18 + ((i * 3 + level * 7) % 5) * 0.105
      box(g, blind, x, head - drop / 2, -0.102, a - 0.114, drop, 0.015)
    }
    if (fin) {
      for (let j = 0; j < 6; j++)
        box(
          g,
          j % 2 ? clay : terracotta,
          x - a * 0.515 + j * 0.126,
          y,
          0.114,
          0.063,
          h + 0.087,
          0.208,
        ).rotation.y = 0.311
      box(g, terracotta, x, head + 0.065, 0.111, a + 0.209, 0.106, 0.397)
    }
  }
}

function housing(
  g: CostaObject3D,
  w: number,
  d: number,
  count: number,
  lite: CostaDetail | undefined,
  main: boolean,
) {
  for (let level = 0; level <= count; level++) {
    const y = 4 + 3.2 * level
    deck(g, w, d, y, main && level === 0)
    if (level === count) break
    const rear = group(g, 'Rear lights', 0, y, -d, Math.PI)
    windows(rear, w, w / 4, level, lite, false, main && !level ? 3 : -1)
    for (const s of [-1, 1]) {
      const side = group(g, 'Side lights', (s * w) / 2, y, -d / 2, s * halfPi)
      windows(side, d - 0.4, main ? 4 : 3, level, lite, true, main && !level ? (s === 1 ? 1 : 2) : -1)
    }
  }
}

function mainBlock(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'Residential slabs and outer walls', 0, 0, -2)
  housing(g, 24, 12, 4, lite, true)
}

function retail(g: CostaObject3D, lite?: CostaDetail) {
  const bays = group(g, 'Shop fronts')
  box(bays, stone, 0, 0.087, -5, 16, 0.174, 10)
  box(bays, stone, 0, 1.98, -9.89, 16, 3.616, 0.22)
  for (const s of [-1, 1]) box(bays, ivory, s * 7.888, 1.98, -5, 0.221, 3.616, 9.582)
  box(bays, stone, 0, 3.432, -0.197, 16, 0.716, 0.395)
  if (!lite) for (const side of [-1, 1]) sideEntry(bays, side)
  for (let i = 0; i < 4; i++) {
    const p = group(bays, 'Retail bay', -6 + 4 * i)
    const canvas = i % 2 ? teal : terracotta
    box(p, i % 2 ? cool : dusk, 0, 1.631, -0.994, 4, 2.932, 0.104)
    for (const s of [-1, 1]) box(p, stone, s * 1.842, 1.618, -0.404, 0.316, 2.913, 0.811)
    box(p, canvas, 0, 2.905, 0.467, 3.345, 0.132, 1.403).rotation.x = 0.31
    box(p, canvas, 0, 2.595, 1.144, 3.344, 0.203, 0.043)
    if (lite === 'distant') continue
    box(p, teal, -0.521, 0.34, -0.31, 2.328, 0.34, 0.097)
    pane(p, glass, 0, 1.64, -0.298, 3.374, 2.87)
    for (let k = 0; k < 4; k++) box(p, teal, (k - 1.5) * 1.104, 1.645, -0.293, 0.059, 2.917, 0.118)
    for (const y of [0.196, 2.402, 3.044]) box(p, teal, 0, y, -0.303, 3.4, 0.065, 0.139)
    if (lite) continue
    box(p, brass, 0.728, 1.227, -0.179, 0.034, 0.87, 0.047)
    for (const y of [0.884, 1.56]) box(p, brass, 0.728, y, -0.219, 0.032, 0.033, 0.084)
    for (let j = 0; j < 8; j++)
      box(p, ivory, -1.55 + j * 0.438, 2.975, 0.489, 0.128, 0.009, 1.381).rotation.x = 0.31
    box(p, ivory, 0, 2.526, 1.168, 3.347, 0.019, 0.011)
    box(p, teal, 0, 3.417, 0.049, 3.16, 0.535, 0.101)
    box(p, lamp, -1.279, 3.42, 0.102, 0.178, 0.178, 0.019).rotation.z = 0.785
    display(p, i)
    if (i < 3) trough(p, 2, 0, 0.327, 0.81, 0.543, 18)
    box(p, stone, 1.127, 0.051, 0.147, 1.236, 0.102, 0.303)
    box(p, brass, 1.127, 0.104, 0.277, 1.213, 0.006, 0.024)
  }
}

function westWing(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'West arcade', -15, 0, 0, halfPi)
  retail(g, lite)
  housing(g, 16, 10, 2, lite, false)
  const roof = group(g, 'Utility court', 0, 10.4)
  coping(roof, 16, 10, lite)
  box(roof, ivory, -3.366, 1.233, -5.114, 4.171, 2.47, 3.515)
  box(roof, terracotta, -3.366, 2.511, -5.114, 4.678, 0.135, 4.047)
  if (lite) return
  box(roof, teal, -3.255, 1.121, -3.326, 1.205, 2.242, 0.097)
  box(roof, lamp, -3.09, 2.326, -3.282, 0.425, 0.078, 0.104)
  for (const x of [1.072, 3.338, 5.61]) {
    box(roof, teal, x, 0.533, -5.432, 1.782, 1.066, 2.113)
    post(roof, stone, x, 1.143, -5.432, 0.697, 0.167, 20)
    post(roof, teal, x, 1.235, -5.432, 0.616, 0.036, 20)
    for (let i = 0; i < 9; i++) {
      box(roof, stone, x, 0.143 + i * 0.099, -4.372, 1.734, 0.046, 0.055)
      box(
        roof,
        teal,
        x + 0.129 * (i - 4),
        1.276,
        -5.432,
        0.031,
        0.041,
        Math.sqrt(0.3764 - ((i - 4) * 0.129) ** 2) * 2,
      )
    }
    trough(roof, x, 0.018, -1.037, 1.966, 0.729, 25)
  }
}

const unit = (slug: string, title: string, build: Builder): Definition => [
  'costa-patio-' + slug,
  'Patio Sur · ' + title,
  'Buildings',
  build,
  { height: 0 },
]
export const patioUpper = [
  unit('residence', 'residential shell', mainBlock),
  unit('landing', 'apartment gallery', landing),
  unit('club', 'rooftop garden', clubhouse),
  unit('arc', 'rounded balcony', panel('arc')),
  unit('veil', 'louvered terrace', panel('veil')),
  unit('niche', 'terracotta flower window', panel('niche')),
  unit('winter', 'winter garden', panel('winter')),
  unit('arcade', 'west shopping wing', westWing),
]

export const patioUpperPlan: CostaPart[] = [
  ...['residence', 'landing', 'club', 'arcade'].map<CostaPart>((id) => ['patio-' + id, 0, 0, 0, 0]),
  ...facadePlan(0),
]
