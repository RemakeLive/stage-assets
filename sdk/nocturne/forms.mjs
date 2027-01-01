// SPDX-License-Identifier: MIT
import * as T from 'three'
export { T }
export const TAU = Math.PI * 2
export function group(root, name, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  root.add(g)
  return g
}
export function swatches(colors) {
  return Object.fromEntries(
    Object.entries(colors).map(([name, color]) => {
      const light = name.startsWith('Glow')
      const m = new T.MeshStandardMaterial({
        name,
        color,
        emissive: light ? color : 0,
        emissiveIntensity: 1,
        roughness: name === 'Glass' ? 0.15 : 0.58,
        metalness: name === 'Alloy' ? 0.52 : 0.08,
      })
      return [name, m]
    })
  )
}
export function part(root, name, m, g, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(g, m)
  obj.name = name
  obj.position.set(x, y, z)
  root.add(obj)
  return obj
}
export function oval(root, name, m, x, y, z, a, b, c, n = 10) {
  return part(root, name, m, new T.SphereGeometry(1, n, 6).scale(a, b, c), x, y, z)
}
export function box(root, name, m, x, y, z, a, b, c) {
  return part(root, name, m, new T.BoxGeometry(a, b, c), x, y, z)
}
export function rod(root, name, m, a, b, r, r2 = r, n = 7) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    dir = B.clone().sub(A)
  const o = part(root, name, m, new T.CylinderGeometry(r2, r, dir.length(), n))
  o.position.lerpVectors(A, B, 0.5)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
  return o
}
// Build a capped indexed shell from successive elliptical drawing contours.
// Local +Z is the nose. Upright contours are ordered bottom to top.
export function shell(root, name, m, rows, n = 12, axis = 'z') {
  const p = [],
    idx = []
  for (const [z, w, h, dx = 0, dy = 0] of rows) {
    const k = p.length / 3
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n
      p.push(dx + w * Math.cos(a), dy + h * Math.sin(a), z)
      if (k) {
        const j = k + i,
          l = k + ((i + 1) % n)
        idx.push(j - n, l - n, j, l - n, l, j)
      }
    }
  }
  const end = p.length / 3 - n
  for (let i = 1; i < n - 1; i++) idx.push(0, i + 1, i, end, end + i, end + i + 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  if (axis === 'y') g.rotateX(-Math.PI / 2)
  if (axis === 'x') g.rotateY(Math.PI / 2)
  return part(root, name, m, g)
}
export function spin(name, axis, angles, duration) {
  const q = angles.flatMap((a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis), a).toArray())
  return new T.QuaternionKeyframeTrack(
    name + '.quaternion',
    angles.map((a, i) => (i * duration) / (angles.length - 1)),
    q
  )
}
