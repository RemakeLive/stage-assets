# Nido

[![Living room and planted loggia](../../public/assets/costa-nido.webp)](../../public/assets/costa-nido.stage.json)

Open the [Stage document](../../public/assets/costa-nido.stage.json) for a 22-second tour. The apartment has a living and dining room with a fitted kitchen, a bedroom with open wardrobe and a separately accessible bathroom. Both living and sleeping areas open onto the same loggia. The six lights and the bay are independent Stage objects.

[![Eight real Stage shots](contact.png)](contact.png)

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
