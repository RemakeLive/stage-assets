import type { Object3D as CostaObject3D, Material as CostaMaterial } from 'three'
// Estudio Forma. Pale limestone, glazed bricks and oil-rubbed bronze.
import * as T from 'three'
import { group, mesh, box, cyl, beam, pi, m } from './villa-kit.mjs'
import { finish } from './street-kit.mjs'
export { T, group, mesh, box, cyl, beam, pi, m }
export const pale = finish('Veta limestone', 0xf0dbc0, 0.67, 0, 'stone')
export const sand = finish('Buena terrazzo', 0xe4d5c4, 0.56, 0, 'terrazzo')
export const red = finish('Fired loam', 0xc86642, 0.67, 0, 'fired')
export const buff = finish('Salmon clay', 0xe38f65, 0.69, 0, 'fired')
export const oxide = finish('Oxidised copper', 0x205057, 0.34, 0.31)
export const ink = finish('Bronzed blue', 0x243539, 0.42, 0.38)
export const amber = finish('Oiled ash', 0xb67a4d, 0.48, 0, 'oak')
export const metal = finish('Matte nickel', 0x969f9d, 0.37, 0.59)
export const ribbon = finish('Etched ceramic', 0x68a39e, 0.38, 0, 'fired')
export const opal = finish('Backlit ivory', 0xffeacc, 0.37, 0, null, {
  emissive: 0xffce88,
  emissiveIntensity: 0.67,
})
export const window = finish('Recessed smoked glazing', 0x457075, 0.17, 0.32)
export const cream = finish('Mount board', 0xf8f0dc, 0.68)
export const paper = finish('Cotton paper', 0xfffcf5, 0.74)
export const brass = finish('Brushed champagne', 0xe6b76c, 0.33, 0.58)
export const sun = finish('Saffron enamel', 0xf9ab28, 0.44, 0.14)
export const mint = finish('Pool enamel', 0x69bbaf, 0.31, 0.13)
export const aqua = finish('Cool LED', 0xc7f9eb, 0.34, 0.06, null, { emissive: 0x8be5cd })
export const black = finish('Carbon', 0x242628, 0.62, 0, 'rubber')
export const glass = finish('Coated storefront', 0xb5dad8, 0.13, 0.16, null, {
  transparent: true,
  opacity: 0.139,
  depthWrite: false,
  side: T.DoubleSide,
})
export const signFace = finish('Mineral screen', 0x1f2933, 0.15, 0.14)

// Flat strokes stay legible at the width of a pedestrian sign.
export function stroke(
  g: CostaObject3D,
  mat: CostaMaterial,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  z: number,
  w: number,
  d = 0.007,
) {
  box(
    g,
    mat,
    (x1 + x2) / 2,
    (y1 + y2) / 2,
    z,
    Math.hypot(x2 - x1, y2 - y1) + w * 0.35,
    w,
    d,
  ).rotation.z = Math.atan2(y2 - y1, x2 - x1)
}
export function disc(
  g: CostaObject3D,
  mat: CostaMaterial,
  x: number,
  y: number,
  z: number,
  r: number,
  h = 0.012,
  n = 14,
) {
  return (cyl(g, mat, x, y, z, r, h, r, n).rotation.x = pi / 2)
}
export function ring(
  g: CostaObject3D,
  mat: CostaMaterial,
  x: number,
  y: number,
  z: number,
  r: number,
  w: number,
  n = 18,
) {
  mesh(g, mat, new T.RingGeometry(r - w, r, n), x, y, z)
}
// Geometric stencil lettering for the studio and scale models.
export function forma(g: CostaObject3D, x: number, y: number, z: number, s: number, lit = false) {
  const mark = group(g, 'FORMA lettering', x, y, z)
  mark.scale.setScalar(s)
  const mat = lit ? opal : ink
  const line = (a: number, b: number, c: number, d: number) =>
    stroke(mark, mat, a, b, c, d, 0, 0.13, 0.06)
  // F
  line(-2.26, -0.5, -2.26, 0.51)
  line(-2.29, 0.47, -1.63, 0.47)
  line(-2.26, 0, -1.78, 0)
  ring(mark, mat, -1.048, 0, 0.031, 0.528, 0.133, 32)
  // R
  line(-0.294, -0.5, -0.294, 0.51)
  line(-0.322, 0.47, 0.125, 0.47)
  line(0.125, 0.47, 0.303, 0.318)
  line(0.303, 0.322, 0.303, 0.138)
  line(0.303, 0.138, 0.141, -0.004)
  line(0.142, -0.004, -0.295, -0.004)
  line(0.011, -0.01, 0.336, -0.5)
  // M and A
  line(0.604, -0.5, 0.604, 0.51)
  line(0.604, 0.49, 0.968, -0.077)
  line(0.968, -0.077, 1.328, 0.49)
  line(1.328, 0.51, 1.328, -0.5)
  line(1.552, -0.5, 1.95, 0.494)
  line(1.95, 0.494, 2.342, -0.5)
  line(1.676, -0.178, 2.201, -0.178)
}
