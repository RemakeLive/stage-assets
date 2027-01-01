# Detailed fauna

Choose **Detailed fauna** on the Stage Assets home page, or open `?collection=detail#browse`. Select a model to compare **High detail** with **Compact**. The preview's download button follows your selection. The arrow on the gallery card downloads the high tier. Try **Front**, **Profile**, **Close-up** and **Turntable**. Drag to orbit or scroll to zoom.

In Stage 3D choose **Add object → Import GLB** in an empty scene. The models use metres, +Y up, +Z forward and a ground-centred pivot. For the tested editor, imports arrive at (0, 0, 4). To frame the cat, place a 42° camera at (0.763, 0.376, 4.53) and aim it at (0, 0.218, 4). Export the Stage document to keep an offline copy with the GLB embedded.

## What's inside

| Study | High triangles | Compact triangles | High / compact MiB | Primitives per tier |
| --- | ---: | ---: | ---: | ---: |
| Mackerel tabby | 82,272 | 27,600 | 5.63 / 1.73 | 28 |
| Tuxedo cat | 82,272 | 27,600 | 5.24 / 1.62 | 28 |
| Bay horse | 82,768 | 27,370 | 4.22 / 0.95 | 27 |
| Mallard drake | 54,776 | 17,584 | 5.22 / 1.68 | 31 |
| Kohaku koi | 64,614 | 13,990 | 3.64 / 0.91 | 30 |

These four species have original detailed sculptures. The other 32 species remain available in the existing low-poly and voxel sets. All ten detailed files are **static**. The turntable moves the camera. Named parts and local pivots can be edited in a glTF editor. A gait or swimming deformation would require additional rigging. For a looping swim clip, choose the low-poly or voxel koi instead. The detailed cat uses independent coat masks. Pet Studio still edits the original low-poly and voxel pets.

- The shorthair uses the same geometry for both coats at a given tier. Its painted UV charts include guard hairs, a directional normal map and a roughness field. The ear fringe, vibrissae and outer tufts use geometry. The paws have separate toes and pads with no protruding claws.
- The horse has a continuous torso and upper legs, articulated lower limb groups, hooves, painted coat grain, mane and forelock. The drake has overlapping flight feathers, curled coverts, webbed feet, claw tips and a patterned head. The green sheen is a baked approximation.
- The koi has a tapered trunk, two pairs of barbels, fin rays and staggered rows of scales in the colour, normal and roughness maps. Place its belly pivot below the water to immerse it.

These are stylized anatomical studies. Fine hair, feathers and scales rely partly on shading. Some parts overlap at joints. There is no fur simulation or automatic LOD switch. Choose compact for repeated placements. The compact files save about 71% of the total file bytes and 69% of the triangles, with the same primitive counts. Actual draws depend on culling, shadows and the renderer. A capacity estimate from vertex/index buffers and RGBA8 textures with mipmaps is 9.8–14.7 MiB per high model or 1.5–4.3 MiB per compact model. This excludes CPU decoding, render targets and driver overhead. Chromium tests use software WebGL in the cloud. They do not predict hardware performance.

## Reproduce or customize

Use Node 24 and Bun 1.4.4 in the [Stage Assets repository](https://github.com/RemakeLive/stage-assets). The portable pack includes a JSON recipe next to each GLB. The source of each study lives in `scripts/fauna-detail/`.

```sh
bun install --frozen-lockfile
bun run fauna:detail
bun run pack:detail
bun run dev
```

For direct Node commands and imports, run `bun run compile` from the repository root after editing the TypeScript recipes. To customize one model, save the following as `study.json` and run `node scripts/fauna-detail/generate.mjs study.json study.glb`. The destination must be new.

```json
{"species":"cat","seed":17,"lod":"compact","coat":"tuxedo","iris":"#88bf79","build":"slender","size":1.04}
```

For JavaScript, import `generate` from `./scripts/fauna-detail/index.mjs` and await `generate(recipe)` for a GLB buffer and a metadata entry. Choose a 32-bit unsigned seed and `hero` or `compact`. Use six-digit hex colours including the # prefix.

| Species | Optional controls |
| --- | --- |
| cat | coat (tabby or tuxedo), palette (four colours), iris, build (standard, slender or stocky), size (0.5–1.6) |
| horse | coat colour, girth (0.91–1.09), blaze (boolean) |
| duck | headColor, breastColor, girth (0.91–1.09) |
| koi | vermilion, thickness (0.84–1.18) |

The 336-entry source catalog is unchanged. Vite joins it with the five reviewed entries in `manifest.json` and builds all ten GLBs under `dist/assets`. Development compiles individual GLBs on first request. Only the recipes, checksums and small rendered thumbnails are tracked. To revise presets, use `node scripts/fauna-detail/generate.mjs --refresh`, refresh the photographs, inspect the changes and restart Vite. Never refresh checksums just to clear a failed test.

## Verification and image production

Run from the repository root. Point the browser tests at a running asset gallery and a Spanish Stage editor. Use the final command for a Stage version that opens with the project gallery. Use the preceding Stage command for the older editor with a blank scene picker. The optional validator installs under a disposable directory. The turntable encoder needs FFmpeg with H.264 support.

```sh
bun run test
bun run build
bun run build:api
mkdir -p test-results/validation
bun add --cwd test-results/validation gltf-validator@2.0.0-dev.3.10
node scripts/fauna-detail/validate.mjs
export CHROMIUM=/usr/bin/chromium
node scripts/fauna-detail/photograph.mjs --review
node scripts/fauna-detail/sheets.mjs
node scripts/fauna-detail/turntable.mjs
CATALOG_URL=http://127.0.0.1:4191/ node scripts/fauna-detail/browser-test.mjs
STAGE_URL='http://127.0.0.1:4187/?view=scene' node scripts/fauna-detail/stage-test.mjs
STAGE_URL=http://127.0.0.1:4262/ node scripts/fauna-detail/stage-test.mjs --gallery
```

The review pipeline reloads the GLBs with Three.js GLTFLoader in Chromium. It writes the WebP thumbnails to `public/assets`, with full review stills and a silent 25-second orbit reel under `test-results/detail`. Browser versions may produce slightly different pixels. The binary reproducibility gate covers the GLBs. The packer verifies all files after extracting the generated ZIP.

## References and rights

The sculpture and texture code is MIT licensed. Original model geometry, materials and previews are CC0 1.0. No external photos, meshes or texture data are embedded. References include the [Smithsonian domestic cat skeleton and skull record](https://www.si.edu/object/felis-catus%3Anmnhvz_7049470), [Animal Diversity Web](https://animaldiversity.org/accounts/Felis_catus/), [University of Minnesota horse conformation](https://extension.umn.edu/agriculture/animals-and-livestock/horse/conformation-of-the-horse), [Cornell mallard identification](https://www.allaboutbirds.org/guide/Mallard/id), [FAO common carp](https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_commoncarp.htm) and [Khronos PBR](https://www.khronos.org/gltf/pbr). Individual species modules list further photographic and proportion references.
