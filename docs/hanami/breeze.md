# Hanami · Spring breeze

Watch the red bridge through the flowers at **6.00 s**, then follow the young cherry beside the pond at **8.40–10.40 s**. The camera stops here so the gust, lagging branches and moving shadows are easy to see. At **12.10 s** the camera drops to water level.

## Play, compare and edit

- From Stage Assets choose **Play park**. **Offline park** downloads the same standalone WebGL 2 page, Breeze.html. Press **Play**, pause and drag the timeline. Choose **Explore** and drag to orbit or pinch to zoom. **Tour camera** restores the authored shots. **Save PNG** exports the current frame.
- At 9.65 s switch between **Wind off**, **Breeze** and **Gusts**. Off returns the joints to their rest pose, disables flutter and hides the moving petals. Breeze retains spatial variation but removes the six large pulses. Switching wind modes rebuilds the motion tables. The water shader has its own clock.
- Start with **Light** on a slower device. It uses 832 × 468, a 1024² shadow map, 300 petals and the original pond. **High** uses 1280 × 720, a 2048² shadow map, 800 petals, extra understory and a rippled 640 × 360 planar reflection. Light shares the source download and reserves the same simulation capacity. Neither quality changes the camera path.
- For editing, download **Spring breeze** (Breeze.stage.json or hanami-breeze.stage.json). In Stage 3D use **Open document**, press Play, then pause. Expand the grove. Tree 18 has a fixed root, six primary forks and twelve lateral branches. Edit a branch group's rotation key, leaving its child model offset and joint pivot together. Each petal is an individual model with position, rotation and scale keys. **Export Stage** saves an editable copy. Retiming a branch does not automatically rebake detached petals.
- The original botanical, light and voxel projects are separate and unchanged. They retain the earlier motion. The standalone player is the version with additional leaf shaders and reflections. The 22-second silent movie was sampled from that player in High.

## Rebuild from Breeze-Source.zip

Use Node 24 and npm or Bun. In the extracted **source** folder run:

```sh
bun install
bun run build
bun run test
```

Find the generated projects in **dist/assets** and the player in **dist/recipes/breeze.html**. The included original GLBs, catalog, layout and camera code reconstruct the park. The build writes a separate **still.stage.json** control without wind keys or flying petals. The kit includes six static cherry GLBs, a folded petal and meadow in **models**. These GLBs are in metres, Y up. Each cherry uses a common local coordinate system. Joint names index the pivots and parents in **manifest.json**. For motion use the Stage file or the player. Importing a single GLB gives the rest shape.

Change the wind pulses in **scripts/hanami/wind.mjs**, particle seed and drag in **drift.mjs**, or an existing cherry recipe's seed and fullness in **public/assets/catalog.json**, then rebuild. After an artistic edit the release hash and reference contact tests will deliberately differ. For a different park, also update the placement list, the corresponding source scene and the contact surfaces together.

## Motion and shading

The nine cherries in the WebGL player each have 19 pivots. A 60 Hz semi-implicit angular spring model integrates a spatial gust field after three seconds of preroll. Stiffness scales with radius to the fourth power divided by length. Inertia, parent acceleration and damping affect recovery. Frequency and deflection are bounded. The trunk is fixed. Each lateral multiplies the inherited transform about the actual fork. These are tuned visual approximations, without branch fracture, self-collision or finite-element wood mechanics.

The player embeds 18,606,200 bytes of unique GLBs (320,436 source triangles and 389,163 vertices, before instancing and extra render passes). A detailed cherry uses 46,419–49,875 triangles and about 2.4–2.5 MB. Far variants use 9,011–9,659 triangles and under 0.8 MB. The original model buffers alone do not account for GPU targets, decoded textures or temporary loader copies.

The CPU evaluates the springs once per wind mode. During playback it samples poses directly and uploads 171 matrices (10,944 bytes). Instanced vertex shaders fetch a joint matrix by instance and branch ID, deform foliage locally and repeat the deformation for the depth pass. Bark uses authored 192² albedo, normal and packed roughness maps. Nine masked sprays in a 576² atlas mix with modeled petals. Warm backlighting approximates thin translucent flowers. The water uses a clipped reflection with angle-dependent mixing and ripple distortion. The scene remains a stylized procedural garden with visible clustered foliage at close range.

Petals release from moving spray positions. They inherit a release point, then use gravity (9.81 m/s²), quadratic relative-air drag, eddies, lift and flutter. The 60 Hz simulation stores 30 samples per second with independent deterministic resets. Dry surfaces arrest lateral velocity. Water retains a small drift. The simplified collision surface covers the pond, banks, grass level, bridge deck and paths. It excludes rails, fences, benches, rocks, shrubs, branches, buildings, people and other petals. Occasional intersections are possible. The particles wrap. Wind is sampled on a bounded 22 s timeline and the camera cuts at the loop.

## Stage portability

The editable Stage version stores 100 ms transform keys plus hidden reset boundaries. The entrance and close-up trees have all 18 moving joints each. Four more trees have six moving primary branches each. Three distant trees stay still. This gives 60 animated joints and 108 falling petals across 280 scene rows. The document contains 31,528,272 bytes of placed GLBs, 382,546 mesh triangles and 349 primitives before culling or extra passes.

Stage retains PBR maps, moving branch shadows and the existing dawn post-process. Flowers travel with the lateral wood. This importer and final image shader do not expose per-instance vertex and depth shader hooks. Independent vertex flutter, live spring controls, extra shrub leaves and the reflected pond are specific to the standalone player. An optional future Stage integration would expose per-instance matrix textures, an absolute scene clock and matching color/depth vertex hooks with explicit disposal, plus an opt-in reflected render target. The engine is unchanged.

All original geometry, textures, placements, animation and rendered garden images are CC0 1.0. Code is MIT. Three.js and the Stage component retain their respective notices.
