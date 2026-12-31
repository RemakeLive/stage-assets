# Portable Stage downloads

Run these commands from a fresh checkout using Node 24 and Bun 1.4.4.

```sh
bun install --frozen-lockfile
bun run test
bun run build
```

Open a gallery download or take the generated file from **dist/assets/**. Each download contains its own meshes, textures and transforms. Keep the file intact when transferring it offline. Open a tour in Stage 3D with **Open document**. For a prefab, start a blank scene and choose **Add object → Import structure**.

For just the documents, run `bun run downloads`. The development server prepares them on the first document request. Restart it after changing generators. The production build always regenerates them after copying public assets and checks the filenames, catalog metadata, sizes and SHA-256 digests. Existing gallery URLs remain relative to `assets/`. A Git checkout of the source tree alone does not serve the generated files.

## Editing and verification

- Commit the standalone meshes and textures, previews, source recipes, layout and timeline code, and [catalog](../public/assets/catalog.json). The [Costa writers](../scripts/costa/downloads.mjs) define the scene order. They read canonical GLBs and generate specialized objects, such as the moving wagon, from the same geometry code.
- Use `bun run generate` for an intentional source asset and catalog refresh. Review the catalog diff before committing. Build, test and packaging commands never rewrite its expected hashes. Keep the large embedded documents out of version control. The original block plans and structure presets are unchanged.
- `bun run pack:costa --trazo` builds an editable kit. Run `node scripts/costa/trazo-verify.mjs` to extract and rebuild its sources. `node scripts/costa/recipe-browser-test.mjs` exercises the missing-recipe and recovery paths on the built gallery. Set `CATALOG_URL` or use the default `http://127.0.0.1:4191/`.
- The generated Costa documents total 416,617,505 bytes. Of that, 379,721,084 bytes repeat a tracked GLB as base64. Moving those documents to build output reduces checkout size. Publishing every tour still incurs the full site payload, and prior commits retain their original blobs.

## Costa files

| Document | Output under dist/assets |
| --- | --- |
| <a id="costa-tour-tour"></a>Costa · Del paseo al ático | `costa-tour.stage.json` |
| <a id="costa-lumbre-tour"></a>Casa Lumbre | `costa-lumbre.stage.json` |
| <a id="costa-sol-tour"></a>Cruce del Sol | `costa-sol.stage.json` |
| <a id="costa-nido-tour"></a>Nido | `costa-nido.stage.json` |
| <a id="costa-alto-tour"></a>Alto | `costa-alto.stage.json` |
| <a id="costa-patio-tour"></a>Patio Sur | `costa-patio.stage.json` |
| <a id="costa-patio-lite-tour"></a>Patio Sur · ensayo | `costa-patio-lite.stage.json` |
| <a id="costa-kiri-tour"></a>Kiri | `costa-kiri.stage.json` |
| <a id="costa-kiri-lite-tour"></a>Kiri · ensayo | `costa-kiri-lite.stage.json` |
| <a id="costa-trazo-tour"></a>Casa Senda | `costa-trazo.stage.json` |
| <a id="costa-trazo-lite-tour"></a>Casa Senda · study | `costa-trazo-lite.stage.json` |
| <a id="costa-trazo-clay-tour"></a>Casa Senda · Clay · study | `costa-trazo-clay.stage.json` |
| <a id="costa-mirador-prefab"></a>Casa Mirador · editable rooms | `costa-mirador.stage-prefab.json` |
| <a id="costa-paseo-prefab"></a>Paseo del Sol | `costa-paseo.stage-prefab.json` |
| <a id="costa-parada-prefab"></a>Parada 07 · Ola | `costa-parada.stage-prefab.json` |
| <a id="costa-lumbre-prefab"></a>Casa Lumbre · editable rooms | `costa-lumbre.stage-prefab.json` |
| <a id="costa-lumbre-lot-prefab"></a>Casa Lumbre · street to garden | `costa-lumbre-lot.stage-prefab.json` |
| <a id="costa-miga-corner-prefab"></a>MIGA · furnished café | `costa-miga-corner.stage-prefab.json` |
| <a id="costa-sol-prefab"></a>Cruce del Sol | `costa-sol.stage-prefab.json` |
| <a id="costa-nido-cook-prefab"></a>Nido · kitchen wall | `costa-nido-cook.stage-prefab.json` |
| <a id="costa-nido-wash-prefab"></a>Nido · washroom fixtures | `costa-nido-wash.stage-prefab.json` |
| <a id="costa-nido-prefab"></a>Nido · furnished rooms | `costa-nido.stage-prefab.json` |
| <a id="costa-alto-prefab"></a>Alto · mountain villa | `costa-alto.stage-prefab.json` |
| <a id="costa-alto-stack-prefab"></a>Alto · exploded assembly | `costa-alto-stack.stage-prefab.json` |
| <a id="costa-patio-prefab"></a>Patio Sur · mixed-use district | `costa-patio.stage-prefab.json` |
| <a id="costa-kiri-prefab"></a>Kiri · garden house | `costa-kiri.stage-prefab.json` |
| <a id="costa-trazo-prefab"></a>Casa Senda | `costa-trazo.stage-prefab.json` |

## Hanami files

The [park generators](../scripts/hanami/downloads.mjs) reuse the canonical meshes and camera layout for all five projects. They add 149,741,791 bytes to the built site. The Breeze and Year source kits include the meshes and code needed to reconstruct the walk independently.

| Document | Output under dist/assets |
| --- | --- |
| <a id="hanami-camera-tour"></a>Hanami · Morning light | `hanami-camera.stage.json` |
| <a id="hanami-light-tour"></a>Hanami · Study | `hanami-light.stage.json` |
| <a id="hanami-voxel-tour"></a>Hanami · Block grove | `hanami-voxel.stage.json` |
| <a id="hanami-breeze-tour"></a>Hanami · Spring breeze | `hanami-breeze.stage.json` |
| <a id="hanami-year-tour"></a>Hanami · A year in the park | `hanami-year.stage.json` |
