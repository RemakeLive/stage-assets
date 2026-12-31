# Alto · tropical hillside villa

[![Looking across the valley terrace](view-villa.webp)](../../public/assets/costa-alto.stage.json)

Open the [24-second Stage project](../../public/assets/costa-alto.stage.json) to play the assembly and tour. In the gallery, **Explore assembly** opens a slider with the same group timings. Select a layer to restore the exploded layout. **Tour the villa** starts with the furnished medium model. Use high detail for individual finishes or distant for exterior shots. The [Spanish guide](../../scripts/costa/alto-guide.md) gives the exact heights and key times.

## Assembly

[![Orthographic assembly key in Spanish](assembly.png)](assembly.png)

The floor datum is Y = 0 m. The rear approach reaches the pivot entrance at X = −3 m, Z = −4 m. A common 14 × 8 m slab supports the living and dining room, kitchen, bedroom and bathroom. Three 3.60 m openings lead to the 18 × 6 m terrace. The 7 × 3 m pool drops 1.56 m over eight equal risers. Its own frame takes the deeper pool shell below the deck.

The gable uses two pitches with a shared 5.50 m underside at X = 1.5 m. The exposed ring beams meet the screened clerestories at 3.24 m. Timber columns, cleats, zinc seams, roof lining, gutter falls and downpipes have independent geometry. The assembly is a visual explanation. The foundations and drainage have no structural or hydraulic calculations.

| Group in Stage | Placements | Initial lift | Motion |
| --- | ---: | ---: | --- |
| Ladera | 2 | 0 m | Fixed |
| Cimientos | 2 | 1.35 m | 0.70–1.90 s |
| Forjado | 3 | 3.85 m | 1.85–3.17 s |
| Pórticos | 1 | 5.82 m | 2.79–4.62 s |
| Equipamiento | 19 | 12.37 m | 3.94–6.08 s |
| Cerramientos | 10 | 16.13 m | 5.04–7.52 s |
| Cubierta | 2 | 22.48 m | 6.01–9.42 s |

The valley backdrop shares the site boundary vertices. Only the project adds that backdrop to the fixed group. Each moving group has hold, smooth and hold keys. Move the parent to change a lift, or edit its children to move individual parts. Furnishings descend before the enclosure so the layout stays visible. Overlapping movements are illustrative. These are presentation timings, independent of site construction practice.

## Choose an asset

| Download | Placements | Triangles | File bytes | Decoded placed bytes |
| --- | ---: | ---: | ---: | ---: |
| [Stage document](../../public/assets/costa-alto.stage.json) | 40 models | 314,389 | 21,169,811 | 15,841,704 |
| [Furnished villa](../../public/assets/costa-alto.stage-prefab.json) | 39 | 277,833 | 19,021,740 | 14,650,548 |
| [Exploded layers](../../public/assets/costa-alto-stack.stage-prefab.json) | 39 | 277,833 | 19,021,839 | 14,650,548 |
| [Medium GLB](../../public/assets/costa-alto-medium.glb) | 1 | 69,431 | 3,876,940 | 3,876,940 |
| [Distant GLB](../../public/assets/costa-alto-distant.glb) | 1 | 42,590 | 2,523,972 | 2,523,972 |

The 20 additions comprise 18 new model recipes and two static levels. They reuse 17 Nido models and the Mirador dining set. The full project also has seven groups, six lights and 18 camera keys. Use **Import structure** for the two stationary layouts. Switch between versions at the same world coordinates by placing either static GLB at [0, −6.45, 0] m. The distant model omits most indoor furniture. The fireplace represents an electric insert, the water uses fixed surface relief, and the glass uses portable PBR approximation.

## Stage shots

[![Assembly and tour captured inside Stage](contact.png)](contact.png)

## Finish studies

The following 1920 × 1080 stills use the editable layout and mountain horizon in the gallery renderer with a sky environment, contact occlusion and a directional light. The Stage footage above uses the lighting stored in the project.

| Terrace and valley | Outdoor kitchen |
| --- | --- |
| [![Plunge pool](view-deck.webp)](view-deck.webp) | [![Outdoor grill](view-grill.webp)](view-grill.webp) |
| **Eave and drainage** | **Kitchen and dining** |
| [![Rain system](view-gutter.webp)](view-gutter.webp) | [![Kitchen](view-kitchen.webp)](view-kitchen.webp) |
| **Electric hearth** | **Bedroom** |
| [![Hearth](view-hearth.webp)](view-hearth.webp) | [![Suite](view-bed.webp)](view-bed.webp) |

[![Serpentine wall and shower](view-spa.webp)](view-spa.webp)

## Mobile gallery

| Assembly slider | Compact villa |
| --- | --- |
| ![Rewind and play on mobile](mobile-assembly.png) | ![Inspect a detail on mobile](mobile-villa.png) |

## Reproduce

Use the [Costa setup](../../scripts/costa/README.md) for the toolchain and local gallery servers. Both static versions reuse the coordinates of the editable structure. The distant recipe filters interior placements before batching. Run the offline Stage test before the contact sheet and movie checks. The Stage test depends on the local Stage editor built from [c34c5c13](https://github.com/RemakeLive/stage-engine/tree/c34c5c13c9d557a99dd20e88524ee84c2b099c23). For the optional local WebCodecs muxer and validator installation see [Lumbre](../lumbre/README.md) and [Cruce](../sol/README.md).

```sh
bun run generate
node scripts/previews.mjs costa-alto
bun run build
bun run test
node scripts/costa/validate-glb.mjs
node scripts/costa/browser-test.mjs --alto
node scripts/costa/alto-plate.mjs
node scripts/costa/alto-stills.mjs
node scripts/costa/benchmark.mjs --alto
node scripts/costa/stage-test.mjs --tour --alto
node scripts/costa/lumbre-sheet.mjs --alto
node scripts/costa/lumbre-film.mjs --alto
node scripts/costa/lumbre-film-check.mjs --alto
node scripts/costa/pack.mjs --alto
node scripts/costa/nido-pack-test.mjs --alto
```

## Verification

The production build and 19 tests passed. Regeneration preserved the original 148 models, ten Costa structures, four previous projects and the 60 files of the Nido archive byte for byte. Khronos glTF Validator 2.0.0-dev.3.10 reported zero errors or warnings across 174 distinct GLBs. These include 168 catalog entries and six embedded vehicle parts from Cruce del Sol.

The gallery ran in Chromium at 1440 × 1000 and 390 × 844. The Stage editor imported and re-exported 22 GLBs, twelve structures and five projects with the network disabled after boot. The Alto re-export measured 21,169,833 bytes. The model bytes, transforms, keys, lighting, atmosphere and camera shots matched. The geometry tests cover entry and bedroom clearance, frames, walking surfaces, the seven pool steps and their base, and the camera paths. The slider tests reseek seven positions and compare the layer heights to the smooth Stage curves.

The silent movie has one 1280 × 720 AVC track with 576 samples at 24 fps. At the 18 cut endpoints, the maximum mean RGB difference was 9.970 levels compared with independent Stage screenshots at 320 × 180. The reference movie has 14,303,971 bytes, SHA-256 `42db2db0de8bba75815a66de8fb0dae347904817d1768d463b9441bd6a8667c2`. Encoded output varies by codec and browser.

## Matched views

[Camera track and measurements](comparison/measurements.json) from Chromium 156.0.8078.79 on the cloud CPU using ANGLE SwiftShader. The test used 60 matching frames per level at 640 × 360 with ten frames on each of six camera moves. Each render waited for a one-pixel readback. The figures exclude loading, shader compilation, the optional valley and the Stage project's additional lights. Physical AMD hardware was unavailable for this test.

| Villa | Mean submitted triangles | Mean draws | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Editable | 210,966 | 465 | 666.6 | 960.5 |
| Medium | 65,355 | 71 | 427.1 | 582.9 |
| Distant | 45,449 | 23 | 366.8 | 533.5 |

The furnished medium model used 85% fewer draw calls on average. Its median frame time was 36% lower. The distant model's median frame time was 45% lower. The images below compare the same views, including interior stress tests for the exterior-only level. Numbers are mean absolute RGB differences from the editable version on a scale of 0 to 255.

| Editable | Medium | Distant |
| --- | --- | --- |
| ![Editable Pool](comparison/high-5.png) Pool | ![Medium Pool](comparison/medium-5.png) 8.504 | ![Distant Pool](comparison/distant-5.png) 11.556 |
| ![Editable Drainage](comparison/high-15.png) Drainage | ![Medium Drainage](comparison/medium-15.png) 11.293 | ![Distant Drainage](comparison/distant-15.png) 11.493 |
| ![Editable Kitchen](comparison/high-25.png) Kitchen | ![Medium Kitchen](comparison/medium-25.png) 5.937 | ![Distant Kitchen](comparison/distant-25.png) 23.673 |
| ![Editable Hearth](comparison/high-35.png) Hearth | ![Medium Hearth](comparison/medium-35.png) 8.314 | ![Distant Hearth](comparison/distant-35.png) 36.131 |
| ![Editable Suite](comparison/high-45.png) Suite | ![Medium Suite](comparison/medium-45.png) 6.934 | ![Distant Suite](comparison/distant-45.png) 20.187 |
| ![Editable Villa](comparison/high-55.png) Villa | ![Medium Villa](comparison/medium-55.png) 7.843 | ![Distant Villa](comparison/distant-55.png) 8.429 |

For a general view, both static versions retain the pool, the slope and the roof silhouette. Among the six medium samples the largest change occurs at the eave, where the fine screens and downpipe fittings are simplified. Use the editable layout for that detail. The distant model removes the kitchen and hearth. The gallery limits that level to exterior presets.
