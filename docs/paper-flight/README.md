# Paper Flight · Vize

![A folded mark with three ink traces and the Vize wordmark](./preview.webp)

A printed sheet folds into two wings, sweeps past the camera and opens into a pleated fan in negative space. This independent **Stage 3D** study loops for 22 seconds at 1920 × 1080. One Characters layer holds seven selectable GLB models, each with its own animation clip, and 17 camera keys.

## Edit it

Open **Project → Examples**, search for `paper-flight` and choose **Paper Flight · Vize**. Switch to 3D and pause at 2.4 seconds. Select **01 · Broad wing** and orbit the view to see the printed face, graphite reverse and cut edge. Change Position X or disable the Flight clip, then use Undo. Reset the view before playing the camera path.

Try these points on the timeline. Frame numbers start at zero and use the recipe’s 60 fps clock.

| Seconds | Frame | What to inspect |
| --- | --- | --- |
| 1.63 | 98 | The print crossing both halves of the sheet |
| 2.52 and 2.93 | 151 and 176 | The broad and tapered wings closing along separate hinges |
| 3.57 | 214 | The registered mark and three ink traces |
| 6.40 | 384 | A graphite wing filling the frame to conceal the change of set |
| 7.65 | 459 | Curved strokes drawing the pivot of the fan |
| 9.15 | 549 | Fifteen pleats spreading around the pale mark |
| 10.12 | 607 | The pleats gathering into the mark |
| 14.97 | 898 | The glider banking as the rolled paper backdrop moves inward |
| 17.43–17.78 | 1046–1067 | Four letters settling one at a time |
| 21.98 | 1319 | The final frame before the loop returns to the opening |

Choose **Enable audio** in a Studio version that supports [synchronized catalog audio](../project-api.md#optional-synchronized-audio). The [v2 supplement](../project-api.md#editable-tours) points to the original MP3. Studio verifies the file on open and embeds it as a looping soundtrack. Save the JSON or export HTML to retain the audio offline. Earlier editors and readers using the v1 scene alone open the silent animation.

## How the scene works

- **01 · Broad wing** and **02 · Tapered wing** share the [sheet geometry](../../scripts/paper-flight/sheet.mjs). The print coordinates stay fixed as the corners turn, the edges bend and the footprint contracts to match the emblem. This designed deformation changes the surface area.
- **03 · Ink traces** uses [three tapered tubes](../../scripts/paper-flight/traces.mjs). Their roots follow the wing and the bend travels toward their free ends.
- **04 · Negative and fan** contains the [pale emblem, curled strokes and pleats](../../scripts/paper-flight/negative.mjs). The wing passes in front of the camera while the set changes.
- **05 · Vize** and **06 · Soft shadow** use separate [letter and shadow animations](../../scripts/paper-flight/studio.mjs). Each letter has its own curved strip. Four soft projections follow the moving paper triangles.
- **07 · Rolled paper backdrop** uses [two banks of curved sheets](../../scripts/paper-flight/atelier.mjs). Vertex colors shade their lips and contact shadows. The two banks move in response to the flight cues.

Stage edits placements, material slots, clip playback and camera keys. To change a crease or the timing of a gesture, edit the recipe and regenerate the models. The [motion code](../../scripts/paper-flight/motion.mjs) interpolates the flight path and orientation. The [frame score](../../scripts/paper-flight/score.mjs) places 22 cues on a common clock for picture and sound. At 48 kHz, one video frame spans exactly 800 audio samples.

## Rebuild

Use Node 24 and the locked Bun workspace. Run these commands from the repository root.

```sh
bun install --frozen-lockfile
node --test scripts/paper-flight/rig.test.mjs
node scripts/paper-flight/export.mjs --foley
```

Open `test-results/paper-flight/paper-flight.stage.json` in Stage. With `--foley`, the exporter embeds the mix and writes four 48 kHz, 24-bit stereo files beside the project. The three stems `paper.wav`, `wings.wav` and `resonance.wav` sum at unity gain to `mix.wav`. The [sound recipe](../../scripts/paper-flight/foley.mjs) synthesizes paper movement, air and short resonances from seeded noise and filters. It uses no recorded samples or music. Omit the flag for a silent local export.

Both local exports include 22 named layer markers at the cue peaks and a [cue sheet](../../scripts/paper-flight/cue-sheet.mjs) saved as `cues.csv`. Each row lists the start, peak and end in frames, seconds and zero-based audio samples. For example, `arc` peaks at frame 898 and sample 718400. The v1 catalog scene omits these local markers.

To replace the print, pass a PNG buffer to `makeFlight` in the [project recipe](../../scripts/paper-flight/project.mjs). Use the full 2912 × 1832 canvas. Each wing embeds a copy of the artwork. The [GLB writer](../../scripts/paper-flight/glb.mjs) packs the geometry, materials, print and animation tracks for standalone use.

If you change the sound or timing, encode a candidate MP3 from the new WAV with FFmpeg and libmp3lame.

```sh
ffmpeg -n -i test-results/paper-flight/mix.wav -map_metadata -1 -c:a libmp3lame \
  -b:a 128k -id3v2_version 0 -write_xing 1 test-results/paper-flight/mix.mp3
```

Listen across the loop boundary before replacing `scripts/paper-flight/art/mix.mp3`. Review each changed file and update the corresponding digest in [the publisher](../../scripts/project-api.mjs). Rebuild the site before testing its size so stale files from earlier revisions do not count twice.

```sh
bun run test
bun run build
bun run build:api
```

The tests cover hinge registration, quaternion steps, clip endpoints, scene data and the MP3 reference. Check the fold, fan and landing in Studio and the exported player.

## Optional sync desk

The [desk](../../scripts/paper-flight/desk/build.mjs) is an offline authoring tool. To build it, set `STAGE` to a trusted checkout of [Stage Engine](https://github.com/RemakeLive/stage-engine/tree/4cfeb54af5826052715cc1a54d2935d61235baff) with the 3D extension. Install its dependencies and the Stage Assets workspace dependencies. Run the following from the Stage Assets root. The optional smoke test needs a Playwright Chromium install or a `CHROMIUM` executable path.

```sh
STAGE=/path/to/stage-engine node scripts/paper-flight/desk/build.mjs
node scripts/paper-flight/desk/check-desk.mjs
```

Open `test-results/paper-flight/mix-desk.html` locally with WebGL 2 enabled. The file contains the native Stage renderer, the generated project with the original poster, and the three lossless stems. It stays outside the Pages build.

- Select a cue, step with the arrow keys or drag the waveform. Use **Loop cue** for a short audition.
- Click a track name to mute it. Set the gain sliders and advance or delay the whole mix by up to 12 frames. The preview clock follows Web Audio. A 5 ms taper applies to isolated cue playback only.
- Download the CSV, a stereo 24-bit WAV or an editable Stage file with all 22 markers and the full-length WAV mix. Offsets wrap across the loop. Picture motion and markers stay fixed. The meters use individual stem energy and do not model phase cancellation.
- The Chromium test checks offline loading, a sample-exact default mix, frame stepping, a one-frame delay, the last cue at maximum advance, reset and a narrow viewport.

## Artwork

The two paths and three wake strokes follow [Vize’s SVG](https://github.com/nglmercer/vize/blob/750ff517717517595d3ac07824adac6f18d0c53a/assets/logo.svg). Copyright © 2026 ubugeeei, [MIT](../../scripts/paper-flight/Vize-LICENSE). This independent example has no affiliation with or endorsement from Vize. The name and mark identify Vize. No trademark rights are granted.

The [direction reference](https://github.com/nglmercer/vize/blob/2765befaffca6536548dbc1e6070a11245145311/wing-rig/wake/frames.png) is linked for context. The catalog uses an original typeset poster, illustrated construction guides, letter artwork, paper geometry and synthesized effects. It contains no screenshot from that reference. The raster lettering was set in Inter and IBM Plex Mono. No font binaries are bundled with this study. Keep the Vize notice and Stage adapter credit with redistributions. See the [asset terms](../../ASSET-LICENSE.md).
