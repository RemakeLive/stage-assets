// SPDX-License-Identifier: MIT
export type StageFrame = {
  zenith: unknown; horizon: unknown; fog: unknown; sunColor: unknown
  sunPower: number; exposure: number
}
export interface StageOptions { floor?: boolean; fogNear?: number; fogFar?: number }
type RawOptions = { [Key in keyof StageOptions]?: unknown }
// Stage 3D catalog v1. Pick fields explicitly so renderer state stays local.
function clip(value: unknown, lo: number, hi: number, field: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(field + ' must be finite')
  return Math.max(lo, Math.min(hi, value))
}

// Stage reads #RRGGBB as sRGB. Its sky gradient bypasses tone mapping.
function triple(rgb: unknown): rgb is ArrayLike<unknown> {
  return (Array.isArray(rgb) || ArrayBuffer.isView(rgb)) && 'length' in rgb && rgb.length === 3
}
function hex(rgb: unknown, field: string) {
  if (!triple(rgb))
    throw new TypeError(field + ' must be a linear RGB triple')
  let result = '#'
  for (let i = 0; i < 3; i++) {
    const x = clip(rgb[i], 0, 1, field)
    const encoded = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
    result += Math.round(255 * encoded).toString(16).padStart(2, '0')
  }
  return result
}

/**
 * Project one sky frame onto the catalog's editable Characters props.
 * Clips linear RGB to [0,1], sun power to [0,20], exposure to [0.3,2],
 * and fog distances to [0,200]. Leave at least 0.1 between fog planes.
 * Merge lighting into existing lighting to keep the host's fill and fog scale.
 */
export function toStage(frame: StageFrame, options: RawOptions | null = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options))
    throw new TypeError('Expected Stage options')
  const { floor = false, fogNear = 14, fogFar = 150 } = options
  if (typeof floor !== 'boolean') throw new TypeError('floor must be boolean')
  const near = clip(fogNear, 0, 200, 'fogNear')
  const far = clip(fogFar, 0, 200, 'fogFar')
  if (far < near + 0.1) throw new RangeError('fogFar must be at least fogNear + 0.1 after clipping')
  return {
    atmosphere: {
      sky: hex(frame.zenith, 'zenith'),
      horizon: hex(frame.horizon, 'horizon'),
      fogColor: hex(frame.fog, 'fog'),
      sunColor: hex(frame.sunColor, 'sunColor'),
      sunPower: clip(frame.sunPower, 0, 20, 'sunPower'),
      fogNear: near,
      fogFar: far,
      floor,
    },
    lighting: { exposure: clip(frame.exposure, 0.3, 2, 'exposure') },
  }
}

/**
 * Accept 2–1024 { at, frame } samples from 0 through the scene duration
 * in integer milliseconds. Include a matching final sample for a loop.
 * Stage animates atmosphere only. Exposure stays at the first sample.
 */
export function toStageTrack(samples: { at: number; frame: StageFrame }[], options: StageOptions = {}) {
  if (!Array.isArray(samples) || samples.length < 2 || samples.length > 1024)
    throw new RangeError('Expected 2 to 1024 samples')
  const atmosphereKeys = []
  let first
  let previous = -1
  for (const { at, frame } of samples) {
    if (!Number.isInteger(at) || at <= previous || at > 3600000 || (!first && at !== 0))
      throw new RangeError('Expected increasing integer milliseconds from 0 through at most 3600000')
    const props = toStage(frame, options)
    first ??= props
    atmosphereKeys.push({ at, ...props.atmosphere })
    previous = at
  }
  if (previous < 16) throw new RangeError('Stage duration must be at least 16 milliseconds')
  if (!first) throw new RangeError('Expected the first sample')
  return { ...first, atmosphereKeys }
}
