// SPDX-License-Identifier: MIT
import * as T from 'three'
import { finish, seed } from '../shared/geometry.mjs'
import type { Field } from './field.mjs'
import { geometry } from './mesh.mjs'

// Bake repeated forms into one vertex-coloured draw, preserving hard edges.
export function habitat({ recipe: r, ground, bed, datum }: Field) {
  const voxel = r.style === 'voxel',
    rand = seed(r.seed)
  const cube = new T.BoxGeometry(1, 1, 1)
  const stone = new T.DodecahedronGeometry(0.58)
  const cone = new T.ConeGeometry(0.5, 1, 7)
  const log = new T.CylinderGeometry(0.42, 0.5, 1, 7)
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const v = new T.Vector3(),
    m = new T.Matrix4(),
    q = new T.Quaternion()
  function stamp(geo: T.BufferGeometry, x: number, y: number, z: number, w: number, h: number,
    d: number, color: T.Color, yaw = 0, lean = 0) {
    if (voxel) geo = cube
    const start = pos.length / 3
    q.setFromEuler(new T.Euler(0, voxel ? 0 : yaw, voxel ? 0 : lean, 'YXZ'))
    m.compose(new T.Vector3(x, y, z), q, new T.Vector3(w, h, d))
    const a = geo.attributes.position
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m)
      pos.push(v.x, v.y, v.z)
      colors.push(...color)
    }
    if (geo.index) for (const id of geo.index.array) indices.push(start + id)
    else for (let i = 0; i < a.count; i++) indices.push(start + i)
  }
  function palm(x: number, y: number, z: number, h: number) {
    const yaw = rand() * 6.28,
      dx = Math.cos(yaw),
      dz = -Math.sin(yaw)
    const count = voxel ? 8 : 11
    for (let i = 0; i < count; i++) {
      const t = i / count,
        s = voxel ? Math.floor(t * 3) * 0.18 : 0.69 * t
      stamp(
        log,
        x + s * dx,
        y + t * h,
        z + s * dz,
        0.37 - 0.15 * t,
        (h / count) * 1.2,
        0.36 - 0.14 * t,
        new T.Color(i % 2 ? '#895039' : '#ad6b47'),
        yaw,
        -0.69 / h
      )
    }
    const cx = x + (voxel ? 0.36 : 0.69) * dx,
      cz = z + (voxel ? 0.36 : 0.69) * dz,
      cy = y + h - 0.14
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + yaw,
        l = i < 6 ? 2.1 : 1.48
      const color = new T.Color(['#198554', '#72bb41', '#409d36', '#a1d041'][i % 4])
      const parts = voxel ? 4 : 7
      for (let j = 0; j < parts; j++) {
        const t = (j + 0.5) / parts
        const lift = i < 6 ? 1.4 : 2.35
        const rise = t * (lift - 1.75 * t)
        const slope = Math.atan((lift - 3.5 * t) / l)
        stamp(
          cube,
          cx + Math.cos(a) * l * t,
          cy + rise,
          cz - Math.sin(a) * l * t,
          (l / parts) * 1.27,
          voxel ? 0.24 : 0.085,
          0.16 + 0.4 * Math.sin(Math.PI * t),
          color,
          a,
          slope
        )
      }
    }
    for (let i = 0; i < 3; i++)
      stamp(
        stone,
        cx + 0.19 * Math.sin(i * 2),
        cy - 0.24,
        cz + 0.19 * Math.cos(i * 2),
        0.28,
        0.35,
        0.28,
        new T.Color('#80401c')
      )
  }
  function pine(x: number, y: number, z: number, h: number) {
    stamp(log, x, y + h * 0.25, z, 0.24, h * 0.8, 0.24, new T.Color('#623e35'))
    for (let i = 0; i < 3; i++) {
      const width = h * (0.55 - 0.11 * i)
      stamp(
        cone,
        x,
        y + h * (0.48 + 0.19 * i),
        z,
        width,
        h * (voxel ? 0.28 : 0.52),
        width,
        new T.Color(['#135949', '#257555', '#45994f'][i]),
        rand()
      )
    }
  }
  const trees: number[][] = []
  const canGrow = r.fluid !== 'lava' && r.beach !== 'volcanic'
  const height = (x: number, z: number) => (voxel ? bed(Math.floor(x * 2) / 2 + 0.25, Math.floor(z * 2) / 2 + 0.25) : bed(x, z))
  if (canGrow && ground.trees) {
    const palmGrove = ground.trees === 'palm'
    for (let i = 0; i < 300 && trees.length < (palmGrove ? 7 : 21); i++) {
      const x = rand() * 19 - 9.5,
        z = rand() * 15 - 7.5,
        y = height(x, z)
      if (
        y - datum(z) < 0.65 ||
        Math.abs(y - height(x + 0.3, z + 0.3)) > 0.4 ||
        trees.some(([a, b]) => Math.hypot(x - a, z - b) < (palmGrove ? 3.1 : 1.48))
      )
        continue
      trees.push([x, z])
      if (palmGrove) palm(x, y, z, 3.1 + rand() * 1.9)
      else pine(x, y, z, 2.2 + rand() * 2.4)
    }
  }
  const crags = ['cliffs', 'volcanic'].includes(r.beach)
  const gravel = r.beach === 'pebbles'
  for (let i = 0; i < (gravel ? 680 : crags ? 270 : 100); i++) {
    const x = rand() * 23 - 11.5,
      z = rand() * 19 - 9.5,
      y = height(x, z)
    const high = y - datum(z)
    if (high < -0.57 || high > (crags ? 3.5 : 1.35)) continue
    const size = 0.09 + rand() ** 3 * (crags ? 1.87 : gravel ? 0.46 : 0.65)
    const color = new T.Color(ground.rock).multiplyScalar(0.48 + rand() * 1.12)
    stamp(stone, x, y, z, size, size * (crags ? 1.6 : 0.77), size * 0.86, color, rand() * 6, rand() * 0.41)
  }
  if (canGrow)
    for (let i = 0; i < 235; i++) {
      const x = rand() * 23 - 11.5,
        z = rand() * 19 - 9.5,
        y = height(x, z)
      const reeds = r.beach === 'marsh'
      const high = y - datum(z)
      if (high < (reeds ? -0.21 : 0.58) || high > (reeds ? 0.8 : 3.4)) continue
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4,
          h = (0.22 + 0.47 * rand()) * (reeds ? 1.72 : 1)
        const c = new T.Color(ground.green).lerp(new T.Color('#fff37f'), rand() * 0.61)
        stamp(
          cone,
          x + 0.16 * Math.cos(a),
          y + h * 0.29,
          z - 0.16 * Math.sin(a),
          0.104,
          h,
          0.125,
          c,
          a,
          -0.52 * rand()
        )
      }
    }
  for (const g of [cube, stone, cone, log]) g.dispose()
  if (!indices.length) return
  const mesh = new T.Mesh(
    geometry(pos, colors, indices),
    finish('Habitat', 0xffffff, 0.87, 0, null, { vertexColors: true })
  )
  mesh.name = 'Habitat'
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
