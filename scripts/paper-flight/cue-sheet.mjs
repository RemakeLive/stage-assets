import { events, fps, sampleAt, secondsAt } from './score.mjs'

// Keep fractional milliseconds. Integer rounding would shift the 60 fps accents.
export function layerMarkers() {
  return Object.fromEntries(events.map(({ name, peak }) => [name, (peak * 1000) / fps]))
}

export function cueSheet() {
  const header =
    'name,kind,start_frame,peak_frame,end_frame,start_seconds,peak_seconds,end_seconds,start_sample,peak_sample,end_sample'
  const rows = events.map(({ name, kind, start, peak, end }) => {
    const frames = [start, peak, end]
    return [name, kind, ...frames, ...frames.map(secondsAt), ...frames.map(sampleAt)].join(',')
  })
  return [header, ...rows].join('\n') + '\n'
}
