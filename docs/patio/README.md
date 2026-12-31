# Patio Sur

[![Five-storey residence, studio and courtyard](view-district.webp)](../../public/assets/costa-patio-lite.stage.json)

A 56 × 43 m mixed-use block in metres. The two wings frame a public plaza. Cross the avenue, visit a design studio, then walk from the residential entrance through an open sliding door into the garden apartment. All models and textures are original CC0 assets. The embedded Stage Characters component retains its MIT notice.

- **Rehearse** with the [light project](../../public/assets/costa-patio-lite.stage.json). The fixed district is batched, with the moving car, driver, wheels, surrounding buildings, lights and camera cuts still separate.
- **Edit** the [full Stage document](../../public/assets/costa-patio.stage.json) to move individual placements. Use **Open document** in Stage 3D.
- **Build** with the [82-part prefab](../../public/assets/costa-patio.stage-prefab.json). Use **Add object → Import structure** in a blank scene. The stationary car occupies one placement. The surrounding streets and lights belong to the tour.
- **Present** using the [Spanish placement guide](../../scripts/costa/patio-guide.md), [floor plan](plan.png) and [twelve-frame contact sheet](contact.png).

## Public route and interiors

[![Ground floor cut 1.5 m above finished floor](plan.png)](plan.png)

The street is 8 m wide at Y = −0.14 m. Both 2.1 m approaches to the 5 m crossing slope at 1 in 15. The plaza and lobby meet at Y = 0. A 1.05 m clear sliding door at X = 4, Z = −7 leads to the fitted apartment. The kitchen, dining table, bed, sliding doors, bathroom and soft seating reuse Nido and Mirador parts. A pair of 12-riser flights climbs to the first landing at 4 m. The ground-floor office, reading room, lobby, apartment and first landing are walkable. Upper private rooms and west shop windows use shallow sets. The lift, fountain and cycle are static. The drawing is a visual guide without engineering or accessibility certification.

| Courtyard and transport | Facade and workspaces |
| --- | --- |
| [![Cargo tricycle at the solar dock](view-cycle.webp)](view-cycle.webp) | [![Residential balcony detail](view-balcony.webp)](view-balcony.webp) |
| [![Fountain and jacarandas](view-court.webp)](view-court.webp) | [![Forma studio](view-studio.webp)](view-studio.webp) |
| [![Reading salon](view-books.webp)](view-books.webp) | [![Model of a hillside home](view-model.webp)](view-model.webp) |

| Entrance and shared living | Garden apartment |
| --- | --- |
| [![Fanlight, stair and mail room](view-lobby.webp)](view-lobby.webp) | [![Fitted galley](view-kitchen.webp)](view-kitchen.webp) |
| [![Salon overlooking the court](view-salon.webp)](view-salon.webp) | [![Bedroom and wardrobe](view-bed.webp)](view-bed.webp) |
| [![Glazed shower, washbasin and WC](view-spa.webp)](view-spa.webp) | The 1920 × 1080 stills use a separate gallery light rig and contact occlusion. The movie uses Stage lighting. |

## Replace the façade

In the gallery, select **Design façades** and choose **Original**, **Loggias** or **Terracotta**. The detailed view updates all 32 bays. Choose **Balconies** to inspect the change. Save the edited prefab before switching quality or closing the viewer. The two baked GLBs represent the original arrangement.

| Original | Loggias | Terracotta |
| --- | --- | --- |
| ![Original](original.png) | ![Loggias](loggias.png) | ![Terracotta](terracotta.png) |

To author a different pattern, edit the floor strings in [patio-bays.js](../../src/patio-bays.js), then regenerate. Each row goes left to right on its own façade and the first row is the lowest residential storey. Main rows have six letters, west rows four. A = curved loggia, V = louvres, N = flower window and W = winter garden. Keep at least one placement of each type in the original layout so its GLB is available in the embedded dictionary.

Each bay occupies 4 m with a 3.2 m floor pitch. The central wall faces +Z. Anchor the first six bays at X = −10, −6, −2, 2, 6 and 10, with Y = 4 and Z = −2. The west wall faces +X with yaw 90°, X = −15 and Z = 6, 2, −2 and −6. Add the panel's `placement` from the catalog to the anchor. For west bays rotate [dx, dy, dz] to [dz, dy, −dx] first. A curved loggia in the first west bay therefore sits at [−14.7425, 3.792, 6].

## Combined budgets

The structures use a dictionary of embedded GLBs. Placement bytes count a repeated panel or tree each time it is instantiated. A draw here counts one indexed material primitive before camera culling, shadow passes or transparency passes.

| Asset | Model rows | Triangles | Draws | Placed GLB bytes | File bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Editable Stage tour | 88 | 435,351 | 1,392 | 25,315,132 | 33,825,314 |
| Light Stage tour | 8 | 140,604 | 106 | 7,838,900 | 10,477,354 |
| Editable district | 82 | 413,927 | 1,376 | 23,815,812 | 24,924,995 |
| [Medium](../../public/assets/costa-patio-medium.glb) | 1 | 89,184 | 67 | 5,365,180 | 5,365,180 |
| [Distant](../../public/assets/costa-patio-distant.glb) | 1 | 17,592 | 15 | 1,348,928 | 1,348,928 |

The full tour has 101 Stage objects and the light project has 16. Both include six lights and use the same 30-second camera path. The moving Marea covers 38.5 m in eleven seconds. The six driver, chassis and wheel GLBs are shared with Cruce del Sol. For the preview the rehearsal set omits the parked vehicle so only the animated car occupies the road.

Place either static model at [0, −0.302, 3.5]. Move adjoining copies by exactly 56 m along X. Remove the optional **Entorno** group before extending the street. Prefer a distant GLB for each additional block. Never superimpose two detail levels. The distant level omits interiors and the tricycle, simplifies the planting, railings, glass and road hardware, and is intended for exterior views.

## Reproduce

Use the [Costa toolchain and servers](../../scripts/costa/README.md) and [Stage editor revision c34c5c13](https://github.com/RemakeLive/stage-engine/tree/c34c5c13c9d557a99dd20e88524ee84c2b099c23). The optional WebCodecs muxer and Khronos validator setups are documented in [Lumbre](../lumbre/README.md) and [Cruce](../sol/README.md). Regenerate before loading the gallery. Run the browser tests against the production build. Finish the other renders before benchmarking.

```sh
bun run generate
node scripts/previews.mjs costa-patio
bun run test
bun run build
node scripts/costa/validate-glb.mjs
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/costa/browser-test.mjs
node scripts/costa/stage-test.mjs --patio-edits
node scripts/costa/stage-test.mjs
node scripts/costa/patio-compare.mjs
node scripts/costa/lumbre-sheet.mjs --patio
node scripts/costa/patio-plate.mjs
node scripts/costa/patio-stills.mjs
node scripts/costa/lumbre-film.mjs --patio
node scripts/costa/stage-test.mjs --tour --patio --film-frames
node scripts/costa/lumbre-film-check.mjs --patio
node scripts/costa/pack.mjs --patio
node scripts/costa/nido-pack-test.mjs --patio
node scripts/costa/benchmark.mjs --patio
```

The local kit contains 47 model files with previews, the two projects, the original structure and its two alternate elevations. Extract it before opening `Indice.html`. The preset test compares both variants against downloads from Chromium. The gallery benchmark uses the three district levels without the surrounding streets or the six project lights.

## Verification

All 22 local tests passed. The first 168 catalog entries, twelve Costa layouts, five earlier projects, eight voxel structures and fifteen voxel construction plans were preserved. Both Nido and Alto kits regenerated byte for byte. Khronos glTF Validator 2.0.0-dev.3.10 reported zero errors or warnings across 205 distinct GLBs, including 198 standalone assets, six animated Marea parts and the rehearsal district.

Chromium tested the gallery at 1440 × 1000 and 390 × 844, including downloads, filtering, repeated previews and façade changes. See the mobile [maquette](mobile.png) and [terracotta variant](mobile-facade.png). Stage imported and re-exported 27 standalone models, 13 structures, both alternative façade downloads and all seven projects after disconnecting the browser from the network. The detailed and light tour re-exports were 33,825,336 and 10,477,376 bytes. Embedded objects, transforms, keys, lights, atmosphere and shots matched the inputs.

The silent movie has one 1280 × 720 AVC track with 720 samples at 24 fps. At each cut, the test compares the first and last encoded frame of the shot with Stage screenshots at the corresponding sample time. Compared with those screenshots, the largest mean absolute RGB difference at a cut endpoint was 5.841 on a 0–255 scale at 320 × 180. The reference movie measures 17,890,369 bytes, SHA-256 `e1f79f43ce51e322bee4db42a60920f726ec3f741767e1b0bcd26a6db4bfebd3`. Encoded bytes depend on the browser and codec.

### Stage project comparison

[All 24 endpoints](rehearsal/differences.json) were captured by scrubbing the two offline projects. Differences were measured at 640 × 360 before converting the thumbnails to WebP. Mean absolute RGB error across the endpoints was 14.923 levels out of 255. The light set simplifies the window screens, foliage, books and model details. Keep the editable version for close-ups.

| Full | Light |
| --- | --- |
| ![Detailed District](rehearsal/editable-District.webp) | ![Rehearsal District](rehearsal/light-District.webp) |
| ![Detailed Model](rehearsal/editable-Model.webp) | ![Rehearsal Model](rehearsal/light-Model.webp) |
| ![Detailed Salon](rehearsal/editable-Salon.webp) | ![Rehearsal Salon](rehearsal/light-Salon.webp) |

### District performance

[Measurements and exact camera path](comparison/measurements.json) from Chromium 156.0.8078.79 on a cloud CPU with ANGLE SwiftShader. Each static level followed the same six moves for 60 frames at 640 × 360. Timing includes a synchronous pixel readback, excludes initial loading and shader compilation, and does not measure a physical AMD GPU or Stage editor playback.

| District | Mean submitted triangles | Mean draw calls | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Editable | 253,919 | 823 | 774.0 | 1115.1 |
| Medium | 80,141 | 60 | 381.1 | 509.2 |
| Distant | 17,579 | 17 | 210.2 | 290.2 |

Compared with the editable district, the medium version averaged 93% fewer draw calls and its median frame time was 51% lower. The distant model's median was 73% lower. The image rows compare matched viewpoints. Numbers are mean absolute RGB differences from the original on a 0–255 scale. The studio and salon views show the limitations of the distant version at close range.

| Editable | Medium | Distant |
| --- | --- | --- |
| ![Editable District](comparison/high-5.png) District | ![Medium District](comparison/medium-5.png) 15.336 | ![Distant District](comparison/distant-5.png) 23.240 |
| ![Editable Avenue](comparison/high-15.png) Avenue | ![Medium Avenue](comparison/medium-15.png) 11.202 | ![Distant Avenue](comparison/distant-15.png) 18.400 |
| ![Editable Studio](comparison/high-25.png) Studio | ![Medium Studio](comparison/medium-25.png) 6.183 | ![Distant Studio](comparison/distant-25.png) 58.493 |
| ![Editable Balconies](comparison/high-35.png) Balconies | ![Medium Balconies](comparison/medium-35.png) 26.970 | ![Distant Balconies](comparison/distant-35.png) 32.940 |
| ![Editable Court](comparison/high-45.png) Court | ![Medium Court](comparison/medium-45.png) 15.378 | ![Distant Court](comparison/distant-45.png) 29.973 |
| ![Editable Salon](comparison/high-55.png) Salon | ![Medium Salon](comparison/medium-55.png) 5.185 | ![Distant Salon](comparison/distant-55.png) 43.565 |
