# Reproducing Spring breeze

[Playing and editing](breeze.md) · [Earlier Hanami release](review.md)

![Matched approach and canopy frames](breeze-comparison.webp)

## Repository checks

Run with Node 24, Bun 1.4.4 and Chromium. Set CHROMIUM to your Chromium executable. The optional validator and film muxer stay outside the app dependencies.

```sh
bun install --frozen-lockfile
bun run compile
node scripts/hanami/breeze.mjs
bun run test
bun run build
node scripts/hanami/breeze-pack.mjs --verify
npm install --prefix test-results/validation --ignore-scripts gltf-validator@2.0.0-dev.3.10
node scripts/costa/validate-glb.mjs --breeze
bunx vite preview --host 127.0.0.1 --port 4191 --strictPort
```

The validator checks unique GLBs across all catalog models, prefab and project placements and live player models. To include the earlier standalone starter and Alameda kits, prepare their manifests first and append `--starter --alameda`. The kit check extracts Breeze-Source.zip, rebuilds both deliverables and checks byte equality. The unit tests pin the previous catalog, regenerate the Stage file, verify every close-up pivot key, constrain joint deflection under extreme input and test replay, release and surface contacts.

Run an unmodified Stage 3D build separately. The reference was Stage Engine c34c5c13c9d557a99dd20e88524ee84c2b099c23 served at http://127.0.0.1:4187/?view=scene with Spanish controls. Override STAGE_URL and CATALOG_URL when needed. In another terminal:

```sh
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/hanami/browser-test.mjs
node scripts/hanami/breeze-browser-test.mjs
node scripts/hanami/breeze-browser-test.mjs --references
node scripts/hanami/cover.mjs --breeze
node scripts/hanami/breeze-stage-test.mjs
node scripts/hanami/breeze-stage-test.mjs --contacts
node scripts/hanami/breeze-stage-test.mjs --shadows
node scripts/hanami/breeze-stage-test.mjs --measure
node scripts/hanami/breeze-browser-test.mjs --measure
npm install --prefix test-results/mux --ignore-scripts mp4-muxer@5.2.2
node scripts/hanami/breeze-review.mjs
node scripts/costa/lumbre-film.mjs --breeze
node scripts/costa/lumbre-film-check.mjs --breeze
```

## Evidence

The comparison keeps the prior hanami-camera.stage.json intact on disk. For evaluation only, the earlier scene receives the revised six camera pairs. The third pair now holds the camera still. The other five are unchanged. The Stage control removes falling petals and all branch animation. It produces identical frames at 8.4 and 10.4 s. The motion comparison uses 24 samples per panel between 8.40 and 10.40 s, first at 12 fps and then held twice for a half-speed replay. The control panel repeats its still. All other panels have 24 unique frames.

In Stage, the original exported pose at 9.65 s matched forward seek, reverse seek and reopening the offline editor export pixel for pixel. The reopened document retained the same objects, lighting, atmosphere, shader pack and shots. The supplied file is 46,206,498 bytes. The editor re-export was 61,356,721 bytes, leaving limited headroom below 64 MiB. Save a copy before adding more models.

The largest sampled displacement of a close-up spray tip from 8.40 to 9.80 s was 0.689 m. In a separate 100 ms impulse test the first scaffold reached peak displacement 0.30 s after the drive ended. All root transforms stayed identity in local space.

![Petals landing on the pond and path in Stage](breeze-contacts.webp)

The contact shots are the released Stage project with only the cameras changed. Petal 1 fell to y = −0.17492 m at 11.60 s and drifted about 15 mm over the next 300 ms. Petal 22 settled at y = 0.03859 m at 18.90 s and moved less than 1 mm between 19.00 and 19.20 s. These are petal centre heights including a clearance for the folded mesh.

![Moving shadow on a static approach path at 4.50 and 6.50 s](breeze-shadows.webp)

For this shadow check the Stage camera looks down from 1.18 m, below the canopy. Only the entrance cherry's branch keys remain active. The paving and scattered petals stay fixed. The shadow at 4.50 s (left) changes at 6.50 s (right), then returns to exactly the original pixels at 4.50 s.

Desktop Chromium exercised the catalog links, player controls, direct scrubbing, free orbit, quality switches and PNG export. The 390 × 844 viewport used the downloaded HTML with networking disabled and defaulted to Light without horizontal overflow. Managed Chromium blocked direct file URLs. The offline check loaded the downloaded bytes into a blank tab. Physical mobile hardware and double-click launching were not tested.

## Matched rendering costs

[Raw samples](breeze-measurements.json) from Chromium 156.0.8078.79 with ANGLE and SwiftShader on a four-vCPU cloud runner. The main canvas was forced to 640 × 360 for all four runs. Two warmups preceded 12 paused seeks between 8.40 and 10.23 s at identical timestamps. The benchmark counts native WebGL draw calls, including instanced, depth and reflection passes, and triangles submitted as GL_TRIANGLES. Times include the seek, rendering, two animation-frame waits and a blocking one-pixel readback. The movie encoder was idle. These are software-renderer latency measurements. They do not predict hardware FPS or measure continuous playback.

| Mode | Draw calls | Submitted triangles | Median ms | Maximum ms |
| --- | ---: | ---: | ---: | ---: |
| Previous Stage | 202–205 | 602,019–602,379 | 884.0 | 1,120.8 |
| Spring breeze in Stage | 630–637 | 708,788–708,858 | 994.7 | 1,187.7 |
| Standalone High | 201 | 1,175,157 | 1,694.95 | 2,538.7 |
| Standalone Light | 131 | 640,834 | 948.7 | 1,133.5 |

The Stage cost of individual pivots and separate petals is visible in the submission count. High batches cherries by cultivar and material but draws reflected scenery too. Light removes the reflected pass and extra foliage, reduces shadow resolution and draws 300 petals. The measured median fell by 44% relative to High at this resolution. On this CPU even Light was too slow for smooth playback. Use the film for a presentation on a slow machine.

The shared fixed-size tables hold 1,807,128 bytes of angular samples, 10,944 bytes of current joint matrices and 14,808,560 bytes of particle samples and reset offsets. Light keeps the same allocations to support switching. These figures exclude JS object overhead, duplicate loader buffers, texture uploads, shadow maps and render targets. Renderer memory counters in the raw file show pooled resources after a mode change.

The cinematic was rendered from the standalone player at 1280 × 720, one exact time sample per encoded frame. Chromium decoded one silent AVC track, 528 frames at 24 fps, lasting 22 s. Independent captures at all 12 shot boundaries gave mean absolute pixel errors from 2.441 to 4.590 on an 8-bit RGB scale after reduction to 320 × 180. SHA-256 of the reviewed MP4 is `e50a40de1d9791e4d3d5dbf9b0f07e681e848093dfa91cfa466ba5ecd23e757a`.
