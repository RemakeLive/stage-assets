# Editable project API v1

The Stage 3D gallery reads `GET /stage-assets/api/v1/projects.json` on the Stage Assets Pages host. Publish the API before enabling the gallery. The existing [full downloads](downloads.md) still work independently. The catalog starts with the Costa tour and Hanami's light spring walk. The [annual garden](https://github.com/RemakeLive/stage-assets/tree/20894cae81d0bb86d22687b95fb58c61450297d4/docs/hanami) has a separate editor.

## Reproduce the Pages output

Run in a fresh checkout with Bun 1.4.4 and Node 22. The tests generate the portable Costa downloads before Vite copies them. Hanami lives on a different branch, so the build reads a fixed tree without switching branches or committing duplicate models.

```sh
bun ci
bun run test
bun run build
rev=20894cae81d0bb86d22687b95fb58c61450297d4
git fetch --no-tags --depth=1 origin "$rev"
mkdir .hanami
git archive "$rev" scripts sdk public/assets/catalog.json 'public/assets/hanami-*.glb' public/assets/hanami-park.webp | tar -x -C .hanami
bun run build:api
```

Inspect `dist/api/v1/projects.json`. Serve the entire directory together over HTTPS with anonymous GET access. If the editor has a different origin, allow its origin with CORS. Serve the gzip files as opaque binary, without a gzip Content-Encoding header. The client verifies the bytes before decompression.

## Add a project

1. Prepare an original, redistributable Stage project. Use version 1, one looping scene starting on load, one Characters layer, no actors and embedded models. Include at least one camera shot and one object. Check assets and notices before publication. Use a compact WebP preview (up to 512 KiB).
2. Add a row to `entries` in [project-api.mjs](../scripts/project-api.mjs). Supply a permanent lowercase ID starting with a letter, using letters, digits and hyphens (48 characters maximum). Supply `title` and `description` in English and Spanish (keys `en` and `es`, 1–160 characters each), a repository-relative `image`, project bytes in `data`, and the reviewed source JSON's SHA-256 in `expected` (run `sha256sum my.stage.json`). Review the scene again before changing this pin.
3. Run the build and tests above. Check the new ID in the Stage Engine browser smoke test and review the scene. Publish through the ordinary Pages workflow. Compatible new IDs require no Stage Engine rebuild. An incompatible editor or payload needs a new protocol version.

## Wire format

The UTF-8 index has `version: 1` and an ordered `projects` array of up to 64 unique IDs, at most 64 KiB total. Each row carries the ID, both localized fields, `editor: "stage-3d"`, duration in integer milliseconds (16–3,600,000), `encoding: "gzip"`, `bytes` (compressed, up to 12 MiB), `jsonBytes` (up to 32 MiB) and `sha256` (64 lowercase hex digits over the compressed body). Resolve only sibling filenames `thumbnail = <id>.webp` and `file = <id>-<sha256>.bin`. The digest identifies a revision and detects corruption. Trust comes from the configured HTTPS publisher.

The decompressed JSON contains only `version` (1), `name`, integer `width` and `height` (1–4096), `background` (#RRGGBB), `duration` and `props`. Allowed props are empty `actors`, `shots` (up to 1024), `objects` (up to 2048), optional `lighting`, `atmosphere`, `atmosphereKeys` and `captions`. The client validates these with its own scene reader and supplies its own adapter. The protocol has no remote code, module or arbitrary download URL field.
