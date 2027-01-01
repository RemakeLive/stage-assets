# Pet Studio

Use **Open Pet Studio** in the Stage Assets gallery, or select a supported low-poly or voxel animal and choose **Customize in Pet Studio**. The animal preview also offers the standalone HTML download. The editor accepts `?species=dog&style=voxel`. The gallery and the 72 original animal GLBs remain usable independently. The editor needs a modern WebGL 2 browser.

The [fauna registry](../fauna/README.md) covers 12 species and 38 patterns, including fur, feathers, scales and skin. All editable outputs are static. The catalog retains the animated fish.

Pick a thumbnail to start from a complete preset, or use **Pattern** to keep the current silhouette. Drag the model to turn it. Cats and dogs offer additional shape and part controls. Pick colors and change the seed for procedural markings. **Download GLB** saves the previewed bytes. **PNG** saves the color atlas. **Mask PNG** exports the matching region labels. **Recipe** saves settings that **Open a saved recipe** can restore. The editor generates everything locally. No Web service or model download is needed after loading it.

![Fauna presets in low poly and voxel](presets.webp)

| Species | Coats | Starting silhouettes |
| --- | --- | --- |
| Cat | tabby, siamese, calico, tortoiseshell, tuxedo, white, black, grey | classic, plush, oriental, bobtail |
| Dog | spots (Dalmatian), merle, saddle, tricolor, bicolor, solid | hound, spitz, shepherd, terrier, runner |

## Cat and dog compatibility

The original public names are aliases for the common fauna SDK. These examples and controls apply to cats and dogs.

From the repository root after `bun install --frozen-lockfile` and `bun run compile`, run the example as an ES module with Node 22 or later. The SDK itself imports only Three.js and the existing domestic shape builder.

```js
import {writeFile} from 'node:fs/promises'
import {createPet, generatePet, sha256} from './sdk/pets/index.mjs'

const shape = createPet({species:'cat',shape:'plush',style:'lowpoly',resolution:512})
const cat = shape.render({pattern:'calico',seed:47})
await writeFile(cat.entry.model,cat.glb)
console.log(cat.entry,await sha256(cat.glb))

// Reuse the exact geometry, indices, UV layout and pivots.
const second = shape.render({pattern:'tuxedo',seed:17})
const dog = generatePet({species:'dog',shape:'runner',pattern:'merle',style:'voxel',
  ears:'pointed',tail:'swept',size:1.2,seed:91,resolution:256})
await writeFile(dog.entry.model,dog.glb)
await writeFile('coat.png',dog.texture)
```

The return value includes GLB and PNG Uint8Arrays, the fully resolved recipe and measured metadata. Pass the resolved recipe back to `generatePet` to reproduce it. When changing a shape preset in a saved recipe, remove the overrides listed below to use the new defaults. When changing a pattern, remove the palette to apply the new default colors. Rendered filenames include species, style, starting shape, coat and seed. Append the GLB digest if storing several custom variations under one preset name.

| Setting | Allowed values |
| --- | --- |
| style | lowpoly or voxel |
| size | 0.5 through 1.6 times the design scale |
| ears | pointed, large, round, folded, floppy |
| muzzle | short, regular, long |
| tail | raised, bob, plume, curl, swept |
| fur | short, long |
| build | standard, slender, stocky |
| seed | integer from 0 through 4294967295 |
| palette | four #RRGGBB values in base, marking, accent and bib order |
| resolution | 256, 512 or 1024 pixels per side |

Size scales the exported meter dimensions. The viewer refits the camera for each model. Uniform colors, Siamese points and the tuxedo bib use fixed regions so their appearance is independent of seed. Some palettes use only a subset of the four colors. The editor disables unused controls.

## Geometry and texture contract

- The model faces +Z, is Y up and has a centered ground origin. The rigid Body, Head, ForeL, ForeR, HindL, HindR and Tail retain local pivots. EarL and EarR follow Head. Modest joint rotations are intended. The model does not include a skeleton or animation clips.
- Semantic labels for coat, bib, face, muzzle, feet, legs, ears and tail are independent of paint. Eyes, irises, glints, nose, inner ears and tongue keep dedicated colors. The atlas is baked onto the shared Coat material. No external textures, data URLs or decoder extensions are needed by the GLB.
- The same continuous 3D field is evaluated in design coordinates across charts. Each flat island gets a dominant-axis projection and two texels of padding. Low-poly sampling continues the field into the padding and uses bilinear filtering. Small edge differences can occur where sharp markings cross charts at finite texture resolution. The voxel path uses integer texel density, samples inside the occupied cell and uses nearest filtering. Moving parts keep their baked markings as they turn.
- The gallery ships a single small contact sprite. It builds the selected GLB on demand. Regenerate the sprite only when a preset changes. Source is MIT. Original meshes, generated textures, rendered pet previews and recipe data are CC0 1.0. The portable HTML includes the Three.js and fflate license notices.

## Checks

```sh
bun run test
bun run build
node --test sdk/pets/pets.test.mjs sdk/fauna/fauna.test.mjs
CHROMIUM=/usr/bin/chromium node sdk/pets/browser-test.mjs
# Optional preview regeneration writes sdk/pets/presets.webp and test-results/pets/
CHROMIUM=/usr/bin/chromium node sdk/pets/sheet.mjs
node sdk/pets/portable.mjs
# Optional independent checks need gltf-validator@2.0.0-dev.3.10 and @gltf-transform/core@4.2.1
node sdk/pets/validate.mjs
```

The build writes `dist/recipes/pet-studio.html`. For another Chromium path set CHROMIUM accordingly. The browser test starts and closes a local Vite preview of the build. The SDK test checks all nine starting silhouettes, every override, repeat generation, coat invariance, joint names, semantic labels and UV islands. The validator checks all 228 combinations of 38 presets, two styles and three texture sizes. A second importer verifies the material, UV coordinates, texture bytes, bounds and recipe metadata. PNG compression is deterministic for the pinned dependencies. WebP previews may vary across rendering environments.
