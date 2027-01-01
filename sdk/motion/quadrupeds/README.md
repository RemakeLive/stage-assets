# Articulated quadrupeds

The [common motion API](../README.md) preserves the original mesh by default. For a separate articulated copy, opt in to leg segmentation. This prepares a translated hierarchy with new shin and foot pivots, keeps materials and UVs, and uses two-link inverse kinematics. The input file remains unchanged.

```js
import {readFile, writeFile} from 'node:fs/promises'
import {createMotion} from './sdk/motion/index.mjs'
import {createRig} from './sdk/motion/quadrupeds/index.mjs'
import {stageScene} from './sdk/motion/quadrupeds/stage.mjs'

const source = await readFile('public/assets/animal-dog.glb')
const motion = createMotion(source, 'dog', {articulate:true})
await writeFile('dog.ik.glb', motion.exportGLB())

// Direct analytical poses, contacts and data-only keys for a trusted host.
const rig = createRig(source, {species:'dog',turnAngle:-Math.PI/4})
const {nodes,contacts} = rig.sample('walk', .4, {travel:true})
console.log(rig.clip('walk'), contacts.ForeL, nodes.length)
const props = stageScene(rig,'walk',{id:'dog',cycles:2,fps:24,travel:true})
await writeFile('dog.props.json', JSON.stringify(props))
```

The analytical sampler expects absolute seconds, including negative values. Its local translation, XYZW rotation and scale records are indexed against the prepared `rig.source`. Its contact points describe world-space sole markers when travel is enabled. Gaits use a quintic transition between successive contact points and an arc for foot lift. The common GLB exporter adds contact times to the regular sample grid.

| Action | Behavior |
| --- | --- |
| walk | Four beats with at least two supporting feet |
| trot | Alternating diagonal pairs with suspension |
| run | Staggered hind and fore contacts with suspension |
| turn | Stepping through a signed angle up to ±π/2 per cycle |
| idle | Standing with breathing and head movements |
| rest | Relaxed standing with a lowered head |

`stageScene` returns only `actors`, `shots` and `objects` for a host that already has Stage Characters. A keyed group controls each rigid model. Editable transforms use XYZ degrees and millisecond timestamps. Tracks include stance boundaries and are limited to 1,024 keys. Set a unique ID when combining animals and take the scene duration from `props.objects[1].keys.at(-1).at`. The camera follows travel. Use `travel:false` for a stationary loop. The props file contains no component source and is not a standalone project. Ordinary Stage imports display the rest pose until the compositor supports animation playback.

### Supported geometry and limits

Contact and native playback tests cover the low-poly and voxel cat, dog, horse and deer, plus low-poly bear, cow, donkey, fox and goat. Use the default rigid path for the other models. Input to the optional solver must be a trusted, static, uncompressed Stage Assets GLB with one common container, translation-only joints, one indexed primitive per leg and soles resting at Y=0. A continuous shaft gets two cuts with flat caps. Segment overlap and small gaps are possible at deep bends, especially on the dog. The model assumes level ground with no terrain solver, obstacle response or collision handling. Curved paths and clip transitions belong to the host.

After `bun run compile` at the repository root, run `node --test sdk/motion/quadrupeds/*.test.mjs` to verify contacts, reverse seeks, glTF validation and Stage key interpolation. These tests measure the articulated path. Their accuracy does not apply to the default rigid GLBs.
