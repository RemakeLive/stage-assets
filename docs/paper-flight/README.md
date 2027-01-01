# Paper Flight · Vize

![A folded mark with three ink traces and the Vize wordmark](./preview.webp)

An independent 22-second motion study for the **Stage 3D** project browser. It has one Characters layer, seven selectable GLB objects, six embedded animation clips and fifteen camera keys. It uses the existing data-only project protocol. No site-specific component, remote asset, video plane or engine patch is needed.

## Edit it

Open **Project → Examples**, search for `paper-flight` and choose **Paper Flight · Vize**. Switch to 3D and pause at 2.4 seconds. Select **01 · Broad wing** in the object list and rotate the view to see the cut edge and printed side. Change Position X or disable the Flight clip, then use Undo. The tapered wing, traces, rotating drawing, wordmark, soft shadow and light table are separate objects. Reset the view before playing the camera path.

Try these times in the timeline.

| Seconds | What to examine |
| --- | --- |
| 1.31 | The full sheet and print registration |
| 2.40 | The two corners turning about their diagonal hinges |
| 4.02 | The registered mark and three strokes |
| 5.24 | Torsion and moving traces |
| 7.90 | The construction drawing |
| 10.25 | The curled reverse side |
| 12.30 | The second wing arriving |
| 15.95 | The bank across the camera |
| 18.35 | The wordmark lockup |
| 21.99 | The return to the opening |

Stage edits placements, material slots, clip playback and the camera. To change a fold itself, edit the recipe and regenerate the GLBs. The stock is a designed morph with two hinged halves. It contracts to fit the mark, so its surface area changes. The contact shadow is an animated soft projection.

## Rebuild

Run from the repository root with Node 24 and the locked Bun workspace.

```sh
bun install --frozen-lockfile
node --test scripts/paper-flight/rig.test.mjs
node scripts/paper-flight/export.mjs --foley
bun run test
bun run build
bun run build:api
```

The local export writes `test-results/paper-flight/paper-flight.stage.json`. With `--foley` it also writes four 48 kHz, 24-bit stereo WAVs and embeds the mix in the local project. The paper, wings and interface stems sum to the mix at unity gain. These sounds are synthesized from seeded noise, filters and short resonances. No samples or music are used. Omit the flag for a silent project. The discovery API carries only the visual scene. For playback with sound use the local JSON and enable audio in the player.

The [project recipe](../../scripts/paper-flight/project.mjs) accepts a PNG buffer to replace the print. Use 2912 × 1832 art with the opening composition in its upper left quarter. Each wing embeds its own copy for independent editing. The [surface lattice](../../scripts/paper-flight/sheet.mjs) keeps the same UVs through the fold. Its front, reverse, cut edges and binding use matching samples. The [path](../../scripts/paper-flight/motion.mjs) interpolates nonuniform keys with quaternion controls. [Traces](../../scripts/paper-flight/traces.mjs) use closed tube sections and two phase targets. The [studio](../../scripts/paper-flight/studio.mjs) builds the drawing and page turn. The [binary writer](../../scripts/paper-flight/glb.mjs) packs only the local geometry, materials, PNGs and animation tracks.

The tests check the registered SVG coordinates, hinge spacing, angular steps and endpoints of all packed tracks. The API test compares every placement and camera key with the source, checks embedded model bounds and opens both index versions. Rebuild the site before running the API budget check on a new revision so an obsolete content-addressed file cannot count twice.

## Artwork

The two paths and three wake strokes follow [Vize's SVG](https://github.com/nglmercer/vize/blob/750ff517717517595d3ac07824adac6f18d0c53a/assets/logo.svg). Copyright © 2026 ubugeeei, [MIT](../../scripts/paper-flight/Vize-LICENSE). This is an independent example, with no affiliation or endorsement. The name and mark identify Vize. No trademark rights are granted.

The [direction reference](https://github.com/nglmercer/vize/blob/2765befaffca6536548dbc1e6070a11245145311/wing-rig/wake/frames.png) is linked for context. This repository uses an original typeset poster, illustrated construction guides, a separate title and procedural light and shadow textures. It contains no screenshot from that reference. The raster lettering was set in Inter and IBM Plex Mono. No font binaries are bundled with this study. Keep the Vize notice and the Stage adapter credit with redistributions. See [asset terms](../../ASSET-LICENSE.md).
