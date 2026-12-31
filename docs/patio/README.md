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
node scripts/costa/lumbre-film-check.mjs --patio
node scripts/costa/pack.mjs --patio
node scripts/costa/nido-pack-test.mjs --patio
node scripts/costa/benchmark.mjs --patio
```

The local kit contains 47 model files with previews, the two projects, the original structure and its two alternate elevations. Extract it before opening `Indice.html`. The preset test compares both variants against downloads from Chromium. The gallery benchmark uses the three district levels without the surrounding streets or the six project lights.
