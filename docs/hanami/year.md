# Hanami · A year in the park

Fifteen trees keep their positions on one garden map. The calendar controls growth at fixed points on the wood. An individual spray, an entire layer or one tree's timing can be edited independently.

## Try the garden

1. In **Stage Assets → A year in the park**, choose **Explore the year**. For a portable copy use **Offline year**. The downloaded HTML contains its own WebGL 2 player, textures, meshes and editor.
2. Leave **Bridge view** selected. Click **Peak bloom**, then **Jun**, **Autumn color** and **Jan**. The same branches stay in frame. Scrub to a precise date or use **Play**. **Camera tour** moves through the garden. **Reverse** runs the year backwards. **Explore** allows orbit and zoom.
3. Choose **14 · Yoshino**. In March, untick **Flowers**. The tree beside the other lantern keeps its flowers. Switch the layer on again. To remove just one spray, click **Pick a cluster** and then click a decoration in the canopy. The inspector reports its anchor number. **Restore tree** resets that tree's masks, removals and local offset. The brush selects decorations along the ray and may reach through intervening wood.
4. Select **23 · Nara** in October to see acorns. Select **24 · Matsu** in January to see persistent needles. Use **Selected tree** to frame a specimen, then **Explore** to inspect it up close. Layer counts refer to visible instances, not individual leaves inside a spray.
5. Change the **Tree offset** to stagger one tree by up to 20 days. **Latitude** (30–44° N), **Temperature** (−4 to +4 °C from the baseline) and **Season shift** (±30 days) change the calendar across the grove. A positive shift delays growth. The two shortcuts follow the flowering and autumn windows of the first Yoshino.
6. Switch between **Botanical** and **Voxel**. They share dates, locations and tree controls. Their wood and attachment grids differ, so individual removals stay with their style. **Light** reduces spray complexity, shadow size, reflection resolution and litter density, and skips the extra shrub leaves.

## Keep the edits

- **Save plan** stores the date, style, tree edits, climate, sky, water clarity, frost and wind. Older v1 plans open in daylight at 72% clarity. **Open plan** restores them. Camera, playback speed and quality remain local viewing controls. Use this file to keep editing the year.
- **Tree GLB** saves the current tree pose in local metres, Y up, with separate named meshes for the active attached layers. It omits the static garden, airborne particles, litter, camera and shader motion. A dormant tree may export only wood. Wind deformation is sampled at the chosen date. Small tone differences can arise from reducing vertex colours to normalized bytes.
- **Wood** saves the same undecorated rest GLB on any date. **Anchors** supplies the matching wood SHA-256, site list, cultivar recipe, joint hierarchy and placement. Each site is an array of joint index, local X/Y/Z in metres, azimuth in radians, spray radius or voxel edge length in metres, and lift. Index from zero. For voxel trees, `outward[i]` points from a cell toward a free face. Place small organs half an edge along that vector. A null vector marks an interior cell. Do not recenter or resize the wood independently.
- **Save PNG** captures the canvas. Resetting the garden or reloading the page discards unsaved edits.
- **Year · Stage** downloads the editable 30-second default scene. In Stage 3D choose **Open document**. Expand the grove and the desired tree to edit its crown zones. Use **Export Stage** to save a working copy. This is a separate, precomputed animation. For a customized specimen, bring the exported tree GLB into Stage. Stage cannot read the browser plan directly. Use the kit below to regenerate an animation from your plan.

## Botanical reference

The baseline represents temperate lowland Japan near Tokyo. Full bloom is centered near 31 March, using the [Japan Meteorological Agency's Tokyo normals](https://www.data.jma.go.jp/tokyo/shosai/news/pdf/2026/sakuramankai2026.pdf). These dates illustrate one annual cycle. Weather, site and cultivar can move events by weeks.

- The Yoshino trees flower before or alongside leaf emergence. The modeled grove lacks a compatible pollinator, so mature cherries are suppressed. The separate cherry fruit model is available for compatible plantings. See [Tsuruta, Wang and Mukai](https://doi.org/10.2503/hrj.11.321).
- Konara oak (*Quercus serrata*) unfolds leaves with its spring catkins, develops acorns through early autumn and generally loses its canopy later than the cherries. See [Osaka Museum of Natural History](https://www2.omnh.jp/learning/bot/donguri/konara/index.html).
- Japanese red pine (*Pinus densiflora*) keeps older needles through winter. Spring pollen cones and ripening seed cones belong to different cohorts. Only a fraction of the needles fall. See [Japan's Forestry Agency](https://www.rinya.maff.go.jp/kinki/siga/mori-enjoy/okusimasyokubutu/akamatu.html) and [FFPRI, Bulletin 364](https://www.ffpri.go.jp/pubs/bulletin/351/documents/364-2.pdf#page=6).

The calendar uses smooth overlapping windows, seeded offsets and bounded climate controls. There is no live weather input, chilling-hour calculation, pest simulation or location-specific forecast. Day 0 is 1 January of a non-leap year. Day 365 wraps to day 0. Seeded rates approximate individual growth and abscission. Wind uses fixed-step springs on the cherry limbs and local vertex movement on sprays. Detached elements use deterministic tumbling paths and a seasonal ground pool. Ground cover and petal carpets are visual estimates, with no attempt to conserve leaf mass. The surface model includes paths, banks, pond and deck. It excludes benches, fences, rails, branches, rocks, shrubs and buildings.

## Reuse the source kit

The kit contains 12 bare wood GLBs (six forms in two styles), paired attachment JSON, 32 independent botanical GLBs in full and light detail, a placement manifest and an example plan. The crown sprays extend from their base toward local +Y. Use green seasonal tints for leaves and pink-white for cherry blossom. Bud, fruit and cone meshes are close to real size. Align the ornament base with the socket, then orient and scale it. The current branch transform, pivot, per-tree transform and local site transform are all applied before drawing.

With Node 24 and Bun available, run these commands from the extracted **source** folder.

```sh
bun install
bun run build
bun run test
```

For a custom Stage animation, replace the sample path with the plan saved by the editor.

```sh
node scripts/hanami/year-stage.mjs --plan ../example-plan.json
```

Open **test-results/year/custom.stage.json** in Stage. The example delays spring and hides one tree’s flowers. The exporter transfers latitude, temperature, global and individual offsets, wind and each tree’s flower, foliage and falling masks. Litter is shared by the grove and disappears when every tree’s litter switch is off. The timeline always starts on 1 January and uses botanical trees. If the saved plan includes Sky, its chosen date sets a single editable Stage palette with sky, horizon, fog, sun colour, sun power and exposure. The viewer retains individual removals, buds, fruit, selected date, voxel style, frost, moving light, clouds and water clarity. To carry a single removal into Stage as a static pose, use **Tree GLB** instead.

The standard rebuild writes **dist/recipes/year.html** and **dist/assets/hanami-year.stage.json**. See **source/docs/hanami/phenology.md** for the event windows, sources and assumptions. The included original GLBs, catalog, layout and camera code reconstruct the input scene. Three.js and Vite are pinned. Use the included release checks before modifying the recipes. Intentional edits can change the release hashes.

```js
import {stock} from './scripts/hanami/year-data.mjs'
import {phenology} from './scripts/hanami/phenology.mjs'
import {ornament} from './scripts/hanami/ornaments.mjs'

const tree = await stock({species:'oak', seed:95, height:8, voxel:false})
const october = phenology('oak', 280, {latitude:35.68, warmth:1, shift:0}, 95)
const acorn = ornament('oak', 'fruit')
console.log(tree.anchors[0], october.fruit, acorn.name)
```

Change the phenology module to author a different regional calendar. The default WebGL player uses the earlier articulated cherry wood and the same planting origins as the spring park. Stage uses the original botanical walk's exact wood. It samples crown regions instead of individual twigs, plus 72 separate falling pieces, leaf litter and a petal carpet. The Stage adaptation omits buds, fruit, local flutter, live climate controls, frost and mirror reflections. The bridge, pavilion, rocks, static water plants and distant landscape persist year-round. This is a designed, stylized park.

The silent review film samples the WebGL camera tour with extra time around flowering and a small date overlay. Stage and the interactive editor use uniform calendar time. Use the film on a device that cannot comfortably render the interactive garden.

Original geometry, procedural textures and garden animation are CC0 1.0. Code is MIT. Three.js and the embedded Stage adapter retain their notices.

## Koi pond

Choose **Koi pond** in the gallery or the calendar's Camera list. Press **Play** or scrub a day, switch to **Voxel** and try **Reverse**. The camera tour looks down at the eastern pool from 12 to 16.6 seconds. The garden has three koi, one carp and one goldfish on the outer path there, two smaller fantails inside it and three fish west of the bridge. The species, scales, path equations and seasonal pace live in [school.mjs](../../scripts/hanami/school.mjs).

![Native light spring walk with the new koi pond](pond.webp)
![Matching block fish in the calendar's Light renderer](pond-voxel.webp)

The clock drives a choreographed loop. The fish do not run a collision or ecological simulation. Tests sample both swept silhouettes 3,601 times against the shoreline, bridge corridor, bed and other fish. Lilies and petals remain at the surface. The browser blends two body shapes per fish. **Koi pond** keeps the eastern close-up. Switch to **Entire pond** to see the ten swimmers together or **Water’s edge** for a low view of the bridge and its reflection.

**Sky** selects Daylight, Sunset, Overcast or Moonlight. The [atmosphere module](../../sdk/atmosphere/README.md) drives the directional light, its shadow, ambient colour, mist and reflection from the same absolute time. Daylight follows a seasonal arc adjusted by latitude. The low sun and moon are framed for the garden. These are artistic presets. Change **Water clarity** to reveal or soften the gravel and submerged stones. Both High and Light use the [shared optical water module](../../sdk/shared/water.md) with the calendar's actual sky, foliage and bridge. Wave normals, warped caustics and a depth-aware refracted image replace the static ripple marks. The damp line and reeds stay attached to the bank. The garden retains its original stylized geometry and plant designs.

The matched views below show the previous calendar on the left and the new one on the right at the same instant on March 30. The close-up, waterline and overhead views use matching perspective cameras. The old calendar uses its free camera for the latter two.

![Koi, bridge reflections and all ten swimmers before and after the new water pass](pond-optics.webp)

**Year · Stage** retains a botanical garden with ten independently editable groups. Each carries a body and a pivoted tail. Stage interpolates 100 ms transform keys and holds the last millisecond to avoid spinning through a full revolution at the seam. The continuous body wave, voxel toggle, moving highlights and reflection pass belong to the WebGL calendar. This works without any engine or shader API change.

### Reproduce in a clean checkout

Run the following from the repository root with Node 24 and Bun 1.4.4.

```sh
bun install --frozen-lockfile
bun run test
bun run build
bun run pond:light
```

The full offline calendar is in `dist/recipes/year.html`. For an editable spring walk, open `test-results/pond/hanami-pond.stage.json` in Stage 3D and scrub to 12.4 seconds. The lighter 22 s project has no shader pack. Its fish tracks loop, but it is a montage. Camera, tree and petal positions cut at restart. Its generator exports `makePond()` in [pond-stage.mjs](../../scripts/hanami/pond-stage.mjs) for the separate `hanami-pond` API entry. It checks the 32 MiB JSON and 12 MiB gzip limits of the data-only project format. Existing light, voxel, camera and breeze downloads retain their original hashes.

In the extracted Year kit, use `source/` and run `bun install`, `bun run build`, then `bun run pond:light`. The following browser and Stage checks require the full repository.

With the built gallery served at `CATALOG_URL` and the Stage 3D scene editor at `STAGE_URL`, set `CHROMIUM` to the Chromium executable. Use the Khronos validator setup in the Costa guide and run these checks.

```sh
node scripts/hanami/pond-browser-test.mjs
POND_ISOLATE=1 node scripts/hanami/pond-browser-test.mjs
node scripts/hanami/pond-capture.mjs
node scripts/hanami/pond-capture.mjs --movie
ffmpeg -framerate 20 -i test-results/pond/frames/%04d.png -an -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart Hanami-Pond.mp4
node scripts/hanami/year-browser-test.mjs
node scripts/hanami/year-stage-test.mjs
node scripts/costa/stage-test.mjs --tour --hanami-pond --play 11330 12450 13300
```

Fish geometry, pigments and motion are original CC0 1.0 content. Code is MIT.
