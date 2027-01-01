import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Material as CostaMaterial} from 'three'
// Nido bathroom • original CC0 designs. Metres with the fixing plane at z=0.
import * as T from 'three'
import { m as villa, group, mesh, box, cyl, lathe, beam, curve, vase } from './villa-kit.mjs'
import { finish } from './street-kit.mjs'
import { sides, seq, mix, sheet } from './cars-kit.mjs'
export { T, group, mesh, box, cyl, lathe, beam, curve, vase, sides, seq, mix, sheet }
export const { sin, cos, PI } = Math
export const m = {
  ...villa,
  brass: finish('Champagne brass', 0xe1b677, 0.285, 0.619),
  trim: finish('Satin bronze', 0x996944, 0.346, 0.536),
  pearl: finish('Pearl porcelain', 0xfaf6eb, 0.176),
  glacier: finish('Vitreous white', 0xe9e6dc, 0.251),
  stone: finish('Silver travertine', 0xe4d3b7, 0.46, 0.026, 'stone'),
  wood: finish('Smoked oak', 0x734832, 0.463, 0, 'oak'),
  petrol: finish('Petrol glaze', 0x345f61, 0.237),
  accent: finish('Sage glaze', 0x41696a, 0.238),
  deep: finish('Reef glaze', 0x2f5558, 0.261),
  soap: finish('Amber resin', 0x874b2c, 0.169),
  towel: finish('Pearl terry', 0xeae0cf, 0.934, 0, 'linen', { side: T.DoubleSide }),
  stripe: finish('Cypress jacquard', 0x396366, 0.84, 0, 'linen', { side: T.DoubleSide }),
  edge: finish('Polished glass edge', 0x73928f, 0.163, 0.26),
  screen: finish('Low iron glass', 0x9dcac9, 0.091, 0.083, null, {
    opacity: 0.136,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  }),
  mirror: finish('Silvered mirror', 0xb4c9c5, 0.107, 0.415),
  light: finish('Opal diffuser', 0xfff8dd, 0.219, 0, null, { emissive: 0xffdeb6 }),
}
export function disc(g:CostaObject3D, mat:CostaMaterial, x:number, y:number, z:number, r:number, d:number, n = 16) {
  const o = cyl(g, mat, x, y, z, r, d, r, n)
  o.rotation.x = PI / 2
  return o
}
export function ring(g:CostaObject3D, mat:CostaMaterial, x:number, y:number, z:number, r:number, b:number, n = 20) {
  return mesh(g, mat, new T.TorusGeometry(r, b, 5, n), x, y, z)
}
// Superellipse sections with independent widths, depths and centres. The
// ordered meridian traverses the underside, outside, lip and inner cavity.
export function vessel(g:CostaObject3D, mat:CostaMaterial, rows:number[][], n = 32, shape = 0.8) {
  const pow = (v:number, k:number) => Math.sign(v) * Math.abs(v) ** k
  return sheet(g, mat, seq(n, 0, PI * 2), rows, (a, [w, h, d, z, p = shape]) => [
    w * pow(sin(a), p),
    h,
    z + d * pow(cos(a), p),
  ])
}
export function bottle(g:CostaObject3D, x:number, y:number, z:number, s:number, mat:CostaMaterial, compact:CostaDetail, pump = false) {
  const b = group(g, 'Stoneware vessel', x, y, z)
  b.scale.setScalar(s)
  const line = compact
    ? [
        [0, 0],
        [0.034, 0],
        [0.034, 0.123],
        [0.016, 0.142],
        [0, 0.142],
      ]
    : [
        [0, 0],
        [0.031, 0],
        [0.035, 0.006],
        [0.035, 0.114],
        [0.033, 0.126],
        [0.018, 0.138],
        [0.015, 0.141],
        [0, 0.141],
      ]
  lathe(b, mat, 0, 0, 0, line, compact ? 7 : 14)
  cyl(b, m.brass, 0, 0.153, 0, 0.018, 0.028, 0.018, compact ? 6 : 12)
  if (!compact) {
    cyl(b, m.glacier, 0, 0.075, 0, 0.036, 0.047, 0.036, 14)
    box(b, m.trim, 0, 0.075, 0.036, 0.026, 0.004, 0.0015)
    for (const i of [-1, 1]) box(b, m.trim, 0, 0.075 + i * 0.008, 0.036, 0.014, 0.001, 0.0015)
    cyl(b, m.trim, 0, 0.141, 0, 0.0187, 0.003, 0.0187, 12)
  }
  if (pump) {
    cyl(b, m.dark, 0, 0.173, 0, 0.006, 0.021, 0.006, compact ? 5 : 10)
    box(b, m.brass, 0.018, 0.187, 0, 0.058, 0.012, 0.013, compact ? 0 : 0.003)
  }
}
