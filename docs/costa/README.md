# Costa · camera and import checks

The stills use the actual gallery GLBs and the editable street structure. [Camera positions](../../scripts/costa/showcase.mjs) are in metres. Render them in Chromium with `CHROMIUM=/usr/bin/chromium node scripts/costa/showcase.mjs` while the gallery development server runs on port 4190. Each 1920 × 1080 still adds a screen-space ambient occlusion pass. The interactive viewer and Stage choose their own lighting.

![Paseo del Sol](street.webp)

| Casa Mirador and Ola | Architectural details |
| --- | --- |
| ![Living room](living.webp) | ![Island kitchen](kitchen.webp) |
| ![Plan with roof hidden](cutaway.webp) | ![Rooftop of Ola](rooftop.webp) |

| Nácar | Brasa | Vela |
| --- | --- | --- |
| ![Front three-quarter](fastback.webp) | ![Rear three-quarter](crossover.webp) | ![Cargo doors open](delivery.webp) |

## Stage 3D

![Offline import in the Stage editor](stage-import.png)

Chromium loaded an isolated Stage Characters build at c34c5c13 and then switched offline. The street prefab expanded to a parent group plus 30 children, with a 26,177,887-byte exported project. The room layout produced eight rows and 4,993,250 bytes. The [round-trip test](../../scripts/costa/stage-test.mjs) also imported the standalone house, fastback and lounge. Every embedded model matched the input on export.

## Software-rendered orbit

Measured on the cloud CPU with Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, 640 × 360, 60 views per orbit, antialiasing and cached directional shadows. The script synchronizes each frame with a one-pixel readback. These are warm render timings on a software driver. They exclude loading, first render, WebP encoding and the optional still-image effects. Hardware GPU performance has not been measured.

| Model or layout | Mean draw calls | Median ms | 95th percentile ms |
| --- | ---: | ---: | ---: |
| Nácar | 25 | 158.5 | 184.6 |
| Casa Mirador | 177 | 352.6 | 478.3 |
| Ola | 76 | 240.5 | 278.7 |
| Paseo del Sol | 644 | 589.4 | 673.6 |

Run `CHROMIUM=/usr/bin/chromium node scripts/costa/benchmark.mjs` on port 4190 to reproduce. The full scene is demanding on software rendering. For interior shots, load just the villa or a room. The gallery renders static previews on camera changes and reuses the shadow map until geometry changes.
