import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Group as CostaGroup} from 'three'
import { group, box, cyl, beam, disc, ring, vessel, m, sides } from './nido-bath-kit.mjs'

export function toilet(root:CostaGroup, compact:CostaDetail=false) {
  const n = compact ? 20 : 36
  const casting = group(root, 'Wall mount and bowl')
  const boss = group(casting, 'Hidden carrier')
  box(boss, m.glacier, 0, 0.265, 0.08, 0.329, 0.284, 0.16, compact ? 0 : 0.024)
  // Sweeping cast underside transitions into a return rim, continuing down
  // into the trap so the fixture can also be filmed with an open lid.
  const rows = compact
    ? [
        [0, 0.113, 0, 0.278],
        [0.122, 0.113, 0.212, 0.278],
        [0.175, 0.165, 0.273, 0.317],
        [0.202, 0.395, 0.316, 0.326],
        [0.191, 0.41, 0.309, 0.326],
        [0.126, 0.409, 0.157, 0.442],
        [0.101, 0.261, 0.151, 0.44],
        [0, 0.237, 0, 0.41],
      ]
    : [
        [0, 0.113, 0, 0.276],
        [0.109, 0.113, 0.209, 0.277],
        [0.137, 0.121, 0.235, 0.296],
        [0.156, 0.147, 0.256, 0.316],
        [0.173, 0.192, 0.275, 0.337],
        [0.189, 0.247, 0.294, 0.343],
        [0.197, 0.302, 0.305, 0.339],
        [0.202, 0.366, 0.316, 0.326],
        [0.202, 0.393, 0.317, 0.326],
        [0.199, 0.404, 0.315, 0.326],
        [0.19, 0.41, 0.309, 0.326],
        [0.154, 0.41, 0.206, 0.416, 0.84],
        [0.142, 0.405, 0.191, 0.425, 0.87],
        [0.14, 0.39, 0.189, 0.425, 0.87],
        [0.146, 0.378, 0.192, 0.42, 0.87],
        [0.134, 0.347, 0.179, 0.417, 0.88],
        [0.106, 0.284, 0.139, 0.422, 0.91],
        [0.078, 0.255, 0.101, 0.401],
        [0.05, 0.221, 0.059, 0.387],
        [0, 0.215, 0, 0.387],
      ]
  vessel(casting, m.pearl, rows, n, 0.634)
  if (!compact) cyl(casting, m.mirror, 0, 0.25, 0.405, 0.071, 0.004, 0.071, 24).scale.z = 1.26

  const console = group(casting, 'Rear wash housing')
  box(console, m.glacier, 0, 0.437, 0.106, 0.37, 0.078, 0.178, compact ? 0 : 0.024)
  box(console, m.pearl, 0, 0.478, 0.104, 0.367, 0.023, 0.17, compact ? 0 : 0.011)
  box(console, m.dark, 0, 0.461, 0.191, 0.278, 0.01, 0.011)
  for (const s of sides) {
    const button = group(console, 'Bidet dial', s * 0.184, 0.443, 0.109, (s * Math.PI) / 2)
    disc(button, m.trim, 0, 0, 0.007, 0.026, 0.018, compact ? 8 : 18)
    disc(button, m.brass, 0, 0, 0.018, 0.023, 0.014, compact ? 8 : 18)
    if (!compact) {
      ring(button, m.light, 0, 0, 0.025, 0.016, 0.0017, 14)
      box(button, m.dark, 0, 0.014, 0.027, 0.002, 0.008, 0.002)
      beam(console, m.trim, [0.079 * s, 0.439, 0.212], [0.154 * s, 0.439, 0.212], 0.012, 0.012, 10)
      box(console, m.glacier, 0.116 * s, 0.443, 0.193, 0.037, 0.042, 0.041, 0.007)
    }
  }
  if (!compact) {
    for (let i = 0; i < 15; i++) box(console, m.mirror, 0, 0.49, 0.041 + i * 0.005, 0.14, 0.0015, 0.002)
    for (let i = 0; i < 3; i++)
      disc(console, i === 0 ? m.light : m.deep, -0.127 + 0.016 * i, 0.443, 0.196, 0.004, 0.002, 8)
    box(console, m.dark, 0.122, 0.49, 0.077, 0.089, 0.003, 0.031, 0.001)
    for (const x of [0.097, 0.122, 0.147]) disc(console, m.light, x, 0.492, 0.077, 0.004, 0.002, 8).rotation.x = 0
    disc(casting, m.glacier, 0, 0.345, 0.256, 0.027, 0.021, 18)
    disc(casting, m.trim, 0, 0.346, 0.269, 0.009, 0.012, 12)
  }
  // Local X is the hinge axis. Negative rotation opens the seat and lid.
  const seat = group(root, 'Seat ring', 0, 0.429, 0.203)
  const section = compact
    ? [
        [0.175, -0.012, 0.207],
        [0.19, 0.012, 0.221],
        [0.122, 0.012, 0.16],
        [0.122, -0.012, 0.16],
        [0.175, -0.012, 0.207],
      ]
    : [
        [0.173, -0.012, 0.209],
        [0.184, -0.009, 0.218],
        [0.19, 0.004, 0.222],
        [0.181, 0.012, 0.214],
        [0.164, 0.016, 0.198],
        [0.132, 0.013, 0.169],
        [0.122, 0.007, 0.157],
        [0.121, -0.011, 0.157],
        [0.173, -0.012, 0.209],
      ]
  vessel(
    seat,
    m.glacier,
    section.map(([w, h, d]) => [w, h, d, 0.216]),
    n,
    0.853,
  )
  for (const s of sides) box(seat, m.trim, s * 0.129, -0.015, 0.274, 0.023, 0.009, 0.053)
  const lid = group(root, 'Soft close lid', 0, 0.461, 0.204)
  const cover = compact
    ? [
        [0, -0.009, 0],
        [0.19, -0.009, 0.226],
        [0.187, 0.013, 0.226],
        [0, 0.02, 0],
      ]
    : [
        [0, -0.012, 0],
        [0.173, -0.012, 0.212],
        [0.188, -0.01, 0.224],
        [0.194, -0.005, 0.228],
        [0.193, 0.006, 0.228],
        [0.187, 0.013, 0.222],
        [0.143, 0.017, 0.174],
        [0, 0.019, 0],
      ]
  vessel(
    lid,
    m.pearl,
    cover.map(([w, h, d]) => [w, h, d, 0.219]),
    n,
    0.747,
  )
  if (!compact) {
    for (const s of sides) {
      box(lid, m.glacier, s * 0.123, -0.015, 0.242, 0.023, 0.007, 0.046, 0.003)
      // The lid and ring each have hinge tongues joining the rear spindle.
      box(lid, m.pearl, s * 0.097, -0.002, 0.032, 0.045, 0.024, 0.071, 0.008)
      box(seat, m.glacier, s * 0.059, -0.004, 0.029, 0.028, 0.019, 0.049, 0.007)
    }
    vessel(
      lid,
      m.trim,
      [
        [0.173, -0.0123, 0.212, 0.219],
        [0.189, -0.0107, 0.225, 0.219],
        [0.192, -0.007, 0.227, 0.219],
      ],
      n,
      0.747,
    )
  }

  const flush = group(root, 'Dual volume flush plate', 0, 1.032, 0)
  box(flush, m.brass, 0, 0, 0.006, 0.251, 0.164, 0.012, compact ? 0 : 0.006)
  box(flush, m.stone, 0, 0, 0.013, 0.241, 0.154, 0.008, compact ? 0 : 0.004)
  for (const [x, r] of [
    [-0.046, 0.048],
    [0.054, 0.033],
  ]) {
    disc(flush, m.dark, x, 0, 0.018, r + 0.003, 0.005, compact ? 9 : 24)
    disc(flush, m.brass, x, 0, 0.022, r, 0.006, compact ? 9 : 24)
    if (!compact) ring(flush, m.trim, x, 0, 0.025, r - 0.004, 0.0011, 22)
  }
}
