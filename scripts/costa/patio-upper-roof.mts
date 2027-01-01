import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
// Communal deck, stair overrun, slatted sunshade and solar racks.
import { group, box, walnut, timber, bistro, verticalGarden } from './urban-kit.mjs'
import {
  teal,
  stone,
  ivory,
  terracotta,
  brass,
  jade,
  sky,
  lamp,
  trough,
} from './patio-upper-kit.mjs'

export function coping(g: CostaObject3D, w: number, d: number, lite?: CostaDetail) {
  // The short wing and main block share the same wraparound cornice.
  box(g, stone, 0, -0.104, 0.727, w + 0.39, 0.207, 1.462)
  for (const side of [-1, 1]) {
    box(g, ivory, 0, 0.546, -d / 2 + side * (d / 2 - 0.109), w, 1.092, 0.209)
    box(g, ivory, side * (w / 2 - 0.109), 0.546, -d / 2, 0.209, 1.092, d - 0.429)
    if (lite === 'distant') continue
    box(g, stone, 0, 1.111, -d / 2 + side * (d / 2 - 0.109), w + 0.08, 0.062, 0.289)
    box(g, stone, side * (w / 2 - 0.109), 1.111, -d / 2, 0.289, 0.062, d - 0.519)
    box(g, stone, side * (w / 2 + 0.094), -0.104, -d / 2, 0.196, 0.207, d)
    if (!lite) box(g, teal, side * (w / 2 + 0.181), -0.153, -d / 2, 0.035, 0.029, d + 0.005)
  }
  if (!lite) {
    box(g, teal, 0, -0.153, 1.453, w + 0.407, 0.029, 0.037)
    box(g, brass, 0, -0.184, 1.451, w + 0.399, 0.012, 0.028)
    for (let i = 0; i < w / 4; i++) {
      box(g, teal, 2 + 4 * i - w / 2, -0.215, 0.722, 2.336, 0.024, 0.083)
      box(g, lamp, 2 + 4 * i - w / 2, -0.232, 0.722, 2.187, 0.013, 0.046)
    }
  }
}

function pavilion(g: CostaObject3D, lite?: CostaDetail) {
  const deck = group(g, 'Pergola and communal table', -7.98, 0, -3.464)
  box(deck, walnut, 0, 0.055, 0, 7.011, 0.11, 4.796)
  for (const x of [-3.267, 3.267])
    for (const z of [-2.186, 2.186]) {
      box(deck, teal, x, 1.403, z, 0.127, 2.806, 0.127)
      if (!lite) box(deck, brass, x, 0.327, z, 0.143, 0.457, 0.143)
    }
  for (const s of [-1, 1]) {
    box(deck, teal, 0, 2.783, s * 2.184, 7.137, 0.216, 0.132)
    box(deck, teal, s * 3.266, 2.783, 0, 0.126, 0.216, 4.243)
  }
  const n = lite === 'distant' ? 1 : lite ? 10 : 29
  for (let i = 0; i < n; i++) {
    const blade = box(deck, timber, -3.542 + (7.084 * (i + 0.5)) / n, 2.952, 0, 4.893 / n, 0.129, 4.864)
    if (n > 1) blade.rotation.z = 0.284
  }
  if (lite) {
    box(deck, jade, 0, 0.625, 1.987, 5.55, 1.03, 0.476)
    return
  }
  for (let i = 0; i < 32; i++) box(deck, timber, 0, 0.117, -2.318 + 0.1495 * i, 6.986, 0.016, 0.144)
  for (const x of [-1.77, 1.77]) {
    bistro(deck, x, 0.125, 0, 0.265)
    trough(deck, x, 0.125, 1.944, 2.764, 0.578, 32)
  }
  verticalGarden(deck, -2.455, 0.125, -1.44, 0.565)
  verticalGarden(deck, 2.702, 0.125, -1.426, 0.16)
}

export function clubhouse(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'Roof terrace', 0, 16.8, -2)
  coping(g, 24, 12, lite)
  pavilion(g, lite)
  const hut = group(g, 'Stair headhouse', -2.275, 0, -8.425)
  box(hut, ivory, 0, 1.36, 0, 3.484, 2.72, 5.97)
  box(hut, terracotta, 0, 2.794, 0, 3.926, 0.149, 6.475)
  if (lite === 'distant') return
  box(hut, teal, 0, 1.149, 3.042, 1.27, 2.299, 0.114)
  box(hut, sky, 0, 1.385, 3.106, 1.106, 1.572, 0.017)
  box(hut, brass, 0.411, 1.104, 3.137, 0.041, 0.582, 0.069)
  if (!lite) {
    box(hut, lamp, 0, 2.383, 3.023, 0.772, 0.056, 0.087)
    for (let i = 0; i < 16; i++)
      box(hut, terracotta, -1.666 + 0.219 * i, 1.329, -3.069, 0.101, 2.636, 0.171)
    for (const s of [-1, 1]) {
      box(hut, teal, 1.763, 1.775, s * 1.444, 0.082, 1.115, 1.515)
      for (let i = 0; i < 11; i++)
        box(hut, stone, 1.836, 1.326 + i * 0.093, s * 1.444, 0.159, 0.031, 1.294).rotation.z = 0.291
    }
  }
  // Two inclined racks maintain a clear central maintenance aisle.
  for (const x of [3.465, 8.567]) {
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        const h = 0.762 - t * 0.917 * Math.sin(0.302)
        box(g, teal, x + 1.619 * s, h * 0.5, -9.58 + t * 0.917 * Math.cos(0.302), 0.08, h, 0.081)
      }
    }
    const rack = group(g, 'Photovoltaics', x, 0.814, -9.58)
    rack.rotation.x = 0.302
    box(rack, teal, 0, 0, 0, 4.249, 0.109, 2.794)
    if (lite) continue
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        const u = (i - 1.5) * 1.048
        box(rack, stone, u, 0.061, s * 0.684, 1.033, 0.024, 1.353)
        box(rack, sky, u, 0.078, s * 0.684, 0.996, 0.018, 1.318)
        for (let j = -2; j <= 2; j++)
          box(rack, teal, u, 0.088, s * 0.684 + j * 0.219, 0.996, 0.006, 0.016)
      }
  }
  if (lite) return
  for (let i = 0; i < 46; i++)
    box(g, i % 3 ? stone : ivory, 0.63 + 0.239 * i, 0.017, -3.583, 0.234, 0.034, 5.974)
  for (const x of [2, 5.49, 9.016]) trough(g, x, 0.035, -1.075, 2.927, 0.663, 47)
  for (const x of [1.63, 5.011, 8.428]) {
    box(g, teal, x, 0.216, -1.705, 2.712, 0.412, 0.667)
    for (let i = 0; i < 6; i++) box(g, timber, x, 0.451, -1.971 + 0.107 * i, 2.735, 0.063, 0.101)
  }
}
