// The picture and sound use the same authoring unit. Every contact is a
// video frame and lies exactly on an integer sample at the mix rate.
export const fps = 60,
  sampleRate = 48000,
  totalFrames = 1320
export const durationMs = (1000 * totalFrames) / fps
export const sampleAt = (frame: number) => Math.round((frame * sampleRate) / fps)
export const frameAt = (seconds: number) => seconds * fps
export const secondsAt = (frame: number) => frame / fps
export const times = Array.from({ length: totalFrames + 1 }, (_, i) => secondsAt(i))
export type CueKind = 'lift' | 'crease' | 'spread' | 'flight' | 'land' | 'release' | 'settle'
export type Cue = Readonly<{
  name: string
  kind: CueKind
  start: number
  peak: number
  end: number
  pan: number
  gain: number
}>
export const events: Cue[] = ([
  ['lift', 'lift', 20, 71, 106, -0.08, 0.52],
  ['cornerL', 'crease', 86, 139, 156, -0.32, 0.74],
  ['cornerR', 'crease', 115, 166, 183, 0.3, 0.72],
  ['noseL', 'crease', 175, 228, 244, -0.22, 0.82],
  ['noseR', 'crease', 199, 252, 272, 0.24, 0.78],
  ['keel', 'crease', 263, 315, 326, 0, 0.64],
  ['spread', 'spread', 310, 363, 387, 0.12, 0.45],
  ['launch', 'flight', 380, 426, 491, -0.12, 0.5],
  ['pass', 'flight', 527, 608, 675, 0.28, 0.69],
  ['bank', 'flight', 735, 818, 909, -0.2, 0.46],
  ['land', 'land', 945, 994, 1049, 0.07, 0.68],
  ['close', 'spread', 1038, 1072, 1094, 0.04, 0.42],
  ['spine', 'release', 1073, 1105, 1130, -0.11, 0.54],
  ['unrollR', 'release', 1120, 1138, 1169, 0.26, 0.69],
  ['unrollL', 'release', 1141, 1158, 1189, -0.27, 0.58],
  ['pageR', 'release', 1179, 1197, 1228, 0.25, 0.62],
  ['pageL', 'release', 1203, 1223, 1251, -0.25, 0.72],
  ['rest', 'settle', 1238, 1255, 1306, -0.03, 0.38],
] as const).map(([name, kind, start, peak, end, pan, gain]) =>
  Object.freeze({ name, kind, start, peak, end, pan, gain }),
)
export const cue = Object.fromEntries(events.map((e) => [e.name, e]))
export const key = (name: string, offset = 0) => secondsAt(cue[name].peak + offset)
export const progress = (frame: number, a: number, b: number) => Math.min(1, Math.max(0, (frame - a) / (b - a)))
export const smooth = (u: number) => u * u * (3 - 2 * u)
export const smooth5 = (u: number) => u ** 3 * (10 + u * (6 * u - 15))
export const ramp = (frame: number, a: number, b: number) => smooth5(progress(frame, a, b))
export const envelope = (frame: number, { start, peak, end }: Pick<Cue, 'start' | 'peak' | 'end'>) =>
  frame < peak ? ramp(frame, start, peak) : 1 - ramp(frame, peak, end)
