# Costa

All dimensions are metres. The ground pivot is the centre of the exact X/Z bounds at minimum Y. Front faces +Z. Stage structure files use XYZ Euler angles in degrees relative to the group that Stage creates on import.

Before running individual Node commands in a fresh checkout, run `bun install --frozen-lockfile` and `bun run compile` from the repository root.

## Kiri

The [house](../../docs/kiri/README.md) has nine animated or editable groups, 37 placements, a [plan](../../docs/kiri/plan.png) and a [Spanish guide](kiri-guide.md). Run `node scripts/costa/pack.mjs --kiri` to include 35 GLBs, all four layout choices, two projects and the standalone JS generator with its pinned dependency. Test the three downloads with `node scripts/costa/browser-test.mjs --kiri` before `node scripts/costa/nido-pack-test.mjs --kiri`.

## Patio Sur

The [district](../../docs/patio/README.md) comes with a [ground plan](../../docs/patio/plan.png), interchangeable façades, a [detailed project](../../docs/downloads.md#costa-patio-tour) and a [lighter rehearsal](../../docs/downloads.md#costa-patio-lite-tour). Use `node scripts/costa/pack.mjs --patio` to package 47 GLBs, three layout options, two projects, a local image index and [Spanish instructions](patio-guide.md). Run the Patio browser test before `node scripts/costa/nido-pack-test.mjs --patio` to compare the archive with the gallery downloads.

## Alto

Open the [villa project](../../docs/downloads.md#costa-alto-tour) for the 24-second assembly and tour. The [assembly key](../../docs/alto/assembly.png) and [camera notes](../../docs/alto/README.md) cover the 39 placements, the mountain backdrop and the two static levels. Run `node scripts/costa/pack.mjs --alto` for a kit with a local index, 38 GLBs, two layouts, the project and the [Spanish guide](alto-guide.md). Verify the archive with `node scripts/costa/nido-pack-test.mjs --alto`.

## Nido

The [22-second apartment](../../docs/downloads.md#costa-nido-tour) pairs 22 original parts with the Mirador dining set and Bahía. [Placement, preview and performance notes](../../docs/nido/README.md) cover the compact GLB, eight camera moves and verification. Run `node scripts/costa/pack.mjs --nido` for a self-contained kit with a local image index, 25 GLBs, three layouts, one project and a [Spanish assembly guide](nido-guide.md). Test that ZIP with `node scripts/costa/nido-pack-test.mjs`.

## Cruce del Sol

The [18-second Stage document](../../docs/downloads.md#costa-sol-tour) drives Marea east before visiting a furnished corner bakery. Use the [placement and camera notes](../../docs/sol/README.md) to work with the four-part café, 24-part junction or either baked street.

## Casa Lumbre

Open [the 34-second house project](../../docs/downloads.md#costa-lumbre-tour) for ten linked views on one set. To build the house independently, use the six-part house or the 15-part property prefab. The compact GLB uses the same survey frame at its catalog `lod.position`. See the [camera and rendering notes](../../docs/lumbre/README.md).

## Set dressing

- Start with `costa-garden` at the origin. Place `costa-villa` at [0, 0.196, 0]. Its entry meets the path at X = 0.66. The finished floor is 0.33 m above the villa pivot.
- Put a 12 × 12 m avenue or crossing at [0, 0, 15] and repeat along X at 12 m centres. The carriageway is at Y = 0.10. Place car centres at Z = 13.24 and 16.81 with yaw −90° and +90° respectively. Sidewalks, the garden path and the plaza meet at Y = 0.25. The promenade light projects along +Z.
- `costa-plaza` matches the 20 × 18 m garden footprint. Place adjoining lots 20 m apart along X. Allow space for the café terrace on the +X/+Z corner of Ola.
- The seven placements in `villa.mjs` align furniture with the empty shell. The complete street uses the finished house once. The separate room structure lets you rearrange furniture without importing a second house.
- The four Wheel groups are centred on the axles. Rotate around local X for rolling. The van's CargoDoorL and CargoDoorR pivots open about local Y through −1.73 and +1.73 radians respectively. No animation clips are included.

## Shot planning

**Open document** loads `costa-tour.stage.json` as one 20-second sequence. Five slow camera moves are separated by hard cuts. Hold keys park the two inactive sets below the far plane. A separate seascape and garden dress the windows. Stage still decodes all models on opening. To work on one room alone, load the house or apartment GLB instead. The project includes the exact MIT Characters layer used by Stage c34c5c13. If a different editor version asks for its local renderer before export, use **World → Replace with current Characters**.

**Paseo** has two optional static GLBs. The medium version keeps the foreground car's original panels and wheels, simplifies furniture and replaces each palm leaflet with a tapered triangle. The distant version uses a villa shell, folded fronds and closed vehicle silhouettes. Both bake a compact material palette with per-vertex colour. In the same world frame as the full structure, set the model position from `lod.position` in the catalog. The levels are manual and cannot be disassembled. Use the 30-part prefab for layout edits.

**Ola** has a furnished top floor, both standalone and fitted to the building. Add 13.44 m to the standalone camera and target heights for integrated shots. Only the top residence, café, lobby and roof have interiors. The lower residential floors are façade shells. The elevator is static. **Parada 07** places the building at the plaza by the transit stop. The gallery's **Cutaway** removes the roof from the standalone apartment.

**Mirador details** use a 320 mm reveal for the window and entrance. PivotLeaf rotates around local Y by +π/2. SlidingLight moves from +0.834 to −0.834 on local X. The drawer nodes VanityDrawerL and VanityDrawerR move +0.36 m on Z. OvenDoor rotates +π/2 around X. The island worktop is at 0.9 m. The stair rises 3.24 m toward −Z in 18 steps. Add landing rails at [±0.602, 3.24, −3.6] with 90° yaw.

## Build and check

To prepare an offline production kit, run `bun run pack:costa`. It writes and verifies `dist-pack/Costa.zip` with just the Costa catalog, GLBs, previews, layouts, nine Stage projects, Lumbre, Cruce, Nido, Alto, Patio Sur and Kiri contact sheets, the assembly key, thirteen 1080p stills and a [Spanish camera guide](LEEME.md).

Run from the repository root with Bun 1.4.4 and Node 24.22.3. The generator uses Three.js, indexed material batches and original periodic 128 × 128 PNG base colour and roughness maps. There are no external textures, models or decoding extensions.

```sh
bun install --frozen-lockfile
bun run generate
bun run modularize   # refresh the modular compositions over the regenerated GLBs (docs/modular-buildings.md)
bun run dev -- --host 127.0.0.1 --port 4190
# In a second terminal
export CHROMIUM=/usr/bin/chromium
node scripts/previews.mjs costa-
bun run test
bun run build
node_modules/.bin/vite preview --host 127.0.0.1 --port 4191
# In another terminal with CHROMIUM set
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/costa/browser-test.mjs
```

For a single pack, run `node scripts/costa/generate.mjs cars` (or villa, urban, street, district, modules, transit, apartment, bay, lumbre, sol, nido, alto, patio, kiri). This writes only that pack's GLBs. Regenerate the catalog and structures with `node scripts/costa/generate.mjs` before shipping. Use the **Cargo bay** camera in the Vela preview to inspect the open rear doors. For a camera test use `node scripts/costa/shot.mjs costa-villa '{"eye":[-2.237,1.797,-0.554],"target":[-4.597,1.493,-3.87],"fov":54}'` with a running development server.

To exercise the real Stage importer, serve a production build of the Stage Characters extension on localhost. Run `STAGE_URL='http://127.0.0.1:4187/?view=scene' node scripts/costa/stage-test.mjs`. A fresh Chromium profile switches offline after boot, imports 33 GLBs and fourteen structures, exports the resulting projects and checks bytes and transforms. It opens all nine projects, seeks to both ends of each shot and verifies the exported keys. Use `--tour` for this last check alone.

## Budgets

Each asset has one entry in catalog.assets. The fourteen layouts live in catalog.scenes, separate from the original voxel structures. GLBs must fit within 8 MiB. Each layout has at most 512 placements with a combined decoded payload below 32 MiB. Count every occurrence because Stage stores a copy of the model for each placement. The scene fields bytes and placementBytes report the prefab file size and this expanded binary total. The exported Stage document must fit within 64 MiB.

The default ceiling is 40,000 triangles. The original villa and Ola block have a 95,000-triangle ceiling. The top-floor unit and furnished tower have ceilings of 75,000 and 140,000. Kiri uses ceilings of 90,000 and 22,000. Patio Sur uses ceilings of 110,000 and 30,000. Alto uses ceilings of 80,000 and 50,000. The compact Lumbre and Nido models have ceilings of 85,000 and 70,000 respectively. Paseo street variants have ceilings of 120,000 and 50,000. Cruce variants have ceilings of 95,000 and 55,000. Draws count indexed mesh primitives before frustum culling, extra shadow passes or double-sided transparency.
