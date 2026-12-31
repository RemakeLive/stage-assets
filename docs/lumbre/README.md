# Casa Lumbre

Open [the 34-second document](../../public/assets/costa-lumbre.stage.json) in Stage 3D. Select **Open document** and play the sequence. It carries all 15 model placements, the five warm point lights, the camera keys and the MIT Characters adapter. The camera cuts between ten moves in a single furnished set. The GLB assemblies are static.

[![Ten frames from Stage 3D, arranged in timeline order](contact.png)](contact.png)

## Choose a working scale

| File | Import action | Triangles | File bytes | Placed GLB bytes |
| --- | --- | ---: | ---: | ---: |
| [Compact house](../../public/assets/costa-lumbre-home.glb) | Import GLB | 82,647 | 4,518,632 | 4,518,632 |
| [House with rooms](../../public/assets/costa-lumbre.stage-prefab.json) | Import structure | 134,847 | 8,407,195 | 6,303,816 |
| [Street to garden](../../public/assets/costa-lumbre-lot.stage-prefab.json) | Import structure | 256,779 | 14,959,739 | 12,066,736 |
| [Camera tour](../../public/assets/costa-lumbre.stage.json) | Open document | 256,779 | 16,111,083 | 12,066,736 |

For lighter editing, start with the compact GLB. It shares a small palette across six groups so rooms outside the camera frustum can be culled separately. Angular samples are reduced on rounded fittings. Sub-7 cm hardware and small bevels are simplified. Use the individual room GLBs or the editable project for close shots. Switch manually between **medium** and **high** in **Tour the house**. Choose **Full property** to see the pool, trees, street, car and bay.

## Two floors, one survey frame

Select **Ground plan** or **Upper plan** in the gallery to look down through a horizontal section 1.50 m above each floor. The entry faces +Z at the bottom. The floor views are orthographic cuts through the actual meshes.

| Ground floor | Upper floor |
| --- | --- |
| ![Music room, stair, kitchen and dining area](ground.png) | ![Suite, landing, bath and study](upper.png) |

The enclosed footprint is 12 × 9 m. Balcony, eaves and foundations bring the shell bounds to 13.30 × 6.971 × 12.60 m. The property uses a 24 × 20 m garden and two 12 m road tiles. All coordinates below are in metres, Y up, relative to the group origin. Read the exact room offsets from each asset's `placement` array in [the catalog](../../public/assets/catalog.json). A standalone GLB has its pivot at floor level in the centre of its horizontal bounds.

- The sidewalk sits at −0.18 m. A 4.50 m approach rises at 4% to the pivot entrance. Move left to the music room or right to the kitchen. A sliding opening at the rear connects the salon to the water garden.
- The stair at the origin rises along −Z. Eighteen steps of 180 mm × 300 mm meet a landing at 3.24 m through a 1.44 × 5.40 m floor opening. The 1.10 m doorways open to either side. A 1.05 m passage connects the bath and work area. The bedroom slider opens onto a screened balcony.
- The compact GLB restores the same survey frame at [0, −0.25, 0]. Import the six-part structure for independent editing of shell, stair and four furniture sets. The 15-part version adds the grounds. The large bay backdrop can be hidden for indoor work.

## Camera plan

| Start (s) | Subject | Detail |
| ---: | --- | --- |
| 0 | Street | Timber fins, balcony guard, planting and entry marker |
| 4 | Threshold | Approach from the street through the pivot opening |
| 7 | Salon | Swept sofa back, folded textile, piano and relief panels |
| 10.5 | Record deck | Tonearm, platter, storage and amplifier |
| 13 | Kitchen | Open sink cutout, fittings, ovens and coffee station |
| 16.5 | Dining | Bent chairs, layered tableware and globe pendants |
| 19 | Stair | Glass guards, oak rail, skylight and landing |
| 24 | Suite | Pocket reveal, upholstered headboard and draped bedding |
| 27 | Bath | Rain head, shower screen, tub filler and basin |
| 30 | Water garden | Pool, pergola and terrace opening |

The [shot list](../../src/lumbre-views.js) contains the exact camera and target coordinates, fields of view and durations. Edit those values and regenerate the project, or edit keys in Stage. The contact sheet labels the start of each take. The façade and bedroom use the final frame of their take.

## Replay the checks

Install the [catalog dependencies and servers](../../scripts/costa/README.md). With the built gallery on port 4191, development preview on 4190 and the Stage Characters editor from c34c5c13 on 4187, run from the repository root.

```sh
export CHROMIUM=/usr/bin/chromium
export STAGE_URL='http://127.0.0.1:4187/?view=scene'
bun run generate
bun run test
bun run build
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/costa/browser-test.mjs
node scripts/costa/stage-test.mjs
node scripts/costa/lumbre-sheet.mjs
node scripts/costa/benchmark.mjs --lumbre
```

The built gallery was exercised at 1440 × 1000 and 390 × 844. The checks cover the project download hash, both preview levels, floor plans, camera buttons, full property, repeated opens, filtering and horizontal overflow. Khronos glTF Validator 2.0.0-dev.3.10 found zero errors and warnings across the 47 Costa files. The catalog tests also reject degenerate triangles, bad normals, missing textures and mismatched hashes.

The Stage test takes Chromium offline after loading the editor. It imports eight standalone GLBs and five layouts, checks the exported models and transforms, then opens both projects. Across 30 camera keys, the test checks nonempty and distinct canvas images per project. The 16,111,105-byte Lumbre re-export preserved all objects, shots, atmosphere and lighting. The [geometry test](../../scripts/costa/lumbre-check.mjs) checks the encoded meshes at both detail levels. It tests floor contact, stair headroom, doorway clearances and the swept near plane for each 16:9 take. It does not simulate a walking character or certify building-code compliance.

For a silent 1280 × 720 H.264 movie, use a Chromium build with WebCodecs AVC support. The optional JavaScript muxer stays outside the site dependencies. Run the offline Stage test first to create the reference frames.

```sh
mkdir -p test-results/mux
(cd test-results/mux && { test -f package.json || echo '{}' >package.json; } && bun add mp4-muxer@5.2.2)
node scripts/costa/lumbre-film.mjs
node scripts/costa/lumbre-film-check.mjs
```

The renderer advances the actual Stage timeline once per output frame. It writes 816 frames at 24 fps to `dist-pack/Lumbre.mp4`. The checker compares both ends of every shot to the offline Stage screenshots. Lighting and shadows in the independent catalog viewer differ from Stage. The project canvas is 1920 × 1080. The portable movie uses 720p.

## Matched views and timing

The [measured run](comparison/measured.json) used Chromium 156.0.8078.79, ANGLE SwiftShader, 640 × 360. SwiftShader renders on the CPU. These measurements cannot predict frame rate on a physical AMD GPU. The benchmark isolates the house with six camera paths and ten views per path. Stage's additional lights, landscape and editor are outside this timing. Each frame waits for a one-pixel readback. Shadows are cached after the initial capture.

| House | Mean submitted triangles | Mean draws | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Editable | 93,780 | 170 | 483.7 | 600.1 |
| Compact | 70,703 | 47 | 393.8 | 513.2 |

The compact house reduced mean draws by 72% and median time by 19% in this run. The [first compact pass](comparison/first-pass.json) batched the whole building by material. It averaged only 17 draws but submitted 108,685 triangles per frame and had a 416.3 ms median against 405.3 ms for the editable house in that run. Splitting the batches by room and reducing the angular samples addressed this. Timings vary across runs, so compare within each pair.

The images below are the same six frames in each version. Errors are mean absolute channel differences in the 0–255 RGB range. The simplified dining chairs, glasses and rug edge show the tradeoff most clearly. The project and movie retain the original high-detail parts.

| Editable | Compact | Mean difference |
| --- | --- | ---: |
| ![Exterior](comparison/high-5.png) | ![Compact exterior](comparison/medium-5.png) | 0.579 |
| ![Salon](comparison/high-15.png) | ![Compact salon](comparison/medium-15.png) | 1.584 |
| ![Kitchen](comparison/high-25.png) | ![Compact kitchen](comparison/medium-25.png) | 1.027 |
| ![Dining](comparison/high-35.png) | ![Compact dining](comparison/medium-35.png) | 3.138 |
| ![Suite](comparison/high-45.png) | ![Compact suite](comparison/medium-45.png) | 0.760 |
| ![Bath](comparison/high-55.png) | ![Compact bath](comparison/medium-55.png) | 2.166 |

The separate film check found one AVC video track with 816 samples, each 1/24 s long. All 20 cut endpoints matched their Stage canvas references within 5.47 mean RGB levels after decoding and comparison at 320 × 180. The reference movie was 20,257,200 bytes with SHA-256 `65413eaa33cd69f91296ab1b801be4d73e88032efc0b274c25e8f42521803fcb`. Encoded bytes may vary by browser and codec.
