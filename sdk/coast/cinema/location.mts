// SPDX-License-Identifier: MIT
import { Color, Vector3 } from 'three'
import { catalog } from '../catalog.mjs'
import { smooth } from '../field.mjs'

export const locations = [
  {
    id: 'cove',
    title: 'Anse de Jade',
    parent: 'sol',
    sun: [0.28, 0.84, 0.55],
    haze: '#bddfee',
    sand: '#eecda1',
    deep: '#006d83',
    shallow: '#07b5b3',
    sky: '#e6f5ff',
    sunlight: '#fff6e1',
    power: 3.6,
    swell: 0.58,
    absorption: [0.79, 0.24, 0.188],
    slope: 0.098,
    fog: 0.0046,
    exposure: 1.04,
  },
  {
    id: 'basalt',
    title: 'Raven Sound',
    parent: 'ceniza',
    sun: [0.72, 0.29, 0.91],
    haze: '#90a1b5',
    sand: '#484446',
    deep: '#203946',
    shallow: '#40616e',
    sky: '#c7dbff',
    sunlight: '#ffdab2',
    power: 2.75,
    swell: 1.48,
    absorption: [1.44, 0.86, 0.71],
    slope: 0.104,
    fog: 0.0074,
    exposure: 0.94,
  },
  {
    id: 'cape',
    title: 'Ponta Rubra',
    parent: 'sierra',
    sun: [0.77, 0.198, 0.79],
    haze: '#ffceb2',
    sand: '#d29762',
    deep: '#143e44',
    shallow: '#327c72',
    sky: '#d1defd',
    sunlight: '#ffb46e',
    power: 5.25,
    swell: 1.03,
    absorption: [1.05, 0.38, 0.3],
    slope: 0.085,
    fog: 0.0055,
    exposure: 1.04,
  },
]

export type Environment = ReturnType<typeof location>
export function location(id: string, quality: string) {
  const def = locations.find((l) => l.id === id)
  if (!def || !['light', 'hero'].includes(quality)) throw RangeError('Unknown beach or quality')
  const source = catalog.find((item) => item.id === def.parent)
  if (!source) throw RangeError('Missing coast preset')
  const { sin, cos } = Math
  function shore(x: number) {
    const pocket = id === 'cove' ? 3.9 : id === 'cape' ? 2.8 : 1.6
    return (
      pocket * (1 - cos(x * 0.089)) +
      0.52 * sin(0.44 * x + 0.3) +
      0.25 * cos(x * 0.81) +
      0.13 * cos(1.82 * x + 0.61)
    )
  }
  const bed = (x: number, z: number) => {
    const d = z - shore(x)
    const shoreSlope = -d * def.slope
    const bank = smooth(6, 20, -d)
    const inland = (id === 'cove' ? 1.9 : id === 'cape' ? 5 : 2.8) * bank
    const bumps = sin(x * 0.42 + sin(z * 0.54)) * cos(0.53 * z) + sin(1.3 * x + z * 1.66) * 0.3
    return (
      shoreSlope +
      0.031 * bumps +
      0.017 * cos(x * 2.2 - z * 3.1) +
      inland * (1.2 + 0.29 * sin(z * 0.35 + x * 0.15) + 0.14 * bumps) +
      smooth(1, 12, d) * (0.25 * bumps - 0.035 * d + 0.34 * cos(0.39 * d)) +
      smooth(3, 10, -d) * (0.14 * bumps + 0.09 * sin(x + z * 0.7))
    )
  }
  return {
    ...def,
    source,
    light: quality === 'light',
    seed: source.recipe.seed,
    shore,
    bed,
    sun: new Vector3(...def.sun).normalize(),
    haze: new Color(def.haze),
  }
}

export const shots = ['shore', 'waterline', 'aerial', 'track']
export function framing(env: Environment, shot: string, t: number): [from: [number, number, number], to: [number, number, number], fov: number] {
  if (!shots.includes(shot)) throw RangeError('Unknown shot')
  const { id, shore } = env
  const turn = id === 'cove' ? 4 : id === 'basalt' ? 12 : 11
  if (shot === 'waterline' && id === 'cape') return [[-9, 1.15, shore(-9) - 1.04], [14, 1.45, 12], 63]
  if (shot === 'waterline') return [[-10, 1.08, shore(-10) - 3.1], [12, 0.98, turn], 63]
  if (shot === 'aerial') return [[-13, 34, 28], [9, 0, 4], 57]
  if (shot === 'track') {
    const a = Math.sin(t * 0.14)
    return [[-10 + 6 * a, 3.8 + 1.8 * a, shore(-10 + 6 * a) + 1.9 + 2 * a], [15, 1, turn + 1.7 * a], 62]
  }
  return [[-12, 2.55, shore(-12) - 1.6], [16, 1.45, turn + 2.7], 64]
}
