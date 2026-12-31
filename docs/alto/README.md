# Alto · tropical hillside villa

[![Looking across the valley terrace](view-villa.webp)](../../public/assets/costa-alto.stage.json)

Open the [24-second Stage project](../../public/assets/costa-alto.stage.json) to play the assembly and tour. In the gallery, **Explore assembly** opens a slider with the same group timings. Select a layer to restore the exploded layout. **Tour the villa** starts with the furnished medium model. Use high detail for individual finishes or distant for exterior shots. The [Spanish guide](../../scripts/costa/alto-guide.md) gives the exact heights and key times.

## Assembly

[![Orthographic assembly key in Spanish](assembly.png)](assembly.png)

The floor datum is Y = 0 m. The rear approach reaches the pivot entrance at X = −3 m, Z = −4 m. A common 14 × 8 m slab supports the living and dining room, kitchen, bedroom and bathroom. Three 3.60 m openings lead to the 18 × 6 m terrace. The 7 × 3 m pool drops 1.56 m over eight equal risers. Its own frame takes the deeper pool shell below the deck.

The gable uses two pitches with a shared 5.50 m underside at X = 1.5 m. The exposed ring beams meet the screened clerestories at 3.24 m. Timber columns, cleats, zinc seams, roof lining, gutter falls and downpipes have independent geometry. The assembly is a visual explanation. The foundations and drainage have no structural or hydraulic calculations.

| Group in Stage | Placements | Initial lift | Motion |
| --- | ---: | ---: | --- |
| Ladera | 2 | 0 m | Fixed |
| Cimientos | 2 | 1.35 m | 0.70–1.90 s |
| Forjado | 3 | 3.85 m | 1.85–3.17 s |
| Pórticos | 1 | 5.82 m | 2.79–4.62 s |
| Equipamiento | 19 | 12.37 m | 3.94–6.08 s |
| Cerramientos | 10 | 16.13 m | 5.04–7.52 s |
| Cubierta | 2 | 22.48 m | 6.01–9.42 s |

The valley backdrop shares the site boundary vertices. Only the project adds that backdrop to the fixed group. Each moving group has hold, smooth and hold keys. Move the parent to change a lift, or edit its children to move individual parts. Furnishings descend before the enclosure so the layout stays visible. Overlapping movements are illustrative. These are presentation timings, independent of site construction practice.

## Choose an asset

| Download | Placements | Triangles | File bytes | Decoded placed bytes |
| --- | ---: | ---: | ---: | ---: |
| [Stage document](../../public/assets/costa-alto.stage.json) | 40 models | 314,389 | 21,169,811 | 15,841,704 |
| [Furnished villa](../../public/assets/costa-alto.stage-prefab.json) | 39 | 277,833 | 19,021,740 | 14,650,548 |
| [Exploded layers](../../public/assets/costa-alto-stack.stage-prefab.json) | 39 | 277,833 | 19,021,839 | 14,650,548 |
| [Medium GLB](../../public/assets/costa-alto-medium.glb) | 1 | 69,431 | 3,876,940 | 3,876,940 |
| [Distant GLB](../../public/assets/costa-alto-distant.glb) | 1 | 42,590 | 2,523,972 | 2,523,972 |

The 20 additions comprise 18 new model recipes and two static levels. They reuse 17 Nido models and the Mirador dining set. The full project also has seven groups, six lights and 18 camera keys. Use **Import structure** for the two stationary layouts. Switch between versions at the same world coordinates by placing either static GLB at [0, −6.45, 0] m. The distant model omits most indoor furniture. The fireplace represents an electric insert, the water uses fixed surface relief, and the glass uses portable PBR approximation.

## Stage shots

[![Assembly and tour captured inside Stage](contact.png)](contact.png)

## Finish studies

The following 1920 × 1080 stills use the editable layout and mountain horizon in the gallery renderer with a sky environment, contact occlusion and a directional light. The Stage footage above uses the lighting stored in the project.

| Terrace and valley | Outdoor kitchen |
| --- | --- |
| [![Plunge pool](view-deck.webp)](view-deck.webp) | [![Outdoor grill](view-grill.webp)](view-grill.webp) |
| **Eave and drainage** | **Kitchen and dining** |
| [![Rain system](view-gutter.webp)](view-gutter.webp) | [![Kitchen](view-kitchen.webp)](view-kitchen.webp) |
| **Electric hearth** | **Bedroom** |
| [![Hearth](view-hearth.webp)](view-hearth.webp) | [![Suite](view-bed.webp)](view-bed.webp) |

[![Serpentine wall and shower](view-spa.webp)](view-spa.webp)

## Reproduce

Use the [Costa setup](../../scripts/costa/README.md) for the toolchain and local gallery servers. Both static versions reuse the coordinates of the editable structure. The distant recipe filters interior placements before batching. Run the offline Stage test before the contact sheet and movie checks. The Stage test depends on the local Stage editor built from [c34c5c13](https://github.com/RemakeLive/stage-engine/tree/c34c5c13c9d557a99dd20e88524ee84c2b099c23). For the optional local WebCodecs muxer and validator installation see [Lumbre](../lumbre/README.md) and [Cruce](../sol/README.md).

```sh
bun run generate
node scripts/previews.mjs costa-alto
bun run build
bun run test
node scripts/costa/validate-glb.mjs
node scripts/costa/browser-test.mjs --alto
node scripts/costa/alto-plate.mjs
node scripts/costa/alto-stills.mjs
node scripts/costa/benchmark.mjs --alto
node scripts/costa/stage-test.mjs --tour --alto
node scripts/costa/lumbre-sheet.mjs --alto
node scripts/costa/lumbre-film.mjs --alto
node scripts/costa/lumbre-film-check.mjs --alto
node scripts/costa/pack.mjs --alto
node scripts/costa/nido-pack-test.mjs --alto
```
