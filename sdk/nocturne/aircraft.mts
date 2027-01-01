// SPDX-License-Identifier: MIT
import { T, type Palette, group, swatches, oval, rod, shell, spin, TAU } from './forms.mjs'

export const liveries: Record<string, { Paint: string; Flash: string; Ivory: string }> = {
  kestrel: { Paint: '#178581', Flash: '#ff7442', Ivory: '#ffe6b9' },
  oriole: { Paint: '#e67929', Flash: '#75eff0', Ivory: '#ffebc2' },
  veil: { Paint: '#5757a0', Flash: '#eb6094', Ivory: '#c3e5ef' },
}
function rotor(parent: T.Object3D, p: Palette, name: string, x: number, y: number, z: number, count: number) {
  const hub = group(parent, name, x, y, z)
  for (let i = 0; i < count; i++) {
    const blade = group(hub, name + '_vane' + i)
    blade.rotation.z = (TAU * i) / count
    shell(
      blade,
      'Paddle',
      p.Ink,
      [
        [0.08, 0.065, 0.028],
        [0.32, 0.122, 0.039, 0.018],
        [0.75, 0.091, 0.026, 0.11],
        [0.91, 0.056, 0.018, 0.17],
      ],
      8,
      'y'
    )
    shell(
      blade,
      'Painted_tip',
      p.Ivory,
      [
        [0.76, 0.094, 0.029, 0.115],
        [0.92, 0.063, 0.021, 0.17],
        [0.95, 0.038, 0.016, 0.18],
      ],
      8,
      'y'
    )
  }
  shell(hub, 'Cap', p.Flash, [
    [-0.05, 0.168, 0.168],
    [0.08, 0.165, 0.165],
    [0.22, 0.055, 0.055],
  ])
  return hub
}
export function aircraft(id: string) {
  const r = new T.Scene()
  r.name = id
  const p = swatches({
    ...liveries[id],
    Ink: '#18253a',
    Alloy: '#697691',
    Glass: '#185077',
    GlowStripe: '#7deaff',
    GlowAmber: '#ff713b',
  })
  const twin = id === 'oriole',
    swept = id === 'veil',
    single = id === 'kestrel'
  const wheels: T.Group[] = []
  const body = group(r, 'Hull')
  const w = twin ? 0.94 : 0.64
  shell(
    body,
    'Painted_hull',
    p.Paint,
    [
      [-3.88, 0.08, 0.115, 0, 0.46],
      [-3.55, 0.18, 0.22, 0, 0.39],
      [-2.6, 0.29, 0.31, 0, 0.19],
      [-1.1, w * 0.86, w * 0.87],
      [-0.04, w, w],
      [1.45, w, w * 0.95],
      [2.22, w * 0.82, w * 0.78],
      [2.56, w * 0.61, w * 0.59],
      [single ? 2.78 : 2.98, single ? 0.35 : 0.14, single ? 0.34 : 0.14],
    ],
    16
  )
  shell(body, 'Belly', p.Ink, [
    [-3, 0.09, 0.055, 0, 0.13],
    [-1, 0.38, 0.17, 0, -w * 0.63],
    [0.42, w * 0.76, 0.24, 0, -w * 0.8],
    [1.83, w * 0.6, 0.2, 0, -w * 0.72],
    [2.47, 0.15, 0.11, 0, -w * 0.5],
  ])
  const dome = group(r, 'Observatory', 0, w * 0.8, twin ? 1.36 : 0.72)
  shell(dome, 'Rim', p.Ivory, [
    [-1.31, 0.08, 0.09],
    [-0.54, w * 0.78, 0.245],
    [0.64, w * 0.79, 0.23],
    [1.3, 0.18, 0.06],
  ])
  shell(
    dome,
    'Tinted_canopy',
    p.Glass,
    [
      [-1.2, 0.08, 0.1],
      [-0.42, w * 0.73, 0.48],
      [0.38, w * 0.77, 0.54],
      [0.86, w * 0.62, 0.37],
      [1.24, 0.16, 0.09],
    ],
    12
  )
  for (const z of [-0.39, 0.42]) {
    shell(dome, 'Arch', p.Alloy, [
      [z - 0.036, w * 0.787, z < 0 ? 0.504 : 0.55],
      [z + 0.036, w * 0.787, z < 0 ? 0.504 : 0.55],
    ])
  }
  rod(dome, 'Sky_glint', p.GlowStripe, [-0.12, 0.467, -0.36], [-0.12, 0.513, 0.36], 0.018)
  for (const s of [-1, 1]) {
    const wing = group(r, s < 0 ? 'Starboard' : 'Port', 0, twin ? 0.31 : -0.16, 0)
    // Planform silhouettes use the same local drawing frame.
    // Reflect the joined surface across its root without negative node scales.
    const panel = (name: string, mat: T.MeshStandardMaterial, rows: number[][]) => {
      const data = rows.map(([x, z, y, d, h]) => [s * x, d, h, -z, y])
      shell(wing, name, mat, s < 0 ? data.reverse() : data, 10, 'x')
    }
    const end = twin ? 5.9 : swept ? 5.45 : 4.32,
      aft = swept ? -2.81 : twin ? -0.61 : -0.19
    panel('Wing', p.Paint, [
      [0.24, 0, 0, swept ? 2.26 : 1.19, 0.235],
      [1.36, swept ? -0.51 : 0.17, 0, swept ? 1.92 : 1.09, 0.19],
      [end - 0.81, aft + 0.23, 0.3, 0.735, 0.113],
      [end, aft, 0.49, 0.39, 0.054],
    ])
    panel('Sunburst', p.Ivory, [
      [end - 1.07, aft + 0.3, 0.237, 0.82, 0.143],
      [end - 0.52, aft + 0.15, 0.374, 0.655, 0.115],
    ])
    panel('Wingtip', p.Flash, [
      [end - 0.52, aft + 0.15, 0.374, 0.655, 0.115],
      [end, aft, 0.49, 0.42, 0.066],
      [end + 0.13, aft - 0.09, swept ? 1.14 : 0.55, 0.18, 0.04],
    ])
    oval(
      wing,
      'Beacon',
      s < 0 ? p.GlowAmber : p.GlowStripe,
      s * (end + 0.13),
      swept ? 1.14 : 0.55,
      aft,
      0.068,
      0.066,
      0.125
    )
    for (let i = 0; i < (twin ? 5 : 2); i++) {
      const z = twin ? -0.94 + 0.432 * i : -0.75 + i * 0.44
      oval(body, 'Cabin_trim', p.Ink, s * w * (z < -0.5 ? 0.914 : 0.986), 0.074, z, 0.067, 0.134, 0.159)
      oval(body, 'Cabin_window', p.GlowStripe, s * w * (z < -0.5 ? 0.954 : 1.023), 0.074, z, 0.051, 0.09, 0.121)
    }
    rod(body, 'Sweep', p.Ivory, [s * 0.203, 0.33, -3.34], [s * w * 0.962, -0.153, -0.34], 0.032, 0.058)
    if (!swept)
      panel('Tailplane', p.Ivory, [
        [0.06, -3, 0.47, 0.71, 0.097],
        [1.43, -3.36, 0.59, 0.36, 0.07],
        [1.64, -3.52, 0.7, 0.14, 0.042],
      ])
    if (twin || swept) {
      const x = s * (twin ? 2.33 : 1.34),
        y = twin ? 0.38 : 0.036,
        z = twin ? 0 : -1.1
      const pod = group(r, s < 0 ? 'Left_pod' : 'Right_pod', x, y, z)
      shell(pod, 'Casing', p.Ivory, [
        [-1.4, 0.11, 0.14],
        [-0.74, 0.42, 0.4],
        [0.83, 0.465, 0.455],
        [1.07, 0.36, 0.355],
      ])
      shell(pod, 'Collar', p.Ink, [
        [0.73, 0.484, 0.47],
        [0.93, 0.468, 0.455],
        [1.09, 0.37, 0.363],
      ])
      if (twin) wheels.push(rotor(pod, p, 'Rotor_' + (s < 0 ? 'A' : 'B'), 0, 0, 1.165, 4))
      else {
        oval(pod, 'Lantern', p.GlowStripe, 0, 0, -1.41, 0.132, 0.148, 0.08)
        oval(pod, 'Pearl', p.Flash, 0, 0, 1.11, 0.355, 0.345, 0.168)
      }
    }
  }
  if (single) {
    shell(body, 'Cowling', p.Ink, [
      [2.24, 0.54, 0.52],
      [2.5, 0.495, 0.49],
      [2.79, 0.372, 0.374],
    ])
    shell(body, 'Ring', p.Ivory, [
      [2.32, 0.54, 0.527],
      [2.45, 0.52, 0.512],
    ])
    wheels.push(rotor(r, p, 'Rotor_A', 0, 0, 2.87, 3))
  }
  for (const s of single ? [0] : [-1, 1]) {
    const fin = group(
      r,
      'Pennant',
      s * (twin ? 1.29 : swept ? 1.34 : 0),
      swept ? 0 : 0.32,
      swept ? -1.24 : -3.07
    )
    fin.rotation.z = -s * 0.27
    shell(
      fin,
      'Tail',
      p.Paint,
      [
        [0, 0.125, 0.965],
        [0.73, 0.098, 0.62, 0, 0.18],
        [1.46, 0.07, 0.33, 0, 0.565],
      ],
      8,
      'y'
    )
    shell(
      fin,
      'Tip',
      p.Flash,
      [
        [1.07, 0.101, 0.52, 0, 0.36],
        [1.54, 0.072, 0.295, 0, 0.614],
        [1.62, 0.043, 0.19, 0, 0.644],
      ],
      8,
      'y'
    )
    oval(fin, 'Emblem', p.Ivory, 0, 0.775, -0.2, 0.114, 0.23, 0.24)
  }
  if (swept) wheels.push(group(r, 'Signal', 0, 1.12, 0.7))
  if (swept) oval(wheels[0], 'Signal_light', p.GlowStripe, 0, 0, 0, 0.053, 0.048, 0.053)
  r.animations = [
    swept
      ? new T.AnimationClip('Pulse', 2, [
          new T.VectorKeyframeTrack('Signal.scale', [0, 1, 2], [0.3, 0.3, 0.3, 1.3, 1.3, 1.3, 0.3, 0.3, 0.3]),
        ])
      : new T.AnimationClip(
          'Spin',
          0.6,
          wheels.map((o, i) =>
            spin(
              o.name,
              [0, 0, 1],
              [0, 0.25, 0.5, 0.75, 1].map((t) => t * TAU * (i ? -1 : 1)),
              0.6
            )
          )
        ),
  ]
  return r
}
