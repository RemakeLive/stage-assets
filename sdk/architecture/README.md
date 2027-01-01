# Trazo | Architectural recipes

Trazo turns local JSON into grounded GLB modules, an editable prefab and Stage projects. All positions are in metres. Use Node 24 and the pinned Three.js version. A checkout with dependencies installed or the extracted kit's `source` directory both work.

## Direct browser export

The catalog's **Offline editor** is also included in the ZIP. Open it, select **Alameda**, set the upper balcony depth to 1.45 m and choose **Light** or **Camera → Build Stage**. Use **Save recipe** to keep the JSON source. The editor and CLI check approximate supports, wall crossings, openings and stair access using measured GLB bounds.

The optional `setting` is `garden` by default. With `street`, the project adds a separate batched frontage and full Savia model instead of the hills. These two objects belong to the Stage project only. The model list, prefab and static LODs contain just the placed house kit. Call `project(compile(input),{lite:true,camera:true})` from `project.mjs` to preserve close-up geometry. Both editor modes use material batching. For a full export of all geometry use the CLI.

## Start small

In a repository checkout, run `bun install --frozen-lockfile` and `bun run compile` at the root before using the CLI or importing modules. The extracted kit already contains the compiled modules. In its `source` folder, run `npm install` once. Rendering and export work without a network after installation.

```sh
node sdk/architecture/cli.mjs --list
node sdk/architecture/cli.mjs public/recipes/starter.json studio
node sdk/architecture/cli.mjs public/recipes/trazo.json output
node sdk/architecture/cli.mjs public/recipes/trazo.json clay --variant=clay
node sdk/architecture/cli.mjs public/recipes/alameda.json alameda --strict
```

The CLI reports placement issues on stderr with the severity, placement ID and reason. By default it continues exporting. Add `--strict` to stop with exit code 1 before writing any output when a placement error occurs, such as a sofa blocking an entrance. Approximate warnings remain advisory in both modes. Schema and assembly validation always apply.

Use a separate folder for each design. Rebuilding replaces the matching files in that folder. Each output contains metre-scale GLBs, an editable `.stage-prefab.json`, detailed and light `.stage.json` projects, and `manifest.json` with anchors, sizes, draws and hashes. An unplaced part is not emitted. Furniture and landscape modules are regenerated from the existing Costa sources. Alternative finishes apply to generated construction only.

The seven-piece `starter.json` leaves its floor fixed. Try changing `parts.back.openings[0].width` from 3.2 to 2.4, changing `parts.eaves.style` to `butterfly` or moving the origin of the lounge 0.25 m toward +Z. Both stone wings use a single definition. Keep their different yaws. Rebuild and open the light project with **Open document** in Stage 3D. Use **Import structure** for the prefab.

## Programmatic use

Pass an optional `onPlacement(issues)` callback to `build` to inspect the resolved design before writing. Each issue has `id`, `level` and `message`. Throw from the callback to cancel the export. Without the callback, `build` keeps its original validation and export behaviour.

```js
import {readFile} from 'node:fs/promises'
import {compile,library} from './sdk/architecture/index.mjs'
import {build} from './sdk/architecture/build.mjs'
const input=JSON.parse(await readFile('public/recipes/trazo.json'))
const plan=compile(input,{variant:'clay'})
console.log(plan.duration,plan.items.map(({room,ref,at})=>[room,ref,at]))
const result=await build(input,'clay',{variant:'clay'})
console.log(result.projects,library.map(def=>def[0]))
```

`compile` checks the closed [version 1 schema](recipe.schema.json), verifies references, catches intersecting wall bays and stair proportions, resolves the active variant and computes world transforms. It does not mutate your recipe. Pass a custom `library` array in the options only from trusted application code. Each entry is `[id, label, category, build, {height:0}]`. The builder fills a Three.js group with static single-material meshes, using metres and Y up. It receives `(group, detail)` with detail omitted for full, `true` for rehearsal and `'distant'` for skyline. Use unique IDs and the same survey frame at every detail level. JSON cannot import code or external materials.

## Reuse without the collection

After compiling, copy the complete `sdk/` directory to a new project and install `three@0.184.0`. The same CLI and programmatic API can build parametric walls, floors, roofs, stairs and rails with no catalog. The default furniture list is empty outside a configured package. Version 1 keeps the `costa-` prefix for generated module IDs so existing layouts and timelines still match.

For a new library, register a builder for each referenced part. For example, a room item can use `{"id":"stand","ref":"plinth","at":[1,0,0]}`. Pass the library explicitly when compiling or writing the kit.

```js
import {box,finish} from './sdk/shared/geometry.mjs'
const plinth = root => box(root,finish('Clay',0xbd835c),0,.5,0,.5,1,.5)
const options = {library:[['plinth','Pedestal','Furniture',plinth,{height:0}]]}
const plan = compile(input,options)
await build(input,'gallery',options)
```

For a project-wide default, map `#architecture-library` in your application's `package.json` imports to a local module exporting a `library` array. This repository and its portable source kits use that binding to preserve the original furniture presets. A custom library replaces the default. A provider can also export `context` for its own style label, camera-detail selection and surrounding models. The browser worker uses the pure `compile` function in `compile.mjs` with the same injected library and context. Recipes cannot select or import JavaScript modules.

Run `node --test sdk/architecture/standalone.test.mjs` to exercise a clean copy with only Three.js, a floor and an independently authored plinth.

## Coordinates and parts

+Y is up, +Z is south and the front of the house. Yaw is in degrees about +Y. At +90°, a local +Z face points east. A placement uses `room.origin + rotate(item.at,room.yaw)` and the sum of both yaws. Definition IDs reference parts, or use a `costa-*` ID printed by `--list`. Every placement has its own unique ID. `exterior: true` retains an existing model in the distant GLB. All built-in construction parts are retained there.

| Part | Datum and settings |
| --- | --- |
| wall | Centre of the footprint at the base. Width along X. Cladding faces +Z. Set plaster, stone, timber or fins. Supply an openings array, even if empty. |
| opening | X is the centre of the rough opening. Width, height and sill describe the masonry cut. Keep 50 mm of wall between bays and at the head and ends. Only a window may have a raised sill. |
| floor | Finished top at Y = 0. Thickness extends down. Optional rectangular void uses local x, z, width and depth. Keep at least 100 mm of perimeter. Choose tile, stone or boards. |
| roof | Wall head at Y = 0. Overhang extends on all sides. The flat style has a level top. Butterfly edges rise 78 mm per horizontal metre from the centre. |
| stair | Centre of the footprint at the lower floor, climbing from +Z to −Z. Steps count rises. Going is `run / (steps − 1)`. The last step is the upper floor. |
| rail | Centred on X at its base. Choose glass or pickets. Place the rail outside the void and leave the arrival landing open. |

The passage is empty. Door and slider heads use 48 mm. A slider has a raised 8 mm track and an open centre of (width − 0.072) / 2. Single doors through 1.35 m leave width − 0.12, offset 24 mm left. Paired leaves leave min(width, 2.48) − 0.168. Reserve 1.3 m toward +Z for open door leaves. These are static open configurations. Use a passage to fit a separate door asset.

A standalone GLB is ground-centred. The manifest's `placement` restores its construction datum. Rotate the offset along with the item. The prefab and project already do this. For a static LOD apply `lod.position` once instead. Keep the module scale at one.

## Animation and editing

- Only placement IDs in `assembly.order` move. Each starts at `start + index * step` ms and settles one millisecond before the next. Initial keys hold pending models beneath the scene. The lift is in metres. The final key must precede the end of the shot list.
- Camera segments use `ms`, `from`, `end`, `to`, optional `focus` and vertical `fov`. Each segment starts with a cut after the first. Lights and cameras are world coordinates. Update them when moving a room.
- Variants override structural colors and optionally roof style. Each `move` replaces a placement's room-local `at` and optionally yaw. To make larger changes edit the parts or rooms directly.
- Browser consumers can import `timeline(recipe,prefab)` from `assembly.mjs`. `seek(group,ms)` expects direct children in prefab order. `snapshot(ms)` returns a new prefab of settled parts, with unused models removed. `count(ms)` excludes fixed pieces.
- Use Stage room groups to translate multiple pieces after export. Editing a moving piece also requires editing its position keys. The unanimated prefab is convenient for free placement.

## Limits

At most 48 distinct parametric parts, 32 rooms, 160 placements, 32 shots, eight lights and two minutes. The exporter limits GLBs to 8 MiB, placed model bytes to 32 MiB and a project to less than 64 MiB. A repeated model counts at each placement in a project. The distant GLB omits interiors unless explicitly retained. Room groups use identity transforms and baked world placement coordinates in Stage.

Use positive dimensions and stable IDs. This is a visual layout tool. It does not solve structural loads, mechanical services, collisions between rooms, drainage, egress, accessibility or code compliance. Full geometry and camera clearance tests cover the supplied Casa Senda examples only. Inspect new layouts after every change. The detached kit contains original CC0 geometry and recipes, MIT source and the credited MIT Stage adapter.
