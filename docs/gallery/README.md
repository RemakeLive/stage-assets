# Stage Assets gallery

The website organizes published material by task. Catalog visibility in the editor stays independent of the website selection.

## Start with a model

Use **Assets** to search by name, ID, species, category or style. Expand the category row to see every filter, or sort by name, file size or triangle count. Click a thumbnail to load the 3D viewer. Escape returns focus to the opener. The adjacent download action works without loading WebGL.

| Previous homepage | New homepage |
| --- | --- |
| ![Before on desktop](before-desktop.webp) | ![After on desktop](desktop.webp) |
| ![Before on mobile](before-mobile.webp) | ![After on mobile](mobile.webp) |

[Inspect a model](preview.webp) · [Browse projects](projects.webp) · [Explore studios](studios.webp) · [Imported Hanami project in Stage](stage.webp)

## Find a project

- **Projects** opens a selected cut in Stage Engine. A download icon appears where the asset catalog supplies a self-contained Stage file. A compressed API payload is never offered as an editable document.
- **Projects → Project archive** keeps the other cuts searchable. All Stage URLs still use the original hash. For instance, the starter project [Engine build](https://remakelive.github.io/stage-engine/#engine) stays available.
- **Collections → Costa** and **Collections → Hanami** include the detailed workbenches, alternate downloads, shader ZIPs and offline tools. The original animal and detailed fauna collection links still work.
- **Studios** links to all nine tools. The local Coast Studio thumbnail comes from the gallery's own `recipes/coast.html?preset=sol&still` canvas, with controls hidden. The beach cover uses the published cove thumbnail. Archivo Latin uses the installed Fontsource package and ships with its [OFL](../../public/archivo-OFL.txt). Screenshots in this directory are review material, excluded from Pages.

## Editorial policy

New IDs from either directory automatically appear once in **More projects**, including sequences. Search matches title and ID. Change [the optional display lists](../../src/library.ts) to promote or archive a project. Reordering a list changes website placement. It does not change project files, API order or hashes.

| Placement | IDs | Reason |
| --- | --- | --- |
| Homepage rotation | `hanami-breeze-tour`, `costa-kiri-tour`, `costa-alto-tour`, `costa-sol-tour` | Distinct botanical, interior, construction and street scenes with wide renders and direct downloads. The rotation is manual. |
| Also in Projects | `three-shores`, `paper-flight`, `yoru`, `hanami-pond`, `nadir`, `costa-nido-tour`, `hanami-year-tour`, `costa-trazo-tour`, `costa-patio-tour`, `costa-lumbre-tour` | Multi-scene, paper, illustration, water, seasonal and architectural work with distinct visual subjects. |
| Archive · starters | `engine`, `impact`, `music`, `animation`, `overlay`, `presentation`, `webgl` | Focused teaching examples for individual effects, layouts or controls. |
| Archive · individual scenes | `beach-cove`, `beach-basalt`, `beach-cape` | Already presented together in Three Shores. The sequence needs the source projects. |
| Archive · earlier cuts | `costa`, `costa-tour`, `hanami`, `hanami-camera-tour`, `hanami-voxel-tour` | Alternate viewpoints and layouts of subjects covered in the selection. |
| Archive · studies | `costa-patio-lite-tour`, `costa-kiri-lite-tour`, `costa-trazo-lite-tour`, `costa-trazo-clay-tour` | Rehearsals and alternate materials duplicate the full edition's subject. Keep them for lighter devices and comparisons. |

No published files were retired. The seven v1 entries in both directories reference shared payloads. The 2D previews and Vue example sources are reviewed inputs. The separate Yoru preview has an independent download page. Removing them would break existing consumers. All raw GLB models remain discoverable, including simple construction pieces.

## Local review

Use the versions in the [development guide](../../README.md#development). Run `bun run build` and then `bun run build:api` before reviewing Projects. Development mode reads the generated API from `dist/api`. Production uses relative paths under `api`. Refresh both builds after editing project metadata.

```sh
bun run typecheck
bun run test:consumer
bun run test
bun run build
bun run build:api
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4191 --base=/stage-assets/
```

In a second terminal with Playwright Chromium installed, run the following.

```sh
export CATALOG_URL=http://127.0.0.1:4191/stage-assets/
node scripts/gallery-browser.mjs
node scripts/browser-test.mjs
node scripts/voxel-browser-test.mjs
```

The build checks ID coverage, the selected models, project and studio images, portable files and initial module preloads. The browser probe checks keyboard navigation, the download digest, both project lists, image decoding, narrow layouts, a legacy link and retry after an injected 503. A separate browser context injects an unknown shared ID into both directories to check discovery and deduplication. The original page only intercepts the final recovery check.
