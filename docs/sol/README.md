# Cruce del Sol

[![The MIGA commercial corner](../../public/assets/costa-sol.webp)](../../public/assets/costa-sol.stage.json)

In **Stage 3D → Open document**, choose the [18-second street project](../../public/assets/costa-sol.stage.json). Seven camera moves share a 48 × 40 m intersection, the furnished bakery, an open terrace, glazed bus stop, two original cars, planted plazas and four residential buildings. A separate ring of background streets extends the set to 110 × 110 m. The bakery is the walkable interior. Portal apartments and the distant blocks are exterior sets.

[![Eight frames from the offline Stage timeline](contact.png)](contact.png)

## Pick an import

| Asset | Stage command | Triangles | File bytes | Placed GLB bytes |
| --- | --- | ---: | ---: | ---: |
| [Distant block](../../public/assets/costa-sol-distant.glb) | Import GLB | 49,294 | 3,373,528 | 3,373,528 |
| [Medium block](../../public/assets/costa-sol-medium.glb) | Import GLB | 76,146 | 5,662,628 | 5,662,628 |
| [MIGA corner](../../public/assets/costa-miga-corner.stage-prefab.json) | Import structure | 67,976 | 4,312,484 | 3,638,300 |
| [Editable block](../../public/assets/costa-sol.stage-prefab.json) | Import structure | 410,529 | 21,218,258 | 21,104,168 |
| [Camera tour](../../public/assets/costa-sol.stage.json) | Open document | 413,641 | 28,397,003 | 21,273,708 |

**Explore the block** starts at medium detail. For low-memory editing, use the distant GLB to plan sightlines and replace it with the detailed structure before close-ups. Both static versions fit the same frame at [0, 0, 0]. They use a baked material palette and simplified geometry, including a closed dark cabin in the lightweight wagon. **Inside MIGA** loads the four-part café alone. For vehicle close-ups use the individual [Savia roadster](../../public/assets/costa-savia.glb) and [Marea touring wagon](../../public/assets/costa-marea.glb).

## Survey and movement

The units are metres. The intersection centre is X = Z = 0 and Y points up. The [placement list](../../scripts/costa/sol-plan.mjs) specifies survey positions, yaw in degrees and scale. The exporter records each standalone model's pivot. The layout rotates and scales these offsets before placement. The two editable structures use the same café coordinates, so use either one on its own.

- The 7 m carriageways meet at grade Y = 0.10. Sidewalks are 3 m deep at Y = 0.25. Eight ramps rise 150 mm over 1.8 m to four 2 m wide zebra crossings. Signal heads are static, with east–west traffic on green.
- The corner shop has a rounded glazed façade, limestone arcade, timber sun shades, a bakery display, espresso station and upper seating. The 1.60 m clear entry is centred on X = −15.25. The finished ground floor is 4 mm above the pavement. Twenty oak treads rise 3.74 m. The menus use decorative marks.
- Savia is 4.322 m long and 1.311 m high. Marea is 5.032 m long and 1.582 m high. Both span 2.186 m at the mirrors. The stationary models retain body panels, glass, seats, switches, lighting and four wheel pivots. Calipers stay attached to the body.
- The project drives Marea along X from −18.15 to 20.35 over 11 seconds, with Z = 1.75. This is 3.5 m/s. A Stage group carries the body, four wheels and an optional seated figure. The front and rear axles are 2.862 m apart. Wheel keys turn about local X by distance divided by the 0.341 m radius in radians. The figure and steering wheel are fixed during the straight run.

## Camera list

[![Upper gallery of MIGA overlooking the intersection](upper.webp)](upper.webp)

Choose **high → Gallery** for the upper banquettes and seven stone tables. This view is 1.24 m above the floor. The lightweight versions simplify the rear wall, ceiling and seating. To recreate this still, run the following command with the preview server on 4190.

```sh
node scripts/costa/shot.mjs costa-sol '{"width":1280,"height":720,"format":"webp","photo":true,"prefab":true,"eye":[-18.62,5.236,-12.805],"target":[-11.74,5.185,-11.58],"fov":64,"sky":true,"sunDirection":[-4,5,3]}' test-results/upper.webp
```

### Vehicle previews

The individual car previews have a **Dashboard** camera inside each model. These four captures are from the built gallery. Marea uses 31,776 triangles and 1,054,528 bytes. Savia uses 35,516 triangles and 1,158,468 bytes. Each has 27 material draws before culling.

| Marea | Savia |
| --- | --- |
| ![Rear lights and roof rails](marea-Tail.png) | ![Savia front](savia-Front.png) |
| ![Marea dashboard](marea-Dashboard.png) | ![Savia dashboard](savia-Dashboard.png) |

### Stage timeline

| Time | View |
| ---: | --- |
| 0 s | Aerial approach over the crosswalk |
| 3.5 s | Low tracking view of Marea crossing the junction |
| 6.5 s | Savia and the café terrace |
| 8.5 s | Canopy stop 07 and the bicycle rack |
| 10.75 s | Move through the open glazed entrance |
| 13.5 s | Bread and pastries behind the counter glass |
| 15.5 s | Pull back from the timber fins and limestone arcade |

Edit the [camera keys](../../src/sol-views.js) or the [Stage model tracks](../../scripts/costa/sol-project.mjs) and run `bun run generate`. The project has no external models or textures. The shared MIT Characters adapter is included with its license.

## Reproduce

Follow the [catalog setup](../../scripts/costa/README.md). The gallery runs on 4191, the preview renderer on 4190 and the Stage Characters editor from c34c5c13 on 4187. The following commands use a local WebGL-capable Chromium build with AVC WebCodecs.

```sh
export CHROMIUM=/usr/bin/chromium
export STAGE_URL='http://127.0.0.1:4187/?view=scene'
bun run test
bun run build
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/costa/browser-test.mjs
node scripts/costa/stage-test.mjs
node scripts/costa/lumbre-sheet.mjs --sol
node scripts/costa/benchmark.mjs --sol
```

Run the optional Khronos check separately. It validates each distinct GLB once, including the model data embedded in the seven layouts and three Stage projects.

```sh
mkdir -p test-results/validation
(cd test-results/validation && { test -f package.json || echo '{}' >package.json; } && bun add gltf-validator@2.0.0-dev.3.10)
node scripts/costa/validate-glb.mjs
```

For just this project's offline camera test use `node scripts/costa/stage-test.mjs --tour --sol`. The local film tools are shared with Casa Lumbre. Install the [optional MP4 muxer](../lumbre/README.md#replay-the-checks) once, then run the following two commands.

```sh
node scripts/costa/lumbre-film.mjs --sol
node scripts/costa/lumbre-film-check.mjs --sol
```

The movie is written to `dist-pack/Sol.mp4` and stays outside Git. It uses the real Stage timeline at 1280 × 720, 24 fps, without audio. The editable composition is 1920 × 1080.
