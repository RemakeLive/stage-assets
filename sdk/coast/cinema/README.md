# Shorelines

Open **Cinematic beaches** in the gallery. Pick a beach and try **Waterline** to see the swash from about a metre above sea level, **Aerial** to follow the bottom through the water or **Dolly** for a slow camera move. **Save frame** pauses and downloads a PNG at the current render resolution. Click the image or press Escape to restore hidden controls.

The WebGL 2 viewer in `dist/recipes/beaches.html` runs offline as a single file. For example, append `?beach=basalt&shot=waterline&quality=hero&still&clean` to start paused at 3.6 seconds with no controls. Reduced motion also starts paused. Playback stops at 60 seconds. Choose **Replay** to start again. The waves are aperiodic over the preview interval.

## Camera comparison

[![Original Coast Studio tiles at left, cinematic environments at right](compare.webp)](compare.webp)

Both columns are browser renders at 3.6 seconds. Each pair shares vertical FOV, aspect, heading and pitch. The original 24 m tiles on the left use the Coast Studio generator and lighting with a review camera scaled by 1/2.8 and centered on each tile's waterline. The right column uses the Shore camera. The environments reuse the catalog seeds and subjects with new terrain at a different scale. They do not reproduce surveyed locations.

| Beach | Source preset | Photographic cues | Hero triangles | Light triangles | Meshes |
| --- | --- | --- | ---: | ---: | ---: |
| Anse de Jade · `cove` | sol | Rounded granite, coconut palms and a pale lagoon floor as at Anse Source d’Argent | 576,049 | 173,490 | 9 |
| Raven Sound · `basalt` | ceniza | Columnar cliffs, stacks and reflective black sand as at Reynisfjara | 491,895 | 156,206 | 6 |
| Ponta Rubra · `cape` | sierra | Layered, undercut headlands and warm evening light inspired by Praia da Marinha | 603,512 | 161,682 | 6 |

## SDK

Run `bun run compile` at the repository root before importing the SDK. Use the pinned Three.js version and a dedicated renderer. The beach controls the shadow map, tone mapping, exposure, clipping planes and render targets. Sizes are in metres with Y up and mean sea level at zero.

```js
import { WebGLRenderer } from 'three'
import { createBeach } from './sdk/coast/cinema/index.mjs'

const renderer = new WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true })
renderer.setSize(1920, 1080)
const beach = createBeach(renderer, 'cove', 'hero')
beach.draw('shore', 3.6)
// Read the frame now, or draw again at any absolute time.
// Release the scene with beach.dispose() and the renderer with renderer.dispose().
```

Choose `shore`, `waterline`, `aerial` or `track` (Dolly). Time accepts signed seconds up to 100,000 in magnitude. The viewer provides `window.shorelines.frame('cove', 'track', 1.2)` for paused capture from 0 to 60 seconds. Reproduction is tested in one browser and runtime. Cross-GPU pixel identity is not guaranteed.

### Rendering and cost

- The water grid concentrates vertices in the surf zone and extends over a kilometre. Directional swells and a shore-relative crest drive displacement. Two additional slope samples and four scales of moving normals resolve ripples without CPU mesh updates.
- A depth texture rejects water behind land. A refracted lookup rejects foreground crossings. Exponential absorption tints the bed, moving cellular patterns approximate caustics and foam, and a Fresnel blend adds the mirrored landscape and sky. A moving wet band darkens sand as the swash retreats.
- The camera and canvas size key a cache for the land, volume clouds and planar reflection. Fixed shots update only the composite and sea each frame. Dolly redraws the landscape and reflection. Triangle counts describe scene content once. Shadow and mirror passes add work.
- The renderer uses half-float colour buffers where supported and falls back to 8-bit colour. Light disables screen-space ambient occlusion. It is the default at viewport widths up to 760 CSS pixels. The pixel caps below apply to the viewer. Standalone SDK users size their own renderer.

| Resource | Hero | Light |
| --- | ---: | ---: |
| Viewer target pixels / max pixel ratio | 3,840,000 / 2 | 740,000 / 1 |
| Reflection width and height | ½ | ¼ |
| Shadow map | 2048² | 1024² |
| Sea and sand RGBA8 | 512² | 256² |
| Stone RGBA8 | 256² | 128² |
| Tropical foliage RGBA8 | 256² | 256² |
| Cloud volume RG8 | 128 × 128 × 32 | 64 × 64 × 16 |

The surface is a height field. Breakers do not curl over, and there is no CFD, ray tracing or underwater camera. Screen-space refraction can lose offscreen detail and planar reflections approximate steep waves. Clouds and vegetation stay still. The camera paths frame a finite landscape. The [editable tiles](../README.md) retain their own static GLB and recipe export. Live shaders, cameras and atmospheric passes stay in this renderer.

### Verification

Run `bun install --frozen-lockfile`, `bun run test`, `bun run build` and `bun run build:api`. Serve with `bun run vite preview --host 127.0.0.1 --port 4191`. In a second shell with Playwright Chromium installed, run the following commands. Set `CHROMIUM` to use a system binary and `COAST_URL` for another base URL ending in a slash.

```sh
node scripts/coast/cinema/browser-test.mjs
node scripts/coast/cinema/capture.mjs
node scripts/coast/cinema/compare.mjs
node scripts/coast/cinema/capture.mjs --movie
ffmpeg -framerate 24 -i test-results/shorelines/movie/%04d.jpg -an -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart Shorelines.mp4
```

The browser test checks the gallery entry, navigation, frame changes, exact seek, end hold, replay, PNG download and offline mobile viewport. The capture commands write nine 1080p frames, six baseline images and an optional silent nine-second sequence under `test-results/shorelines`. The baseline aerial camera uses a 1/3.4 scale. SwiftShader timings include readback and encoding and cannot predict hardware FPS.

### References and license

The [Three.js ocean](https://threejs.org/examples/webgl_shaders_ocean.html), [water examples](https://threejs.org/examples/?q=water) and [GPU Gems, chapter 1](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) informed the reflection and multiscale wave approach. All meshes, textures and skies here are generated locally. No reference photographs or external shader sources are bundled. Original assets and renders are CC0 1.0. The code is MIT licensed.
