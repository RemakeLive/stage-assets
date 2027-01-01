import type { Object3D as CostaObject3D, Material as CostaMaterial } from 'three'
// Joinery details shared by the Mirador modules. Dimensions in metres.
import * as T from 'three'
import { m, pi, mesh, box, cyl } from './villa-kit.mjs'

export const clear = new T.MeshStandardMaterial({
  name: 'Laminated aqua glass',
  color: 0x83b6bb,
  roughness: 0.138,
  metalness: 0.12,
  transparent: true,
  opacity: 0.23,
  depthWrite: false,
  side: T.DoubleSide,
})
export const steel = new T.MeshStandardMaterial({
  name: 'Brushed stainless steel',
  color: 0xc9c7bd,
  roughness: 0.28,
  metalness: 0.73,
})
export const enamel = new T.MeshStandardMaterial({
  name: 'Black enamel',
  color: 0x1e2223,
  roughness: 0.21,
  metalness: 0.19,
})
export const edge = new T.MeshStandardMaterial({
  name: 'Polished glass edge',
  color: 0x446664,
  roughness: 0.26,
  metalness: 0.28,
})

// Hexagonal socket screw on the +Z face.
export function screw(g: CostaObject3D, x: number, y: number, z: number, r = 0.009) {
  cyl(g, steel, x, y, z + 0.002, r, 0.004, r, 10).rotation.x = pi / 2
  cyl(g, m.dark, x, y, z + 0.0044, r * 0.46, 0.001, r * 0.46, 6).rotation.x = pi / 2
}

// The profile lies in XY. It is extruded about its midpoint in Z.
export function profile(
  g: CostaObject3D,
  mat: CostaMaterial,
  points: number[][],
  z: number,
  depth: number,
) {
  const shape = new T.Shape(points.map((p) => new T.Vector2(...p)))
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, { bevelEnabled: false, depth })
  return mesh(g, mat, geo, 0, 0, z - depth / 2)
}

// Separate edge material makes the polished cut visible at glancing angles.
export function pane(
  g: CostaObject3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d = 0.014,
) {
  box(g, clear, x, y, z, w, h, d)
  for (const side of [-1, 1]) box(g, edge, x + side * w * 0.5, y, z, 0.003, h, d + 0.001)
}
