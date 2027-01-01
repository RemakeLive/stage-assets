// SPDX-License-Identifier: MIT
import type { Part, Shape } from '../fauna/types.mjs'
import { sculpt } from '../../scripts/animals/domestic/shapes.mjs'

// Use reversible ID colors as intermediate labels for the existing sculptor.
// They are removed before export. Recipe palettes never alter the voxel merges.
export const masks = {
  coat: 0xff0000,
  bib: 0x00ff00,
  foot: 0x0000ff,
  ear: 0xffff00,
  muzzle: 0x00ffff,
  tail: 0xff00ff,
  eye: 0x000000,
  glint: 0xffffff,
  nose: 0x808080,
  inner: 0x800000,
  tongue: 0x008000,
  iris: 0x000080,
  leg: 0x808000,
  face: 0x008080,
}
const sides = [-1, 1]
const side = (s: number) => (s > 0 ? 'L' : 'R')
export function proportions(r: Shape) {
  const cat = r.species === 'cat'
  const stock = r.build === 'stocky',
    slim = r.build === 'slender'
  const y = (cat ? 10 : 13) + (slim ? 2 : stock ? -1 : 0)
  const fur = r.fur === 'long' ? 1 : 0
  const w = (cat ? 10 : 12) + (stock ? 2 : slim ? -1 : 0) + fur * 2
  const z = cat ? 10 : 11
  const head = y + (cat ? 6 : 7)
  const reach = r.muzzle === 'short' ? -1 : r.muzzle === 'long' ? (cat ? 2 : 3) : 0
  const meters = r.size * (cat ? 0.015 : 0.024)
  return { cat, stock, slim, y, fur, w, z, head, reach, meters }
}

export function anatomy(r: Shape) {
  const { cat, stock, slim, y, fur, w, z, head: H, reach, meters } = proportions(r)
  const m = masks
  const voxel = r.style === 'voxel'
  const depth = (cat ? 21 : 24) + (slim ? 2 : 0)
  const bodyH = (cat ? 10 : 12) + fur + (stock ? 1 : 0)
  const legW = (cat ? 3.6 : 4) + (stock ? 0.65 : slim ? -0.45 : 0)
  const neck = z - 2
  function draw(part: Part) {
    part('Body', [0, y, 0], ({ oval, loft }) => {
      oval(m.coat, 0, y, 0, w, bodyH, depth)
      oval(m.bib, 0, y + 1, neck, w - 2, bodyH, cat ? 7 : 9)
      if (fur) {
        for (const s of sides) {
          loft(m.bib, [y - 5, 4 * s, neck, 1, 3], [y + 2, 5 * s, neck, 5, 7], [y + 6, 3 * s, neck, 4, 6])
          loft(
            m.coat,
            [y - 4, (w / 2 - 1) * s, -6, 1, 4],
            [y, (w / 2 - 1) * s, -6, 4, 8],
            [y + 4, 4 * s, -6, 3, 5],
          )
        }
      }
    })
    for (const hind of [false, true])
      for (const s of sides) {
        const q = (hind ? -1 : 1) * (cat ? 7 : 8)
        const a = (w / 2 - 2 - fur) * s,
          d = legW,
          k = hind ? d * 0.48 : 0
        part((hind ? 'Hind' : 'Fore') + side(s), [a, y, q], ({ loft, slab }) => {
          loft(
            m.leg,
            [1.5, a, q, d * 0.68, d * 0.75],
            [y * 0.36, a, q - k, d * 0.72, d * 0.8],
            [y * 0.66, a, q + k * 0.6, d, d * 1.16],
            [y, a, q, d * 1.1, d * 1.34],
          )
          slab(m.foot, a, 1.15, q + d * 0.14, d, 2.3, d * 1.38)
        })
      }
    part('Head', [0, H - 3, neck], ({ oval, loft, slab, child }) => {
      const front = z + (cat ? 5.5 : 6)
      oval(m.face, 0, H, z, 14, cat ? 11 : 12, cat ? 11 : 12)
      for (const s of sides) {
        if (fur) loft(m.face, [H - 5, s * 7, z, 2, 4], [H - 1, s * 6, z, 6, 8], [H + 3, s * 5, z, 4, 6])
        const earX = r.ears === 'floppy' ? 6 : 4
        child('Ear' + side(s), [earX * s, H + 4, z], ({ loft, oval }) => {
          if (r.ears === 'floppy') {
            loft(
              m.ear,
              [H - 7, 7 * s, z - 1, 2, 4],
              [H - 4, 8 * s, z - 1, 4, 7],
              [H + 3, 7 * s, z + 1, 4, 8],
              [H + 5, 5 * s, z + 1, 4, 5],
            )
          } else if (r.ears === 'folded') {
            loft(m.ear, [H + 3, 5 * s, z, 6, 6], [H + 7, 6 * s, z, 5, 5], [H + 8, 7 * s, z + 1, 3, 3])
            loft(m.ear, [H + 2, 8 * s, z + 3, 2, 3], [H + 7, 6 * s, z + 2, 5, 4], [H + 8, 6 * s, z + 1, 3, 3])
          } else if (r.ears === 'round') {
            oval(m.ear, 5 * s, H + 5, z, 6, 6, 5)
            oval(m.inner, 5 * s, H + 5.5, z + 2, 3.4, 3.6, 2)
          } else {
            const big = r.ears === 'large',
              h = H + (big ? 12 : 9),
              x = s * (big ? 8 : 6)
            loft(m.ear, [H + 3, 4 * s, z, big ? 7 : 5.6, 5], [h, x, z, 0.8, 1])
            loft(
              m.inner,
              [H + 4, 4.6 * s, z + 1.8, big ? 4 : 3, 1.55],
              [h - 1, x - 0.2 * s, z + 0.65, 0.6, 1],
            )
          }
        })
        const x = 3.55 * s
        if (voxel) {
          slab(m.iris, 4 * s, H + 1, Math.round(front) - 0.5, 2, 4, 2)
          slab(m.eye, 4 * s, H + 1, Math.round(front), 2, 2, 2)
        } else {
          oval(m.iris, x, H + 1, front - 0.56, 2.55, 3.1, 1.6)
          oval(m.eye, x, H + 1, front - 0.1, 1.88, 2.36, 1.42)
          oval(m.glint, x + 0.12, H + 1.4, front + 0.56, 0.63, 0.68, 0.45)
        }
        if (cat) oval(m.muzzle, 1.4 * s, H - 1.6, 15 + reach * 0.5, 3.8, 3.25, 3.25 + reach)
      }
      if (cat) loft(m.nose, [H - 1.6, 0, 16.55 + reach, 0.65, 0.9], [H - 0.3, 0, 16.55 + reach, 2.6, 1.5])
      else {
        oval(m.muzzle, 0, H - 2.2, 18 + reach * 0.5, 9, 6, 8 + reach)
        oval(m.nose, 0, H - 1, 21.7 + reach, 4.7, 3, 2.7)
        oval(m.tongue, 0, H - 5.4, 20 + reach, 3.5, 3.4, 1.9)
      }
    })
    const back = -depth / 2 + 1
    part('Tail', [0, y + 1, back], ({ loft }) => {
      const t = cat ? 3 : 4,
        p = y + 1
      const base = [p - 2, 0, back + 1, t, t + 1]
      const profiles: Record<string, number[][]> = {
        bob: [
          [p + 2, 0, back - 3, 5, 5],
          [p + 4, 0, back - 3, 3, 4],
        ],
        raised: [
          [p + 2, 0, back - 4, t, t + 1],
          [p + 8, 0, back - 6, t, t],
          [p + 12, 0, back - 5, t, t],
          [p + 14, 0, back - 3, 2.5, 3],
        ],
        plume: [
          [p + 3, 0, back - 5, 6, 7],
          [p + 9, 0, back - 7, 7, 8],
          [p + 14, 0, back - 5, 5, 6],
          [p + 16, 0, back - 3, 2, 3],
        ],
        curl: [
          [p + 3, 0, back - 4, 4, 5],
          [p + 7, 0, back - 4, 5, 6],
          [p + 10, 0, back + 1, 4, 7],
          [p + 11, 0, back + 2, 3, 4],
        ],
        swept: [
          [p + 1, 0, back - 5, 4, 7],
          [p + 4, 0, back - 11, 3, 7],
          [p + 6, 0, back - 15, 2, 4],
        ],
      }
      loft(m.tail, base, ...profiles[r.tail ?? 'raised'])
      if (r.tail === 'curl')
        loft(m.tail, [p + 6, 0, back + 4, 3, 3], [p + 9, 0, back + 4, 4, 4], [p + 10, 0, back + 2, 4, 5])
    })
  }
  const model = sculpt(draw, voxel, meters)
  model.name = 'animal-' + (voxel ? 'voxel-' : '') + r.species
  return model
}
