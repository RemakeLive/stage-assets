# Trazo | Casa Senda

[![Casa Senda and Clay, same five views](alternatives.png)](alternatives.png)

[Plan editor source](../../public/recipes/trazo-editor.html) · [Quick video guide](../../scripts/costa/trazo-guide.md) · [SDK](../../sdk/architecture/README.md) · [JSON Schema](../../sdk/architecture/recipe.schema.json) · [Recipe](../../public/recipes/trazo.json) · [Starter](../../public/recipes/starter.json)

Trazo makes the house editable at three levels. Change the recipe to resize openings or switch finishes. Use the gallery to export an intermediate assembly. Open a Stage project to adjust the camera, individual objects and room groups.

**First run.** Open the [light project](../../public/assets/costa-trazo-lite.stage.json) in Stage 3D. Pause at 8.475 s to see the garden and 22 settled pieces. Drag to 16.95 s to see the roof in place. Compare the [Clay study](../../public/assets/costa-trazo-clay.stage.json) at 24.75 and 39 s. Both light files use the same geometry detail, shots and lighting. Clay uses a flat roof, a different palette and five changes to furniture and lighting fixture positions. The [full project](../../public/assets/costa-trazo.stage.json) adds fine joinery, stair fittings, cladding, upholstery and vegetation.

The gallery's **Edit plan** link opens a self-contained HTML form. The offline kit includes the same editor. Change a finish, adjust a bay, change the order of two pieces, then choose **Save recipe**. Reopen a saved recipe with **Open recipe**. Switching the starting layout resets the current edits. The live plan shows both floors and approximate furniture footprints. The built editor exports light and camera projects using **Build Stage**. [Alameda](../../scripts/costa/alameda-guide.md) demonstrates the balcony control and urban setting. Use the SDK for separate GLBs. See the [video guide](../../scripts/costa/trazo-guide.md) for one complete exercise.

## Layout

[![Sections through the garden floor and upper floor](plan.png)](plan.png)

The 15 × 11 m ground floor opens onto Kiri's path. Mirador dining, Nido kitchen and seating, a Kiri alcove and an Alto hearth sit around a straight stair. Its 18 rises cover 3.2 m. The 17 treads have 290 mm going. The upper slab has a 1.44 × 4.93 m opening with guards on three sides. The open landing connects the suite, bathing room, reading room and gallery. The sliding panels, frames, open entry leaves, glass panels, pickets, stair trim, roof seams, soffit and floor joints are geometric.

The [furnished prefab](../../public/assets/costa-trazo.stage-prefab.json) uses 19 new parametric parts and 24 existing models across 50 placements. The two additional static levels bring the collection to 241 assets. Original recipes, 220 previous entries, 14 earlier Costa structures and nine prior projects remain unchanged. The camera project adds a removable hills model, eight lights and ten room groups. Only the three landscape placements remain fixed in the editable assembly.

The drawings are horizontal mesh cuts at +1.50 and +4.74 m. These are concept visuals. There is no structural, accessibility, waterproofing, services or egress certification. A recipe can pass dimension checks while two neighbouring objects overlap. Moving a room will not automatically reframe shots, relight the room or resize adjacent components. Check the result in the editor.

## Project and geometry budgets

| File | Bytes | Triangles | Mesh primitives |
| --- | ---: | ---: | ---: |
| Furnished prefab | 21,053,737 | 330,127 | 714 |
| Medium static GLB | 4,239,748 | 78,251 | 26 |
| Distant static GLB | 467,960 | 4,748 | 13 |
| Full project | 23,636,078 | 333,711 | 715 |
| Light project | 9,223,533 | 81,835 | 255 |
| Clay project | 9,215,745 | 81,579 | 256 |

Totals count repeated geometry each time it appears. The prefab's fully expanded placements use 17,505,956 raw bytes. The full project includes 17,635,036 raw model bytes including the backdrop. Each project contains 69 objects and 13 camera segments. Stage geometry budgets apply per placement, even when two items share a model in the prefab. The 47 individual animations use a 350 ms interval and 1.4 m lift. The sequence illustrates part placement and is not a construction schedule.

[![Stage playback at the same timestamps](comparison.png)](comparison.png)

[Fourteen matched Stage pairs](stills/matches.json) were captured from the offline editor at 1920 × 1080, including camera endpoints inside the rooms. Mean absolute RGB channel difference between full and study was 11.43 on a 0–255 scale. See [full](stills/39000.webp) and [study](stills/39000-lite.webp) at the facade. The study simplifies the maple, soffit, rails, lamp and joinery. Use the full project for close-ups. The downloadable comparison bundle includes 28 original PNGs, five Clay frames and the interactive **Comparar.html** slider. The repository stores 960 × 540 proof images for each pair.

### Silent preview

The 40.5-second preview is a direct recording of the offline Stage project's canvas at 1280 × 720. Its single AVC track has 972 samples at 24 fps and no audio. The [verification log](stills/film-check.txt) records the 24,117,659-byte file's SHA-256 and RGB differences for 26 reference captures. At each shot boundary the test samples the matching presented video frame and the independent Stage reference at 320 × 180. The maximum mean absolute RGB difference was 6.459 on a 0–255 scale. Three consecutive checks produced identical logs. The separate stills use native 1920 × 1080 captures.

## Matched camera cost

Chromium 156.0.8078.79 with ANGLE SwiftShader on a four-vCPU Linux cloud machine. The gallery renderer used six identical ten-frame moves per level, 640 × 360, one pixel readback after each render. Initial scene capture is measured separately. These CPU measurements describe this run. They cannot predict hardware GPU playback, AMD frame rates, or Stage export time.

| Detail | Initial capture ms | Median ms | p95 ms | Mean draws | Mean submitted triangles | Mean RGB difference |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full | 6251 | 724.7 | 1178.7 | 353 | 178,973 | 0 |
| Medium | 1559 | 411.5 | 510.4 | 29 | 81,783 | 10.53 |
| Distant | 598 | 135.0 | 191.8 | 16 | 4,630 | 41.63 |

[Raw results and poses](benchmark/measurements.json) · [Full kitchen](benchmark/high-5.png) · [Medium kitchen](benchmark/medium-5.png) · [Full exterior](benchmark/high-55.png) · [Medium exterior](benchmark/medium-55.png) · [Distant exterior](benchmark/distant-55.png)

Medium reduces mean draw submissions by 92% in this run. Interior detail still has a visible cost. Distant omits furniture and substitutes opaque glazing. Interior views are included in the data for identical-camera comparison only. The gallery hides distant interior presets. Calls and triangles in a rendered frame vary with visibility and extra passes.

## Reproduce

Run from the repository root with pinned dependencies, Node 24 and Playwright Chromium. The editor tests target Stage Engine `c34c5c13c9d557a99dd20e88524ee84c2b099c23` at `http://127.0.0.1:4187/?view=scene`. The gallery browser tests use the built site on localhost port 4191. The capture scripts use the Vite preview page at port 4190. Use the existing isolated Khronos and MP4 tool setup described in [Sol](../sol/README.md) and [Lumbre](../lumbre/README.md). No dependency was added to the catalog.

```sh
bun run generate
node scripts/previews.mjs costa-trazo
bun run test
bun run build
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/costa/trazo-editor-test.mjs
node scripts/costa/browser-test.mjs --trazo
node sdk/architecture/cli.mjs public/recipes/starter.json test-results/trazo-starter
node scripts/costa/stage-test.mjs --trazo-edits
node scripts/costa/validate-glb.mjs --starter
node scripts/costa/stage-test.mjs
node scripts/costa/benchmark.mjs --trazo
node scripts/costa/trazo-plan.mjs
for mode in trazo trazo-lite; do
  node scripts/costa/stage-test.mjs --tour --$mode --stills 4417 7917 14250 17500 19875 22750 24750 27250 29750 31917 34000 36000 39000 40458
done
node scripts/costa/stage-test.mjs --tour --trazo-clay --stills 17500 22750 24750 34000 39000
node scripts/costa/kiri-stills.mjs --trazo
node scripts/costa/lumbre-film.mjs --trazo
node scripts/costa/stage-test.mjs --tour --trazo --film-frames
node scripts/costa/lumbre-film-check.mjs --trazo
node scripts/costa/pack.mjs --trazo
node scripts/costa/trazo-verify.mjs
```

The SDK and project tests verify the schema, deterministic hashes, room frames, sequence timing, landing and door clearances, every tread, and camera sweeps against actual GLB triangles. The offline round trip checks model bytes, transforms, timing, lighting and shots after re-export. Khronos checks unique embedded GLBs across the catalog, prefabs, projects and the generated starter. The package verification extracts sources to a temporary directory, links only the pinned Three.js installation and regenerates the examples.

[![Stage shot sequence](contact.png)](contact.png)

## Alameda | Direct Stage export

[![Alameda editor and Stage views](alameda.png)](alameda.png)

[Alameda recipe](../../public/recipes/alameda.json) · [Filming guide](../../scripts/costa/alameda-guide.md)

The catalog's **Edit plan** and **Offline editor** links both open the portable version. Its worker runs the same recipe validator, geometry generators, texture assembly and Stage scene assembly as the SDK. The self-contained page includes the procedural texture tiles and a Three.js license. The main catalog loads these bytes only on request. The small source HTML under `public/recipes` edits JSON alone. Use `bun run build` for the standalone file at `dist/recipes/trazo-editor.html`.

Select a wall, rail or placement by clicking the plan or using Tab and Enter. A schematic overlay shows opening widths and furniture footprints. The two Senda designs support a linked balcony adjustment from 1.25 to 2.40 m. A blocking placement error disables both saves. Approximate overlap warnings allow export. Save your recipe before switching examples. Floor datums, wall openings, tread collisions and landing checks supplement schema validation. The checks omit the landscape and cannot account for every possible combination of shapes or code requirement.

Alameda's street and unbranded Savia are separate objects. Camera quality retains more detail around the entrance, balcony, stair, roof, maple, bed, sofa, kitchen and alcove. Both modes retain the full car, lights, cameras, animation and ten room groups. Neither mode flattens the house into one mesh. The street uses a single batched model for the background, paving, trees and lights. Distant blocks are decorative.

| Browser download at 1.45 m | Project bytes | Placed GLB bytes | Triangles | Mesh primitives |
| --- | ---: | ---: | ---: | ---: |
| Light | 11,784,188 | 8,747,624 | 127,631 | 292 |
| Camera | 18,232,342 | 13,583,732 | 245,687 | 296 |

In Stage 3D with Chromium 156 and SwiftShader, the [Light trace](benchmark/alameda-lite.json) had 403–607 WebGL submissions per seek, a 1,522 ms median and a 2,159 ms p95. The [Camera trace](benchmark/alameda-camera.json) had 407–615 submissions, a 1,855 ms median and a 2,752 ms p95. Each run used a 1280 × 720 viewport and four warm-up seeks followed by the same 60 timestamps at 285 ms intervals from 9.10 s to 25.915 s. Each sample includes the Stage inspector event, two animation-frame waits and a synchronous one-pixel readback. These are paused seek costs on a software renderer. They cannot establish playback FPS on a physical GPU. The 35.4% file size reduction primarily saves geometry. Keeping independent editable modules limits the reduction in draw count.

The final cut is 35 s at 24 fps. The first 216 frames show the actual plan controls and Stage inspector. The remaining 624 frames sample the imported project at each timestamp. The car is parked throughout. Shots cut between the assembly, street, entrance, kitchen, living area, bedroom and façade. The silent AVC review file is 1280 × 720. The verifier checked all 840 sample durations and compared 37 decoded samples with real interface captures and independent Stage frames, including both sides of every cut. Maximum mean absolute channel error at 320 × 180 was 3.875 on a 0–255 scale. Open `Index.html` in the extracted ZIP to compare the nine pairs of native 1920 × 1080 captures with a draggable divider. The kit includes editable Stage files, plan, source and guide.

With the same prerequisites as above, use these commands in order. Run the benchmark without competing render jobs.

```sh
bun run build
node scripts/costa/trazo-editor-test.mjs dist/recipes/trazo-editor.html
node scripts/costa/alameda-demo.mjs --record --repeat
node scripts/costa/validate-glb.mjs --starter --alameda
node scripts/costa/stage-test.mjs --tour --alameda --film-frames --camera-only
node scripts/costa/stage-test.mjs --tour --alameda --film-frames --measure 9583 11125 17250 19250 21750 25875
node scripts/costa/stage-test.mjs --tour --alameda --stills 3220 6150 9292 11125 14666 17250 19250 21750 25875
node scripts/costa/lumbre-film.mjs --alameda
node scripts/costa/lumbre-film-check.mjs --alameda
node scripts/costa/alameda-pack.mjs
node scripts/costa/trazo-verify.mjs --alameda
```

Each quality must generate the same SHA-256 on repeated Chromium downloads. Node 24 and Chromium can round UV values differently. On the reference run exactly 31 float components in the path and dining set differed, with a maximum absolute change below 1.50 × 10⁻⁸. The cross-runtime check only allows differences below 10⁻⁷ in those texture coordinates and requires identical geometry, materials, scene transforms, lighting, camera and animation data.
