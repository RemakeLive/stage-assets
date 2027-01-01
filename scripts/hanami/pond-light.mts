// SPDX-License-Identifier: MIT
import * as T from 'three'
import type {Plan,SkyPreset} from './year-life.mjs'
import { createSky, applyLighting, presets, evaluate, toStage } from '../../sdk/atmosphere/index.mjs'

// Frame the late sun between the pavilion and the bridge. Azimuth is measured
// clockwise from -Z. These are art-directed conditions, not an ephemeris.
const conditions = {
  day: {
    sky: { coverage: 0.395 },
    azimuth: 289,
    elevation: 55,
    ambient: 3.85,
    bounce: 0.57,
    haze: 0.017,
    water: 1,
  },
  overcast: { sky: {}, azimuth: 289, elevation: 55, ambient: 4.8, bounce: 0.39, haze: 0.027, water: 0.82 },
  sunset: {
    sky: { coverage: 0.26, cirrus: 0.43, turbidity: 4.35, exposure: 1.18 },
    azimuth: 318,
    elevation: 5.1,
    ambient: 4.2,
    bounce: 0.38,
    haze: 0.02,
    water: 0.58,
  },
  night: {
    sky: { moon: 1.95, moonAzimuth: 318, moonElevation: 23, coverage: 0.28 },
    azimuth: 318,
    elevation: -28,
    ambient: 6.2,
    bounce: 0.51,
    haze: 0.018,
    water: 0.1,
  },
}
function weather(preset:SkyPreset, phase:number, latitude:number) {
  const env = conditions[preset]
  const winter = 0.5 + 0.5 * Math.cos(phase * Math.PI * 2 - 0.08)
  const high = preset === 'day' || preset === 'overcast'
  const azimuth = env.azimuth + (high ? 13 * Math.cos(phase * Math.PI * 2) : 2 * (winter - 0.5))
  const elevation = env.elevation + (high ? 30 * (0.5 - winter) + 35.68 - latitude : 0)
  return { ...presets[preset], ...env.sky, azimuth, elevation, loop: 30 }
}

// Only for a custom Year plan. The released catalog keeps its original lighting.
// Project the chosen date to one editable palette, without material programs.
export function gardenPalette(plan:Plan, atmosphere:import('../../sdk/atmosphere/index.mjs').StageOptions) {
  const phase = plan.day / 365
  const sky = weather(plan.sky, phase, plan.climate.latitude)
  return toStage(evaluate(sky, phase * 30), atmosphere)
}

export function gardenLight(scene:T.Scene, sun:T.DirectionalLight, renderer:T.WebGLRenderer) {
  const fill = scene.children.find((m) => m instanceof T.HemisphereLight)
  if (!fill) throw Error('Missing hemisphere light')
  const domes = new Map<boolean,ReturnType<typeof createSky>>()
  return (preset:SkyPreset, phase:number, snow:number, light:boolean, latitude:number) => {
    if (!(scene.fog instanceof T.FogExp2) || !(scene.background instanceof T.Color)) throw Error('Missing garden atmosphere')
    if (!domes.has(light)) {
      const sky = createSky(light ? 'light' : 'hero')
      scene.add(sky.mesh)
      domes.set(light, sky)
    }
    for (const [key, sky] of domes) sky.mesh.visible = key === light
    const env = conditions[preset]
    const dome = domes.get(light)
    if (!dome) throw Error('Missing sky')
    const frame = dome.seek(weather(preset, phase, latitude), phase * 30)
    applyLighting(frame, { key: sun, fill, fog: scene.fog, renderer, distance: 21 })
    // Diffuse bounce from the stone banks and the ground under the trees.
    fill.intensity = env.ambient
    fill.groundColor.fromArray(frame.fog).multiplyScalar(env.bounce)
    scene.fog.density = env.haze + snow * 0.009
    scene.background.copy(scene.fog.color)
    return env.water * (0.77 + 0.23 * frame.visibility)
  }
}
