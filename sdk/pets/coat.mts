// SPDX-License-Identifier: MIT
import type { Recipe, Painter, Masks } from '../fauna/types.mjs'
import { proportions } from './anatomy.mjs'

import { noise, hash } from '../fauna/noise.mjs'

export function makeCoat(r: Recipe): Painter {
  const { cat, y: waist, head, z: neck } = proportions(r)
  const [base, dark, warm, light] = r.palette.map((v) => parseInt(v.slice(1), 16))
  const { pattern, seed } = r
  const fixed: Masks = {
    eye: 0x1c1720,
    glint: 0xffffff,
    inner: 0xe68a82,
    tongue: 0xe5747c,
    iris: pattern === 'siamese' ? 0x65bed7 : cat ? 0xa9c66a : 0xc3864e,
    nose: cat ? 0xad5356 : 0x2a222e,
  }
  return (mask, x, y, z) => {
    if (Object.hasOwn(fixed, mask)) return fixed[mask]
    const ear = mask === 'ear',
      muzzle = mask === 'muzzle',
      paw = mask === 'foot'
    const face = mask === 'face',
      tail = mask === 'tail',
      bib = mask === 'bib'
    const u = Math.abs(x),
      v = y - waist,
      h = y - head,
      f = z - neck
    const n = (k: number) => noise(x / k, y / k, z / k, seed)
    const chest = (bib && v < 4 && z > neck - 1) || (mask === 'coat' && v < -3.8)
    const socks = paw || (mask === 'leg' && y < 3.7)
    const blaze = face && f > 2 && u < Math.max(0.2, 1.3 - h * 0.19)
    const tip = tail && v > 12
    switch (pattern) {
      case 'tabby': {
        if (muzzle || socks || chest) return light
        if (ear) return warm
        if (tail) return Math.floor(y / 2) % 2 === 0 || tip ? dark : base
        if (face) {
          if (h > 1.9 && f > 1 && u < 3.8 && Math.abs(((u + 0.2 * h) % 2.4) - 1.1) < 0.45) return dark
          return u > 4.7 && f > 0 && h < 1 && Math.abs(((h + 4) % 2.5) - 1) < 0.48 ? dark : base
        }
        const wave = z + 0.55 * Math.sin(y * 0.67 + x * 0.14 + seed) + n(5)
        if (v > -0.8 && Math.abs(Math.sin(wave * 0.81 + seed)) < 0.24 + 0.053 * v) return dark
        return base
      }
      case 'siamese': {
        if (ear || tail || muzzle || socks) return dark
        const d = Math.hypot(x / 5.9, (h + 0.7) / 4.6, (f - 5) / 4.8)
        if (face && d < 1) return dark
        if ((face && d < 1.22) || (mask === 'leg' && y < 5)) return warm
        return chest ? light : base
      }
      case 'calico': {
        if (socks || chest || muzzle || blaze) return light
        const t = n(8) * 0.84 + n(3) * 0.16
        return t < 0.38 ? dark : t > 0.56 ? warm : base
      }
      case 'tortoiseshell': {
        const t = 0.6 * n(4) + 0.28 * n(2) + 0.12 * n(0.95)
        return t > 0.69 ? light : t > 0.55 ? dark : t > 0.49 ? warm : base
      }
      case 'tuxedo':
        if (chest || socks || muzzle || blaze || tip || (face && h < -2.2 && f > 1)) return light
        return ear ? dark : base
      case 'spots': {
        if (ear) return dark
        if (muzzle || paw || blaze) return light
        // Sparse, jittered centers in neighboring cells avoid cut spots at cell edges.
        const s = 4.5,
          i = Math.floor(x / s),
          j = Math.floor(y / s),
          k = Math.floor(z / s)
        for (let a = i - 1; a <= i + 1; a++)
          for (let b = j - 1; b <= j + 1; b++)
            for (let c = k - 1; c <= k + 1; c++) {
              const dist = (coord: number, cell: number, salt: number) =>
                coord / s - cell - 0.15 - 0.7 * hash(a, b, c, seed ^ salt)
              if (
                dist(x, a, 9) ** 2 + dist(y, b, 23) ** 2 + dist(z, c, 71) ** 2 <
                (0.29 + hash(a, b, c, seed) * 0.15) ** 2
              )
                return dark
            }
        return base
      }
      case 'merle':
        if (blaze || socks || chest || muzzle) return light
        if ((face && h > 2 && h < 3.4 && u > 2 && u < 5 && f > 2) || (mask === 'leg' && y < 6)) return warm
        return n(4) * 0.58 + n(1.6) * 0.29 + n(0.8) * 0.13 > 0.54 ? dark : base
      case 'saddle':
        if (ear || muzzle || (mask === 'coat' && v > -0.5 + 2.5 * n(7) && z < 6.5 + n(6)) || (tail && v < 7))
          return dark
        return chest || socks ? light : face && h < 0 && f > 3 ? warm : base
      case 'tricolor':
        if (ear || (tail && !tip)) return dark
        if (chest || socks || muzzle || blaze || tip) return light
        if (face) return (h > 2 && h < 3.5 && u > 2 && f > 2) || h < 0.1 ? warm : dark
        return mask === 'leg' || v < -0.3 ? warm : z < 4 + n(4) * 4 ? dark : base
      case 'bicolor':
        if (chest || socks || muzzle || blaze || tip || (mask === 'coat' && n(9) > 0.62)) return light
        return ear ? dark : base
      default:
        return base
    }
  }
}
