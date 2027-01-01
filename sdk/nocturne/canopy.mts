// SPDX-License-Identifier: MIT
import { T, group, swatches, rod, shell, spin, TAU } from './forms.mjs'
export function canopy(id: string) {
  const high = id === 'lantern'
  const r = new T.Scene()
  r.name = id
  const p = swatches({
    Cloth: high ? '#e0522c' : '#217a99',
    Panel: '#ffdb95',
    Stripe: high ? '#9b2846' : '#393961',
    Cord: '#ead1a1',
    GlowBand: '#ffbd73',
  })
  const top = group(r, 'Silk', 0, 1.37, 0)
  const count = high ? 16 : 12
  function point(i: number, t: number) {
    const a = (i * TAU) / count,
      rad = (0.063 + 0.937 * Math.sin(t * 1.48)) * (high ? 2.32 : 2.72)
    const puff = Math.sin(Math.PI * (i % 1)) * Math.sin(t * 1.74)
    return [
      (rad + 0.06 * puff) * Math.cos(a),
      3.4 + (high ? 1.41 : 1.07) * Math.cos((t * Math.PI) / 2) + 0.115 * puff,
      (rad + 0.06 * puff) * Math.sin(a) * (high ? 1 : 0.78),
    ]
  }
  for (let i = 0; i < count; i++) {
    const verts = [],
      idx = []
    for (let j = 0; j <= 8; j++)
      for (let k = 0; k <= 4; k++) {
        const l = verts.length / 3
        verts.push(...point(i + k / 4, j / 8))
        if (j && k) idx.push(l - 6, l - 5, l, l - 6, l, l - 1)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const mat = i % 4 === 1 ? p.Panel : i % 4 === 3 ? p.Stripe : p.Cloth
    mat.side = T.DoubleSide
    const obj = new T.Mesh(g, mat)
    obj.name = 'Panel_' + i
    top.add(obj)
    const a = point(i, 1),
      b = [Math.sign(a[0]) * 0.224, 0, Math.sign(a[2]) * 0.028]
    rod(top, 'Ribbon', p.Cord, b, a, 0.009, 0.011, 5)
    rod(top, 'Hem', p.GlowBand, a, point(i + 0.5, 1), 0.014)
    rod(top, 'Hem', p.GlowBand, point(i + 0.5, 1), point(i + 1, 1), 0.014)
  }
  shell(
    top,
    'Crown',
    p.Stripe,
    [
      [high ? 4.79 : 4.45, 0.19, 0.19],
      [high ? 4.84 : 4.5, 0.107, 0.107],
    ],
    12,
    'y'
  )
  r.animations = [new T.AnimationClip('Drift', 4, [spin('Silk', [0, 0, 1], [0, 0.093, 0, -0.093, 0], 4)])]
  return r
}
