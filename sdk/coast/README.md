# Coast Studio

Open **Coast Studio** in the gallery after `bun run dev` or `bun run build`. The standalone page at `dist/recipes/coast.html` contains the renderer, the presets, MIT notices and the GLB exporter. Save it with **Offline editor**. It needs a WebGL 2 browser and makes no external asset requests. The main gallery loads no coast meshes.

For a full landscape with animated breakers, wet sand and depth-based refraction, open [Cinematic beaches](cinema/README.md).

[![Contact sheet of all presets at 2.5 seconds](previews.webp)](previews.webp)

## Authoring a coast

Choose a starting scene, then change the fluid, terrain, style and shoreline independently. Drag to orbit, zoom with the wheel, or pause and scrub. **Draw a shoreline** replaces the named shape with a line drawn from left to right. The tan region is land. Choose a named shape to discard a custom profile. Release a slider or finish a stroke to rebuild. Changing fluid restores its default optical and wave properties.

**Save recipe** keeps the editable settings. **Open recipe** accepts a Coast Studio JSON object up to 8 KiB. The file contains no camera or clock state. **Export GLB** pauses playback and saves the current frame, including the original recipe and seconds in the Coast node extras. Import this model in a glTF 2 viewer supporting vertex colours and alpha. Lighting, camera, shadows and playback stay in the studio. These recipes are independent of the Stage document and project API formats.

### Presets

Use the query string `?preset=salto&still` for a paused preview at 2.5 seconds. Substitute any ID below. The page respects reduced motion on startup.

| ID | Fluid | Terrain and shape | Rendering |
| --- | --- | --- | --- |
| sol | Ocean | Tropical crescent | Low poly |
| sierra | Ocean | Rugged cliffs | Detailed |
| pearl | Ocean | Straight pebble shore | Low poly |
| ceniza | Ocean | Black sand cove | Detailed |
| brisa | Ocean | Lagoon and dunes | Detailed |
| cayo | Ocean | Tropical island | Detailed |
| pozas | Ocean | Tidal pools | Detailed |
| pixel | Ocean | Tropical cove | Voxel |
| pino | Lake | Alpine basin | Low poly |
| rio | River | Pebble channel | Detailed |
| junco | Pond | Marsh basin | Low poly |
| salto | Waterfall | Cliff channel | Detailed |
| arroyo | Stream | Pebble channel | Voxel |
| magma | Lava | Volcanic channel | Low poly |
| limo | Mud | Marsh basin | Detailed |

## SDK

After installing dependencies, run `bun run compile` at the repository root to generate the ES modules and type declarations. Use the repository's pinned Three.js. The mesh generator also uses `sdk/shared/geometry.mjs`. Import `catalog.mjs` or `field.mjs` alone for data or sampling without Three.js.

```js
import { catalog, createCoast } from './sdk/coast/index.mjs'

const island = catalog.find(row => row.id === 'cayo')
const coast = createCoast({
  ...island.recipe,
  outline: [[-8, 1], [-4, -6], [6, -4], [8, 4], [2, 2], [-3, 5]],
  properties: { wavelength: 3, turbidity: 0.18, deep: '#074279' },
})
scene.add(coast.model)
coast.seek(7.25)
const { bed, sample } = coast.field
const floor = bed(0, 1)
const { y, depth } = sample(0, 1, floor, 7.25, {})
// Render with the host camera and lights, then release when removing the tile.
coast.dispose()
```

Each tile spans X from −12 to +12 m and Z from −10 to +10 m. Y points up, mean water level is zero and the cutaway base is at −2.65 m. Plant crowns and stones can extend beyond the footprint. The waterfall drops 3.85 m toward positive Z. Bed and surface share its elevation curve. A dry sample has nonpositive depth. Samples describe the analytic field before triangle interpolation or voxel cell-centre sampling.

- `recipe(input)` fills omitted root keys from Sol and validates version 1, a uint32 seed, a level in [−0.75, 0.75] m and names from `fluids`, `beaches`, `shapes` and `styles`. The recipe accepts only known fields. Build a new instance when changing settings.
- Optionally override the named shape with **one** of two profiles. `shore: [-3, 1, 4, 0]` supplies 2–64 evenly spaced Z samples between −9 and 9 m across X. Land lies on the negative Z side. `outline` supplies 3–64 XZ pairs within the footprint. The polygon closes automatically and uses the even-odd rule with land inside. Fine details below the grid spacing can disappear. Extreme levels may leave a dry tile.
- `properties` overrides any subset of `amplitude` (0–0.28 m), `wavelength` (1–10 m), `speed` (0–4 m/s), `current` (−4 to +4 m/s toward positive Z), `viscosity` and `turbidity` (0–1), and the six-digit hex colours `shallow`, `deep` and `foam`.
- `seek(seconds)` accepts finite signed seconds up to 10 million in magnitude. It updates vertex heights, normals, foam, tint and opacity from absolute time. Scrubbing backwards and offline frame stepping require no warm-up. Studio playback holds the last frame at 60 seconds until you choose Replay or seek. Byte reproducibility is tested within one runtime and dependency set.

### Rendering limits and budgets

Wave interference, a decaying radial ripple and a moving current approximate flow. Viscosity damps motion and foam. Turbidity changes the depth gradient and opacity. A shaded opaque bed is followed by front-facing translucent water with depth testing and depth writes off. Lava uses an opaque emissive material. The side faces on the cutaway have a separate depth tint. Specular highlights and crest glints approximate reflected light. The visible bed is alpha blended without ray tracing or refracted displacement. This is a height field with no fluid solver, collision response, underwater camera or breaking-wave overhangs.

Low poly uses flat terrain with 3 cells/m, detailed uses smooth normals with 5 cells/m, and voxel uses 0.5 m cells, 0.25 m steps and block colours. The tests cap the supplied presets at three single-material meshes, 4 MiB per GLB and fewer than 40,000 triangles (80,000 detailed). Custom combinations can exceed the preset budgets. Shadow passes add work beyond the mesh count. These limits describe content, not measured device frame rates.

### Verification

1. Run `bun install --frozen-lockfile`, then `bun run test` and `bun run build`. For just the coast tests use `node --test sdk/coast/coast.test.mjs`.
2. Serve the build with `bun run vite preview --host 127.0.0.1 --port 4191`.
3. Run `CHROMIUM=/path/to/chromium node scripts/coast/browser-test.mjs`. The script enters from the gallery, captures all presets, downloads each GLB, checks playback and direct seeking, draws and reloads a custom profile and injects the built HTML into an offline mobile viewport. Results stay under `test-results/coast`. Use the Khronos glTF Validator on the downloaded files for an independent format check.

Original generated meshes, palettes, recipes and the contact sheet are CC0 1.0. Source code is MIT.
