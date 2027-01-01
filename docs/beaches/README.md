# Three Shores / Tres orillas

Open [Three Shores](https://remakelive.github.io/stage-engine/#three-shores) or search **Project → Examples** for `three-shores`. It opens in the composition workspace. Select any beach in Layers, then **3D** to edit the camera, light, water and models. Return to **2D** to watch the whole sequence or edit fades. Save the JSON to keep editing. Export HTML for offline playback.

| Time | Chapter | Camera and transition |
| --- | --- | --- |
| 0–8 s | [Anse de Jade](https://remakelive.github.io/stage-engine/#beach-cove) | Descend towards the shore and swing out over the water. |
| 8–16 s | [Raven Sound](https://remakelive.github.io/stage-engine/#beach-basalt) | Pick up the horizon at the same angle, reveal the columns, then move towards the sun. |
| 16–24 s | [Ponta Rubra](https://remakelive.github.io/stage-engine/#beach-cape) | A warm fade reveals the same framing at sunset. The final camera pose matches the first, with a cut back to daylight. |

The [recipe](../../scripts/coast/shoreline-sequence.mjs) uses existing, verified scene downloads and native Stage effects. The optional `sequences` list in `api/v2/tours.json` keeps the individual projects available on older readers. The reader downloads this recipe and three pinned scenes on selection. The player mounts the active chapter only. All three sets of models are embedded in saved files. No video or audio is required. The cuts change environment and water colour, so the loop uses a match cut.
