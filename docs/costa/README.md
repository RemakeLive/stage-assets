# Costa · camera and import checks

[Costa at sunrise](harbor.md) adds a live coastal viewer and a separate editable Stage tour with static water.

The stills use the actual gallery GLBs and the editable street structure. [Camera positions](../../scripts/costa/showcase.mjs) are in metres. Render them in Chromium with `CHROMIUM=/usr/bin/chromium node scripts/costa/showcase.mjs` while the gallery development server runs on port 4190. Each 1920 × 1080 still adds a screen-space ambient occlusion pass. The interactive viewer and Stage choose their own lighting.

![Paseo del Sol](street.webp)

| Casa Mirador and Ola | Architectural details |
| --- | --- |
| ![Living room](living.webp) | ![Island kitchen](kitchen.webp) |
| ![Plan with roof hidden](cutaway.webp) | ![Rooftop of Ola](rooftop.webp) |

| Nácar | Brasa | Vela |
| --- | --- | --- |
| ![Front three-quarter](fastback.webp) | ![Rear three-quarter](crossover.webp) | ![Cargo doors open](delivery.webp) |

## Parada 07 and the top floor

| Street level | Fixtures |
| --- | --- |
| ![Canopy, bench and station sign](parada.webp) | ![Commuter bicycle and charging point](bicycle.webp) |
| ![Living area in the full tower](penthouse.webp) | ![Bedroom in the standalone unit](suite.webp) |

![Apartment with roof removed](floor-plan.webp)

## Stage 3D

![Offline import in the Stage editor](stage-import.png)

Chromium loaded an isolated Stage Characters build at c34c5c13 and then switched offline. The street prefab expanded to a parent group plus 30 children, with a 26,177,887-byte exported project. The room layout produced eight rows and 4,993,250 bytes. The [round-trip test](../../scripts/costa/stage-test.mjs) also imported the standalone house, fastback and lounge. Every embedded model matched the input on export.

The same editor imported the two street levels, the furnished tower, its standalone residence and Parada 07. The stop expanded to 15 rows and exported as 14,082,474 bytes. The [20-second tour](../downloads.md#costa-tour-tour) opened offline, exported as 19,576,837 bytes and preserved the model bytes, timed transforms, camera, atmosphere and lighting. These frames show the beginning and end of each of its five shots, taken directly from the Stage canvas.

![Five pairs of frames captured from the offline Stage editor](tour-check.png)

## Matched camera comparison

Run `CHROMIUM=/usr/bin/chromium node scripts/costa/benchmark.mjs --compare` on the development server. All three variants use the same 60 camera positions, 37° vertical field of view, 640 × 360 viewport, antialiasing, cached shadows and readback method. The camera moves from [−10, 4.6, 12] to [−6, 2.8, 10] looking toward [0, 1.95, −10]. [Raw timings](comparison/compare.json) include the software driver and first capture. Mean calls and submitted triangles include visible meshes, the floor and double-sided glass passes. They differ from the geometry totals.

| Level | File bytes | Total triangles | Mean submitted triangles | Mean calls | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Editable prefab | 19,935,374 | 447,462 | 266,681 | 398 | 635.0 | 734.4 |
| Medium GLB | 6,555,560 | 112,174 | 113,244 | 19 | 351.4 | 394.1 |
| Distant GLB | 2,713,384 | 41,105 | 41,837 | 9 | 216.3 | 267.9 |

| Editable | Medium | Distant |
| --- | --- | --- |
| ![Full start](comparison/costa-paseo-0.png) | ![Medium start](comparison/costa-paseo-medium-0.png) | ![Distant start](comparison/costa-paseo-distant-0.png) |
| ![Full middle](comparison/costa-paseo-30.png) | ![Medium middle](comparison/costa-paseo-medium-30.png) | ![Distant middle](comparison/costa-paseo-distant-30.png) |
| ![Full end](comparison/costa-paseo-59.png) | ![Medium end](comparison/costa-paseo-medium-59.png) | ![Distant end](comparison/costa-paseo-distant-59.png) |

The three mean absolute differences per 8-bit RGB channel were 6.461, 6.934 and 8.036 for medium. The earlier broad-leaf design gave 8.510, 9.369 and 10.330. Tapering the individual leaflets restored gaps in the crowns. The distant version differs by 13.626, 15.273 and 17.742. In the close framing its simplified vehicles and empty shell are visible. Reserve it for background streets. Use individual room or vehicle GLBs for detail shots. The original 90 catalog entries and both editable layouts are hash-checked against the first Costa release.

## Software-rendered orbit

Measured on the cloud CPU with Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, 640 × 360, 60 views per orbit, antialiasing and cached directional shadows. The script synchronizes each frame with a one-pixel readback. These are warm render timings on a software driver. They exclude loading, first render, WebP encoding and the optional still-image effects. Hardware GPU performance has not been measured.

| Model or layout | Mean draw calls | Median ms | 95th percentile ms |
| --- | ---: | ---: | ---: |
| Nácar | 25 | 158.5 | 184.6 |
| Casa Mirador | 177 | 352.6 | 478.3 |
| Ola | 76 | 240.5 | 278.7 |
| Paseo del Sol | 644 | 589.4 | 673.6 |

Run `CHROMIUM=/usr/bin/chromium node scripts/costa/benchmark.mjs` on port 4190 to reproduce. The full scene is demanding on software rendering. For interior shots, load just the villa or a room. The gallery renders static previews on camera changes and reuses the shadow map until geometry changes.
