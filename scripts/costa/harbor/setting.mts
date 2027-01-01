// SPDX-License-Identifier: MIT
import * as T from 'three'
import { location } from '../../../sdk/coast/cinema/location.mjs'
import { seed } from '../../../sdk/shared/geometry.mjs'
import { smooth } from '../../../sdk/coast/field.mjs'
import { streetY } from './camera.mjs'

const { sin, cos, abs } = Math

export function morning(light: boolean) {
  // Keep the paved rectangle [-30,30] × [-38,-8] above mean sea level.
  // Below the kerb the sand drops to the beach, then a submerged shelf.
  const shore = (x: number) => 0.62 * sin(0.21 * x) + 0.27 * cos(0.58 * x) + 0.09 * sin(1.74 * x)
  function bed(x: number, z: number) {
    const distance = z - shore(x)
    const ridges = sin(0.8 * x + 0.84 * z) * 0.034 + 0.012 * sin(2.6 * z + 1.97 * x)
    const shelf = -0.145 * distance - 1.9 * smooth(3, 24, distance) + ridges
    const apron =
      streetY -
      0.025 +
      0.22 * smooth(30, 38, abs(x)) * smooth(6, 10, abs(z + 14)) * sin(x * 0.64 + z * 0.34)
    const back = smooth(37, 44, -z)
    return shelf * (1 - smooth(3, 7.9, -z)) + apron * smooth(3, 7.9, -z) - back * 4.5
  }
  return {
    ...location('cape', light ? 'light' : 'hero'),
    shore,
    bed,
    fog: 0.0051,
    swell: 0.65,
    sand: '#eac399',
    deep: '#0b435d',
    shallow: '#21988f',
  }
}

// A chain of wind-cut coastal hills receding behind the city. A break in
// the ridge opens the horizon to the east. A second arc catches the haze.
export function headlands(light: boolean) {
  const positions = [],
    colors = [],
    indices = []
  const steps = light ? 248 : 540,
    rows = light ? 12 : 24
  const stone = new T.Color('#a97e5b'),
    leaves = new T.Color('#344548')
  for (const [radius, height] of [
    [91, 9],
    [175, 20],
  ] as const) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const a = -3.64 + t * 3.93
      const fade = smooth(0, 0.11, t) * (1 - smooth(0.78, 1, t))
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        const r = radius * (0.79 + v * 0.48 + 0.088 * sin(a * 6 + 0.05 * radius) + 0.016 * cos(19 * a))
        const x = r * cos(a),
          z = r * sin(a)
        const grain =
          0.014 * sin(x * 0.85 + 0.55 * z) + 0.008 * cos(x * 1.4 - z) + 0.006 * sin(x * 4 + z * 3)
        const fold =
          0.24 * sin(a * 6 + radius) + 0.13 * sin(a * 14 + v * 1.6) + 0.041 * sin(a * 42) + grain
        const y = height * fade * (0.81 + fold) * sin(Math.PI * v) ** 0.7 - 2
        const tint = stone.clone().lerp(leaves, smooth(1, 5, y + 38 * grain))
        positions.push(x, y, z)
        colors.push(...tint.multiplyScalar(0.71 + grain * 11).toArray())
        if (!i || !j) continue
        const k = positions.length / 3 - 1,
          b = k - rows - 1
        indices.push(b - 1, k - 1, b, b, k - 1, k)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }))
}

// Sea oats and tumbled stones at the toe of the promenade. Keep the same
// positions in both tiers. Instances share buffers rather than draw per tuft.
export function strand(env: ReturnType<typeof morning>) {
  const rng = seed(837),
    root = new T.Group()
  const boulders = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, env.light ? 0 : 1),
    new T.MeshStandardMaterial({ roughness: 0.84 }),
    540,
  )
  const temp = new T.Object3D()
  for (let i = 0; i < boulders.count; i++) {
    const x = rng() * 77 - 38
    const z = -7 + rng() ** 3 * 6.8 + 0.45 * sin(x * 0.4)
    const r = (0.038 + 0.58 * rng() ** 4) * (z < -5.4 ? 1 : 0.21)
    temp.position.set(x, env.bed(x, z), z)
    temp.scale.set(r * 1.3, r * 0.79, r)
    temp.rotation.set(0.53 * rng(), rng() * 6, rng() * 0.37)
    temp.updateMatrix()
    boulders.setMatrixAt(i, temp.matrix)
    boulders.setColorAt(i, new T.Color('#bfa286').multiplyScalar(0.36 + rng() * 0.8))
  }
  const grass = new T.InstancedMesh(
    new T.ConeGeometry(0.016, 1, 3),
    new T.MeshStandardMaterial({ roughness: 0.92 }),
    (env.light ? 7 : 18) * 460,
  )
  const blade = seed(1702)
  for (let i = 0, k = 0; i < 460; i++) {
    const x = rng() * 72 - 36
    const z = -7.78 + rng() * 1.69 + 0.46 * sin(x * 0.51)
    const h = 0.13 + rng() ** 2 * 0.52
    const tone = new T.Color('#5e692f').lerp(new T.Color('#d2ae60'), rng())
    for (let j = 0; j < grass.count / 460; j++) {
      const px = x + blade() * 0.36,
        pz = z + blade() * 0.25
      const size = h * (0.61 + 0.74 * blade())
      temp.rotation.set(blade() - 0.5, blade() * 6, blade() * 1.3 - 0.87)
      temp.scale.set(1, size, 1)
      temp.position.set(0, size * 0.43, 0).applyQuaternion(temp.quaternion)
      temp.position.add(new T.Vector3(px, env.bed(px, pz), pz))
      temp.updateMatrix()
      grass.setMatrixAt(k, temp.matrix)
      grass.setColorAt(k++, tone.clone().multiplyScalar(0.5 + blade() * 0.8))
    }
  }
  for (const mesh of [boulders, grass]) {
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  return root
}
