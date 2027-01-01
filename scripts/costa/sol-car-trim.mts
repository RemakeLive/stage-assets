import type * as T from "three"
import type {CarPalette} from "./cars-kit.mjs"
import type {Bodywork} from "./sol-cars.mjs"
import { seq, sides, mix, sheet, box } from './cars-kit.mjs'

const { sin, cos, PI } = Math

// Trim follows the same curved sections as the underlying bumper.
export function valance(g:T.Group, m:CarPalette, { estate, lite, face, side, L, cross }:Bodywork, end:number) {
  const front = end > 0
  const patch = (mat:T.Material, s:number, rows:number[][], d = 0.014) =>
    sheet(g, mat, rows, [0, 1], ([x, a, b], t) => face(end, s * x, mix(a, b, t), d), s * end < 0)
  const belt = (mat:T.Material, ts:number[], d:number) => sheet(g, mat, cross, ts, (u, t) => face(end, u, t, d), !front)
  belt(m.gloss, [0, estate ? 0.141 : 0.103], 0.016)
  if (!lite) belt(m.smoke, [0.021, 0.064], 0.024)
  function ring(mat:T.Material, s:number, u:number, t:number, w:number, h:number, profile:number[][], n = 24, power = 1) {
    const sq = (x:number) => Math.sign(x) * Math.abs(x) ** power
    sheet(
      g,
      mat,
      seq(n, 0, 2 * PI),
      profile,
      (a, [r, d]) => face(end, s * (u + w * r * sq(cos(a))), t + h * r * sq(sin(a)), d),
      s * end < 0,
    )
  }
  // Rounded central air intake and inset, upraked side channels.
  if (front && !estate) {
    ring(
      m.gloss,
      1,
      0,
      0.393,
      0.59,
      0.288,
      [
        [1, 0.024],
        [0, 0.024],
      ],
      lite ? 12 : 40,
      0.667,
    )
    if (!lite) {
      ring(
        m.smoke,
        1,
        0,
        0.393,
        0.59,
        0.288,
        [
          [1.021, 0.009],
          [1, 0.032],
          [0.944, 0.035],
          [0.915, 0.023],
        ],
        40,
        0.667,
      )
      for (const t of seq(7, 0.196, 0.569)) {
        const u = 0.547 * (1 - Math.abs((t - 0.393) / 0.279) ** 3) ** (1 / 3)
        patch(
          m.smoke,
          1,
          seq(8, -u, u).map(x => [x, t, t + 0.014]),
          0.031,
        )
      }
    }
  }
  if (front && estate) {
    belt(m.gloss, [0.691, 0.867], 0.019)
    for (const s of sides) {
      patch(
        m.gloss,
        s,
        [
          [0, 0.182, 0.608],
          [0.381, 0.184, 0.607],
          [0.51, 0.222, 0.567],
          [0.585, 0.266, 0.361],
        ],
        0.022,
      )
      if (!lite) {
        patch(
          m.alloy,
          s,
          [
            [0, 0.561, 0.586],
            [0.384, 0.561, 0.586],
            [0.51, 0.511, 0.536],
            [0.556, 0.407, 0.438],
          ],
          0.029,
        )
        for (const t of seq(5, 0.236, 0.471))
          patch(
            m.smoke,
            s,
            [
              [0, t, t + 0.013],
              [0.328, t, t + 0.014],
              [0.518, t + 0.013, t + 0.029],
            ],
            0.029,
          )
        patch(
          m.alloy,
          s,
          [
            [0, 0.711, 0.748],
            [0.361, 0.711, 0.748],
            [0.524, 0.741, 0.764],
          ],
          0.027,
        )
      }
    }
  }
  for (const s of sides) {
    const wrap = (mat:T.Material, rows:number[][], d:number) =>
      sheet(
        g,
        mat,
        rows,
        [0, 1],
        ([z, a, b], v) => {
          const t = mix(a, b, v)
          if (z < 0) return face(end, s * (1 + z), t, d)
          const p = side(s, end * (L - z), t, d * 0.667)
          p[2] += d * end * 0.824
          return p
        },
        s * end < 0,
      )
    if (!lite) {
      const trim = estate ? 0.141 : 0.103
      wrap(
        m.gloss,
        [
          [-0.04, 0, trim],
          [0, 0, trim],
          [0.074, 0, trim],
          [0.144, 0, trim],
          [0.25, 0, trim * 0.826],
          [0.421, 0, 0.048],
        ],
        0.018,
      )
    }
    if (front && !estate) {
      // Projector pods set into the convex upper cheeks.
      const cell = (mat:T.Material, profile:number[][]) => ring(mat, s, 0.749, 0.734, 0.147, 0.187, profile, lite ? 10 : 28)
      cell(m.gloss, [
        [1, 0.018],
        [0, 0.018],
      ])
      cell(
        m.led,
        lite
          ? [
              [0.83, 0.042],
              [0, 0.051],
            ]
          : [
              [0.852, 0.043],
              [0.746, 0.046],
            ],
      )
      if (!lite) {
        cell(m.alloy, [
          [1.031, 0.009],
          [1.014, 0.022],
          [0.95, 0.037],
          [0.921, 0.036],
        ])
        cell(m.gloss, [
          [0.948, 0.036],
          [0.861, 0.046],
          [0.819, 0.036],
        ])
        cell(m.smoke, [
          [0.748, 0.045],
          [0.702, 0.023],
          [0.478, 0.027],
        ])
        cell(m.alloy, [
          [0.47, 0.028],
          [0.424, 0.042],
          [0.318, 0.044],
        ])
        cell(m.led, [
          [0.319, 0.043],
          [0.294, 0.049],
          [0, 0.057],
        ])
        patch(
          m.gloss,
          s,
          [
            [0.689, 0.234, 0.318],
            [0.747, 0.177, 0.406],
            [0.873, 0.164, 0.464],
            [0.932, 0.191, 0.461],
            [0.961, 0.315, 0.425],
          ],
          0.021,
        )
        for (const t of [0.248, 0.33])
          patch(
            m.smoke,
            s,
            [
              [0.746, t, t + 0.023],
              [0.867, t + 0.041, t + 0.062],
              [0.941, t + 0.058, t + 0.079],
            ],
            0.031,
          )
        wrap(
          m.gloss,
          [
            [-0.047, 0.566, 0.604],
            [0, 0.589, 0.654],
            [0.082, 0.619, 0.686],
            [0.146, 0.667, 0.703],
            [0.266, 0.748, 0.761],
          ],
          0.015,
        )
        wrap(
          m.led,
          [
            [-0.031, 0.589, 0.608],
            [0, 0.611, 0.641],
            [0.084, 0.647, 0.671],
            [0.158, 0.688, 0.707],
          ],
          0.023,
        )
      }
    } else if (front) {
      const lamp = [
        [0.456, 0.687, 0.864],
        [0.572, 0.652, 0.882],
        [0.858, 0.662, 0.896],
        [0.978, 0.721, 0.898],
      ]
      patch(m.gloss, s, lamp, 0.023)
      patch(
        m.led,
        s,
        lamp.map(([u, a, b]) => [u, b - 0.059, b - 0.018]),
        0.041,
      )
      if (!lite) {
        for (const u of [0.556, 0.679, 0.803]) {
          const optic = (mat:T.Material, profile:number[][]) => ring(mat, s, u, 0.743, 0.051, 0.057, profile, 16, 0.421)
          optic(m.alloy, [
            [1, 0.024],
            [0.91, 0.038],
            [0.631, 0.039],
          ])
          optic(m.smoke, [
            [0.644, 0.039],
            [0.549, 0.031],
          ])
          optic(m.led, [
            [0.559, 0.036],
            [0, 0.044],
          ])
        }
        patch(
          m.led,
          s,
          [
            [0.876, 0.734, 0.789],
            [0.914, 0.743, 0.824],
            [0.963, 0.75, 0.819],
          ],
          0.037,
        )
        patch(
          m.gloss,
          s,
          [
            [0.677, 0.197, 0.243],
            [0.768, 0.148, 0.461],
            [0.907, 0.164, 0.564],
            [0.949, 0.191, 0.554],
          ],
          0.015,
        )
        patch(
          m.smoke,
          s,
          [
            [0.785, 0.211, 0.365],
            [0.885, 0.212, 0.419],
            [0.937, 0.25, 0.431],
          ],
          0.022,
        )
        patch(
          m.led,
          s,
          [
            [0.818, 0.258, 0.306],
            [0.919, 0.293, 0.339],
          ],
          0.029,
        )
        wrap(
          m.gloss,
          [
            [-0.049, 0.695, 0.895],
            [0, 0.72, 0.899],
            [0.067, 0.727, 0.894],
            [0.129, 0.754, 0.874],
            [0.284, 0.851, 0.871],
          ],
          0.022,
        )
        wrap(
          m.led,
          [
            [-0.061, 0.839, 0.88],
            [0, 0.844, 0.878],
            [0.103, 0.844, 0.868],
            [0.241, 0.852, 0.863],
          ],
          0.032,
        )
      }
    } else if (estate) {
      const lens = [
        [0.411, 0.695, 0.846],
        [0.619, 0.665, 0.838],
        [0.787, 0.602, 0.893],
        [0.924, 0.526, 0.926],
        [0.977, 0.553, 0.914],
      ]
      patch(m.gloss, s, lens, 0.017)
      patch(
        m.red,
        s,
        lens.map(([x, a, b]) => [x, a + 0.031, b - 0.021]),
        0.027,
      )
      patch(
        m.tail,
        s,
        lens.map(([x, a, b]) => [x, b - 0.104, b - 0.048]),
        0.042,
      )
      if (!lite) {
        patch(
          m.tail,
          s,
          [
            [0.732, 0.678, 0.706],
            [0.892, 0.584, 0.641],
            [0.942, 0.651, 0.796],
          ],
          0.041,
        )
        patch(
          m.led,
          s,
          [
            [0.467, 0.714, 0.731],
            [0.692, 0.708, 0.726],
          ],
          0.034,
        )
        wrap(
          m.gloss,
          [
            [-0.051, 0.55, 0.921],
            [0, 0.592, 0.917],
            [0.067, 0.626, 0.911],
            [0.132, 0.667, 0.898],
            [0.271, 0.814, 0.887],
          ],
          0.019,
        )
        wrap(
          m.red,
          [
            [-0.076, 0.577, 0.893],
            [0, 0.633, 0.892],
            [0.084, 0.701, 0.887],
            [0.239, 0.832, 0.869],
          ],
          0.026,
        )
        wrap(
          m.tail,
          [
            [-0.065, 0.811, 0.862],
            [0, 0.814, 0.856],
            [0.086, 0.831, 0.867],
            [0.193, 0.844, 0.859],
          ],
          0.036,
        )
        patch(
          m.red,
          s,
          [
            [0.69, 0.208, 0.252],
            [0.909, 0.226, 0.271],
          ],
          0.016,
        )
        patch(
          m.smoke,
          s,
          [
            [0, 0.063, 0.187],
            [0.431, 0.063, 0.18],
            [0.632, 0.084, 0.147],
          ],
          0.033,
        )
        patch(
          m.gloss,
          s,
          [
            [0.582, 0.165, 0.18],
            [0.614, 0.142, 0.167],
            [0.694, 0.187, 0.211],
            [0.741, 0.278, 0.295],
          ],
          0.024,
        )
      }
    } else {
      for (const [u, r] of [
        [0.706, 1],
        [0.443, 0.729],
      ]) {
        const tail = (mat:T.Material, profile:number[][]) => ring(mat, s, u, 0.728, 0.139 * r, 0.144 * r, profile, lite ? 8 : 24)
        tail(m.gloss, [
          [1, 0.019],
          [0, 0.016],
        ])
        tail(
          m.tail,
          lite
            ? [
                [0.827, 0.037],
                [0, 0.039],
              ]
            : [
                [0.808, 0.042],
                [0.583, 0.044],
              ],
        )
        if (!lite) {
          tail(m.smoke, [
            [1, 0.019],
            [0.964, 0.027],
            [0.913, 0.031],
          ])
          tail(m.red, [
            [0.929, 0.031],
            [0.813, 0.042],
            [0.681, 0.043],
          ])
          tail(m.red, [
            [0.592, 0.043],
            [0.487, 0.038],
            [0, 0.044],
          ])
        }
      }
      if (!lite) {
        const exhaust = (mat:T.Material, profile:number[][]) => ring(mat, s, 0.737, 0.174, 0.091, 0.074, profile, 20)
        patch(
          m.gloss,
          s,
          [
            [0.448, 0.048, 0.131],
            [0.616, 0.032, 0.262],
            [0.834, 0.041, 0.293],
            [0.939, 0.051, 0.152],
          ],
          0.022,
        )
        exhaust(m.alloy, [
          [1, 0.022],
          [0.991, 0.084],
          [0.914, 0.086],
          [0.839, 0.052],
        ])
        exhaust(m.black, [
          [0.84, 0.051],
          [0, 0.044],
        ])
        patch(
          m.red,
          s,
          [
            [0.718, 0.39, 0.414],
            [0.922, 0.416, 0.444],
          ],
          0.016,
        )
        wrap(
          m.tail,
          [
            [-0.044, 0.711, 0.749],
            [0, 0.715, 0.751],
            [0.084, 0.743, 0.792],
            [0.173, 0.784, 0.804],
          ],
          0.017,
        )
      }
    }
  }
  if (!front && !lite) {
    if (!estate) {
      belt(m.gloss, [0.051, 0.158], 0.028)
      patch(
        m.gloss,
        1,
        [
          [-0.638, 0.054, 0.215],
          [-0.446, 0.043, 0.284],
          [0, 0.017, 0.32],
          [0.446, 0.043, 0.284],
          [0.638, 0.054, 0.215],
        ],
        0.029,
      )
      for (const x of seq(5, -0.422, 0.422))
        box(g, m.smoke, face(end, x, 0.127, 0.041), [0.014, 0.107, 0.058], [0.311, 0, 0])
      for (const s of sides)
        patch(
          m.smoke,
          s,
          [
            [0, 0.271, 0.283],
            [0.357, 0.251, 0.264],
            [0.52, 0.195, 0.214],
          ],
          0.044,
        )
      patch(
        m.tail,
        1,
        [
          [-0.216, 0.896, 0.921],
          [0, 0.897, 0.922],
          [0.216, 0.896, 0.921],
        ],
        0.021,
      )
    } else {
      patch(
        m.alloy,
        1,
        seq(8, -0.62, 0.62).map(x => [x, 0.623, 0.646]),
        0.024,
      )
      patch(
        m.gloss,
        1,
        seq(6, -0.191, 0.191).map(x => [x, 0.605, 0.624]),
        0.027,
      )
      box(g, m.smoke, face(-1, 0, 0.616, 0.033), [0.118, 0.027, 0.026])
      box(g, m.gloss, face(-1, 0, 0.616, 0.046), [0.024, 0.017, 0.006])
      for (const s of sides) {
        const seam = [
          [0.292, 0.386],
          [0.305, 0.55],
          [0.326, 0.604],
          [0.375, 0.641],
          [0.512, 0.664],
          [0.601, 0.675],
          [0.714, 0.703],
          [0.883, 0.745],
          [0.91, 0.763],
          [0.955, 0.742],
          [0.978, 0.736],
          [0.992, 0.726],
          [1, 0.717],
        ]
        sheet(g, m.gloss, seam, [0, 0.008], ([t, u], v) => face(end, (u + v) * s, t, 0.009), s < 0)
      }
      patch(
        m.gloss,
        1,
        seq(12, -0.403, 0.403).map(x => [x, 0.288, 0.296]),
        0.009,
      )
    }
  }
  const plateT = front ? 0.371 : estate ? 0.472 : 0.498
  if (lite) {
    box(g, m.alloy, face(end, 0, plateT, 0.056), [0.453, 0.122, 0.024])
    return
  }
  {
    const t = plateT
    box(g, m.gloss, face(end, 0, t, 0.044), [0.466, 0.132, 0.02])
    box(g, m.alloy, face(end, 0, t, 0.057), [0.441, 0.112, 0.011])
    for (const x of [-0.185, 0.185]) {
      const pos = face(end, 0, t, 0.065)
      pos[0] = x
      box(g, m.smoke, pos, [0.012, 0.012, 0.006])
    }
  }
}
