import type { Vec3 } from '../schema.mjs'
import type { SetLayout } from './types.mjs'
import { pi, tau, random, V } from './kit.mjs'
export function pencil(s: SetLayout, id: string, p: Vec3, a: number, l: number) {
  s.add(id, 'Sharpened graphite', p, ({ rod }) => {
    const pt = (t: number): Vec3 => [p[0] + Math.cos(a) * t * l, p[1], p[2] + Math.sin(a) * t * l]
    rod(pt(-1.68), pt(0.97), 0.071 * l, '302f2a', 0.071 * l, 6)
    rod(pt(0.97), pt(1.31), 0.071 * l, 'e5b26d', 0.017 * l, 6)
    rod(pt(1.31), pt(1.39), 0.018 * l, '2a231e', 0.002, 6)
    rod(pt(-1.71), pt(-1.6), 0.073 * l, 'c08f46')
  })
}
export function tree(s: SetLayout, id: string, p: Vec3, size: number, seed: number, paper = false) {
  const rng = random(seed),
    trunk = paper ? 'ffeed1' : '6a4934'
  const at = (x: number, y: number, z: number): Vec3 => [p[0] + size * x, p[1] + size * y, p[2] + size * z]
  s.add(id, paper ? 'Cut paper tree' : 'Olive tree', p, ({ rod, grid }) => {
    const branch = (a: Vec3, angle: number, r: number, h: number, depth: number): void => {
      const b: Vec3 = [a[0] + Math.cos(angle) * r, a[1] + h, a[2] + Math.sin(angle) * r]
      rod(
        at(...a),
        at(...b),
        0.012 * size * (depth + 1) ** 1.55,
        trunk,
        0.012 * size * (depth + 0.4) ** 1.55,
        7,
      )
      if (depth > 0) {
        for (let i = 0; i < 3; i++)
          branch(
            b,
            angle + (i - 1) * (1.22 + rng() * 0.9),
            (0.12 + rng() * 0.38) * (1 + depth * 0.18),
            0.15 + rng() * 0.43,
            depth - 1,
          )
      } else
        for (let i = 0; i < (paper ? 9 : 29); i++) {
          const x = b[0] + (rng() - 0.5) * 0.72,
            y = b[1] + (rng() - 0.5) * 0.58,
            z = b[2] + (rng() - 0.5) * 0.66
          const a = rng() * tau,
            t = rng() * 0.26 - 0.09
          const c = paper
            ? 'fff9e8'
            : ['536442', '9b9a57', '6e843f', 'afaa64', '4a572d'][Math.floor(5 * rng())]
          grid(
            2,
            2,
            (u, v) =>
              at(
                x +
                  0.268 * (u - 0.5) * Math.cos(a) -
                  Math.sin(a) * 0.107 * (v - 0.5) * (1 - 0.96 * Math.abs(2 * u - 1)),
                y + t * u + 0.045 * Math.sin(u * pi) - 0.042 * Math.abs(v - 0.5),
                z +
                  0.268 * (u - 0.5) * Math.sin(a) +
                  Math.cos(a) * 0.107 * (v - 0.5) * (1 - 0.96 * Math.abs(2 * u - 1)),
              ),
            c,
          )
        }
    }
    branch([0, 0, 0], 1, 0.12, 0.86, 3)
  })
}
