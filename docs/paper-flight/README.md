# Paper Flight · Vize

![An independent Vize paper airplane study](./preview.webp)

A printed page folds into a paper airplane, circles a lake at sunset, returns to its starting point and opens back to the same page. This independent **Stage 3D** study loops for 22 seconds at 1920 × 1080. One Characters layer holds two selectable GLBs, each with an animation clip, and 14 camera keys.

## Edit it

Open **Project → Examples**, search for `paper-flight` and choose **Paper Flight · Vize**. Switch to 3D and pause at 6.05 seconds. Select **01 · Paper airplane** and orbit above and below the wing to see the white reverse and the ink inside the folds. Change Position X or disable the Flight clip, then use Undo. Select **02 · Mirror lake** at 11.8 seconds to inspect the mountains, water and reflected plane. Reset the view before playing the camera path.

Try these points on the timeline. Frame numbers start at zero and use the recipe’s 60 fps clock.

| Seconds | Frame | What to inspect |
| --- | --- | --- |
| 0.00 | 0 | The opening view of the printed page |
| 2.32 and 2.77 | 139 and 166 | The first two corners folding over the face |
| 3.80 and 4.20 | 228 and 252 | The second pair of folds narrowing the nose |
| 5.25 | 315 | The center crease forming the keel |
| 6.05 | 363 | The wings spreading along the keel |
| 7.10 | 426 | Takeoff |
| 10.13 | 608 | The outbound turn across the ridge |
| 13.63 | 818 | The approach over the water |
| 16.57 | 994 | The plane back at its starting position |
| 17.87–20.38 | 1072–1223 | The folds opening in reverse order |
| 21.98 | 1319 | The final frame before the loop returns to the opening |

Choose **Enable audio** in a Studio version that supports [synchronized catalog audio](../project-api.md#optional-synchronized-audio). The [v2 supplement](../project-api.md#editable-tours) points to the original MP3. Studio verifies the file on open and embeds it as a looping soundtrack. Save the JSON or export HTML to retain the audio offline. Earlier editors and readers using the v1 scene alone open the silent animation.

## How the scene works

- [Fold geometry](../../scripts/paper-flight/folds.mjs) starts with an 8 × 11 sheet. Each new crease cuts the paper in its already folded position. The recipe rotates the resulting panels around the crease axes with small offsets for the paper thickness.
- [The airplane](../../scripts/paper-flight/dart.mjs) carries the printed front, blank white back, crease strips and cut edge in one GLB. The texture coordinates stay fixed to the original page. Pairs of sine and cosine weights turn the panels and their normals along circular arcs. The recipe prescribes the folds and does not simulate paper collisions.
- [The flight path](../../scripts/paper-flight/flight.mjs) traces a closed ellipse in world coordinates. Its tangent sets the heading. From 6.400 to 16.633 seconds the camera stays fixed. Two cuts switch between the [studio](../../scripts/paper-flight/light.mjs) and the [lake](../../scripts/paper-flight/lake.mjs).
- The water reflects the sky and faceted peaks through authored geometry and vertex colors. An animated silhouette follows the same flight mirrored below the water. It belongs to the lake model. If you change the plane’s path, regenerate both clips together. Moving only the airplane in Stage will leave the reflection behind.

Stage edits placements, material slots, clip playback and camera keys. To change the crease angles, edit the recipe and regenerate the models. The [frame score](../../scripts/paper-flight/score.mjs) places 18 cues on a common clock for picture and sound. At 48 kHz, one video frame spans exactly 800 audio samples.

## Rebuild

Use Node 24 and the locked Bun workspace. Run these commands from the repository root.

```sh
bun install --frozen-lockfile
node --test scripts/paper-flight/rig.test.mjs scripts/paper-flight/score.test.mjs
node scripts/paper-flight/export.mjs --foley
```

Open `test-results/paper-flight/paper-flight.stage.json` in Stage. With `--foley`, the exporter embeds the mix and writes four 48 kHz, 24-bit stereo files beside the project. The three stems `paper.wav`, `wings.wav` and `resonance.wav` sum at unity gain to `mix.wav`. The [sound recipe](../../scripts/paper-flight/foley.mjs) synthesizes paper friction, moving air and short reflections from seeded noise and filters. It uses no recorded samples or music. Omit the flag for a silent local export.

Both local exports include 18 named layer markers at the cue peaks and a [cue sheet](../../scripts/paper-flight/cue-sheet.mjs) saved as `cues.csv`. Each row lists the start, peak and end in frames, seconds and zero-based audio samples. For example, `pass` peaks at frame 608 and sample 486400. The v1 catalog scene omits these local markers.

To replace the print, pass a PNG buffer to `makeFlight` in the [project recipe](../../scripts/paper-flight/project.mjs). Use a 1600 × 2200 portrait canvas. The white back comes from [reverse.png](../../scripts/paper-flight/art/reverse.png). Both images are embedded once. The [GLB writer](../../scripts/paper-flight/glb.mjs) packs the geometry, materials, print and animation tracks for standalone use.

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

The tests cover hinge registration, quaternion steps, clip endpoints, scene data and the MP3 reference. Check the fold, bank and landing in Studio and the exported player.

## Optional sync desk

The [desk](../../scripts/paper-flight/desk/build.mjs) is an offline authoring tool. To build it, set `STAGE` to a trusted checkout of [Stage Engine](https://github.com/RemakeLive/stage-engine/tree/4cfeb54af5826052715cc1a54d2935d61235baff) with the 3D extension. Install its dependencies and the Stage Assets workspace dependencies. Run the following from the Stage Assets root. The optional smoke test needs a Playwright Chromium install or a `CHROMIUM` executable path.

```sh
STAGE=/path/to/stage-engine node scripts/paper-flight/desk/build.mjs
node scripts/paper-flight/desk/check-desk.mjs
```

Open `test-results/paper-flight/mix-desk.html` locally with WebGL 2 enabled. The file contains the native Stage renderer, the generated project with the one-sided print, and the three lossless stems. It stays outside the Pages build.

- Select a cue, step with the arrow keys or drag the waveform. Use **Loop cue** for a short audition.
- Click a track name to mute it. Set the gain sliders and advance or delay the whole mix by up to 12 frames. The preview clock follows Web Audio. A 5 ms taper applies to isolated cue playback only.
- Download the CSV, a stereo 24-bit WAV or an editable Stage file with all 18 markers and the full-length WAV mix. Offsets wrap across the loop. Picture motion and markers stay fixed. The meters use individual stem energy and do not model phase cancellation.
- The Chromium test checks offline loading, a sample-exact default mix, frame stepping, a one-frame delay, the last cue at maximum advance, reset and a narrow viewport.

## Artwork

The print adapts [Vize’s SVG](https://github.com/nglmercer/vize/blob/750ff517717517595d3ac07824adac6f18d0c53a/assets/logo.svg) and [documentation](https://github.com/nglmercer/vize/blob/750ff517717517595d3ac07824adac6f18d0c53a/docs/content/index.md). Copyright © 2026 ubugeeei, [MIT](../../scripts/paper-flight/Vize-LICENSE). This independent example has no affiliation with or endorsement from Vize. The name and mark identify Vize. No trademark rights are granted.

The [direction reference](https://github.com/nglmercer/vize/blob/2765befaffca6536548dbc1e6070a11245145311/wing-rig/wake/frames.png) is linked for context. The catalog uses an independently typeset page, a blank back, original geometry and synthesized effects. It contains no screenshot from that reference. The raster lettering was set in Inter and IBM Plex Mono. No font binaries are bundled with this study. Keep the Vize notice and Stage adapter credit with redistributions. See the [asset terms](../../ASSET-LICENSE.md).
