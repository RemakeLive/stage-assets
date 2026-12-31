# Nido

[![Living room and planted loggia](../../public/assets/costa-nido.webp)](../../public/assets/costa-nido.stage.json)

Open the [Stage document](../../public/assets/costa-nido.stage.json) for a 22-second tour. The apartment has a living and dining room with a fitted kitchen, a bedroom with open wardrobe and a separately accessible bathroom. Both living and sleeping areas open onto the same loggia. The six lights and the bay are independent Stage objects.

[![Eight real Stage shots](contact.png)](contact.png)

## Interior studies

These six 1920 × 1080 stills come from the same editable GLBs in the catalog renderer. The sky, low sun and screen-space contact shadows differ from the Stage lighting above. Each photograph links to the full-size image.

| Living and dining | Kitchen |
| --- | --- |
| [![Bouclé, oak and stone](room-sofa.webp)](room-sofa.webp) | [![Petrol joinery and fittings](room-joinery.webp)](room-joinery.webp) |
| **Walk-in shower** | **Bedroom** |
| [![Shower controls and heated towel rail](room-shower.webp)](room-shower.webp) | [![Upholstered bed and open wardrobe](room-textiles.webp)](room-textiles.webp) |
| **Washbasin** | **Loggia** |
| [![Wall tap, soap and vase](room-vanity.webp)](room-vanity.webp) | [![Breeze blocks and planted guard](room-loggia.webp)](room-loggia.webp) |

## Choose a starting point

| File | Stage command | Triangles | File bytes | Placed GLB bytes |
| --- | --- | ---: | ---: | ---: |
| [Kitchen wall](../../public/assets/costa-nido-cook.stage-prefab.json) | Import structure | 34,596 | 2,423,128 | 1,816,276 |
| [Bathroom fixtures](../../public/assets/costa-nido-wash.stage-prefab.json) | Import structure | 34,300 | 1,903,481 | 1,426,528 |
| [Apartment](../../public/assets/costa-nido.stage-prefab.json) | Import structure | 182,457 | 10,187,942 | 8,940,024 |
| [Static apartment](../../public/assets/costa-nido-flat.glb) | Import GLB | 59,785 | 3,122,396 | 3,122,396 |
| [Apartment with light and sea](../../public/assets/costa-nido.stage.json) | Open document | 187,699 | 12,696,437 | 9,498,876 |

The apartment structure has 33 placements. It includes the Mirador dining set. The document adds Bahía 4.12 m below the floor, six warm lights and a camera path. To work with a lighter scene, place the compact GLB at the group origin plus [0.00775, −0.293, 1.030098] metres. Hide it before switching to the editable parts in the same space.

| Floor plan at 1.5 m | Roof removed |
| --- | --- |
| ![Room connections](plan.png) | ![High cutaway](cutaway.png) |

### Reuse individual modules

- The [placement list](../../scripts/costa/nido-plan.mjs) uses Y up, metres and degrees of yaw. Each standalone model is centred in X and Z at its lowest point. To restore its authoring datum, rotate its catalog `placement` vector by the chosen yaw and add this offset to the nominal position.
- The four [kitchen pieces](../../scripts/costa/nido-kitchen.mjs) have widths of 0.90, 1.80, 1.20 and 0.75 m from left to right. The working surface is at 0.91 m. The tall units and upper cabinets end at 2.52 m. In the catalog use **Open** on the refrigerator, sink unit and oven tower to inspect the doors, dishwasher rack and oven cavity.
- The [bathroom set](../../scripts/costa/nido-bath.mjs) includes an arched medicine cabinet, pedestal basin, dual-flush wall-hung toilet, 1.40 × 1.15 m shower and heated towel rail. Set the lowest points of the toilet and towel rail 113 and 132.5 mm above the tile. The bathroom finish is 6 mm above the oak floor. The mirror uses a silvered material. Reflections depend on the viewer.
- The [soft furnishings](../../scripts/costa/nido-soft.mjs) include a 2.60 m wraparound sofa, pleated floor lamp, double-track curtains, 1.90 m wide bed and 2.10 m open wardrobe. The [sideboard](../../scripts/costa/nido-display.mjs), pair of tables and nightstand are separate pieces.
- The [envelope](../../scripts/costa/nido-envelope.mjs) uses two 1.14 m sliding-door openings, a 1.80 m clerestory, two 3.60 m glazed bays, bronze rail modules on 1.90 m centres and terracotta screens with open circular cores. **Close** moves the sliding leaf in its own asset preview. The doors stay open throughout the project. Standalone GLBs preserve named pivots. The compact version flattens the joins by material and room.
- The fired ceramic and veined onyx finishes use new periodic colour and roughness maps. All surfaces are generated in [JavaScript](../../scripts/costa/surfaces.mjs). Every GLB embeds its textures.

### Gallery hardware

The following images come from the gallery after moving the local pivots. Use **Overview** to return each piece to its authored pose. These controls apply to standalone assets.

| Refrigerator | Dishwasher | Oven |
| --- | --- | --- |
| ![Refrigerator shelves](fridge-open.png) | ![Dishwasher racks](sink-open.png) | ![Oven cavity](oven-open.png) |
| **Medicine cabinet** | **Awning window** | **Toilet** |
| ![Mirrored cabinet](basin-open.png) | ![Outward rotation](sash-open.png) | ![Raised lid](toilet-open.png) |

## Reproduce

Follow the [catalog setup](../../scripts/costa/README.md). Serve the built gallery on 4191, the preview tool on 4190 and the isolated Stage Characters editor from c34c5c13 on 4187. Set `CHROMIUM` to a local WebGL-capable build. The film step uses the [optional JavaScript muxer](../lumbre/README.md#replay-the-checks) and the [Khronos check](../sol/README.md#reproduce) uses a separate optional package.

```sh
bun run generate
node scripts/previews.mjs costa-nido
node scripts/costa/nido-stills.mjs
bun run test
bun run build
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
node scripts/costa/browser-test.mjs
node scripts/costa/validate-glb.mjs
node scripts/costa/stage-test.mjs
node scripts/costa/lumbre-sheet.mjs --nido
node scripts/costa/pack.mjs --nido
node scripts/costa/nido-pack-test.mjs
node scripts/costa/lumbre-film.mjs --nido
node scripts/costa/lumbre-film-check.mjs --nido
node scripts/costa/benchmark.mjs --nido
```

For just the Nido editor check use `node scripts/costa/stage-test.mjs --tour --nido`. The film tools are shared with Casa Lumbre and Cruce del Sol. The original footage comes from the Stage timeline. The movie and ZIP stay in `dist-pack` outside the repository.

### Local kit

Extract `Nido.zip` and open `Indice.html`. Its 25 models consist of the 22 new parts, compact GLB, dining set and seascape. Each thumbnail links directly to the corresponding GLB. The [assembly guide](../../scripts/costa/nido-guide.md) is in Spanish.

[![Nido image index](kit.png)](kit.png)

The managed Chromium environment blocked direct file URLs. The test served the in-memory ZIP on loopback and checked all images, layout and links offline. It then checked two downloads against the catalog hashes on loopback. The test failed if it saw a request to another origin. The full web catalog also has a [mobile preview](mobile.png).

## Verification

The production build and all 18 automated checks passed. Regeneration preserved 125 original models, seven Costa structures and the previous three Stage documents. Khronos glTF Validator 2.0.0-dev.3.10 reported zero errors or warnings across 154 distinct GLBs, including 148 catalog entries and six embedded vehicle parts from Cruce del Sol.

The built gallery was tested in Chromium at 1440 × 1000 and 390 × 844. The isolated Stage editor imported and re-exported 17 GLBs, ten structures and four projects with the network disabled after boot. The Nido re-export measured 12,696,459 bytes. Model bytes, transforms, lighting, atmosphere and camera shots matched. The geometry checks cover the kitchen aisle, both sliding doorways, both thresholds to the loggia, floor levels and camera clearances.

The silent movie uses one 1280 × 720 AVC track with 528 samples at 24 fps. The maximum difference between the 16 decoded cut endpoints and the offline Stage screenshots was 4.221 mean RGB levels after resizing to 320 × 180. The reference movie contains 13,121,184 bytes with SHA-256 `c1a0064ad45bb87e0f5b284bb81c116fb804608ebeabeb6572cc4bdc4c6bae0d`. Encoded output varies with browser and codec.

## Matched camera measurements

[Full track and measurements](comparison/measurements.json) from Chromium 156.0.8078.79 on the cloud CPU using ANGLE SwiftShader. The test used 60 matching frames per level at 640 × 360, ten on each camera move. Each render waited for a one-pixel readback. Frame timings exclude initial loading and shader compilation. AMD hardware performance remains unmeasured.

| Apartment | Mean submitted triangles | Mean draws | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Editable | 59,780 | 155 | 355.3 | 552.6 |
| Compact | 30,443 | 36 | 250.1 | 396.0 |

Mean draws were 77% lower in the compact version. Median frame time was 30% lower. The independent catalog viewer supplies lighting for this comparison. The Stage movie uses the high-detail objects and six authored lights. The numbers beside the compact views are mean absolute RGB differences on the 0–255 scale.

| Editable | Compact |
| --- | --- |
| ![Editable Salon](comparison/high-5.png) Salon | ![Compact Salon](comparison/medium-5.png) 2.475 |
| ![Editable Kitchen](comparison/high-15.png) Kitchen | ![Compact Kitchen](comparison/medium-15.png) 2.986 |
| ![Editable Counter](comparison/high-25.png) Counter | ![Compact Counter](comparison/medium-25.png) 7.270 |
| ![Editable Suite](comparison/high-35.png) Suite | ![Compact Suite](comparison/medium-35.png) 6.489 |
| ![Editable Bath](comparison/high-45.png) Bath | ![Compact Bath](comparison/medium-45.png) 5.897 |
| ![Editable Basin](comparison/high-55.png) Basin | ![Compact Basin](comparison/medium-55.png) 8.703 |

For close-ups, use the editable set to retain the individual tiles and grout lines, ribbed drainboard and small hardware. The largest difference among the six samples is at the washbasin (8.703).
