# Reviewing Hanami

For the newer interactive and editable park see [Spring breeze](breeze.md) and its [separate measurements](breeze-review.md).

[Usage and budgets](README.md) · [Trees and close-ups](trees.webp) · [Stage camera comparison](park.webp)

![Tree nursery open on the 6.5 metre Yoshino](nursery.webp)

## Source and playback checks

Use Node 24, Bun 1.4.4 and Chromium with WebGL 2. From the repository root, run `bun install --frozen-lockfile` and `bun run compile`. Set `CHROMIUM` to the browser executable or use Playwright's Chromium. Run `bun run generate` for the entire catalog, or just the first two commands below to rebuild this collection in an existing checkout.

```sh
node scripts/hanami/generate.mjs
node scripts/hanami/shaders.mjs
bun run test
bun run build
bun run pack:hanami
npm install --prefix test-results/validation --ignore-scripts gltf-validator@2.0.0-dev.3.10
node scripts/costa/validate-glb.mjs
node scripts/hanami/verify-kit.mjs
```

The kit check extracts the actual archive, calls the shipped generator, verifies all 37 GLBs with Khronos, compares each hash, checks all three project files and swaps one tree recipe in a second run. Automated camera tests sample 25 points in each move using a static planting and 11 cm clearance on each axis. Petals are intentionally excluded. This is a camera check, not a simulation of collisions under every possible wind pose.

Serve the built catalog with `bunx vite preview --host 127.0.0.1 --port 4191 --strictPort`. Run the browser checks in another terminal.

```sh
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/hanami/browser-test.mjs
```

This exercises the catalog as well as phone-sized Chromium layouts, actual downloads, texture-bearing GLB previews, a different winter recipe, reopening the recipe and running the single-file editor with networking disabled. A desktop browser policy blocked direct file URLs here. The downloaded HTML was loaded in memory offline. No physical phone or desktop GPU was tested.

Use a local [Stage Engine checkout](https://github.com/RemakeLive/stage-engine/tree/c34c5c13c9d557a99dd20e88524ee84c2b099c23) with its playground running. Point `STAGE_URL` to the scene editor, for example `http://127.0.0.1:4187/?view=scene`. The checks load the application and switch the browser offline before opening documents. The first command also imports each of the six principal tree types from a blank scene and compares the re-exported model bytes.

```sh
node scripts/costa/stage-test.mjs --hanami --play 5550
node scripts/hanami/shader-test.mjs
node scripts/costa/stage-test.mjs --tour --hanami --stills 2000 6000 10200 12100 16700 20400
node scripts/costa/stage-test.mjs --tour --hanami --film-frames --measure 2000 6000 9000 12000 15500 20600
```

![Same light project with no shader, Early light, and Cut paper](effects.webp)

The left image is the unmodified light study. The centre and right use Early light and Cut paper at 6 seconds. Both shader ZIPs were imported from the World panel into that same project. Removing each effect restored the original screenshot hash.

## Preview and film reproduction

Serve the repository with `bunx vite --host 127.0.0.1 --port 4190 --strictPort`. The preview script uses the catalog's Three.js studio to render GLB thumbnails and matched close-ups. The film and park contact sheet use the real Stage editor canvas. The optional local muxer stays outside the application dependencies. The clip is silent, with one AVC track at 1280 × 720, 24 frames per second for 22 seconds.

```sh
node scripts/hanami/preview.mjs
node scripts/hanami/preview.mjs --details
node scripts/hanami/cover.mjs
node scripts/hanami/sheets.mjs
node scripts/hanami/review.mjs
npm install --prefix test-results/mux --ignore-scripts mp4-muxer@5.2.2
node scripts/costa/stage-test.mjs --tour --hanami-camera --film-frames
node scripts/costa/lumbre-film.mjs --hanami
node scripts/costa/lumbre-film-check.mjs --hanami
```

The independent decode check verifies the sample count, timing and dimensions, then compares both ends of every camera move with separately captured Stage frames. The encoded frame rate is a delivery setting. Rendering in software is much slower than playback of the finished file.

## Matched measurements

Chromium 156.0.8078.79 used ANGLE Vulkan SwiftShader on a four-vCPU cloud worker. Each project was opened offline in Stage. The editor sought four warm-up positions and then the same 60 times at 1280 × 720. Elapsed time includes UI dispatch, two animation-frame waits and a synchronized one-pixel readback. WebGL calls were counted during each seek, including shadows and any final pass. [All samples and project hashes](measurements.json) are included for comparison.

| Scene | Models | Triangles | Primitives | WebGL calls | Median ms | P95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Morning light | 63 | 325,585 | 116 | 137–233 | 1683.55 | 2190.5 |
| Study | 47 | 209,154 | 97 | 113–194 | 1526.4 | 2032.5 |
| Block grove | 63 | 175,169 | 170 | 191–336 | 466.7 | 568 |

The pruned study saves 35.8% of the triangles and 27.7% of the document bytes. The voxel kit has fewer triangles but a higher primitive count because its joinery retains more separate finishes. These timings are for the software renderer and include editor overhead.

The silent MP4 contains 528 video samples over 22 seconds and no audio track. On a 320 × 180 RGB comparison against independent Stage captures, the mean absolute channel error over each of the 12 sampled frames ranged from 2.734 to 4.534 on a 0–255 scale. The AVC file is 13,092,321 bytes with SHA-256 `e4e86af36500ebf1b10a7e0852bfe1ec9b1191bfff05d6ce6fe00bdf2ce3191c`.
