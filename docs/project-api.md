# Editable project API

The Stage Engine gallery reads `GET /stage-assets/api/v2/projects.json` from the first-party Stage Assets Pages site. The index lists [editable Vue projects](../examples/), [reusable blocks](../examples/blocks/) and Stage 3D scenes. Earlier Stage 3D clients can keep using the data-only [v1 catalog](#version-1-scenes). The [full downloads](downloads.md) remain independent.

## Reproduce the Pages output

Run from the repository root with Node 24 and Bun 1.4.4.

```sh
bun ci
bun run test
bun run build
bun run build:api
```

Serve `dist` over HTTPS with anonymous GET access and CORS for the editor. Serve the gzip files as opaque binary without a gzip Content-Encoding header. The editor verifies the compressed bytes before decompression. Publish through the normal Pages workflow, with the producer deployed before enabling the v2 client.

For a Vue-only test fixture, use `bun ci` and `bun run build:2d` instead. This writes a v2 index without Stage 3D entries. Use a separate checkout or rerun `bun run build:api` before testing the complete site.

## Trust and review

**Version 2 includes executable Vue source.** Treat publication like a code change. The [publisher](../scripts/example-api.mjs) reads local recipes during the build and packages .vue files as UTF-8 strings. Review each recipe, component, dependency, sample signal, embedded asset and license. Reject private data, dynamic code loaders, network resources and credentials. Use embedded audio. The fixed HTTPS publisher and repository review are the trust boundary. A hash from the same server detects corruption but cannot establish authorship.

Consumers must restrict downloads to the configured publisher, refuse redirects, omit credentials and validate identifiers, sizes, SHA-256, envelopes and documents. Keep sources out of the editor's own JavaScript context. Stage Engine compiles with its existing compiler and runs the result in its isolated player. Payloads carry no compiled artifacts or module URLs. The first open requires network access. Browser caches may expire. Use **Save as JSON** for editing and **Export HTML** for standalone offline playback. Redistribute notices alongside downloaded files.

## Add a project

1. Pick a stable lowercase ID beginning with a letter, followed by letters, digits or hyphens (48 characters maximum). Preserve it across revisions. Its preview filename must be unique and cannot collide with an existing block or `yoru-preview.jpg`.
2. Add `examples/<id>/document.ts` with a default export of a source-bearing Stage document. Use `?raw` imports for Vue components. Optionally export `samples` for signal buttons and `start` for a starting document. See [Onda Corta](../examples/animation/document.ts), [Tribuna Sur](../examples/overlay/document.ts) and [Yoru](../examples/yoru/document.ts).
3. Add a row to [catalog.mjs](../examples/catalog.mjs) with bilingual category and description. The project name supplies its display title. Provide a 480 × 270 JPEG at `examples/previews/<id>.jpg` up to 512 KiB. Add a scene and time to [the thumbnail helper](../scripts/thumbnails.mjs) if using it.
4. Run `node scripts/example-api.mjs --inspect` and review the source change before copying the corresponding decoded JSON digest into [reviewed.json](../examples/reviewed.json). Keep unrelated pins intact. The build rejects unreviewed payload changes. These pins cover the whole envelope including signal samples, timeline, source, fonts and synthesized audio. The original entries were measured from [Stage Engine 613ced8](https://github.com/RemakeLive/stage-engine/tree/613ced8b46134ffcdcf578a926de3447ffc1c042/examples).
5. Run the checks above. Open the project in Stage Engine, play, edit a component, save and reopen the JSON, then test exported HTML offline. After publication and cache refresh, compatible new IDs appear in the gallery without an editor rebuild. Share `/stage-engine/#<id>`.

For a reusable block, add its Spanish title and optional signal to [blocks/catalog.ts](../examples/blocks/catalog.ts), its Vue source and layout to [blocks/index.ts](../examples/blocks/index.ts), and the English title to `blockTitles` in [catalog.mjs](../examples/catalog.mjs). Use an alphanumeric ID with a lowercase initial letter, maximum 48 characters, excluding Object prototype names. Supply `examples/previews/block-<id>.jpg`, review the corresponding `block-<id>` pin and test insertion into the editor.

## Wire format

The UTF-8 index is at most 64 KiB and contains `version: 2`, `projects` and `blocks`. Each list has at most 64 unique IDs. Labels contain `en` and `es` strings of 1–160 characters. Rows carry `id`, `title`, `thumbnail`, `file`, `encoding: "gzip"`, compressed `bytes`, decoded `jsonBytes` and `sha256` over the compressed file as 64 lowercase hex digits. Resolve only the exact filenames below. The hash identifies the payload revision.

| Entry | File and image | Decoded JSON |
| --- | --- | --- |
| Project, `editor: "stage-2d"` | `api/v2/<id>-<sha256>.bin` and `<id>.jpg` | `{version:1, document, samples, start?}` |
| Block, no editor | `api/v2/block-<id>-<sha256>.bin` and `block-<id>.jpg` | `{version:1, block}` |
| Project, `editor: "stage-3d"` | `api/v1/<id>-<sha256>.bin` and `<id>.webp` | Existing v1 scene data |

Projects include bilingual `description` and an integer `duration` from 16 to 3,600,000 milliseconds. Vue projects add bilingual `category` and allow `duration: null` for manual or open-ended playback. Timed sequences use the sum of chapter lengths. Other timed scenes use the longest duration. Blocks can include `signal` with a nonempty `name` of up to 128 characters and an object `data`. Block payloads contain title, Vue source, styles, layer and optional signal. Project limits are 12 MiB compressed and 32 MiB decoded. Block limits are 1 MiB compressed and 2 MiB decoded.

The publisher emits `api/v2/NOTICES.txt` for the MIT and OFL notices and `api/v2/yoru-preview.jpg` for the separate Yoru download page.

## Refresh thumbnails

Use a trusted local Stage Engine checkout with `bun ci`, `bun run build` and `bun run build:playground` completed. The helper uses that build's compiler and isolated capture page with the publisher's reviewed projects. Run from Stage Assets.

```sh
bun x --no-install playwright install --only-shell chromium
node scripts/thumbnails.mjs ../stage-engine
```

Inspect the JPEGs in `dist-pack/previews` and copy the desired images to `examples/previews`. Browser and GPU differences can affect rendering.

## Version 1 scenes

The v1 index at `/stage-assets/api/v1/projects.json` retains `version: 1` and a `projects` list of Stage 3D rows only. V2 includes those exact rows and refers to the same files. Costa, the original Hanami spring walk and the ten-fish pond montage are available. The larger [annual garden](hanami/year.md) uses its own editor.

For a new scene, add an original Stage project and compact WebP preview (up to 512 KiB) to the inputs of [project-api.mjs](../scripts/project-api.mjs). Supply a permanent project ID, localized title and description, image path, project bytes and reviewed source SHA-256. Use one looping scene starting on load, one Characters layer, no actors and embedded models. Test both API versions.

Decoded v1 JSON contains only `version` (1), `name`, integer `width` and `height` (1–4096), `background` (#RRGGBB), `duration` and `props`. Allowed props are empty `actors`, `shots` (1–1024), `objects` (1–2048), optional `lighting`, `atmosphere`, `atmosphereKeys` and `captions`. The reader validates these and supplies the local adapter. The v1 protocol never delivers component source, modules or executable shaders.
