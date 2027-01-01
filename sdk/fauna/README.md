# Fauna variants

[Pet Studio](../pets/README.md) and the Node SDK use the same registry. A profile supplies a named anatomy, regions, pattern functions, palettes and optional shape controls. The registry validates a recipe, builds a single static model and bakes its selected appearance. It generates variants on demand. The 72 original catalog GLBs are independent downloads.

| Surface | Species | Patterns | Material ID |
| --- | --- | --- | --- |
| Fur | Cat | tabby, siamese, calico, tortoiseshell, tuxedo, white, black, grey | Coat |
| Fur | Dog | spots, merle, saddle, tricolor, bicolor, solid | Coat |
| Fur | Horse | pinto, appaloosa, bay, chestnut | Fur |
| Fur | Cow | holstein, belted, red-pied | Fur |
| Fur | Deer | fallow, winter, summer | Fur |
| Feathers | Duck | mallard, harlequin | Feathers |
| Feathers | Pigeon | barred, checker | Feathers |
| Scales | Koi | showa, yamabuki | Scales |
| Scales | Carp | bronze, mirror | Scales |
| Scales | Goldfish | tangerine, sarasa | Scales |
| Scales | Turtle | slider, star | Scales |
| Skin | Frog | treefrog, dart | Skin |

## Export or repaint

Run from the repository root after `bun install --frozen-lockfile` and `bun run compile`. The `.mts` sources compile to the same `.mjs` import paths and include type declarations. Node 22+ and modern browsers are supported.

```js
import {writeFile} from 'node:fs/promises'
import {createVariant, generateVariant, getProfile, sha256} from './sdk/fauna/index.mjs'

const bird = createVariant({species:'duck', style:'voxel', resolution:256})
const first = bird.render({pattern:'mallard', seed:62})
const second = bird.render({pattern:'harlequin', seed:40})
await writeFile(first.entry.model, first.glb)
await writeFile('harlequin.png', second.texture)
await writeFile('regions.png', bird.regionMap())
console.log(first.entry, getProfile('duck').masks, await sha256(first.glb))
const replay = generateVariant(first.recipe)
```

- `normalize(input)` resolves the first registered species, first shape and first pattern when omitted. The built-in default remains the classic tabby cat. The default style is `lowpoly`. Both `lowpoly` and `voxel` use metres, +Y up, +Z forward and a ground-centred origin.
- A recipe accepts `size` from 0.5 to 1.6 (default 1), an unsigned 32-bit `seed` (default 37), four `#RRGGBB` colors in the profile's channel order, and texture `resolution` of 256 (Light), 512 (Standard, default) or 1024 (Hero). Hero increases atlas density only. Use `profile.options` to discover extra shape controls. Unknown controls are rejected.
- `createVariant` caches anatomy and the UV layout. Its `render` accepts only `pattern`, `seed` and `palette`. Each call starts from the original recipe. Passing a pattern selects its default colors unless a palette is supplied. Use a new instance when changing size, style, resolution or silhouette. Each export contains one embedded RGB PNG and a resolved recipe at `extras.recipe`. Store the SHA-256 digest for unique filenames when saving palette edits.
- `entry.materialId` is the exact glTF material name, scoped to a species. The separate mask PNG shares the corresponding color texture's layout and uses the integer RGB values in `getProfile(species).masks`. Treat them as labels. Read bytes with nearest sampling and no color conversion. Unused space is `#010101`. Some regions such as tiny eye glints occur only in one style. A mask represents an authored region, which can contain several colors.
- The previous [pet entry point](../pets/index.mts) exports the same functions under their original names and keeps its original pet-only presets. Existing valid recipes, including custom shapes and palettes, replay through the common registry. A regression test verifies 34 GLBs against hashes captured before migration.

## Add a profile

A registry takes a read-only snapshot of each profile's metadata. Use trusted modules for definitions and pass only data in a recipe. Edit the palette on a normalized recipe or supply a new profile definition. This minimal extension reuses an anatomy and one of its pattern functions with a different starting palette.

```js
import {createRegistry, getProfile, profiles} from './sdk/fauna/index.mjs'

const local = createRegistry([...profiles, {
  ...getProfile('duck'),
  species:'drake',
  patterns:{mallard:['#a5a59a','#0d5964','#743c3b','#5520ae']},
  presets:undefined
}])
const drake = local.generateVariant({species:'drake'})
```

For a new anatomy, supply the following fields in a profile like [aquatic.mts](aquatic.mts) or [mammals.mts](mammals.mts).

1. Give the species a unique lower-case ID. Set `category`, `surface`, stable `material`, four `channels`, and a `patterns` map from IDs to palettes. Optionally provide `presets`, `patternLabels`, `fixedSeed` and unused channel indices in `inactive`. Each shape lists defaults in `options` key order. Without options the shape is `standard`.
2. Provide `meters(shape)` per design cell and `build(shape)` for the named, translated parts. Use the [rigid adapter](rigid.mts) for fixed proportions. Assign a distinct integer RGB ID from `masks` to each patch **before** voxel merging. Distinct labels must remain distinct after sRGB to linear RGB8 conversion. Touching voxel joints can inherit a neighboring face's tag. Resolve by face label even when the joint name differs.
3. The atlas expects a Body pivot, indexed triangles (Uint16), Float32 positions and flat normals, plus normalized RGB8 labels. Each connected island has one normal and one mask. Cut at bends or label changes. Bake transforms into the vertices except for part translations. Voxel surfaces must sit on integer design planes. The writer rejects skinned, instanced and morph-target geometry.
4. Supply `paint(recipe)` returning a function `(region,x,y,z) => rgb` that returns a packed sRGB integer. Coordinates are in the rest frame, relative to Body in X/Z and ground in Y. Use a continuous spatial field for patterns crossing charts. `arcSampler([[x,y,z],...])` gives a normalized distance function along an authored polyline. For example, a horse's sock follows the bend in the hind leg. Keep eye, bill, hoof and other protected regions independent of the coat palette.
5. To ship a built-in, add the definition to [index.mts](index.mts) and regenerate the one contact sprite with [sheet.mts](../pets/sheet.mts). The gallery derives eligible catalog species from the registry. The editor derives controls and swatches from the profile. Run the [editor checks](../pets/README.md#checks).

Only registered anatomies can be repainted. Arbitrary imported GLBs lack these labels. Smooth surfaces would need authored UVs and per-texel interpolation of rest coordinates across each triangle. Detailed PBR models and animation tracks require their own geometry and material handling before they can participate. In particular, the editable fish are static studies. Download the original fish from the catalog for the Swim clips.

All original models, palettes, textures and rendered previews are CC0 1.0. Code is MIT. No external model or texture service is required.
