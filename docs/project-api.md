# Editable project API

The Stage Engine gallery reads `GET /stage-assets/api/v2/projects.json` from the first-party Stage Assets Pages site. The index lists [editable Vue projects](../examples/), [reusable blocks](../examples/blocks/) and legacy Stage 3D scenes. Its optional `tours` field points to [all editable tours](#editable-tours). Earlier Stage 3D clients can keep using the data-only [v1 catalog](#version-1-scenes). The [full downloads](downloads.md) remain independent.

## Reproduce the Pages output

Run from the repository root with Node 24, Bun 1.4.4 and GNU tar (`gtar` on macOS).

```sh
bun ci
bun run test
bun run build
bun run build:api
```

`build:api` checks the complete site against a 970,000,000-byte budget. It reports the sum of the unpacked files and the size of the uncompressed tar archive produced with the [Pages Linux packaging command](https://github.com/actions/upload-pages-artifact/blob/v3/action.yml). Both must fit. Allow about 1 GB of temporary space for this check.

Serve `dist` over HTTPS with anonymous GET access and CORS for the editor. Serve the gzip files as opaque binary without a gzip Content-Encoding header. The editor verifies the compressed bytes before decompression. Publish through the normal Pages workflow, with the producer deployed before enabling the v2 client.

For a Vue-only test fixture, use `bun ci` and `bun run build:2d` instead. This writes a v2 index without Stage 3D entries. Use a separate checkout or rerun `bun run build:api` before testing the complete site.

## Trust and review

**Version 2 includes executable Vue source.** Treat publication like a code change. The [publisher](../scripts/example-api.mts) reads local recipes during the build and packages .vue files as UTF-8 strings. Review each recipe, component, dependency, sample signal, embedded asset and license. Reject private data, dynamic code loaders, network resources and credentials. Use embedded audio. The fixed HTTPS publisher and repository review are the trust boundary. A hash from the same server detects corruption but cannot establish authorship.

Consumers must restrict downloads to the configured publisher, refuse redirects, omit credentials and validate identifiers, sizes, SHA-256, envelopes and documents. Keep sources out of the editor's own JavaScript context. Stage Engine compiles with its existing compiler and runs the result in its isolated player. Payloads carry no compiled artifacts or module URLs. The first open requires network access. Browser caches may expire. Use **Save as JSON** for editing and **Export HTML** for standalone offline playback. Redistribute notices alongside downloaded files.

## Add a project

1. Pick a stable lowercase ID beginning with a letter, followed by letters, digits or hyphens (48 characters maximum). Preserve it across revisions. Its preview filename must be unique and cannot collide with an existing block or `yoru-preview.jpg`.
2. Add `examples/<id>/document.ts` with a default export of a source-bearing Stage document. Use `?raw` imports for Vue components. Optionally export `samples` for signal buttons and `start` for a starting document. See [Onda Corta](../examples/animation/document.ts), [Tribuna Sur](../examples/overlay/document.ts) and [Yoru](../examples/yoru/document.ts).
3. Add a row to [catalog.mts](../examples/catalog.mts) with bilingual category and description. The project name supplies its display title. Provide a 480 × 270 JPEG at `examples/previews/<id>.jpg` up to 512 KiB. Add a scene and time to [the thumbnail helper](../scripts/thumbnails.mts) if using it.
4. From the repository root, run `bun run compile`, then `node scripts/example-api.mjs --inspect` and review the source change before copying the corresponding decoded JSON digest into [reviewed.json](../examples/reviewed.json). Keep unrelated pins intact. The build rejects unreviewed payload changes. These pins cover the whole envelope including signal samples, timeline, source, fonts and synthesized audio. The original entries were measured from [Stage Engine 613ced8](https://github.com/RemakeLive/stage-engine/tree/613ced8b46134ffcdcf578a926de3447ffc1c042/examples).
5. Run the checks above. Open the project in Stage Engine, play, edit a component, save and reopen the JSON, then test exported HTML offline. After publication and cache refresh, compatible new IDs appear in the gallery without an editor rebuild. Share `/stage-engine/#<id>`.

For a reusable block, add its Spanish title and optional signal to [blocks/catalog.ts](../examples/blocks/catalog.ts), its Vue source and layout to [blocks/index.ts](../examples/blocks/index.ts), and the English title to `blockTitles` in [catalog.mts](../examples/catalog.mts). Use an alphanumeric ID with a lowercase initial letter, maximum 48 characters, excluding Object prototype names. Supply `examples/previews/block-<id>.jpg`, review the corresponding `block-<id>` pin and test insertion into the editor.

## Wire format

The UTF-8 index is at most 64 KiB and contains `version: 2`, `projects` and `blocks`. Each list has at most 64 unique IDs. Labels contain `en` and `es` strings of 1–160 characters. Rows carry `id`, `title`, `thumbnail`, `file`, `encoding: "gzip"`, compressed `bytes`, decoded `jsonBytes` and `sha256` over the compressed file as 64 lowercase hex digits. Resolve only the exact filenames below. The hash identifies the payload revision.

| Entry | File and image | Decoded JSON |
| --- | --- | --- |
| Project, `editor: "stage-2d"` | `api/v2/<id>-<sha256>.bin` and `<id>.jpg` | `{version:1, document, samples, start?}` |
| Block, no editor | `api/v2/block-<id>-<sha256>.bin` and `block-<id>.jpg` | `{version:1, block}` |
| Project, `editor: "stage-3d"` | `api/v1/<id>-<sha256>.bin` and `<id>.webp` | Existing v1 scene data |

Projects include bilingual `description` and an integer `duration` from 16 to 3,600,000 milliseconds. Vue projects add bilingual `category` and allow `duration: null` for manual or open-ended playback. Timed sequences use the sum of chapter lengths. Other timed scenes use the longest duration. Blocks can include `signal` with a nonempty `name` of up to 128 characters and an object `data`. Block payloads contain title, Vue source, styles, layer and optional signal. Project limits are 12 MiB compressed and 32 MiB decoded. Block limits are 1 MiB compressed and 2 MiB decoded.

The publisher emits `api/v2/NOTICES.txt` for the MIT and OFL notices and `api/v2/yoru-preview.jpg` for the separate Yoru download page.

## Editable tours

When `tours` is exactly `"tours.json"`, fetch `/stage-assets/api/v2/tours.json` from the same publisher. This UTF-8 directory has `version: 2` and a `projects` array of Stage 3D entries. Apply the same 64 KiB index limit and 64-project combined limit. Replace the Stage 3D list with these rows while retaining the Vue projects and blocks. Keep the original list if the supplement is unavailable. Request payloads and model files only when opening a project.

The [publisher](../scripts/project-api.mts) derives the directory from every project in [the portable catalog](../public/assets/catalog.json) and additional generated scenes. It checks the source length and SHA-256 before extracting scene data. The 17 catalog tours plus the sunrise and pond variants, three beach projects and Paper Flight make 23 entries. The original `costa-tour` and the sunrise variant `costa` are distinct. The spring study `hanami-light-tour` retains the existing ID `hanami`. The pond variant keeps `hanami-pond`.

Each portable catalog row carries `tour: {id, name}` in the supplement. Use these original values for search and lookup alongside the editor ID and localized titles. The additional generated scenes omit `tour`.

Rows without `format` use the same v1 filenames, paths and bytes as before. These rows may carry `credits.characters` with the original adapter URL and MIT license. Treat credits as attribution text.

Rows with `format: "models-v2"` use `api/v2/<id>-<sha256>.bin` and `api/v2/<id>.webp`. The compressed limit is 24 MiB. Limit decoded and expanded JSON to 48 MiB each. The decoded object contains `version: 2`, the same scene fields as v1, `models`, optional `credits` and optional `grade`. The [encoder](../scripts/tour-api.mts) matches the exact version, varying and fragment of a [known effect](../scripts/hanami/grade.mjs). It emits only the original name and a preset of `diffusion` or `paper`. Unknown effects fail the build. Use the editor's own effect implementations.

Use the supplemental row’s optional `layerName` as the editable layer label. The project keeps its localized menu title.

Each model object's zero-based `modelIndex` selects a unique GLB in `models`. Keep every instance's ID, hierarchy, transform and keyframes. A table entry is either a base64 string or a reference containing `file`, `bytes` and `sha256`. For each reference, accept only a filename matching `/^(?:[a-z0-9]+-)*[a-z0-9]+\.glb$/`. Fetch the raw binary from `/stage-assets/assets/<file>` using the fixed publisher. Verify the length and SHA-256 before converting to base64. The row's `assetBytes` equals the sum of all referenced file lengths, including zero when all models are inline. The transfer total is `bytes + assetBytes`.

Share at most 16 files per project. Among identical gallery models of at least 128 KiB, the publisher prioritizes the largest gzip-compressed base64 strings to reduce the package size. Enforce 8 MiB per decoded GLB and 32 MiB across all placements, counting repeated instances. Restore each model object's `glb` and remove `modelIndex` when creating the editable document. This keeps saved projects self-contained.

### Add a tour

The supplemental row can include a version 1 `outdoors` setting. Apply it to the selected scene's base `props.atmosphere.outdoors` before validating the resulting scene. Never overwrite an authored setting. The Costa harbor, cherry blossom walk, pond and three beaches use checked GLB material slots for planar reflections. Costa also hides its painted dome. The original v1 downloads and their digests remain available to earlier readers.

Add a reviewed portable project to the existing [download generators](../scripts/downloads.mts) and update the catalog with its stable ID, name, duration, camera shot count, file, byte length and digest. Use a single looping Characters layer with embedded models. Provide a WebP at `public/assets/<file-stem>.webp` up to 512 KiB. Variant names can share a parent image. The publisher also checks the medium preview when the original is too large. Run the production build and API checks above. The tests compare the directory IDs with the independent catalog and reconstruct every project, including reusable models, camera keys, object tracks and grades.

## Refresh thumbnails

Use a trusted local Stage Engine checkout with `bun ci`, `bun run build` and `bun run build:playground` completed. The helper uses that build's compiler and isolated capture page with the publisher's reviewed projects. Run from Stage Assets.

```sh
bun run compile
bun x --no-install playwright install --only-shell chromium
node scripts/thumbnails.mjs ../stage-engine
```

Inspect the JPEGs in `dist-pack/previews` and copy the desired images to `examples/previews`. Browser and GPU differences can affect rendering.

## Version 1 scenes

The v1 index at `/stage-assets/api/v1/projects.json` retains `version: 1` and a `projects` list of Stage 3D rows only. The main v2 index includes those exact rows and refers to the same files. Costa, the original Hanami spring walk and the ten-fish pond montage remain available. The larger [annual garden](hanami/year.md) appears in the supplemental tour directory.

Decoded v1 JSON contains only `version` (1), `name`, integer `width` and `height` (1–4096), `background` (#RRGGBB), `duration` and `props`. Allowed props are empty `actors`, `shots` (1–1024), `objects` (1–2048), optional `lighting`, `atmosphere`, `atmosphereKeys` and `captions`. The reader validates these and supplies the local adapter. The v1 protocol never delivers component source, modules or executable shaders.

### Paper Flight · Vize

Search **Project → Examples** for `paper-flight` to open this independent 22-second study at 1920 × 1080. Select the paper airplane to inspect its folding animation, orbit the model to see the blank reverse or edit the camera keys. In compatible editors, choose **Enable audio** to hear the original sound effects. Earlier readers can open the silent scene. See the [scene recipe](../scripts/paper-flight/project.mts) and [local rebuild instructions](paper-flight/README.md#rebuild).

### Optional synchronized audio

Only a standalone v1 scene can use the optional `audio` reference in its `api/v2/tours.json` row. Keep both base indexes and the compressed scene unchanged when adding or updating audio. The supplement carries exactly `{file, bytes, sha256}` for the MP3 at `api/v2/<id>-<sha256>.mp3`. Eligible scenes have no `format`, run for at most 120 seconds and are independent of sequence chapters. Allow up to 8 MiB for the MP3 and 12 MiB for the compressed scene and audio together.

Review the recording and pin its full SHA-256 in [the publisher](../scripts/project-api.mts). Use a single MPEG-1 Layer III stream at 32, 44.1 or 48 kHz with an optional plain ID3v2.3 or ID3v2.4 tag up to 64 KiB. The publisher checks complete frames and allows three frames for encoder delay, headers and padding. On open, the editor verifies the bytes and embeds a looping `soundtrack` clip at time zero. Check the join by ear, seek, save and reopen the JSON, then test exported HTML offline.

## Beach examples

Choose **Project → Examples**, search for a title or ID and select its card. Each link opens the editable 1920 × 1080 project. Use **Save as JSON** to keep editing and **Export HTML** for offline playback.

| Project | ID | Setting |
| --- | --- | --- |
| [Anse de Jade](https://remakelive.github.io/stage-engine/#beach-cove) | `beach-cove` | Turquoise shallows and palms |
| [Raven Sound](https://remakelive.github.io/stage-engine/#beach-basalt) | `beach-basalt` | Black sand and basalt columns |
| [Ponta Rubra](https://remakelive.github.io/stage-engine/#beach-cape) | `beach-cape` | Ochre cliffs at sunset |

The [generator](../scripts/coast/beaches.mts) uses the Coast Studio location, terrain, vegetation and camera recipes with the lighter geometry budget. It creates separate GLBs for sand, cliffs, vegetation, water and the moving foam strip. Camera cuts at 8 and 16 seconds switch from shore to waterline to aerial. The 24-second sequence repeats with a cut back to shore. The procedural geometry and textures are CC0 and the generator is MIT.

Stage applies the supplemental `outdoors` data to animate cloud cover, sunlight, ripples and planar reflections. Older v1 readers retain the camera and foam tracks with static sky and sea materials. Depth colour and wet sand are baked into the geometry. Coast Studio's custom refraction and caustics shader stays in the standalone viewer. No executable effects are downloaded from the catalog.

To check a local Pages build, point the editor at the built API, open each card and seek to 1.5, 9.6 and 17.5 seconds. Rename a model, undo and redo, then reopen the saved JSON and play the exported HTML offline. Check for the same three views and the sea binding in `props.atmosphere.outdoors.water`.

## Optional discovery fields in v2

Vue rows in `projects.json` and scene rows in `tours.json` can include either field independently. Both are display hints. They leave v1, package checksums, thumbnails, credits and the source documents unchanged. The sibling `sequences` array in `tours.json` carries its own display hints. The [Three Shores](beaches/README.md) recipe omits directory hints from embedded chapter references so that changes to discovery metadata preserve its digest.

| Field | Meaning |
| --- | --- |
| `dimensions` | Original canvas width and height, each a finite number in [1, 16384]. Compute the aspect ratio from the pair. |
| `tags` | Up to 12 unique labels sorted by stable ASCII ID. Each label has `id` matching `^[a-z][a-z0-9-]{0,31}$` and trimmed `en` and `es` text of 1–40 characters without ASCII controls. |

The publisher derives tags from scene count, audio clips, sample signals, camera keys, models, shader packs and outdoor settings. Voxel style requires a matching catalog GLB hash. A Vue recipe may add curated topics in `examples/catalog.mts`, for example `tags: [{id:'topic-mechanics', en:'Mechanics', es:'Mecánica'}]`. Use the same translations for an ID across projects. Unknown facts may be omitted. A missing tag does not imply that the editor lacks a capability.

Publish this index first, then the Studio filter UI. Older v2 readers ignore the new fields. New readers must accept mixed revisions and missing hints during rollout.
