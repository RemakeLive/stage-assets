import type { XYZ } from '../../../sdk/shared/types.mjs'
export const cuts: [string, XYZ, XYZ, XYZ, number][] = [
  ['costa-paseo-medium', [-10, 4.6, 12], [-6, 2.8, 10], [0, 1.95, -10], 37],
  ['costa-villa', [-1.04, 1.85, 3.15], [-1.67, 1.87, 2.83], [-4.42, 1.6, -1.65], 63],
  ['costa-villa', [-2.237, 1.797, -0.554], [-2.69, 1.83, -0.714], [-4.597, 1.493, -3.87], 54],
  ['costa-ola-residence', [0.338, 1.899, -0.776], [0.712, 1.763, -0.886], [3.428, 1.449, 1.997], 71],
  ['costa-ola-residence', [-1.46, 1.78, 3.67], [-2.382, 1.94, 3.898], [-4.725, 1.439, 0.517], 64],
]
export const interval = 4000

// All distances in metres. Use the original bay's water plane as sea level.
// The south pavement ends at z=9, leaving eight metres of exposed strand.
export const offsetZ = -17
export const waterY = 0.04348126798868179
export const streetY = 1.75 - waterY
export const duration = interval * cuts.length
export const views = ['strand', 'glide', 'surf', 'rooftop', 'tour']

export function framing(view: string, ms: number): { from: XYZ; to: XYZ; fov: number; id?: string } {
  if (!views.includes(view) || !Number.isFinite(ms) || ms < 0 || ms > duration)
    throw new RangeError('Invalid Costa frame')
  const t = ms / duration
  if (view === 'strand') return { from: [-29, 4.2, 5], to: [5, 4, -10.8], fov: 49 }
  if (view === 'glide')
    return { from: [-31 + 10 * t, 4 + 1.4 * t, 5.4 - 2 * t], to: [5, 3.5 + 2 * t, -10.8], fov: 49 }
  if (view === 'surf') return { from: [-8, 1.28, -1.4], to: [11, 1.41, 10], fov: 52 }
  if (view === 'rooftop') return { from: [32.3, 23.35, -20.2], to: [-7, 4, -8], fov: 50 }

  const i = Math.min(cuts.length - 1, Math.floor(ms / interval))
  const [id, start, end, target, fov] = cuts[i]
  // Stage's smoothstep ends at the key 1 ms before the cut.
  const u = Math.min(1, (ms - i * interval) / (interval - 1))
  const ease = u * u * (3 - 2 * u)
  const shift = ([x, y, z]: number[]): XYZ => [x, y + (i >= 3 ? streetY + 6.75 : streetY), z + offsetZ]
  const from = shift(start.map((v, j) => v + ease * (end[j] - v)))
  return { from, to: shift(target), fov, id }
}
