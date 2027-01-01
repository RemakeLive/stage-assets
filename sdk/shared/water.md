# Optical water for Three.js

The [coastal renderer](../coast/cinema/README.md) and [Hanami calendar](../../docs/hanami/year.md) share a packed procedural texture, perspective depth reconstruction, refraction rejection at silhouettes, channel-wise absorption, Fresnel reflectance and a planar reflection lookup. The module exports fixed GLSL functions used by the two source renderers. A project or saved garden supplies data only.

In a repository checkout, run `bun run compile` at the root before importing the modules. The extracted Year kit includes the compiled files.

## A still pond

```js
import { createStillWater } from './sdk/shared/still-water.mjs'

// footprint is the existing horizontal surface mesh in the scene.
// The camera is a Y-up, unparented perspective camera. Units are metres.
const pond = createStillWater(renderer, footprint, {
  level: -0.18,
  extinction: [1.51, 0.65, 0.73],
  colour: 0x105656,
  gloss: 0.046,
  sources: [], // Optional live Vector3 references, up to 16
})
pond.render(scene, camera, {
  cycle: day / 365,
  sun, // DirectionalLight aimed at the origin
  light: false,
  ripples: 0.85,
  clarity: 0.72,
  irradiance: 1,
})
// Call pond.dispose() when retiring the scene.
```

Use a standard full-canvas WebGL 2 renderer with a conventional perspective depth buffer. Build once after placing the mesh. Its world-space footprint is copied at construction. Rebuild when moving the footprint. The host owns the source mesh, lighting, scene, camera, animation and renderer. The pass hides the source water during rendering and restores visibility, render target and shadow update policy on return. With manual shadows, mark the shadow map for update when the sun or geometry changes.

- `cycle` is absolute time divided by a chosen period. Texture motions advance by whole repeats and directional ripples by whole turns. A negative value runs backwards without retained simulation state.
- `clarity` is a 0–1 control over optical extinction. Use 0.72 for the supplied inverse-metre coefficients. `colour` sets the scattering tint. `irradiance` adjusts its brightness with the environment. `gloss` sets additional reflected light near normal incidence.
- `ripples` scales the normal perturbation. The footprint itself stays level. The pond omits the coastal breakers, swash and foam.
- Each entry in `sources` is a Three.js Vector3 with the XZ centre in its first two components and slope amplitude in its third. Update these references directly. The calendar positions ten small concentric disturbances behind the swimmers and scales them by depth.
- The first pass draws the entire garden, including submerged objects, into linear colour and depth targets. The reflected camera uses an oblique near plane through the water surface and shares the current shadow map. The composite rejects foreground surfaces and distorted lookups across depth discontinuities. Caustics use warped texture samples, and the filter applies the display transform once.
- At 1280 × 720, High uses a 640 × 360 mirror, a 512² RGBA8 water tile and up to four multisamples on the main target. At 800 × 450, Light uses a 200 × 113 mirror, a 256² tile, a single sample and fewer detail lookups. Half-float colour is used when supported, with an 8-bit fallback. The reflection still requires geometry submissions. The optional Hanami gravel and relief map is 512², and the botanical bank adds one batch of 96 submerged stones.

This is an artistic above-water approximation. It is not intended for underwater navigation, arbitrary orientation, fluid dynamics, two-way coupling to the fish or ray-traced transport. Outside the screen, refracted objects cannot be sampled. The native Stage project and GLB exports do not run these passes.

The original generated maps and rendered assets are CC0 1.0. Source code is MIT licensed.
