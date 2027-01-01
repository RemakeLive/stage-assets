# Reviewing a year in Hanami

[Using the editor](year.md) · [Species and timing](phenology.md) · [Botanical frames](year-natural.webp) · [Voxel frames](year-voxel.webp)

![The same bridge in January, March, June and November](year-natural.webp)

## What changes during a year

Nine cherries, two konara oaks and four Japanese red pines use the same 15 world placements as the original park. Each trunk and its attachment table are generated once. The botanical grove has 10,230 anchor locations. Its voxel counterpart has 8,845. A single seed controls variation at a given site. A bud, spray or fruit has a stable address independent of its current GPU instance index.

`stock()` returns undeformed wood, optional joint data, local attachment points and a wood hash. `phenology()` is a pure function of species, fractional day, climate and seed. `grove()` applies per-tree masks and staggered growth to the chosen style. Crown colour, density, organ size, wind, lighting and ground cover can change without replacing a tree. A spring petal and an old leaf can share a site and still be hidden independently. Small voxel organs use only exposed faces.

The WebGL editor batches instances by species, organ, style and detail level. Articulated cherry wood uses one joint palette per cultivar. Other wood stays rigid. Both settings reflect the garden. High increases reflection resolution and adds extra shrub geometry, larger shadows and denser sprays at six close trees. The rest use lighter sprays in both settings. The voxel setting replaces the trees and seasonal decorations while retaining the reference garden.

Stage uses permanent wood from the original botanical walk and a smaller set of crown regions. Its object keys can transform a whole zone, so changing colour is approximated by scaling green and autumn cohorts around the same local pivot. Dormant regions stay at 0.0001 scale and still cost submissions. Stage does not run the interactive instance pool, climate model, shaders or spring solver. It receives precomputed crown motion and falling paths. Its lighting is fixed. To transfer supported plan settings, rebuild the document with the kit. See [the transfer limits](year.md#reuse-the-source-kit).

## Reproduce

Use Node 24, Bun 1.4.4, Chromium with WebGL 2 and the dependency versions from the lockfile. Run from the repository root. The optional validator and film muxer stay outside the runtime dependencies.

```sh
bun install --frozen-lockfile
bun run compile
npm install --prefix test-results/validation --ignore-scripts gltf-validator@2.0.0-dev.3.10
node scripts/hanami/year-stage.mjs --catalog
bun run test
bun run build
node scripts/hanami/year-pack.mjs --verify
bunx vite preview --host 127.0.0.1 --port 4191 --strictPort
```

The pack check extracts the actual archive and regenerates both the standalone HTML and the default Stage file. It checks the hashes, validates 44 GLBs, builds a second calendar and runs the species and geometry tests from the extracted source.

In another terminal, set `CHROMIUM` to the browser executable if needed. Start a local [Stage Engine playground](https://github.com/RemakeLive/stage-engine/tree/c34c5c13c9d557a99dd20e88524ee84c2b099c23) and point `STAGE_URL` to the scene editor. The default is `http://127.0.0.1:4187/?view=scene`. The Stage tests use the Spanish labels for Open, Play, Pause, Seek and Export.

```sh
node scripts/hanami/year-browser-test.mjs
node scripts/hanami/year-stage-test.mjs --measure
node scripts/hanami/year-bench.mjs
node scripts/hanami/year-stage.mjs --plan test-results/year-kit/example-plan.json
node scripts/hanami/year-stage-test.mjs --plan test-results/year-kit/example-plan.json
node scripts/hanami/year-captures.mjs
npm install --prefix test-results/mux --ignore-scripts mp4-muxer@5.2.2
node scripts/hanami/year-film.mjs
node scripts/hanami/year-film-check.mjs
```

The movie samples the botanical WebGL camera tour at high detail. The calendar advances more slowly around bloom. WebCodecs encodes the actual rendered frames with the date and year progress overlaid. It is a 30-second silent AVC stream, 960 × 540 at 18 fps. The check verifies all sample timestamps and compares twelve decoded frames with their uncompressed canvas references. The stills use a fixed camera on days 21, 89, 177 and 316.

## Shared sky and pond optics

[Matched views](pond-optics.webp) compare the previous garden with the new WebGL calendar at day index 88. The updated self-contained HTML is 11,846,160 bytes. It reuses the garden geometry and adds a generated gravel map, cobbles, four lighting conditions and the [shared water pass](../../sdk/shared/water.md).

Cloud Chromium 156.0.8078.79 with SwiftShader rendered the gallery's **Koi pond** link offline. Run `POND_ISOLATE=1 node scripts/hanami/pond-browser-test.mjs` after starting the preview server. The test hides each fish alone, with shadows frozen and wakes unchanged. It counts pixels inside non-overlapping windows around each projected centre where the sum of RGB channel differences exceeds 30. Restoring each group must restore the original image byte for byte. These measurements are from one date and camera pair. The separate swept-envelope test samples the year at 3,601 instants.

| Style and quality | Eastern close-up, seven fish | Entire pond, ten fish |
|---|---:|---:|
| Botanical High | 958–2,460 pixels per fish | 212–529 |
| Botanical Light | 371–931 | 82–206 |
| Voxel High | 1,194–2,647 | 218–495 |
| Voxel Light | 459–1,037 | 82–199 |

With botanical geometry and lighting held fixed, advancing only the water phase changed 497,653 High pixels and 176,337 Light pixels. Replacing the mirror pass alone with a solid colour changed 760,051 and 297,574 pixels respectively. These two checks use a lower summed RGB threshold of 12.

The High botanical close-up submitted 170 draws and 1,743,952 triangles including the shadow and reflection passes. The Light voxel close-up submitted 190 draws and 593,444 triangles. These are two different styles. Light uses an 800 × 450 main target, a 200 × 113 mirror and a 1,024² shadow map. Its 12 synchronous seeks averaged 768 ms each on a four-vCPU software renderer while a second Chromium process captured the film. This is a loaded cloud observation. Physical mobile GPU performance remains unmeasured.

The original annual Stage export below retains its existing **Hanami · early light** material pack. The custom palette changes only the sky and lighting data on export. The Stage Engine [authoring parser](https://github.com/RemakeLive/stage-engine/blob/613ced8b46134ffcdcf578a926de3447ffc1c042/extensions/stage-characters/src/scene-authoring.ts) accepted the extracted kit's custom scene with all four palettes, plus the annual and spring projects. The separate API v1 spring payload still has no shader pack and uses 20,187,530 JSON bytes or 8,493,606 gzip bytes.

## Earlier pond edition

The annual project includes ten fish in addition to the original trees and ground cover. It has 268 objects, 209 keyed tracks and 31,485,000 bytes of placed GLBs. Its 44,287,899-byte document stays outside the smaller project API. The previous standalone calendar was 11,812,777 bytes. In the Stage test, forward and reverse seeks at 13 seconds matched pixel for pixel after export and reopen. The annual endpoints matched too. The [separate spring montage](year.md#koi-pond) keeps the original camera cut at restart.

## Original measurements before adding fish

The remaining measurements describe the earlier benchmark and film. They are retained for comparison.

### Document budget

The original Stage document has six camera moves, 237 objects, 72 individual falling pieces and two shared ground layers. The file uses 41,687,780 bytes, including 29,950,364 bytes of GLBs before base64 encoding, counting repeated placements. Its largest GLB uses 2,687,428 bytes. The 266 primitives contain 459,493 triangles before culling and extra passes. Khronos checked all 132 distinct GLBs without warnings or errors.

The Stage editor opened, played, scrubbed, exported and reopened the document after network access was disabled. The 47,431,486-byte round trip kept the same objects, shots, shader pack, lighting and atmosphere. Pixel hashes matched at 0 and 30 seconds and at 7.4 seconds before and after reversing and reopening. All 15 wood meshes retained their source position, normal, UV, colour and index bytes. The earlier catalog entries and projects retain their original hashes.


The sample plan from the extracted kit regenerated a 38,727,214-byte scene with 231 objects and 126 distinct GLBs. It delays the grove, hides the six bloom regions of the first cherry and keeps every trunk. The offline editor passed the same playback, seek and reopen checks. Re-export used 44,229,546 bytes.

### Browser checks

The test follows the catalog link, compares both downloads, walks 14 dates, wraps the year and seeks five earlier dates with identical pixels. It hides and restores a whole layer, removes a single blossom, reopens that plan, switches styles and checks that a litter mask affects only the intended organ. It verifies the outward positions of 197 pine pollen clusters, 66 seed cones and 62 oak acorns in the voxel scene. Five GLB downloads, including wood, full bloom, an oak, a winter pine and a mobile voxel export, passed the Khronos validator.

The HTML is self-contained and weighs 11,642,269 bytes. The originally measured kit weighed 15,386,980 bytes across 103 files. New source kits rebuild the input scene from original meshes. Desktop and 390-pixel mobile layouts ran in cloud Chromium. Browser policy restricted direct file URLs. The downloaded HTML was loaded into a blank document with networking disabled. A physical phone, a physical GPU and the operating system’s file association were not tested.

### Matched rendering measurements

Chromium 156.0.8078.79 used ANGLE Vulkan SwiftShader on a four-vCPU cloud worker. Each run sought four warm-up dates and then the same 12 positions on the uniform 30-second camera timeline at 640 × 360. Timing includes the input or update, two animation-frame waits and a blocking pixel read. The counts include shadow and reflection passes. These are seek costs on a software renderer. They do not predict frame rate on any physical GPU.

| Player | WebGL calls | Submitted triangles | Median seek, ms | Slowest seek, ms |
| --- | ---: | ---: | ---: | ---: |
| Stage | 332–488 | 606,953–887,932 | 705.00 | 888.40 |
| Botanical High | 139–195 | 977,751–1,917,389 | 1,938.70 | 2,939.80 |
| Botanical Light | 95–124 | 462,589–824,786 | 947.75 | 1,338.00 |

Light reduced the median seek time by 51% relative to High on this worker. Stage uses simpler materials and crown groups. The live editor spends more time on overdraw from overlapping alpha-masked sprays, even with fewer submissions. The instance pools reserved 85,752 slots across the measured views. Switching quality retains cached geometry and textures. Resource counts include prior visits, and do not measure total video memory. Use the silent movie for smooth playback on constrained devices.

The film used the high botanical renderer before the final voxel organ placement and removal-mask refinements. Those changes do not alter the unedited botanical calendar. The final botanical contact sheet differed from the earlier capture by a mean absolute RGB error below 0.001 on a 0–255 scale. The 16,222,779-byte film passed the AVC timing and decode checks. All twelve comparison frames were below 9.03 mean absolute RGB units at 240 × 135. See the [individual measurements, decoder comparisons and artifact hashes](year-measurements.json).
