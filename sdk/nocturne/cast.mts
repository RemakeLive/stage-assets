// SPDX-License-Identifier: MIT
import { T, TAU, swatches, box, shell, oval, rod, spin } from './forms.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const outfits: Record<string, { Jacket: string; Yoke: string; Scarf: string; Piping: string }> = {
  iris: { Jacket: '#168685', Yoke: '#124e67', Scarf: '#ff6231', Piping: '#ffe0ab' },
  sol: { Jacket: '#d26621', Yoke: '#722c29', Scarf: '#65dfdd', Piping: '#ffe8c6' },
  remy: { Jacket: '#564d94', Yoke: '#372b5d', Scarf: '#ec5483', Piping: '#cee8ff' },
}
const tones: Record<string, [string, string]> = { iris: ['#ac5f44', '#25192b'], sol: ['#e6a26d', '#703021'], remy: ['#633731', '#201937'] }
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1]
const sides = ['Left', 'Right']
function clips() {
  const wave = (name: string, axis: number[], a: number, b: number, t: number) => spin(name, axis, [a, (a + b) / 2, b, (a + b) / 2, a], t)
  const idle = [wave('Spine', X, -0.025, 0.032, 3), spin('Head', Y, [0, 0.28, 0.12, -0.17, 0], 3)]
  const walk = [wave('Chest', Y, -0.12, 0.12, 1.2)]
  const seat = [wave('Spine', X, -0.16, -0.11, 3), wave('Head', Y, -0.35, 0.34, 3)]
  const drift = [wave('Chest', Z, -0.057, 0.057, 4), wave('Head', Y, 0.29, -0.29, 4)]
  for (const [i, s] of sides.entries()) {
    const d = i ? -1 : 1
    idle.push(wave(s + 'Arm', Z, -d * 0.19, -d * 0.15, 3), wave(s + 'Forearm', X, -0.21, -0.31, 3))
    walk.push(
      wave(s + 'Thigh', X, -d * 0.43, d * 0.43, 1.2),
      wave(s + 'Arm', X, d * 0.33, -d * 0.33, 1.2),
      spin(s + 'Shin', X, i ? [0.12, 0.74, 0.045, 0.1, 0.12] : [0.045, 0.1, 0.12, 0.74, 0.045], 1.2),
      wave(s + 'Forearm', X, -0.24, -0.41, 1.2)
    )
    seat.push(
      wave(s + 'Thigh', X, -1.46, -1.46, 3),
      wave(s + 'Shin', X, 1.22, 1.22, 3),
      wave(s + 'Arm', X, -0.69, -0.64, 3),
      wave(s + 'Forearm', X, -0.95, -0.9, 3)
    )
    drift.push(
      wave(s + 'Arm', Z, d * 1.12, d * 1.29, 4),
      wave(s + 'Forearm', Z, d * 1.27, d * 1.42, 4),
      wave(s + 'Thigh', X, -0.43, -0.33, 4),
      wave(s + 'Shin', X, 0.92, 0.73, 4)
    )
  }
  return [
    new T.AnimationClip('Look', 3, idle),
    new T.AnimationClip('Stride', 1.2, walk),
    new T.AnimationClip('Seat', 3, seat),
    new T.AnimationClip('Float', 4, drift),
  ]
}
export function pilot(id: string, uniform = id) {
  const [Skin, Hair] = tones[id],
    helmet = id === 'iris',
    cap = id === 'sol'
  const scene = new T.Scene()
  scene.name = id
  const p = swatches({
    ...outfits[uniform],
    Skin,
    Hair,
    Ink: '#1b2032',
    Leather: '#412b30',
    Alloy: '#b99c71',
    Glass: '#165779',
    GlowDot: '#9aebfd',
    Canvas: '#35475d',
    Sole: '#171627',
  })
  const bones: T.Bone[] = [],
    names: Record<string, T.Bone> = {},
    origins: Record<string, T.Vector3> = {}
  function joint(name: string, parent: string | null, x: number, y: number, z = 0) {
    const b = new T.Bone()
    b.name = name
    const pos = new T.Vector3(x, y, z)
    b.position.copy(pos)
    if (parent) b.position.sub(origins[parent])
    ;(parent ? names[parent] ?? scene : scene).add(b)
    names[name] = b
    origins[name] = pos
    bones.push(b)
  }
  joint('Hips', null, 0, 0.913)
  joint('Spine', 'Hips', 0, 1.04)
  joint('Chest', 'Spine', 0, 1.245)
  joint('Neck', 'Chest', 0, 1.444)
  joint('Head', 'Neck', 0, 1.519)
  type JointBlend = [string, string, number]
  const parts = new Map<T.MeshStandardMaterial, T.BufferGeometry[]>()
  function bind(weight: string | ((y: number) => JointBlend), build: (root: T.Group) => void) {
    const root = new T.Group()
    build(root)
    root.updateMatrixWorld()
    for (const obj of root.children) {
      if (!(obj instanceof T.Mesh) || !(obj.geometry instanceof T.BufferGeometry) || !(obj.material instanceof T.MeshStandardMaterial))
        throw Error("Expected a pilot mesh with one standard material")
      const g: T.BufferGeometry = obj.geometry.applyMatrix4(obj.matrixWorld)
      g.deleteAttribute('uv')
      const attr = g.attributes.position,
        idx = [],
        weights = []
      for (let i = 0; i < attr.count; i++) {
        const [a, b = a, t = 0] = typeof weight === 'string' ? [weight] : weight(attr.getY(i))
        idx.push(t === 1 ? 0 : bones.indexOf(names[a]), t > 0 ? bones.indexOf(names[b]) : 0, 0, 0)
        weights.push(1 - t, t, 0, 0)
      }
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4))
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
      const batch = parts.get(obj.material) ?? []
      batch.push(g)
      parts.set(obj.material, batch)
    }
  }
  const blend = (a: string, b: string, y: number, c: number, r: number): JointBlend => [a, b, T.MathUtils.smoothstep(y, c - r, c + r)]
  const ring = (r: T.Group, m: T.MeshStandardMaterial, rows: number[][], x = 0, z = 0) =>
    shell(
      r,
      m.name,
      m,
      rows.map(([y, w, h, o = 0]) => [y, w, h, x, -z - o]),
      12,
      'y'
    )
  bind(
    (y) => (y < 1.14 ? blend('Hips', 'Spine', y, 1.04, 0.08) : blend('Spine', 'Chest', y, 1.23, 0.105)),
    (r) => {
      ring(r, p.Canvas, [
        [0.807, 0.125, 0.092],
        [0.86, 0.176, 0.125],
        [0.951, 0.17, 0.109],
        [1.064, 0.142, 0.108],
      ])
      ring(r, p.Jacket, [
        [0.978, 0.162, 0.12],
        [1.048, 0.181, 0.13],
        [1.16, 0.167, 0.128],
        [1.29, 0.216, 0.146],
        [1.38, 0.235, 0.134],
        [1.435, 0.177, 0.103],
        [1.46, 0.108, 0.084],
      ])
      ring(r, p.Yoke, [
        [1.339, 0.238, 0.148],
        [1.399, 0.237, 0.138],
        [1.451, 0.164, 0.1],
      ])
      ring(r, p.Leather, [
        [0.961, 0.179, 0.133],
        [1.022, 0.185, 0.136],
      ])
      box(r, 'Clasp', p.Alloy, 0, 0.988, 0.138, 0.086, 0.053, 0.019)
      box(r, 'Tongue', p.Ink, 0, 0.988, 0.149, 0.052, 0.029, 0.01)
      rod(r, 'Zip', p.Alloy, [0, 1.025, 0.128], [0, 1.36, 0.151], 0.007)
      box(r, 'Kit', p.Ink, 0, 1.229, -0.166, 0.295, 0.365, 0.155)
      box(r, 'Flap', p.Yoke, 0, 1.31, -0.252, 0.259, 0.16, 0.035)
      for (const d of [-1, 1]) {
        rod(r, 'Harness', p.Ink, [d * 0.102, 1.025, 0.108], [d * 0.15, 1.413, 0.099], 0.024)
        box(r, 'Tab', p.Alloy, d * 0.13, 1.276, 0.128, 0.041, 0.055, 0.014)
        box(r, 'Pocket', p.Yoke, d * 0.066, 1.186, 0.134, 0.077, 0.092, 0.027)
        box(r, 'Welt', p.Piping, d * 0.066, 1.224, 0.151, 0.075, 0.013, 0.009)
      }
    }
  )
  bind('Neck', (r) =>
    ring(r, p.Skin, [
      [1.41, 0.075, 0.069],
      [1.555, 0.073, 0.062],
    ])
  )
  bind('Chest', (r) => {
    ring(r, p.Scarf, [
      [1.397, 0.134, 0.109],
      [1.44, 0.145, 0.121],
      [1.496, 0.097, 0.09],
    ])
    oval(r, 'Knot', p.Scarf, -0.079, 1.426, 0.093, 0.067, 0.049, 0.047)
    rod(r, 'Fold', p.Scarf, [-0.079, 1.416, 0.101], [-0.14, 1.271, 0.139], 0.045, 0.025)
  })
  bind('Head', (r) => {
    ring(r, p.Skin, [
      [1.513, 0.054, 0.06, 0.032],
      [1.556, 0.101, 0.098, 0.033],
      [1.639, 0.127, 0.123, 0.018],
      [1.726, 0.122, 0.12],
      [1.772, 0.09, 0.087],
      [1.79, 0.055, 0.058],
    ])
    oval(r, 'Nose', p.Skin, 0, 1.607, 0.142, 0.022, 0.023, 0.024, 8)
    rod(r, 'Mouth', p.Leather, [-0.028, 1.568, 0.135], [0.028, 1.568, 0.135], 0.005)
    for (const d of [-1, 1]) {
      oval(r, 'Ear', p.Skin, 0.124 * d, 1.611, 0, 0.027, 0.045, 0.03)
      oval(r, 'Eye', p.Ink, 0.051 * d, 1.638, 0.132, 0.012, 0.017, 0.009)
      oval(r, 'Eye_light', p.Piping, 0.051 * d, 1.645, 0.14, 0.004, 0.004, 0.003, 6)
      rod(r, 'Brow', p.Hair, [d * 0.026, 1.668, 0.139], [d * 0.077, 1.674, 0.12], 0.007)
    }
    oval(r, 'Hair', p.Hair, 0, 1.687, -0.05, 0.14, 0.137, 0.132)
    if (helmet) {
      ring(r, p.Piping, [
        [1.683, 0.149, 0.168],
        [1.758, 0.153, 0.157],
        [1.816, 0.11, 0.121],
        [1.844, 0.047, 0.044],
      ])
      for (const d of [-1, 1]) {
        oval(r, 'Muff', p.Ink, d * 0.142, 1.636, 0, 0.041, 0.082, 0.073)
        oval(r, 'Disc', p.Jacket, d * 0.166, 1.638, 0, 0.03, 0.063, 0.057)
        oval(r, 'Goggle', p.Leather, 0.069 * d, 1.728, 0.136, 0.076, 0.054, 0.041)
        oval(r, 'Lens', p.Glass, 0.069 * d, 1.729, 0.145, 0.064, 0.046, 0.046)
        oval(r, 'Glint', p.GlowDot, 0.069 * d - 0.014, 1.743, 0.187, 0.022, 0.005, 0.004)
      }
    } else if (cap) {
      ring(r, p.Yoke, [
        [1.698, 0.146, 0.164],
        [1.785, 0.156, 0.155],
        [1.814, 0.111, 0.116],
      ])
      oval(r, 'Shade', p.Ink, 0, 1.7, 0.123, 0.157, 0.014, 0.108)
      oval(r, 'Medal', p.Alloy, 0, 1.749, 0.157, 0.035, 0.03, 0.012)
      for (const d of [-1, 1]) oval(r, 'Whisker', p.Hair, d * 0.023, 1.585, 0.14, 0.031, 0.013, 0.011)
    } else {
      for (let k = 0; k < 11; k++) {
        const a = (TAU * k) / 11
        oval(
          r,
          'Curl',
          p.Hair,
          0.106 * Math.sin(a),
          1.725 + 0.032 * Math.cos(a),
          0.113 * Math.cos(a),
          0.065,
          0.069,
          0.066,
          8
        )
      }
      oval(r, 'Bun', p.Hair, 0, 1.78, -0.146, 0.124, 0.126, 0.122)
      ring(r, p.Scarf, [
        [1.679, 0.149, 0.148],
        [1.708, 0.153, 0.153],
      ])
      for (const d of [-1, 1]) oval(r, 'Stud', p.Alloy, d * 0.133, 1.589, 0.023, 0.012, 0.013, 0.012)
    }
  })
  for (const [i, side] of sides.entries()) {
    const d = i ? -1 : 1,
      x = d * 0.102,
      a = d * 0.248
    joint(side + 'Thigh', 'Hips', x, 0.89)
    joint(side + 'Shin', side + 'Thigh', x, 0.489)
    joint(side + 'Foot', side + 'Shin', x, 0.114)
    joint(side + 'Arm', 'Chest', a, 1.37)
    joint(side + 'Forearm', side + 'Arm', a, 1.08)
    joint(side + 'Hand', side + 'Forearm', a, 0.832)
    bind(
      (y) => blend(side + 'Shin', side + 'Thigh', y, 0.489, 0.073),
      (r) => {
        ring(
          r,
          p.Canvas,
          [
            [0.165, 0.067, 0.067],
            [0.29, 0.081, 0.084],
            [0.423, 0.07, 0.078],
            [0.489, 0.078, 0.086],
            [0.551, 0.083, 0.099],
            [0.712, 0.092, 0.114],
            [0.854, 0.1, 0.113],
            [0.929, 0.088, 0.085],
          ],
          x
        )
        oval(r, 'Knee', p.Ink, x, 0.49, 0.068, 0.071, 0.092, 0.044)
        box(r, 'Pocket', p.Yoke, x + d * 0.083, 0.707, 0.014, 0.037, 0.135, 0.123)
        ring(
          r,
          p.Leather,
          [
            [0.109, 0.084, 0.09],
            [0.235, 0.088, 0.091],
            [0.259, 0.087, 0.094],
          ],
          x
        )
        ring(
          r,
          p.Alloy,
          [
            [0.203, 0.089, 0.093],
            [0.228, 0.089, 0.094],
          ],
          x
        )
      }
    )
    bind(side + 'Foot', (r) => {
      ring(
        r,
        p.Leather,
        [
          [0.035, 0.09, 0.145],
          [0.086, 0.093, 0.146],
          [0.135, 0.079, 0.11, -0.02],
          [0.16, 0.073, 0.085, -0.04],
        ],
        x,
        0.054
      )
      ring(
        r,
        p.Sole,
        [
          [0.001, 0.087, 0.143],
          [0.039, 0.095, 0.152],
        ],
        x,
        0.054
      )
    })
    bind(
      (y) => blend(side + 'Forearm', side + 'Arm', y, 1.08, 0.066),
      (r) => {
        ring(
          r,
          p.Jacket,
          [
            [0.835, 0.052, 0.06],
            [0.977, 0.075, 0.083],
            [1.047, 0.064, 0.07],
            [1.08, 0.073, 0.074],
            [1.13, 0.078, 0.078],
            [1.26, 0.083, 0.086],
            [1.368, 0.1, 0.097],
            [1.413, 0.082, 0.079],
            [1.431, 0.04, 0.045],
          ],
          a
        )
        ring(
          r,
          p.Yoke,
          [
            [1.33, 0.104, 0.099],
            [1.383, 0.101, 0.096],
            [1.424, 0.079, 0.079],
            [1.446, 0.024, 0.024],
          ],
          a
        )
        ring(
          r,
          p.Piping,
          [
            [1.261, 0.09, 0.094],
            [1.301, 0.096, 0.098],
          ],
          a
        )
        ring(
          r,
          p.Ink,
          [
            [0.821, 0.064, 0.064],
            [0.879, 0.067, 0.074],
          ],
          a
        )
      }
    )
    bind(side + 'Hand', (r) => {
      oval(r, 'Glove', p.Leather, a, 0.766, 0.014, 0.054, 0.099, 0.071)
      oval(r, 'Thumb', p.Leather, a - 0.037 * d, 0.779, 0.063, 0.028, 0.055, 0.03)
    })
  }
  const combined = Array.from(parts.values(), (gs) => mergeGeometries(gs))
  const mesh = new T.SkinnedMesh(mergeGeometries(combined, true), [...parts.keys()])
  mesh.name = 'Uniform'
  scene.add(mesh)
  scene.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  scene.animations = clips()
  return scene
}
