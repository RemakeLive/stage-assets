# Nocturne

An original visual cast for a night-sky short. Each binary glTF is self-contained. Generated models, colour palettes and animation data are dedicated under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Code is covered by the repository MIT license.

## Build the local pack

From the repository root with Node 24 and the locked dependencies installed, run

```sh
bun run pack:nocturne
node --test sdk/nocturne/nocturne.test.mjs
node sdk/nocturne/preview.mjs
```

The last command is optional and needs Playwright Chromium. Set `CHROMIUM` to use an installed browser. Both scripts accept a destination folder as their first argument. By default the files go under `test-results/night/`, outside Pages. The [generator](generate.mts) writes eight GLBs and a local `catalog.json` with IDs, clips, material names, rest bounds, triangle counts, bytes and SHA-256. The [preview tool](preview.mts) reads those binaries back and renders three JPEG sheets. The columns show the front, profile, three-quarter view and a frame of the last clip. Each view is fitted separately.

## Stage 3D

Choose **3D → Import GLB**, select a file and use **Frame selection** (`F`) to see the whole model. Select a motion in **GLB clip** and enable looping. The list below uses zero-based clip indices. Slot names in **Model material** identify the swatches. Scene axes are +Y up and +Z forward. The aircraft are centred on their artwork and the other objects share a ground origin.

| GLB ID | Appearance | Clips in order |
| --- | --- | --- |
| nocturne-kestrel | Jade courier with an ivory canopy rim | Spin |
| nocturne-oriole | Amber twin with luminous tips | Spin |
| nocturne-veil | Violet swept silhouette | Pulse |
| nocturne-iris | Teal jacket, helmet and goggles | Look, Stride, Seat, Float |
| nocturne-sol | Ochre jacket and peaked cap | Look, Stride, Seat, Float |
| nocturne-remy | Indigo jacket and coral headband | Look, Stride, Seat, Float |
| nocturne-lantern | Round warm canopy | Drift |
| nocturne-tide | Broad blue canopy | Drift |

For a suspended pose, put a pilot and a canopy at the same position, rotation and uniform scale. Set the pilot to clip 3 and the canopy to clip 0. These clips are visual loops. The cords and gloves move independently. Stride is in place. Animate world travel in the host editor.

## Editing in Three.js

The pack command compiles the SDK. For direct imports after editing a `.mts` file, run `bun run compile` from the repository root.

```js
import {pilot} from './cast.mjs'
import {aircraft} from './aircraft.mjs'
import {canopy} from './canopy.mjs'

const character = pilot('iris', 'sol')
const courier = aircraft('kestrel')
const cloth = canopy('tide')
```

The optional second pilot argument changes the Jacket, Yoke, Scarf and Piping swatches. The face, headwear geometry and skeleton belong to the first argument. All pilots share Hips → Spine → Chest → Neck → Head and paired Left/Right chains for Arm → Forearm → Hand and Thigh → Shin → Foot. The indexed skin blends weights at the elbows, knees and torso. The model is intentionally segmented at clothing seams. There are no facial controls, fingers or inverse kinematics.

The Spin clip targets Rotor_A on Kestrel and Rotor_A plus Rotor_B on Oriole. The named nodes remain separately accessible from Three.js or a glTF editor. Stage edits the imported object, clip and material slots. The shells, lights and animated parts are stylized exterior artwork for rendering.
