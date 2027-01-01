# Fauna motion

Open an animal in the gallery and choose **Animate in Motion Studio**. Pick a model, motion and playback speed. Drag the timeline to pause and seek, toggle reverse or repeat, and orbit with the mouse or touch. The page uses the actual downloadable GLB in a Three.js player. With reduced motion enabled it starts paused.

- `recipes/motion.html?asset=animal-fox&clip=walk&time=0.25` starts on a particular frame in seconds.
- `recipes/motion.html?asset=animal-detail-tabby-compact` selects a compact study.
- **Download GLB** includes the available glTF animations. The original fish retain their native `Swim` clip. **Download motion JSON** saves the new motion tracks and their bind pose. Preview controls leave both files unchanged.

The 72 low-poly and voxel assets and five detailed studies in two tiers give 82 inputs across 36 species. The downloadable files are generated on demand. The gallery's source models, materials, textures, indices, checksums and rest pose are preserved. Use an original model as the input each time. An existing clip with the same case-sensitive name prevents a second bake.

## Available clips

| Models | Motion IDs |
| --- | --- |
| 20 mammal species | walk, trot, run, turn, idle, rest |
| Chicken | walk, idle, rest |
| Duck, goose, swan, seagull | walk, glide, fly, land, swim, idle, rest |
| Pigeon, sparrow, crow, owl | walk, glide, fly, land, idle, rest |
| Koi, carp, goldfish | swim, idle, rest |
| Turtle and frog | walk, swim, idle, rest. The frog also has hop. |
| Butterfly and dragonfly | fly, idle, rest |

The pack contains 454 generated clips across the 82 models, plus six original fish animations. Choose by ID. Flight uses rigid folded-wing geometry, with spread and pitch driven by the shoulders. Land descends 0.72 model lengths and advances 1.38 lengths along +Z. Swim assumes water at Y=0. Host scenes supply water geometry and horizontal travel.

Rest means relaxed standing for mammals and loops like idle. For the other profiles it settles to a held pose. Land and hop also hold their last keys. Detailed fish use their fin bases in place of the original swim morphs. The detailed drake's feet follow their sibling shins. Its head and neck share the torso mesh. The detailed horse can only flex the lower limbs because the upper limbs share the torso. The seated squirrel carries its forepaws above the floor.

## Use the SDK

Run with Node 22+ from the repository root after `bun install --frozen-lockfile` and `bun run compile`. Edit the `.mts` sources and keep `.mjs` in import paths. The compiler emits the corresponding JavaScript and `.d.mts` declarations. Run `bunx tsc -p sdk/motion/tsconfig.motion.json --noEmit` to check the SDK and its tests. The SDK also runs in a bundled browser app. Pass a Uint8Array, including a Node Buffer, containing a self-contained GLB 2 with a single scene root.

```js
import {readFile, writeFile} from 'node:fs/promises'
import {createMotion, createSampler, listMotions} from './sdk/motion/index.mjs'

const bytes = await readFile('public/assets/animal-fox.glb')
const fox = createMotion(bytes, 'fox')
if (!fox.rig.ready) throw Error(fox.rig.missing.join(', '))
console.log(listMotions(), fox.clips.map(({id,duration,loop})=>({id,duration,loop})))
await writeFile('fox.motion.glb', fox.exportGLB())
await writeFile('fox.motion.json', JSON.stringify(fox.data))

const frame = fox.sample('walk', 2.75, {speed:-1, offset:.25})
const sample = createSampler(JSON.parse(await readFile('fox.motion.json','utf8')))
console.log(frame, sample('rest', 2.75, {loop:false}))
```

For a painted animal pass `createMotion(variant.glb, variant.recipe.species)` after `generateVariant(recipe)` from the [fauna SDK](../fauna/README.md). This works with all 38 patterns in both styles, including the original [Pet Studio](../pets/README.md) cat and dog recipes. Motion Studio offers the catalog models. Use the SDK for custom variants. The SDK reads each model's rest transforms, including nonidentity scales. Painted fish animate through their tail and fins.

### Quadruped options

The default uses the original leg pivots, with rotation and axial scaling to account for support and lift. Feet can roll or slide because they share the lower leg. Mammal clips store per-cycle `distance` in metres and `angle` in radians alongside duration and loop policy. For travel apply `distance * seconds / duration` to a parent along +Z and `angle * seconds / duration` to its Y rotation. The default turn advances 45° in a cycle. For other animals query the actual clips on the chosen model.

For the supported static quadrupeds, use `createMotion(bytes, species, {articulate:true})` to prepare a separate two-link rig before baking. Only this opt-in mode segments the leg meshes. It adds shin and foot nodes and can cut and cap a continuous shaft. Its JSON must be paired with its exported GLB. The default motion pack always uses original geometry. See [quadruped rigging and editable Stage tracks](quadrupeds/README.md) for tested inputs.

### Absolute time and data format

A v1 document stores `version`, `species`, `rig` and `clips`. A rig has a readiness flag, missing or ambiguous joint names and a list of pivots with glTF node index, original name and local rest transforms. Each clip has a unique ID, duration in seconds, default loop flag and tracks. Each track specifies a node index, path, increasing key times from zero through duration and flat values. The local translation and scale vectors, XYZW unit quaternions and morph weights are absolute. Number arrays, names and flags are the complete payload. Use the JSON with the exact model it came from, since another GLB may order its nodes differently.

`createSampler(data)` validates and indexes a snapshot. Each call returns fresh `{node,name,path,value}` records for the full set of channels. Copy values onto their local objects, including rest values for channels inactive in this clip. Use the GLB node index when a loader escapes or renames a joint. Sampling never integrates a previous frame.

| Control | Behavior |
| --- | --- |
| `speed` | Signed rate from −8 to 8, default 1. Zero holds the offset. |
| `offset` | Add −86,400 to 86,400 seconds after scaling time. |
| `loop` | Omit for the clip default. True wraps signed time into [0, duration). False clamps to both endpoints. Start reverse nonlooping playback with `offset:duration`. |
| `strength` | 0 returns bind pose, 1 gives full motion. Defaults to 1. |

The SDK exports these limits as `controls`. Time must be finite and within ±1 billion seconds. Rotations use shortest-arc spherical interpolation. Other channels interpolate linearly. Native GLB keys are float32. A loop repeats its first value at the final key. glTF has no standard repeat switch, so a player should read `animation.extras.loop` or use the JSON flag. Players can override it.

### Bind another profile

Use `resolveRig(bytes, profile)` to check required names, or `bindMotion(bytes, profile)` to check and compile. A missing, detached or ambiguous pivot disables the binding. Match names exactly or use `$root` for the scene root. Each profile track supplies **relative** XYZ Euler rotations in radians, translation offsets in the parent coordinate system, multiplicative scale factors or absolute morph weights. Set a rotation track’s `format` to `xyzw` to use relative unit quaternions instead of Euler triples. For example, the following one-shot turns an existing Head group through a small angle.

```js
import {bindMotion} from './sdk/motion/index.mjs'
const turn = bindMotion(bytes, {
  version:1, species:'fox', clips:[{
    id:'look', duration:.8, loop:false, tracks:[{
      pivot:'Head', path:'rotation', times:[0,.4,.8],
      values:[0,0,0, -.06,.16,0, -.02,.22,0]
    }]
  }]
})
```

The writer appends standard glTF LINEAR channels and aligned buffer views. It converts animated matrix nodes to equivalent TRS and rejects shear. Keep input and output within 64 MiB. A document supports up to 32 clips, 256 pivots, 256 tracks per clip, 2–4,096 keys per track, 0.001–120 seconds per clip and four million combined scalar keys and values. Oversized or non-finite inputs fail. Stick to the catalog's +Y up, +Z forward convention and unique joint names.

## Stage 3D integration

The Stage compositor currently displays a GLB at rest. Motion Studio and compatible glTF players can play the downloaded animations today. Looping clips move in place. Position the whole animal along a path separately. A static Stage import does not provide joint playback.

A separate Stage Engine change could retain the loader's animation array per imported model, instantiate actions independently per object, and store a clip ID plus playback controls as plain project data. Seek each instance from the composition's absolute time for edit, export and offline replay. A renderer with direct node access can instead apply the sampled channels above before updating world matrices. Preserve the bind pose for an absent or unknown clip. Keep project discovery and dynamic project loading independent of this player.

## Verify and package

```sh
bun run test
bun run build
bun run build:api
bun run pack:motion
export CHROMIUM=/usr/bin/chromium
node scripts/animals/motion-reel.mjs
# With bun run dev --host 127.0.0.1 --port 4191 in another terminal
MOTION_ALL=1 CATALOG_URL=http://127.0.0.1:4191/ node scripts/animals/motion-browser-test.mjs
```

The pack command writes `dist-pack/Fauna-Motion.zip` with a versioned index, SHA-256 checksums and paired GLBs and motion documents. The reel command renders silent H.264 video to `test-results/motion/Fauna-Motion.mp4` using Chromium and FFmpeg. It reopens the generated files, fixes the cameras and samples the glTF tracks. Node tests also reopen the exported files, check local joint transforms and moving vertices, validate with Khronos glTF Validator and compare source binary payloads. Browser checks cover rendered pixels, textures, controls and downloads on desktop and mobile viewports.

Code is MIT. Original models, textures, motion and rendered previews are CC0 1.0.
