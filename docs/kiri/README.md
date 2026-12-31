# Kiri

[![Courtyard through the circular aperture](stills/7875.webp)](contact.png)

This one-storey house surrounds a 4 × 4 m garden. A pair of paper screens opens onto a steam-bent circular window. The route branches west to a dining table and a recessed display alcove, east to a bedroom and a cypress soaking bath. The planted roof lifts clear of the maple.

- Open the [light rehearsal](../../public/assets/costa-kiri-lite.stage.json) in Stage 3D to try all ten shots. The 26-second project retains the sliding doors, six lights, moving groups and cameras.
- Open the [detailed project](../../public/assets/costa-kiri.stage.json) to adjust individual components or shoot the close-ups. The garden, floor, living area, bath, bedroom, walls, roof and two sliding leaves occupy nine editable groups. Remove **Colinas** to change the background.
- In a blank scene, import the [37-part structure](../../public/assets/costa-kiri.stage-prefab.json). The assembly is settled and the entrance is open.
- See the [Spanish guide](../../scripts/costa/kiri-guide.md), [concept plan](plan.png), [contact sheet](contact.png) and [1920 × 1080 comparison](comparison.png).

The 15 × 11 m wall envelope sits on a 24 × 21 m site. The roof garden is a visual planting layer with no pedestrian access. Water, ripples and rain chains are static geometry. The assembly motion and clearances illustrate the scene. They carry no engineering, code or accessibility certification.

## Stage stills

[![Two matched projects on identical cameras](comparison.png)](comparison.png)

These captures come from the Stage editor with the browser offline after startup. Both projects use the same lighting, backdrop, scene keys and shot times. [Frame hashes and RGB differences](stills/matches.json) cover 14 pairs at 1920 × 1080 before thumbnail conversion. The mean absolute RGB difference across all pairs is 8.850 on a 0–255 scale, highest at the bath (15.529). Maple foliage, joinery, glazing bars, bedding and spa accessories simplify on the lighter set. The portable comparison archive contains all 28 full-size PNGs and a slider in `Comparar.html`. The thumbnails here measure 960 × 540.

| Shell descending | Courtyard after assembly |
| --- | --- |
| ![Wall assembly](stills/2042.webp) | ![Exterior](stills/4292.webp) |
| ![Shoji](stills/5375.webp) | ![Door opening](stills/6708.webp) |
| ![Ring](stills/7875.webp) | ![Basin](stills/9250.webp) |
| ![Salon](stills/11125.webp) | ![Dining area](stills/13167.webp) |
| ![Suite](stills/15333.webp) | ![Bath](stills/17708.webp) |
| ![Water and floating yuzu](stills/20208.webp) | ![Cedar and copper](stills/22542.webp) |
| ![Planted roof](stills/25417.webp) | ![Planted roof, rehearsal](stills/25417-lite.webp) |

## Reconfigure the house

[![Ground-floor section](plan.png)](plan.png)

Choose **Edit layers** in the gallery. Pick a layout, inspect it from any camera, then use **Save**. The saved structure includes only the referenced GLBs. Switching quality or closing the preview restores the furnished arrangement. Both static levels depict the furnished house from outside. Only the medium GLB includes furnishings.

| Roof off · 34 pieces | Unfurnished · 19 pieces | Shut screens · 37 pieces |
| --- | --- | --- |
| ![Roof off](layout-1.png) | ![Empty salon](layout-2.png) | ![Closed entrance](layout-3.png) |

The 2.21 m approach rises 260 mm over 4.604 m. Each moving leaf travels 955 mm. The two closed positions are at X = ±0.5 m and the open positions at ±1.455 m. The Y datum is the finished floor. Z increases towards the front entrance. [Kiri's placement schedule](../../scripts/costa/kiri-plan.mjs) and [export transform](../../scripts/costa/sol-plan.mjs) rotate each ground-centred GLB's survey offset by the item's yaw. The medium and distant versions share an anchor at [0, −0.608, 0].

Both projects pass the [triangle-based clearance tests](../../scripts/costa/kiri-check.mjs). The tests sweep the camera volume along each shot and check the assembled house, including the 909 mm clear strip beside the garden, 969 mm bath approach, 992 mm suite approach and 2.1 m head clearance. The threshold test uses the fully opened state. The camera reaches the opening after the screens have moved apart.

## Geometry and placement budgets

Placed GLB bytes count each copy. Draws in this table count indexed material primitives before frustum culling and extra render passes. The material limits run against the actual encoded GLBs. The static levels use reduced recipes, vertex colours and grouped finishes. The light project keeps its two detailed moving screens and bakes the other seven layers independently.

| Delivery | Model rows | Triangles | Draws | GLB bytes | File bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Detailed project | 38 | 297,885 | 671 | 15,621,448 | 20,873,174 |
| Light project | 10 | 68,196 | 94 | 4,501,004 | 6,030,156 |
| Editable house | 37 | 294,301 | 670 | 15,492,368 | 19,864,009 |
| [Medium](../../public/assets/costa-kiri-medium.glb) | 1 | 62,092 | 39 | 3,522,132 | 3,522,132 |
| [Distant](../../public/assets/costa-kiri-distant.glb) | 1 | 10,076 | 17 | 865,256 | 865,256 |

The detailed and light projects have 53 and 25 total Stage objects, respectively. They reference 388 and 92 material records, counting repeated placements. All PBR textures are embedded, including the procedural kozo fibre and charred cedar base colour and roughness maps. There are 22 new catalog assets, including two complete static variants. The offline kit adds 13 existing Nido and Mirador GLBs.

## Matched gallery renders

[Measurements and exact cameras](benchmark/measurements.json) cover 60 frames per version at 640 × 360 in Chromium 156.0.8078.79 with ANGLE SwiftShader. The cloud CPU rendered the same six moves in isolation with synchronous pixel readback. Timing excludes the first load. The static benchmark omits the Stage lights, animation and distant hills. These measurements cannot predict playback on a physical AMD GPU.

| Gallery version | Mean submitted triangles | Mean draw calls | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Editable | 151,873 | 300 | 476.5 | 1135.0 |
| Medium | 61,766 | 39 | 334.9 | 595.7 |
| Distant | 9,821 | 16 | 202.2 | 406.3 |

The medium version averaged 87% fewer draws and a 30% shorter median frame time than the editable model. The distant version uses opaque windows and omits room contents. The interior views below show why it belongs in the background.

| Editable | Medium | Distant |
| --- | --- | --- |
| ![Garden](benchmark/high-5.png) | ![Garden](benchmark/medium-5.png) | ![Garden](benchmark/distant-5.png) |
| ![Salon](benchmark/high-15.png) | ![Salon](benchmark/medium-15.png) | ![Salon](benchmark/distant-15.png) |
| ![Kitchen](benchmark/high-25.png) | ![Kitchen](benchmark/medium-25.png) | ![Kitchen](benchmark/distant-25.png) |
| ![Bedroom](benchmark/high-35.png) | ![Bedroom](benchmark/medium-35.png) | ![Bedroom](benchmark/distant-35.png) |
| ![Bath](benchmark/high-45.png) | ![Bath](benchmark/medium-45.png) | ![Bath](benchmark/distant-45.png) |
| ![Roof](benchmark/high-55.png) | ![Roof](benchmark/medium-55.png) | ![Roof](benchmark/distant-55.png) |

## Reproduce

Use the [Costa setup](../../scripts/costa/README.md) for Bun, Node, Chromium and the local preview servers. The Stage capture uses [revision c34c5c13](https://github.com/RemakeLive/stage-engine/tree/c34c5c13c9d557a99dd20e88524ee84c2b099c23). See [Lumbre](../lumbre/README.md) and [Cruce](../sol/README.md) for the optional WebCodecs muxer and Khronos validator. Finish other rendering before running the benchmark.

```sh
bun run generate
node scripts/previews.mjs costa-kiri
bun run test
bun run build
node scripts/costa/validate-glb.mjs
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/costa/browser-test.mjs
node scripts/costa/stage-test.mjs --kiri-edits
node scripts/costa/stage-test.mjs
node scripts/costa/kiri-plate.mjs
for id in kiri kiri-lite
do
  node scripts/costa/stage-test.mjs --tour --$id --stills 0 2042 4292 5375 6708 7875 9250 11125 13167 15333 17708 20208 22542 25417
done
node scripts/costa/kiri-stills.mjs
node scripts/costa/kiri-stills-test.mjs
node scripts/costa/pack.mjs --kiri
node scripts/costa/nido-pack-test.mjs --kiri
node scripts/costa/lumbre-film.mjs --kiri
node scripts/costa/stage-test.mjs --tour --kiri --film-frames
node scripts/costa/lumbre-film-check.mjs --kiri
node scripts/costa/benchmark.mjs --kiri
```

The 141-file kit includes an image index, placement guide, geometry, projects, concept plan and generator sources. From its extracted `source` folder run `bun install` and `bun run build`. The single dependency is Three.js 0.184.0. The local test rebuilt 35 GLBs, four structures and both project files byte for byte with Node 24.22.3. Initial dependency installation needs a network connection or a populated package cache.

The gallery tests exercise a 1440 × 1000 desktop and a 390 × 844 mobile viewport. A local loopback server supplied only the files of the comparison ZIP because this browser blocks file URLs. The viewer check verified all 28 native PNG dimensions, their hashes and the split control. Stage itself switched offline after startup. Its exported full and light documents measured 20,873,196 and 6,030,178 bytes. Their embedded objects, animation keys, lights, cameras and atmosphere matched the inputs.

The original geometry, image renders, camera tracks and layouts use CC0. Source code and the embedded Stage Characters component retain their MIT licenses.
