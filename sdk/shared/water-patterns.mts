// SPDX-License-Identifier: MIT
import * as T from 'three'
import { seed } from './geometry.mjs'

// One tile for wind-driven normals, fBm, grain and a cellular foam network.
// Every octave wraps, including the neighbouring cells across the tile boundary.
export function patterns(light:boolean) {
  const size = light ? 256 : 512,
    rand = seed(11293)
  const data = new Uint8Array(size * size * 4)
  const grid = Float32Array.from({ length: size * size }, rand)
  const at = (x:number, y:number, n:number) => grid[(y & (n - 1)) * size + (x & (n - 1))]
  function noise(x:number, y:number, n:number) {
    const i = Math.floor(x),
      j = Math.floor(y)
    let a = x - i,
      b = y - j
    a *= a * (3 - 2 * a)
    b *= b * (3 - 2 * b)
    return (
      (at(i, j, n) * (1 - a) + at(i + 1, j, n) * a) * (1 - b) +
      (at(i, j + 1, n) * (1 - a) + at(i + 1, j + 1, n) * a) * b
    )
  }
  function fbm(u:number, v:number) {
    let value = 0,
      w = 0.5
    for (let n = 4; n <= 256; n *= 2, w *= 0.54) value += noise(u * n, v * n, n) * w
    return value
  }
  const slopes = new Float32Array(size * size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const index = j * size + i
      const u = i / size,
        v = j / size
      slopes[index] = fbm(u, v)
      const x = u * 16 + noise(u * 8, v * 8, 8) * 0.8,
        y = v * 16 + noise(u * 16, v * 16, 16) * 0.68
      let a = 4,
        b = 4
      for (let row = Math.floor(y) - 1; row <= Math.floor(y) + 1; row++)
        for (let col = Math.floor(x) - 1; col <= Math.floor(x) + 1; col++) {
          const dx = x - col - 0.12 - 0.76 * at(col, row, 16),
            dy = y - row - 0.12 - 0.76 * at(row + 7, col + 11, 16)
          const d = dx * dx + dy * dy
          if (d < a) {
            b = a
            a = d
          } else if (d < b) b = d
        }
      data[index * 4 + 2] = Math.min(255, Math.floor(252 * slopes[index]))
      data[index * 4 + 3] = Math.floor(255 * Math.exp(-9 * (Math.sqrt(b) - Math.sqrt(a))))
    }
  const val = (x:number, y:number) => slopes[(y & (size - 1)) * size + (x & (size - 1))]
  const gradient = (d:number) => Math.max(0, Math.min(255, 128 + (light ? 1350 : 1750) * d))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (x + y * size) * 4
      data[i] = gradient(val(x - 3, y) - val(x + 3, y))
      data[i + 1] = gradient(val(x, y - 3) - val(x, y + 3))
    }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
