# Trazo | Casa Senda video guide

Unzip **Trazo.zip** and open **Index.html**. The kit contains 45 self-contained GLBs, a furnished prefab, three editable projects, an offline plan editor and the JavaScript sources. All measurements are in metres. The images and layouts are for visualization only.

## Rehearse

1. In Stage 3D choose **Open document** (*Abrir documento*) and open `costa-trazo-lite.stage.json`. Scrub the 40.5-second timeline first. This file is 9.22 MB. The 23.64 MB `costa-trazo.stage.json` has finer joinery, fabric, vegetation and fittings for close-ups.
2. Pause at 8.475 seconds. The garden and 22 steps have settled. Show the stair, then advance to 14.25 seconds for the bedroom and bath. The roof is seated at 16.95 seconds.
3. For free placement, start an empty scene and choose **Add object → Import structure** with `assets/costa-trazo.stage-prefab.json`. In the project, edit room groups to move related pieces. Each animated model has three position keys. Moving only its final position can cause a jump.
4. In the catalog, **Build in steps** opens the high-detail assembly. Drag the slider and choose **Save step**. The downloaded prefab contains fixed elements and completed pieces. The in-flight piece is excluded.

## Suggested narration

| Seconds | Picture | Voice |
| --- | --- | --- |
| 0–8.5 | Lower shell, kitchen and stair | “One recipe places fifty pieces. The garden stays put while each module drops into position.” |
| 8.5–18.5 | Gallery, private rooms, balcony and roof | “The stair lands at 3.2 metres. The floor opening, guardrails and roof each have their own dimensions.” |
| 18.5–28.5 | Front door, kitchen, lounge and fireplace | “The kitchen comes from Nido. A Kiri lamp hangs over the Mirador table. Across the room is the Alto hearth.” |
| 28.5–37 | Climb, bedroom and spa | “Follow the same stair to the timber headwall and the stone-lined bath.” |
| 37–40.5 | Full elevation | “Switch to Clay to compare a flat roof, warmer stone and a different furniture plan.” |

The supplied film is silent. For a side-by-side edit, compare the two light projects at 24.75 and 39 seconds. **Clay.png** uses matching cameras. The optional 1080p ZIP includes **Comparar.html** for a draggable detail comparison.

## Change the design

1. Open **Editor.html**. Choose **Casa Senda** and the **Casa Senda · Clay** layout. Under **Structure** choose **entrance** and set the first opening width to 4.4. Under **Room** select **kitchen**, **table** and change X to 0.2. Move **pendant** by the same amount if you want to keep it centred. Select **Save recipe**. Choose **Light → Build Stage** for an editable scene directly from the offline editor.
2. Move `design.json` into **source**. From that directory install the pinned dependency once with `npm install` under Node 24, then run `node sdk/architecture/cli.mjs design.json my-house`. Open the resulting light project in Stage. **Open recipe** in the editor reloads the saved JSON.
3. For an unchanged rebuild, run `npm run build`. For the alternative use `npm run clay`. For a seven-piece, eight-second practice scene use `npm run starter`. See `source/sdk/architecture/README.md` for pivots, constraints and API examples.

The editor displays a schematic plan. Changing a wall does not resize neighbouring parts or move lights and cameras. Check all sight lines and routes after editing. The **Colinas** backdrop is removable. Use the distant static GLB only outside. Its rooms are empty. The lower-detail files help with editing, but smooth playback depends on the device.

Geometry, layouts, renders and procedural materials are CC0. The generator and credited Stage adapter use MIT terms.
