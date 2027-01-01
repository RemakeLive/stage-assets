# Stage Assets

Editable Stage projects, reusable Vue blocks and original 3D assets for glTF-compatible renderers.

[Gallery walkthrough and selection policy](docs/gallery/README.md) · [Browse projects](https://remakelive.github.io/stage-assets/#projects) · [Project archive](https://remakelive.github.io/stage-assets/#archive)

[Build the self-contained Stage downloads](docs/downloads.md) with `bun run build`. The gallery and offline kits keep the same filenames.

[Explore the Vue sources](examples/) · [Publish an editable project or block](docs/project-api.md) · [Rebuild previews](docs/project-api.md#refresh-thumbnails)

## Collections

### Nocturne

[Build eight original animated GLBs](sdk/nocturne/README.md) for Stage 3D, including three rigged pilots, three fictional aircraft and two parachutes. The optional pack is generated locally.

### Coast Studio

[Explore 15 coasts and fluids](sdk/coast/README.md) or open **Coast Studio** from the gallery. Draw a shoreline, combine water and terrain styles, then save a recipe or a static GLB.

[Shorelines](sdk/coast/cinema/README.md) adds three cinematic beaches with waterline, aerial and moving camera views. Open **Cinematic beaches** in the gallery.

Open the editable [Anse de Jade](https://remakelive.github.io/stage-engine/#beach-cove), [Raven Sound](https://remakelive.github.io/stage-engine/#beach-basalt) and [Ponta Rubra](https://remakelive.github.io/stage-engine/#beach-cape) projects in Stage 3D. See [beach examples](docs/project-api.md#beach-examples) for rendering and export details.

[Three Shores](docs/beaches/) combines those projects into a single editable, silent 24-second sequence.

### Fauna / Motion Studio

Choose **Animate in Motion Studio** on an animal preview to play, scrub and download animated GLBs. The [motion SDK](sdk/motion/README.md) also returns local transforms at any absolute time for all 36 species.

### Fauna / Detailed

[Inspect the detailed studies](docs/fauna/detail.md) of a domestic shorthair in two coats, a bay horse, a breeding mallard and a Kohaku koi. Choose **Detailed fauna** in the gallery to compare compact and high-detail GLBs, view a close-up or start a turntable.

### Fauna / Low poly and voxel

Open **Pet Studio** to paint 38 patterns across 12 species, adjust cat and dog silhouettes and export a GLB, color atlas, region mask or recipe. The [fauna SDK](sdk/fauna/README.md) powers the [offline editor](sdk/pets/README.md) in both low-poly and voxel styles. The 72 original catalog models remain available independently.

[Browse all 36 species](docs/fauna/README.md) in paired styles, including six animated fish. Use **Browse animals** in the gallery for filters, previews and independent GLB downloads.

### Hanami / Botanical and Voxel

[![A red footbridge framed by spring cherries in Stage](public/assets/hanami-park.webp)](docs/hanami/README.md)

Choose **Explore the year** to grow and shed foliage on the same 15 trees. Pick a blossom to detach it, save the garden plan, or regenerate editable crown animation in Stage. [Year editor and source kit](docs/hanami/year.md) · [Four seasons](docs/hanami/year-natural.webp) · [Voxel views](docs/hanami/year-voxel.webp) · [Playback checks](docs/hanami/year-review.md)

Choose **Koi pond** to watch ten fish under the [shared optical water](sdk/shared/water.md). Try **Water’s edge** at sunset and **Entire pond** in daylight. [Compare the matched cameras](docs/hanami/pond-optics.webp).

Choose **Grow a tree** in the catalog to create a cherry, pine or oak, change its seed and season and download a textured GLB. The [Hanami guide](docs/hanami/README.md) covers 14 original tree presets, nine park modules, wind, petal trails, shader ZIPs and the [light](docs/downloads.md#hanami-light-tour), [botanical](docs/downloads.md#hanami-camera-tour) and [voxel](docs/downloads.md#hanami-voxel-tour) Stage projects.

In [Spring breeze](docs/hanami/breeze.md), compare the wind controls, inspect the pond and open the [editable Stage document](docs/downloads.md#hanami-breeze-tour). The [matched views](docs/hanami/breeze-comparison.webp) show the original, the Stage animation and the standalone WebGL player.

[Compare the trees](docs/hanami/trees.webp) · [Compare the walks](docs/hanami/park.webp) · [Rebuild and verify](docs/hanami/review.md)

### Costa / Architecture

175 original CC0 models in metres.

Every building in the catalog is also a [modular composition](docs/modular-buildings.md): atomic shared pieces assembled by placement, never baked groups. Download the modular composition from any building in the gallery, or rebuild them with `bun run modularize`. See one building nested inside itself in the [infinite zoom example](docs/zoom.md).

[![Casa Senda · timber and stone under a butterfly roof](public/assets/costa-trazo.webp)](docs/trazo/README.md)

**Trazo** builds an editable two-storey house from a [JSON recipe](public/recipes/trazo.json). Open the [light project](docs/downloads.md#costa-trazo-lite-tour) to see 47 pieces settle in 40.5 seconds. Compare the [Clay variant](docs/downloads.md#costa-trazo-clay-tour) at the same time. Use **Edit plan** to change the layout in the gallery and **Build in steps** to save a partial prefab. The [JavaScript SDK](sdk/architecture/README.md), [English video guide](scripts/costa/trazo-guide.md) and [matched views](docs/trazo/README.md) cover rebuilding, editing and performance.

**[Alameda](scripts/costa/alameda-guide.md)** uses the same kit with a stone frontage, a variable balcony, a street and a parked Savia. Choose **Edit plan** in the built catalog, or download **Offline editor**. Select a piece on either floor, adjust its dimensions or finish and choose **Build Stage**. The editor exports the entire project in a local browser worker.

[![Kiri courtyard through its circular cedar window](public/assets/costa-kiri.webp)](docs/kiri/README.md)

Play the [26-second Kiri assembly and tour](docs/downloads.md#costa-kiri-tour) or its [light rehearsal](docs/downloads.md#costa-kiri-lite-tour) in Stage 3D. **Edit layers** in the gallery downloads layouts with the roof removed, rooms cleared or entrance closed. [Full HD comparison](docs/kiri/comparison.png) · [Concept plan](docs/kiri/plan.png) · [Spanish guide](scripts/costa/kiri-guide.md).

[![Patio Sur courtyard and balconies](public/assets/costa-patio.webp)](docs/patio/README.md)

Open the [lightweight 30-second tour](docs/downloads.md#costa-patio-lite-tour) or the [editable project](docs/downloads.md#costa-patio-tour) in Stage 3D. In the gallery choose **Design façades** to compare three arrangements of 32 bays and download the matching prefab. [Ground plan](docs/patio/plan.png) · [Spanish placement guide](scripts/costa/patio-guide.md) · [Scene budgets and close-ups](docs/patio/README.md).

[![Alto and its hillside terrace](public/assets/costa-alto.webp)](docs/alto/README.md)

Open the [24-second Alto project](docs/downloads.md#costa-alto-tour) in Stage 3D to see the villa assemble and tour the rooms. In the gallery, try **Explore assembly** to scrub the six moving groups. See the [assembly key](docs/alto/assembly.png), the [Spanish guide](scripts/costa/alto-guide.md) and [rendering notes](docs/alto/README.md).

[![Nido living room and loggia](public/assets/costa-nido.webp)](docs/nido/README.md)

Choose **Stage 3D → Open document** for the [22-second Nido apartment](docs/downloads.md#costa-nido-tour). Take the [interior tour](docs/nido/README.md) to inspect the cabinets, wardrobe and tiled shower, or use **Browse the kit** to download individual pieces. The [Spanish guide](scripts/costa/nido-guide.md) covers the compact apartment and mounting heights.

[![Cruce del Sol from the avenue](public/assets/costa-sol.webp)](docs/sol/README.md)

Choose **Stage 3D → Open document** and load the [18-second drive-by](docs/downloads.md#costa-sol-tour). Follow the Marea wagon through the intersection, inspect the parked Savia roadster and step inside the bakery. The [camera and performance notes](docs/sol/README.md) include a frame sheet, import instructions and comparisons of the three detail levels.

In the gallery, **Explore the block** starts on medium detail. Use **high** for the editable layout, **distant** for a lighter street or **Inside MIGA** to load only the café and terrace.

[![Casa Lumbre, street view](public/assets/costa-lumbre.webp)](docs/lumbre/README.md)

Choose [Casa Lumbre](docs/downloads.md#costa-lumbre-tour) for a 34-second visit from the street through a two-storey home to its water garden. The [ten shots](docs/lumbre/contact.png) share one continuous set. Each room, the stair, the site, five lights and the camera path remain editable.

Choose **Tour the house** to preview the [compact house GLB](public/assets/costa-lumbre-home.glb). Switch to **high** for the full-detail rooms or choose **Full property** to include the ocean, landscape and street. See the [floor levels, camera plan and measured budgets](docs/lumbre/README.md).

[![Paseo del Sol, rendered from its Stage structure](public/assets/costa-paseo.webp)](docs/downloads.md#costa-paseo-prefab)

For a wider view, open the [20-second camera tour](docs/downloads.md#costa-tour-tour). It moves from the avenue to Casa Mirador and the furnished penthouse at Ola. All models are embedded.

Choose **Explore in 3D** for the medium street preview. Switch to **high** for the full layout or **distant** for long shots. Each static variant downloads as one GLB. To rearrange objects choose **Stage 3D → Add object → Import structure** with one of the layouts below.

| Structure | Contents |
| --- | --- |
| [Casa Senda](docs/downloads.md#costa-trazo-prefab) | Two levels, open stair and 50 independently placed modules. |
| [Kiri](docs/downloads.md#costa-kiri-prefab) | Garden house with 37 placements, a planted roof, a soaking bath and an open courtyard. |
| [Patio Sur](docs/downloads.md#costa-patio-prefab) | Mixed-use district with 82 placements, including an apartment, reading room, design studio and cargo cycle hub. |
| [Alto](docs/downloads.md#costa-alto-prefab) | Hillside villa with a fitted kitchen, bedroom, bath, pool and outdoor grill. |
| [Alto exploded](docs/downloads.md#costa-alto-stack-prefab) | The same 39 placements arranged into seven layers. |
| [Nido](docs/downloads.md#costa-nido-prefab) | Apartment with 33 placements, one bedroom, a living room, a kitchen, a bathroom and a planted loggia. |
| [Nido kitchen](docs/downloads.md#costa-nido-cook-prefab) | Four modules span 4.65 m with a shared counter height of 0.91 m. |
| [Nido bathroom](docs/downloads.md#costa-nido-wash-prefab) | Four separate fixtures include a walk-in shower and heated towel rail. |
| [Cruce del Sol](docs/downloads.md#costa-sol-prefab) | 24 placements with a commercial corner, signalized crossing, bus stop, plazas, both new cars and surrounding architecture. |
| [MIGA](docs/downloads.md#costa-miga-corner-prefab) | The bakery shell, food and coffee counter, gallery and two independent terrace sets. |
| [Casa Lumbre](docs/downloads.md#costa-lumbre-prefab) | The shell, open stair, music room, kitchen with dining area, bedroom with study and bathroom. |
| [Casa Lumbre with grounds](docs/downloads.md#costa-lumbre-lot-prefab) | The six house parts plus a waterfront garden, two avenue tiles, a parked car, trees, a light and a bay backdrop. |
| [Paseo del Sol](docs/downloads.md#costa-paseo-prefab) | 30 editable placements, including Casa Mirador, a ceramics atelier with a work loft, Ola apartments, a café, three vehicles, street furniture, palms and gardens. |
| [Parada 07](docs/downloads.md#costa-parada-prefab) | 14 parts with the furnished Ola building, bus shelter, bicycle, street figs, charging point and crossing. |
| [Casa Mirador](docs/downloads.md#costa-mirador-prefab) | Shell plus six movable furniture suites. Also available as [one furnished GLB](public/assets/costa-villa.glb). |

In the Casa Mirador preview, choose **Cutaway** to hide the roof or use the interior camera buttons. The roof is a named assembly in the GLB. The apartment block has a furnished café, balconies and a rooftop terrace. Its residential floors are exterior sets. The models are static. Light fixtures use emissive surfaces, so add lights in your renderer for illumination.

See the [1080p stills and Stage import checks](docs/costa/README.md) and [Costa placement and reproduction notes](scripts/costa/README.md) for alignment, budgets and verification.

### Village / Low poly

26 modular assets: trees, rocks, buildings, village furniture, props and terrain. Each has an embedded GLB 2.0, WebP preview, triangle count, dimensions, and SHA-256 in [catalog.json](public/assets/catalog.json).

### Voxel / Block world

24 original block-style assets: textured-looking blocks, trees, modular village buildings, props and path tiles. Created procedurally without Minecraft assets or game textures.

Import any GLB through Stage 3D → Add object → Import GLB. Models are Y-up, in meters, centered on the ground plane. No remote textures or decoder required.

## Development

Use Bun 1.4.4 and the Node version in [.node-version](.node-version). See the [typed build and compatibility notes](docs/typed-pipeline.md) for the SDK, generated files and migration status.

```sh
bun install --frozen-lockfile
bun run typecheck
bun run test:consumer
# Optional when editing model recipes
bun run generate
# Prepare the local project index and covers for the gallery
bun run build
bun run build:api
bun run dev -- --host 127.0.0.1 --port 4190
# in another terminal, with Chromium installed:
CHROMIUM=/usr/bin/chromium node scripts/previews.mjs
bun run test
bun run build
```

The Vue gallery uses Vize and build-time WindRust; the catalog JSON is the portable SDK contract. Use the relative asset filenames from the manifest and verify SHA-256 before caching downloads.

Code: MIT. Original generated GLB models and preview images: CC0-1.0. No third-party models or textures are included.

### Structure presets

Eight modular presets are available as both a combined GLB and an editable, self-contained `.stage-prefab.json`: homestead, market square, gate, farm garden, crossing, street, camp and village center.

A prefab is a versioned JSON document with a name, a map of embedded GLBs keyed by asset ID, and parts referencing those keys with position, Euler rotation (degrees), and positive scale. In Stage 3D, choose Add object → Import structure to edit each part separately.

### Plains-style architecture and scale

The voxel collection uses one unit per full block, with a 2-block-tall doorway, 3-block-wide village paths, full stepped roofs, and terrain-level origins. Original procedural 16×16 pixel textures are embedded with nearest sampling. Buildings have actual window/opening geometry and selected interiors; no Minecraft game assets, textures or structure files are included. Architecture is independently built, informed by the [Plains village reference](https://minecraft.wiki/w/Village/Structure/Blueprints/Plains), not a block-for-block extraction.

For scenes combining voxel assets with Stage's five-unit legacy rigs, set each actor's height to 1.85 units (or the desired character height). Existing low-poly models remain unchanged.

### Reusable voxel compositions (experimental)

15 block-style assets export both their unchanged static GLB and a `.stage-voxels.json` build plan, including 3 original farming presets: animal enclosure, irrigated cane rows and glass greenhouse. These are illustrative build layouts, not verified Minecraft game-mechanics tutorials. No official textures, extracted structures or proprietary game assets are bundled.

The version 1 plan records stable piece IDs, center positions, dimensions, material keys, and a ground-centered block coordinate system. The source recipe is captured **before** material merging, preserving actual slabs, stairs, panes and furniture. Pieces are deterministically ordered from their bottom face upward; array order breaks ties. Catalog entries include the plan's SHA-256 and piece count. Compose by transform, not by copying meshes. The existing scene prefab and GLB contracts remain unchanged.

In the gallery, choose a compatible asset, scrub Construction, or press Play build. Download **Voxel composition** for one self-contained file. The preview reads that file directly, including its embedded GLB. `sdk/voxel-composition.mjs` validates and calculates absolute-time reveal counts, while `sdk/three-voxel-reveal.mjs` reuses the exact GLB material maps in one instanced batch per material. Backward scrubbing is deterministic and requires no per-frame geometry allocation. Renderers can share the data contract without importing Three.js. The companion experimental Stage Characters importer accepts the embedded GLB and the ordered plan as a single model row. Existing Stage versions without that importer can still use the GLB. Each plan embeds its exact GLB texture source for offline use.

To test the built gallery, run `bun run build:api` after `bun run build`, then serve `dist` at `http://127.0.0.1:4191/` and run `node scripts/gallery-browser.mjs`, `node scripts/browser-test.mjs` and `node scripts/voxel-browser-test.mjs` with Playwright Chromium installed. The optional `CHROMIUM` variable selects an existing executable.
