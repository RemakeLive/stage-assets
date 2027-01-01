# Stage Sky

The [Hanami water pass](../shared/water.md) uses this Three.js WebGL 2 module for daylight, clouds, moonlight and scene lighting. Import from `index.mjs` or use the dependency-free `atmosphere.mjs` and `stage.mjs` modules in a data exporter.

In a repository checkout, run `bun run compile` at the root before importing the SDK or running its tests. The extracted Year kit already includes the compiled modules.

## Add a sky

```js
import * as T from 'three'
import { createSky, qualityFor, presets, applyLighting, createProbe } from './index.mjs'

const size = qualityFor(innerWidth, innerHeight, devicePixelRatio)
renderer.setPixelRatio(1)
renderer.setSize(size.width, size.height, false)
renderer.toneMapping = T.ACESFilmicToneMapping
const sky = createSky(size.quality)
const key = new T.DirectionalLight()
const fill = new T.HemisphereLight()
const fog = new T.FogExp2(0, 0.014)
scene.fog = fog
scene.add(sky.mesh, key, key.target, fill)
const probe = createProbe(renderer, sky, 128) // optional

function draw(seconds, refresh = false) {
  const frame = sky.seek({ ...presets.sunset, loop: 22 }, seconds)
  applyLighting(frame, { key, fill, fog, renderer, distance: 24 })
  if (refresh) scene.environment = probe.update()
  renderer.render(scene, camera)
}
draw(3.6, true)
// Later, unbind scene.environment, dispose the probe, then dispose the sky.
// Remove any lights you added and restore host-owned renderer settings as needed.
```

Use an ordinary perspective camera without reversed or logarithmic depth. The sky is an opaque far-depth triangle that ignores translations. Remove any previous skydome. Call `seek` before the first draw. The host owns the renderer, output transform, shadow updates and the lifetime of its lights. Keep the key and its target under the same parent with an unrotated world basis. The optional distance sets shadow-light placement in scene units. The fill and fog colors are updated in linear space. Fog density and near/far planes stay with the host. Hanami applies the display transform once, after sampling both views. Its mirror includes the garden and shares the actual sky and shadow map.

## Recipes and time

`recipe(input)` fills defaults, returns a frozen plain object and rejects unknown fields and invalid ranges. Use `{ ...presets.day, azimuth: 255, elevation: 5 }` for a manually aimed light. Omit both override fields to use approximate local solar time. No date, time zone, refraction correction or geographic ephemeris is implied. Directions are unit vectors toward the light. +X is east, +Y up and −Z north. Azimuth runs clockwise from north. Distances for cloud evaluation are in a virtual kilometre-scale shell.

| Settings | Values |
|---|---|
| hour, latitude, declination | 0–24 solar hours, −90…90° latitude, −24…24° solar declination |
| azimuth and elevation | Supply both or neither, 0…360° and −90…90° |
| turbidity, rayleigh, mie, anisotropy | 1–10, 0–2, 0–3 and 0–0.95 respectively |
| exposure, sunRadius | Linear multiplier 0.3–2, angular radius 0.1–2° |
| coverage, density, cirrus | 0–1, 0–3, 0–1. Set coverage and cirrus to zero for a clear sky |
| seed | Unsigned 32-bit integer. Changing it rebuilds the volume |
| wind, heading, loop | Drift scale 0–4, heading 0–360°, loop 1–3600 s or 0 for linear drift |
| moonAzimuth, moonElevation, moon, stars | 0…360°, −90…90°, intensity 0–2 for both |

Time is signed absolute seconds with magnitude at most 100,000. The default loop is 24 seconds. The cloud field follows a closed elliptical offset to return smoothly to the same sample. Zero disables wrapping. Keep time of day fixed for a weather loop, or animate `hour` yourself. At a fixed rate export frames `i / fps` for `0 <= i < duration * fps` to avoid a duplicated last frame. Determinism is tested within a single runtime. Texture interpolation, shader precision and image encoders can vary across devices.

## Lighting and reflections

- `evaluate(config, seconds)` gives approximate clear-air lighting, horizon, fog, cloud colors, direct power and the animation state. `sky.seek(config, seconds)` additionally evaluates the cloud volume along the key ray and attenuates the key and solar powers by the returned visibility. The fill is a hemispheric estimate. One directional visibility value applies to the scene. There are no spatial cloud shadows on individual objects.
- `sampleSky(frame, direction, {disk: false})` and `sampleReflection(frame, incident, normal, options)` are fast CPU clear-air estimates with optional disks. Incident points from eye toward the surface. Use the GPU for cloud structure and stars. The moon's position and brightness are artistic controls.
- `createProbe(renderer, sky, size)` renders the same sky through six views. Choose 32, 64, 128, 256 or 512 pixels per face. The default update hides the two disks and restores the previous visibility. Use `probe.update({ disk: true })` for a mirror-like sky. The map contains sky only. Recapture on lighting or weather changes as required. Use the same capture time for deterministic exports. The lower hemisphere extends the horizon color. Terrain and water should use their own scene reflection pass where needed.
- The analytic RGB model uses Rayleigh-like angular weighting, an anisotropic aerosol lobe, a low-sun optical path estimate and tuned twilight bands. It bakes the angular field into a 128 × 64 RGBA16F table. The low clouds integrate optical depth through a curved slab, take short secondary samples toward the key and blend with a separate ice-cloud sheet. A seeded periodic 96³ RG8 noise texture occupies 1,769,472 bytes in memory and ships as code. No meteorological, spectral or photometric calibration is claimed. The low-angle haze and direct visibility blend are artistic approximations. A small amount of grain or banding can appear on cloud edges and near the horizon.

## Budgets and portability

| Mode | View steps | Shadow steps | Maximum viewer pixels | DPR cap | Suggested host mirror scale |
|---|---:|---:|---:|---:|---:|
| Hero | 44 | 5 | 3,840,000 | 2 | ½ |
| Light | 16 | 2 | 740,000 | 1 | ¼ |

`qualityFor(width, height, dpr, 'auto')` selects Light through 760 CSS pixels and Hero above it. Both profiles use the same field. Light removes the finest detail octave. Hanami selects Light below 800 CSS pixels, lets the user override it and keeps at most one sky per quality. Its main and mirrored views both draw the sky. WebGL 2 with 3D textures is required.

## Stage v1 fallback

```js
import { evaluate, presets, toStage, toStageTrack } from './index.mjs'
const start = evaluate(presets.day)
const dusk = evaluate(presets.sunset)
const { lighting, ...skyProps } = toStageTrack([
  { at: 0, frame: start }, { at: 11000, frame: dusk }, { at: 22000, frame: start }
], { fogNear: 11, fogFar: 53 })
Object.assign(props, skyProps, { lighting: { ...props.lighting, ...lighting } })
```

Merge into the Characters props of a matching 22-second host document. For a still use `toStage(frame, options)` and clear stale atmosphere keys. A track requires 2–1024 strictly increasing integer millisecond keys from zero through the duration, 16–3,600,000 ms. Match endpoints for a loop. Exposure stays at its first value. Preserve the host's fill and fog scale. Linear colors clip to [0,1] before sRGB encoding. Sun power clips to [0,20]. Exposure clips to [0.3,2]. Fog near and far default to 14 and 150, clip to [0,200] and must differ by at least 0.1. Floor defaults to false.

The output is an editable props fragment. Stage v1 draws its own gradient, fog and fixed-direction sun. It cannot reproduce the cloud field, moving light direction, probe, stars, moon or animated exposure. The adapter writes no executable shader or private fields. Hanami writes one palette for a saved plan with an explicit sky choice. Existing release files retain their original lighting.

Run `node --test sdk/atmosphere/*.test.mjs` to check the module and Stage projection.

## Research and attribution

The implementation uses original code and procedural textures. Papers informed design decisions only. No fitted tables, shader source, media, game assets or source archives from these references are bundled.

- [Preetham, Shirley and Smits, A Practical Analytic Model for Daylight, 1999](https://doi.org/10.1145/311535.311545) motivates inexpensive directional sky and haze controls.
- [Hošek and Wilkie, An Analytic Model for Full Spectral Sky-Dome Radiance, 2012](https://cgg.mff.cuni.cz/projects/SkylightModelling/) motivates low-sun and high-turbidity comparisons.
- [Bruneton and Neyret, Precomputed Atmospheric Scattering, 2008](https://doi.org/10.1111/j.1467-8659.2008.01245.x) describes precomputed multiple scattering. This module uses a simpler original angular RGB table.
- [Guerrilla, The Real-Time Volumetric Cloudscapes of Horizon Zero Dawn, 2015](https://www.guerrilla-games.com/read/the-real-time-volumetric-cloudscapes-of-horizon-zero-dawn) discusses separate cloud forms and time-dependent lighting.
- [Three.js Sky](https://threejs.org/docs/pages/Sky.html) documents the option of hiding the sun disk for environment captures. Code is MIT licensed. Original generated textures are CC0 1.0. The offline calendar includes the Three.js notice.
