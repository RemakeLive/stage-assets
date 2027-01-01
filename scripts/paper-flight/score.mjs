// The picture and sound use the same authoring unit. Every contact is a
// video frame and lies exactly on an integer sample at the mix rate.
export const fps = 60,
  sampleRate = 48000,
  totalFrames = 1320
export const durationMs = (1000 * totalFrames) / fps
export const sampleAt = (frame) => Math.round((frame * sampleRate) / fps)
export const frameAt = (seconds) => seconds * fps
export const secondsAt = (frame) => frame / fps
export const times = Array.from({ length: totalFrames + 1 }, (_, i) => secondsAt(i))
export const events = [
  // name, action, first motion, accent, release, stereo centre, energy
  ['rise', 'lift', 14, 58, 99, -0.16, 0.66],
  ['nearFold', 'crease', 77, 151, 175, -0.34, 0.9],
  ['farFold', 'crease', 109, 176, 204, 0.23, 0.8],
  ['draw', 'trace', 178, 204, 239, 0.26, 0.45],
  ['takeoff', 'flight', 221, 251, 278, -0.28, 0.99],
  ['bank', 'flight', 276, 305, 338, -0.33, 0.72],
  ['ink', 'pass', 330, 378, 421, 0.36, 1.1],
  ['unspool', 'trace', 398, 459, 520, -0.12, 0.78],
  ['bloom', 'release', 488, 549, 592, 0.09, 0.81],
  ['gather', 'crease', 563, 607, 640, 0.04, 0.71],
  ['light', 'pass', 624, 695, 742, -0.22, 1.05],
  ['climb', 'flight', 736, 772, 806, 0.24, 0.85],
  ['glide', 'flight', 802, 837, 867, -0.15, 0.67],
  ['arc', 'flight', 864, 898, 935, -0.42, 0.93],
  ['brake', 'flight', 937, 963, 997, 0.02, 0.78],
  ['touch', 'land', 990, 1024, 1066, -0.36, 0.83],
  ['V', 'letter', 1012, 1046, 1066, -0.04, 0.55],
  ['i', 'letter', 1022, 1053, 1073, 0.12, 0.29],
  ['z', 'letter', 1029, 1060, 1080, 0.28, 0.41],
  ['e', 'letter', 1036, 1067, 1091, 0.42, 0.38],
  ['open', 'release', 1165, 1211, 1251, -0.07, 0.82],
  ['settle', 'land', 1246, 1285, 1314, 0.07, 0.52],
].map(([name, kind, start, peak, end, pan, gain]) =>
  Object.freeze({ name, kind, start, peak, end, pan, gain }),
)
export const cue = Object.fromEntries(events.map((e) => [e.name, e]))
export const key = (name, offset = 0) => secondsAt(cue[name].peak + offset)
export const progress = (frame, a, b) => Math.min(1, Math.max(0, (frame - a) / (b - a)))
export const smooth = (u) => u * u * (3 - 2 * u)
export const smooth5 = (u) => u ** 3 * (10 + u * (6 * u - 15))
export const ramp = (frame, a, b) => smooth5(progress(frame, a, b))
export const envelope = (frame, { start, peak, end }) =>
  frame < peak ? ramp(frame, start, peak) : 1 - ramp(frame, peak, end)
