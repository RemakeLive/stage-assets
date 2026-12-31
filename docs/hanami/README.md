# Hanami · a cherry blossom walk

Open **parks/hanami-light.stage.json** in Stage 3D with **Open document**, then press Play. The walk runs for 22 seconds. At 6 s, pause under the arch of flowers. At 16.7 s, view the tea pavilion from the bridge. All three projects use the same six camera paths. In the repository the files are under `public/assets/`.

## Make one tree

Open the extracted **Hanami.html** in a WebGL 2 browser, or choose **Grow a tree** in the built catalog. Drag to orbit, scroll or pinch for detail and choose **Fit view** to return. The editor contains its geometry code and original texture tiles. Nothing is fetched at runtime.

1. Choose Yoshino, Beni or Haru for the three flowering cherries, Matsu or Kita for pine, or Nara or Aki for oak. Switch **Style** to Voxel to keep the species, seed and height on a cubic lattice.
2. Try Beni in spring at 5.7 m. Set a new seed for a different branching pattern. Adjust branching and fullness independently. **Seasonal** restores the default palette after a tint edit. Botanical deciduous trees lose their leaves in winter. The block style uses snow. A tint multiplies the foliage texture and shading.
3. Save the recipe for future changes. **Light mesh** regenerates a coarser tree. Choose **Download GLB**, then use **Add object → Import GLB** in a Stage scene. The GLB is static, grounded at Y = 0 and centered on the X/Z bounds. Each model uses metres and includes its own textures. No remote image or mesh decoder is needed.

The 14 detailed trees and nine environment pieces are catalog entries. The kit adds 14 light tree files in **models/**. It includes recipes for all 28 trees and checksums for every packaged file except the checksum list itself. Match the exact tree slot in **manifest.json** to recover its planting offset. To position by the original root, add the rotated and scaled `placement` vector to your desired root position.

## Edit the walk

The **Trees**, **Joinery**, **Water garden** and **Falling petals** groups keep the 15 trees, furniture, bridge, landscape and petal trails selectable. For animated objects, edit the parent group or the timeline keys. Moving only the initial pose can be overridden by the next key. The garden measures 36 × 36 m. Walking grade is Y = 0 and the pond sits 18 cm below grade. The distant ridge is separate.

| File in parks/ | GLB placement bytes | Project bytes | Triangles | Material draws | Petals |
| --- | ---: | ---: | ---: | ---: | ---: |
| hanami-camera.stage.json | 18,069,188 | 24,547,510 | 325,585 | 116 | 510 |
| hanami-light.stage.json | 13,078,824 | 17,738,749 | 209,154 | 97 | 285 |
| hanami-voxel.stage.json | 12,379,688 | 16,961,135 | 175,169 | 170 | 510 |

Totals count every placement, including repeated GLBs. Material draws count the scene primitives before culling, shadows and final passes. The light study prunes all crowns, removes the ridge and uses the native Stage material path. The other botanical project keeps detailed trees on the avenue. The voxel project changes all trees, benches, lanterns, bridge and airborne petals. It shares the ground, pond, pavilion, ridge and shrubs.

## Wind, light and shaders

The nursery bends vertices in the colour and shadow passes using height and world position. Stage imports standard GLB materials. Its experimental shader interface exposes a final screen pass. It cannot import the nursery's vertex wind. In Stage, native pitch and roll keys keep each root planted. Deterministic gusts and rotating trails of 15 petals create the fall. Each trail has one transform and a hidden reset below the bank. The camera cuts back at the end of the loop.

**Early light** adds soft diffusion around bright sprays and warm highlights. **Cut paper** leaves pixel edges sharp and cools shadow tones. Both sample depth for subtle local shading. To use either effect elsewhere, open **World → Import shader ZIP** and choose one file in **shaders/**. Use **Remove shader** to return to native rendering. These original passes target Stage's supported subset. The scene uses Stage's own shadow map. Water highlights are authored, with no live reflections. At very close range the curved, alpha-masked leaf and blossom sprays are visible, especially in light models. Detailed cherries also carry individual folded flower meshes.

## Rebuild or replace a tree

The optional source needs Node 24 and the pinned Three.js dependency. Unzip the kit, open a terminal in **source/** and run the following. Each destination directory must be new.

```sh
npm install --ignore-scripts
node scripts/hanami/export.mjs output
node scripts/hanami/export.mjs one ../recipes/hanami-sakura.json
node scripts/hanami/export.mjs variation ../recipes/hanami-sakura-blush.json hanami-sakura
```

The last command substitutes Beni for each Yoshino planting in the botanical projects. Use a nursery recipe instead to try your own tree. Pick a slot in the matching style. The original camera and path stay fixed. Check branch clearance after edits. Petals follow the original spring choreography even if you change seasons. To change the layout or key timing, edit `park.mjs`, `project.mjs` and `petals.mjs` in **scripts/hanami/**.

Recipes use `species` (sakura, pine, oak), `voxel` and `lite` (booleans), `seed` (0 to 4294967295), `height` (1–20 m), `branching` and `fullness` (0.65–1.35), `season` (spring, summer, autumn, winter) and optional `color` (#RRGGBB). The editor steps height by 0.1 m and density by 0.01. Presets use 2–3 material draws per detailed tree. Custom settings have different costs.

Original models and textures are dedicated to the public domain under CC0 1.0. Generator and shader code use the repository MIT license. The bundled Three.js notice is in the editor. The Stage component retains its own MIT notice in each project. No commercial game assets or third-party tree textures are included.
