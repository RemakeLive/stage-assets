# Trazo | Alameda

**Fastest start** — In Stage 3D, choose **Open document** (*Abrir documento*) and select `Alameda-Light.stage.json`. Pause at 9 seconds for the finished house. The project runs for 26 seconds. The review movie starts with nine extra seconds of editor actions.

## Recreate the shot

1. Open `Alameda-Editor.html` in a current desktop Chromium browser. If it is in a ZIP, extract the folder first. All geometry, textures and export code run locally. No install or server is needed.
2. Choose **Alameda → Upper**. Drag **Balcony depth** from 2.00 to **1.45 m**. The slider moves the glazing and curtain, adjusts the side walls, rails and roof, and keeps the side windows fixed. Choose **Ground** and click the sofa to inspect its room and local placement.
3. For an exact repeat, leave **Palette** on **Recipe** and **Setting** on **Street + Savia**. You can also open the supplied `Alameda-design.json`. Use **Save recipe** before switching designs or resetting.
4. Choose **Light** for editing or **Camera** for close-ups. Click **Build Stage** once and wait for the download. Open the downloaded `.stage.json` in Stage 3D. A recipe is the editable input to Trazo. A Stage file contains the resulting models and timeline.
5. To show a second design, choose **Casa Senda** and compare **Original** with the Clay layout. Try **Finish → Slate** or select a wall to change a window. Under **Steps**, move a piece earlier or later. A red warning blocks export. Use **Locate** to inspect the issue.

## Filming cues

| Stage time | Picture |
| --- | --- |
| 0–10 s | Courtyard, lower floor, upper deck and roof. The 47th step finishes at 8.71 s. |
| 10–13 s | The Savia is a separate parked model. Move the camera past it. |
| 13–18 s | Entry and kitchen. Show the clear route to the stair. |
| 18–22.5 s | Living room and timber bedroom wall. |
| 22.5–26 s | Pull back toward the street for the final façade. |

For a new room arrangement, move a room group or edit the recipe and rebuild. Each moving model has three position keys. Keep all three aligned if you edit an individual object in Stage. The street and car can be removed separately.

The 15 × 11 m design is a visualization study. The plan uses approximate furniture bounds. Warnings do not certify clearances, accessibility or structural safety. Lights and cameras stay in world coordinates after edits. Recheck sight lines. The sky and distant buildings are simplified. Export and playback speed depend on the device.

## Optional source rebuild

From the extracted `source` folder under Node 24, run `npm install` once and `node rebuild.mjs`. For individual GLBs and a static house prefab, run `node sdk/architecture/cli.mjs Alameda-design.json output`. The street and car belong to the two animated projects. Different JavaScript runtimes can produce tiny rounding differences in UV coordinates.

Original geometry, recipes and procedural materials are CC0. The kit includes the generator license and credits for Three.js and the Stage component.
