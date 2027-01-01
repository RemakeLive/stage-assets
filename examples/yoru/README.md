# Yoru · A Night in Bloom

[![Yoru title over a lantern festival on a mountain lake](../previews/yoru-preview.jpg)](https://x.com/1426879923910742017/status/2137315066445763045)

[Watch the demo on X](https://x.com/1426879923910742017/status/2137315066445763045) · [Final project](Yoru-Final.stage.json) · [Starting and final JSON](https://remakelive.github.io/stage-engine/yoru.html) · [Open the finished project](https://remakelive.github.io/stage-engine/#yoru)

Download the final project using **Download raw file** on GitHub. In Stage Engine choose **Project → Open a JSON file**, then play or scrub to **13.5 s** for the title. **Export HTML** saves the 1920 × 1080 scene for offline playback. Use a browser with WebGL 2.

## Reproduce the edits

Download the [starting and final JSON files](https://remakelive.github.io/stage-engine/yoru.html). To regenerate the local payload, follow the [publisher guide](../../docs/project-api.md).

1. Open **Starting JSON** in the editor. Pause, seek to **0 s** and select **Code → Yoru.vue**. The three settings at the top are `ridges = 0`, `shrine = false` and `lanterns = 0`.
2. Set `ridges = 7`, click **Apply** and seek to **2.3 s**. Inspect **Vize · JS** and **WindRust · CSS**, then return to **Vue**.
3. Set `shrine = true` and `lanterns = 108`. Click **Apply**, then **Play**. Use **Project → Save as JSON** to keep the editable project.

The [Vue renderer](Yoru.vue) generates the landscape, geometry, reflections and lights from the Stage clock. [Petals](Petals.vue) and [lettering](Lettering.vue) run on separate [timeline layers](document.ts). The 17-second scene loops silently and reuses its canvas across loops without calling `WEBGL_lose_context` (which Firefox logs as a warning). Turn off the scene’s `loop` flag to let a following scene play.

The 32-second video uses frames captured by seeking the editor timeline. Camera moves over the editor, the pointer, labels and sound effects were added in post. The video’s 30 fps is the output rate. Live performance depends on the device.

## Source and notices

This edition formats the recorded source, adds a WebGL error message and reuses the canvas across loops. The checked-in JSON is a portable copy for direct import. After editing the Vue files or timeline, update this portable copy alongside the review pin. The [publisher test](../../scripts/example-api.test.mjs) checks both the final document and the three starting edits.

The example and Stage Engine use the [MIT license](../../LICENSE). The project embeds the MIT notices for Stage Engine and Vue and the SIL Open Font License 1.1 notices for [Bodoni Moda](https://github.com/indestructible-type/Bodoni) and [Manrope](https://github.com/googlefonts/manrope). Both fonts are bundled through Fontsource. The player needs no external models, footage or font requests.
