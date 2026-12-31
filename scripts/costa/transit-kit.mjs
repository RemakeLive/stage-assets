// Shared finishes and swept sections for coastal street furniture.
import * as T from 'three'
import {finish, m, mesh} from './street-kit.mjs'

export const sides = [-1, 1]
export const {PI, sin, cos} = Math
export const series = (n, low = 0, high = 1) =>
  Array.from({length:n + 1}, (_, i) => low + i * (high - low) / n)
export const mat = {
  ...m,
  ocean: finish('Bay enamel', 0x14586a, .29, .23),
  orange: finish('Signal saffron', 0xe3762e, .33, .12),
  paper: finish('Warm white enamel', 0xf2ebd7, .46, .12),
  screen: finish('Deep display glass', 0x152a33, .12, .24),
  glass: finish('Sea glass', 0x458998, .125, .13, null,
    {transparent:true, opacity:.263, side:T.DoubleSide, depthWrite:false}),
  light: finish('Cool light guide', 0x9febe4, .24, .11, null, {emissive:0x76d9d9}),
  rubber: finish('Rubber', 0x212427, .73, 0, 'rubber'),
}
export function tube(g, material, path, radius, steps = path.length * 2, facets = 8, closed = false) {
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)), closed)
  return mesh(g, material, new T.TubeGeometry(curve, steps, radius, facets, closed))
}
export function sheet(g, material, us, vs, at, reverse = false) {
  const xyz = [], indices = [], n = us.length
  for (const [j, v] of vs.entries()) for (const [i, u] of us.entries()) {
    xyz.push(...at(u, v))
    if (!i || !j) continue
    const d = j * n + i, a = d - n - 1, b = a + 1, c = d - 1
    if (reverse) indices.push(a, c, b, b, c, d)
    else indices.push(a, b, c, b, d, c)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g, material, geo)
}
