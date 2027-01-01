import type {
  Object3D as CostaObject3D,
  Material as CostaMaterial,
  ColorRepresentation as CostaColorRepresentation,
  MeshStandardMaterialParameters as CostaMeshStandardMaterialParameters,
} from 'three'
// Casa Mirador · one Three.js unit = one metre, front faces +Z.
import * as T from 'three'
import {
  finish,
  glass,
  lamp,
  group,
  mesh,
  insetBox as box,
  cyl,
  beam,
} from '../../sdk/shared/geometry.mjs'
export { group, mesh, box, cyl, beam }

const surface = (
  name: string,
  color: CostaColorRepresentation,
  tag?: string | null,
  roughness = 0.78,
  metalness = 0,
  extra?: CostaMeshStandardMaterialParameters,
) => finish(name, color, roughness, metalness, tag, extra)
export const m = {
  wall: surface('Chalk limewash', 0xf7edde, 'concrete'),
  shell: surface('Oyster cast concrete', 0xe3d7c3, 'concrete'),
  travertine: surface('Brushed travertine', 0xc7aa89, 'stone'),
  basalt: surface('Basalt', 0x504941, 'stone'),
  stone: surface('Honed limestone', 0xe6d8c4, 'stone', 0.54),
  tile: surface('Cream terrazzo', 0xd4c4b0, 'terrazzo', 0.48),
  timber: surface('Oiled oak', 0xc38b55, 'oak', 0.55),
  oak: surface('Smoked oak', 0x985f39, 'oak', 0.47),
  walnut: surface('American walnut', 0x6a402d, 'walnut', 0.44),
  dark: surface('Shadow reveal', 0x302a27, null, 0.56),
  frame: surface('Anodized bronze', 0x483b30, null, 0.38, 0.58),
  brass: surface('Satin brass', 0xd09858, null, 0.34, 0.66),
  glass,
  mirror: surface('Silver mirror', 0xa9c4c4, null, 0.16, 0.53),
  lamp,
  bone: surface('Glazed porcelain', 0xfff7e8, null, 0.22),
  clay: surface('Oxide clay', 0xb55b42),
  umber: surface('Burnished saffron', 0xe2a048),
  art: surface('Peacock ink', 0x23494c),
  olive: surface('Olive leaves', 0x718345, null, 0.7, 0, { side: T.DoubleSide }),
  sage: surface('Bay leaves', 0x395b42, null, 0.7, 0, { side: T.DoubleSide }),
  linen: surface('Ivory linen', 0xf6ebdd, 'linen'),
  canvas: surface('Flax canvas', 0xc9ac89, 'linen'),
  wool: surface('Merino fleece', 0xe8dac7, 'linen'),
  moss: surface('Moss upholstery', 0x71745a, 'linen'),
  rust: surface('Cinnamon velvet', 0xb96445, 'linen'),
  blue: surface('Indigo cotton', 0x36585b, 'linen'),
}
export const pi = Math.PI
export function lathe(
  g: CostaObject3D,
  mat: CostaMaterial,
  x: number,
  y: number,
  z: number,
  profile: number[][],
  n = 20,
) {
  const geo = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    n,
  )
  // A profile meeting the axis needs only one triangle per sector at the pole.
  const faces: number[] = [],
    stride = profile.length
  for (let i = 0; i < n; i++)
    for (let j = 0; j < stride - 1; j++) {
      const a = i * stride + j,
        b = a + stride
      if (profile[j][0] > 0) faces.push(a, b, a + 1)
      if (profile[j + 1][0] > 0) faces.push(b + 1, a + 1, b)
    }
  geo.setIndex(faces)
  geo.normalizeNormals()
  return mesh(g, mat, geo, x, y, z)
}
export function curve(
  g: CostaObject3D,
  mat: CostaMaterial,
  points: number[][],
  radius = 0.009,
  segments = 12,
  closed = false,
) {
  const path = new T.CatmullRomCurve3(
    points.map((p) => new T.Vector3(...p)),
    closed,
  )
  return mesh(g, mat, new T.TubeGeometry(path, segments, radius, 6, closed), 0, 0, 0)
}
// Inflate soft furnishings with a superellipsoid cross-section.
export function soft(
  g: CostaObject3D,
  mat: CostaMaterial,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  power = 0.48,
) {
  const geo = new T.SphereGeometry(1, 16, 10)
  const p = geo.attributes.position
  const bend = (a: number) => Math.sign(a) * Math.pow(Math.abs(a) < 1e-6 ? 0 : Math.abs(a), power)
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, (bend(p.getX(i)) * w) / 2, (bend(p.getY(i)) * h) / 2, (bend(p.getZ(i)) * d) / 2)
  // The gradient of the implicit surface stays continuous over the UV seam.
  const normal = geo.attributes.normal
  const grad = (v: number, s: number) => (Math.sign(v) * Math.abs((2 * v) / s) ** (2 / power - 1)) / s
  for (let i = 0; i < p.count; i++)
    normal.setXYZ(i, grad(p.getX(i), w), grad(p.getY(i), h), grad(p.getZ(i), d))
  geo.normalizeNormals()
  return mesh(g, mat, geo, x, y, z)
}
export function books(g: CostaObject3D, x: number, y: number, z: number, n = 3, angle = 0) {
  const stack = group(g, 'Books', x, y, z, angle)
  for (let i = 0; i < n; i++) {
    const b = group(stack, 'Volume', 0, i * 0.043, 0, i % 2 ? -0.12 : 0.05)
    const c = [m.art, m.clay, m.canvas, m.umber][i % 4]
    box(b, m.linen, 0, 0.021, 0, 0.275, 0.034, 0.185)
    box(b, c, 0, 0.021, 0.095, 0.284, 0.042, 0.009)
    for (const dy of [0.002, 0.041]) box(b, c, 0, dy, 0, 0.284, 0.004, 0.19)
  }
}
// Wheel-thrown vase and cut branches with leaves folded along their midrib.
export function vase(g: CostaObject3D, x: number, y: number, z: number, mat = m.bone, s = 1, stems = 0) {
  const pot = group(g, 'Ceramic', x, y, z)
  pot.scale.setScalar(s)
  lathe(
    pot,
    mat,
    0,
    0,
    0,
    [
      [0, 0],
      [0.084, 0],
      [0.121, 0.056],
      [0.127, 0.148],
      [0.1, 0.205],
      [0.048, 0.243],
      [0.047, 0.31],
      [0.034, 0.31],
      [0.033, 0.254],
      [0, 0.24],
    ],
    16,
  )
  for (let j = 0; j < stems; j++) {
    const a = j * 2.4,
      h = 0.63 + 0.12 * Math.cos(j * 1.2)
    const tip = new T.Vector3(Math.cos(a) * 0.185, h, Math.sin(a) * 0.185)
    const base = new T.Vector3(0, 0.265, 0)
    beam(pot, m.walnut, base.toArray(), tip.toArray(), 0.005, 0.002, 5)
    for (let i = 0; i < 9; i++) {
      const leaf = base.clone().lerp(tip, 0.25 + 0.09 * i)
      const geo = new T.BufferGeometry()
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [0, 0, 0, 0.05, 0.002, -0.021, 0.046, 0.014, 0, 0.097, 0.032, 0, 0.05, 0.003, 0.021],
          3,
        ),
      )
      geo.setIndex([0, 2, 1, 1, 2, 3, 0, 4, 2, 2, 4, 3])
      geo.computeVertexNormals()
      const o = mesh(pot, (i + j) % 3 ? m.sage : m.olive, geo, ...leaf.toArray())
      o.rotation.set(0.12 * (i % 3), a + 2.4 * i, 0.14 + 0.36 * Math.sin(i))
    }
  }
}
export function artwork(
  g: CostaObject3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  variant = 0,
) {
  const frame = group(g, 'Relief print', x, y, z)
  box(frame, m.walnut, 0, 0, 0, w, 0.999 * h, 0.042, 0.007)
  box(frame, m.linen, 0, 0, 0.024, w - 0.036, h - 0.036, 0.012)
  const sun = cyl(
    frame,
    variant ? m.clay : m.umber,
    -w * 0.12,
    h * 0.16,
    0.037,
    w * 0.176,
    0.003,
    w * 0.176,
    32,
  )
  sun.rotation.x = pi / 2
  for (let i = 0; i < 3; i++) {
    const shape = new T.Shape()
    shape.moveTo(-0.41 * w, -0.42 * h)
    for (let k = 0; k <= 24; k++) {
      const t = k / 24
      shape.lineTo(
        (t - 0.5) * 0.82 * w,
        h * (0.09 - 0.15 * i + 0.092 * Math.sin(5 * t + i * 2.4 + variant)),
      )
    }
    shape.lineTo(w * 0.41, -0.42 * h)
    shape.closePath()
    const colors = variant ? [m.canvas, m.umber, m.art] : [m.clay, m.art, m.moss]
    mesh(frame, colors[i], new T.ShapeGeometry(shape), 0, 0, 0.045 + i * 0.007)
  }
}
export function globe(g: CostaObject3D, x: number, y: number, z: number, r: number) {
  return mesh(g, m.lamp, new T.SphereGeometry(r, 12, 8), x, y, z)
}
