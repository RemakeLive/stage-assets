// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

const shot = (at: number, from: number[], to: number[], fov: number) => ({ at, from, to, fov })
// Carry the same moving waterline across the first cut, then turn towards
// the specular highlight for a warm dip into sunset. The returning shot
// meets the opening dolly at the same height, heading and focal length.
const tracks: [string, number, number, ReturnType<typeof shot>[]][] = [
  [
    'beach-cove',
    0,
    0,
    [
      shot(0, [-12, 2.55, 0.59], [16, 1.45, 6.7], 64),
      shot(4200, [-8, 1.4, 0.68], [12, 1.15, 5.6], 58),
      shot(7000, [-6, 1.2, 1.2], [11, 1, 7], 56),
      shot(7999, [-5, 1.1, 2.6], [3, -2, 21], 51),
    ],
  ],
  [
    'beach-basalt',
    0,
    480,
    [
      shot(0, [-5, 1.1, 2.6], [3, -2, 21], 51),
      shot(1280, [-7, 1.4, 1.1], [13, 1.1, 8.4], 58),
      shot(5100, [-11, 3.1, 0.4], [16, 1.7, 12], 64),
      shot(7060, [-10, 1.6, 1], [16, 1.1, 16], 49),
      shot(7999, [-9, 1.55, 1], [16, 1.7, 19], 34),
    ],
  ],
  [
    'beach-cape',
    780,
    0,
    [
      shot(0, [-9, 1.55, 1], [16, 1.7, 19], 34),
      shot(2800, [-8, 1.27, 1], [16, 1.35, 14], 57),
      shot(5700, [-11, 4, 3], [16, 1.6, 13.7], 62),
      shot(7999, [-12, 2.55, 0.59], [16, 1.45, 6.7], 64),
    ],
  ],
]

export function shorelineSequence<
  T extends {
    id: string
    format?: string
    outdoors?: { water?: { reflection: string } }
    duration: number
    bytes: number
    jsonBytes: number
  },
>(projects: T[]) {
  const chapters = tracks.map(([id, fadeIn, fadeOut, shots]) => {
    const project = projects.find((p) => p.id === id)
    assert(project && !project.format && project.outdoors?.water?.reflection === 'planar')
    assert(project.duration >= 8000)
    return { project, duration: 8000, fadeIn, fadeOut, shots }
  })
  const json = Buffer.from(JSON.stringify({ version: 1, background: '#fff1da', chapters }))
  const body = gzipSync(json, { level: 9 })
  const sha256 = createHash('sha256').update(body).digest('hex')
  const assetBytes = chapters.reduce((s, c) => s + c.project.bytes, 0)
  assert(json.length <= 256 * 1024 && body.length + assetBytes <= 12 * 1024 ** 2)
  assert(chapters.reduce((s, c) => s + c.project.jsonBytes, json.length) <= 32 * 1024 ** 2)
  const id = 'three-shores'
  return {
    body,
    entry: {
      id,
      format: 'sequence-v1',
      editor: 'stage-3d',
      duration: 24000,
      assetBytes,
      bytes: body.length,
      jsonBytes: json.length,
      sha256,
      encoding: 'gzip',
      thumbnail: id + '.webp',
      file: id + '-' + sha256 + '.bin',
      title: { en: 'Three Shores', es: 'Tres orillas' },
      description: {
        en: 'Travel from a jade beach to basalt cliffs and a sunset cove in three editable scenes.',
        es: 'Recorre tres playas en escenas editables, de una cala turquesa a los basaltos y al ocaso.',
      },
      dimensions: { width: 1920, height: 1080 },
      tags: [
        { id: 'multi-scene', en: 'Multiple scenes', es: 'Varias escenas' },
        { id: 'outdoors', en: 'Animated outdoors', es: 'Exterior animado' },
        { id: 'reflections', en: 'Planar reflections', es: 'Reflejos planos' },
      ],
    },
  }
}
