# Costa at sunrise

Open **Costa at sunrise** in the gallery’s Paseo del Sol section, or load `/recipes/costa.html` from the dev server. The first view faces along the promenade. **Coastal glide** moves along it, **Surf** looks into the sun and **Above the city** looks down across the roofs. **Tour cameras** follows the original five cuts in 20 seconds. Scrub in either direction, switch quality, save a PNG or hide the controls. Tap the canvas or press Escape to restore them. Reduced motion starts paused.

![Live High render of the promenade and surf](harbor-live.webp)

## Two renderers

| | Live viewer | Stage 3D project |
| --- | --- | --- |
| Entry | `recipes/costa.html` | Project ID `costa` or the viewer’s `costa-harbor.stage.json` download |
| Geometry | High loads the street prefab. Light uses its original medium LOD. Both keep the interiors. | Original medium street, villa, garden, fig and apartment GLBs. The revised bay and two editable quay boxes are specific to this project. |
| Sea | Coast Studio waves, shore wash, foam, refraction, mirrored city and sky | Static relief, normal and color textures, shoals and short wakes in the embedded bay GLB |
| Lighting | Atmosphere Ultra, a sun shadow map and a sky probe for glazing and metals | Stage lighting, fog, atmosphere colors, fixed engine sun direction and a partially transparent baked Coast sky |
| Camera | Four additional views plus the original tour in a common world frame | Original ten keys, all five cuts and all six original object transforms. Camera and atmosphere controls remain editable. |

The live renderer translates the street and cameras together to align the pavement with the beach, in metres. Its procedural shelf slopes into the sea, with sand, rocks and grasses below the kerb. Only the two seaward sailboats from the island model are drawn. The sun sits 9° above the horizon at azimuth 115°. Its direction drives shadows and sea glints. The direct and mirrored passes share the same sky. The probe omits the sun disk to avoid doubling the light. Weather and sunlight stay fixed over this short exposure. Water evaluates at absolute time, so static cameras reuse the land and reflection passes. Moving cameras render them again.

High uses 2048² shadows, a 128² cube face, half-resolution reflections, multisampling on the land pass and Coast ambient occlusion. Light uses 1024² shadows, a 64² face, quarter-resolution reflections, fewer terrain samples and no ambient occlusion. Light is the default for small screens and coarse pointers. These choices limit work and memory, without a frame-rate guarantee.

## Matched Stage frames

The left column is the original project from Stage Assets `3cdd230`. The right column is the revised project. Both columns came from the Stage 3D canvas in Stage Engine `613ced8b4613` under the same Chromium driver at 1280 × 720. Top and bottom show the saved tour at 0 and 14 seconds. The middle pair uses the same **unsaved** camera edit in each project to reveal the sea. Its position is (−31, 5.1, 23.1), target (5, 1.3, 10) and vertical field of view 49°.

![Before and after in Stage 3D, with the same street, waterfront and apartment views](harbor-comparison.webp)

The original catalog, GLBs, prefab and `costa-tour.stage.json` stay intact. The producer derives a separate download and publishes only its data through API v1. The download includes the original Stage adapter. The v2 catalog references the same 3D row and v1 bytes. The API strips the adapter, retains its field allowlist and never accepts shader code. The baked sky is a checked-in image from [the authoring script](../../scripts/costa/harbor/bake-sky.mjs), so GPU or JPEG encoder differences cannot invalidate the pinned project digest during a build. Changing it requires a deliberate re-bake, visual review and digest update.

## Reproduce

Use Bun 1.4.4 and the repository lockfile. From the repository root run the same checks as Catalog.

```sh
bun install --frozen-lockfile
bun run test
bun run build
bun run build:api
bun run vite preview --host 127.0.0.1 --port 4191
```

In a second shell, set `CHROMIUM` to a WebGL 2 executable or use Playwright’s installed Chromium.

```sh
node scripts/costa/harbor/browser-test.mjs
node scripts/costa/harbor/editor-test.mjs ../stage-engine/dist-playground
```

The first check opens the built gallery and follows its link. It checks moving water at a fixed camera, byte-identical PNGs after seeking back through set changes, controls, downloads and desktop and touch-emulated mobile layouts. For a clean still open `recipes/costa.html?view=surf&quality=hero&still&clean` and call `window.costa.frame('surf', 4)` in seconds. The other quality value is `light`. The optional `--movie` flag writes 168 original 960 × 540 frames at 24 fps to `test-results/costa-live/movie`.

The second check needs a separately built, unmodified Stage Engine playground. It serves the real `stage-3d/?project=costa` entry and substitutes only the local publisher responses. It tests loading, deterministic seek, play, pause, editing the first field of view to 41°, exporting and reopening the edited and original projects. To compare an older build, pass its API directory, an output directory and its original Stage download as the last three arguments. No browser test writes to the consumer repository or contacts the public API.

## Proposed Stage renderer extension

A future Stage renderer could offer a first-party coastal preset behind a versioned capability flag. Ship the renderer with the consumer and keep project files declarative. Accept a closed preset ID, seed, sea level, coast alignment, swell and sun angles as finite bounded values. The reader should reject unknown fields, URLs, executable source and out-of-range numbers. Derive the light, sky probe and water from the same frame time, respect the device budget, and replace only the explicitly designated fallback bay. Test reverse seeks, quality changes, context restoration, import, export and project limits on both paths. Continue serving the present static project to v1 consumers. This extension is a proposal only.
