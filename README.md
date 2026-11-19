# Konbee documentation

The Fumadocs (Next.js) source for the Konbee documentation library. The website
provides readable guides, a docs sidebar, local full-text search, and an
original DOCX download at the end of each guide.

The source documents cover extraction architecture, Vision, Audio, the metric
registry, and the Nippon and Doritos manual reviews.

Site icon (browser tab / favicon) is `public/img/icon.png`. Light and dark nav
wordmarks live in `public/img/logo.png` and `public/img/logo-white.png`.

## Requirements

- Node.js 22+ and npm.
- Git access to this private repository.

## Clone, install and build

In PowerShell:

```powershell
git clone https://github.com/Manjula-Devi-01/Konbee_documentations.git
Set-Location .\Konbee_documentations
npm.cmd ci
npm.cmd run build
npm.cmd run serve
```

On other platforms, use `npm` in place of `npm.cmd`.

Open <http://localhost:3000>. Keep the terminal open
while using the local server; press **Ctrl+C** to stop it. On subsequent starts,
run `npm.cmd run serve` from the project directory to use the last build.

## Update an existing guide

1. Edit or replace its DOCX file under `docs/content-intelligence`.
2. Keep its registered filename, or update `scripts/documents.json` to match.
3. Stop the local server, run `npm.cmd run build`, then `npm.cmd run serve`.

Building converts the Word files, builds the static website and search index,
and verifies the generated pages against their source documents. Every source
body paragraph must remain in order, and table and image counts must match.

For live CSS and component editing, use `npm.cmd run start` (or `npm run dev`).
Word conversion runs when that command starts. Search indexes are produced
during a production build, so use **build + serve** when checking search or
final changes.

## Add a guide

1. Put the DOCX in its section folder under `docs/content-intelligence`.
2. Add an entry to `scripts/documents.json`, following the existing entries:
   `id`, `title`, `source`, `slug`, and `position`.
3. Add a link to the generated page in the section's overview MDX file under
   `content/docs`.
4. Add the page id to the matching folder `meta.json` under
   `content/docs`.
5. Run `npm.cmd run build`. The sidebar discovers the new page.

Generated pages are written from each entry's `slug` (for example
`/extraction/high-level-design` →
`content/docs/extraction/high-level-design.mdx`).

## Source files

| Purpose | Location |
| --- | --- |
| Original Word documents | `docs/content-intelligence/` |
| Section overview pages and sidebar meta | `content/docs/` |
| Guide registration, titles, routes and order | `scripts/documents.json` |
| DOCX conversion | `scripts/convert-documents.mjs` |
| Built-page content verification | `scripts/verify-document-pages.mjs` |
| Document body and DOCX button | `components/NativeDocument.tsx` |
| Shared styles and brand colors | `app/global.css` |
| Site identity, icon and nav logos | `lib/shared.ts`, `lib/layout.shared.tsx`, `app/icon.png`, `public/img/` |
| Reproducible dependencies | `package.json` and `package-lock.json` |

## Generated files

The repository tracks the original Word files and build source. The following
are generated automatically and excluded from Git:

- `node_modules/`, `.next/`, and `out/`.
- Converted guide `.mdx` files under the slug folders
  (`extraction/`, `vision/`, `audio/`, `metrics/`, `reviews/`).
- `data/articles/`, `public/downloads/`, and `document-conversion-report.json`.

Keep document-content changes in the DOCX sources. Conversion replaces generated
pages and article data. Local backup files, migration records, logs and editor
settings are also excluded.

## Publishing

`npm.cmd run serve` runs locally. To publish, build with the production website
address and upload the resulting `out` directory to your chosen host.

```powershell
npm.cmd run build
```

The static site is written to `out/`.
