# Konbee documentation

The complete Docusaurus source for the Konbee documentation library. The website
provides readable guides, horizontal category navigation, local full-text search
and an original DOCX download at the end of each guide.

The source documents cover extraction architecture, Vision, Audio, the metric
registry, and the Nippon and Doritos manual reviews.

## Requirements

- Node.js LTS and npm; the setup has been tested with Node.js 26.13.1.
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

Open <http://localhost:3000/docs/content-intelligence>. Keep the terminal open
while using the local server; press **Ctrl+C** to stop it. On subsequent starts,
run `npm.cmd run serve` from the project directory to use the last build.

## Update an existing guide

1. Edit or replace its DOCX file under `docs/content-intelligence`.
2. Keep its registered filename, or update `scripts/documents.json` to match.
3. Stop the local server, run `npm.cmd run build`, then `npm.cmd run serve`.

Building converts the Word files, builds the website and search index, and
verifies the generated pages against their source documents. Every source body
paragraph must remain in order, and table and image counts must match.

For live CSS and component editing, use `npm.cmd run start`. Word conversion
runs when that command starts. Search indexes are produced during a production
build, so use **build + serve** when checking search or final changes.

## Add a guide

1. Put the DOCX in its section folder under `docs/content-intelligence`.
2. Add an entry to `scripts/documents.json`, following the existing entries:
   `id`, `title`, `source`, `slug`, and `position`.
3. Add a link to the generated page in the section's overview Markdown file.
4. Run `npm.cmd run build`. The category navigation discovers the new page.

The generated filename is the DOCX basename with its leading numeric prefix
removed and `.docx` changed to `.mdx`.

## Source files

| Purpose | Location |
| --- | --- |
| Original Word documents and section overviews | `docs/content-intelligence/` |
| Guide registration, titles, routes and order | `scripts/documents.json` |
| DOCX conversion | `scripts/convert-documents.mjs` |
| Built-page content verification | `scripts/verify-document-pages.mjs` |
| Category structure | `sidebars.js` |
| Top category menus | `src/components/DocumentationNavigation/` |
| Page layout | `src/theme/DocRoot/Layout/` |
| Document body and DOCX button | `src/components/NativeDocument/` |
| Shared styles | `src/css/custom.css` |
| Site identity, search and deployment URL | `docusaurus.config.js` |
| Reproducible dependencies | `package.json` and `package-lock.json` |

## Generated files

The repository tracks the original Word files and build source. The following
are generated automatically and excluded from Git:

- `node_modules/`, `.docusaurus/`, and `build/`.
- Converted guide `.mdx` files inside the numbered document folders.
- `src/data/articles/` and `document-conversion-report.json`.

Keep document-content changes in the DOCX sources. Conversion replaces generated
pages and article data. Local backup files, migration records, logs and editor
settings are also excluded.

## Publishing

`npm.cmd run serve` runs locally. To publish, build with the production website
address and upload the resulting `build` directory to your chosen host.

Set `SITE_URL` to the actual hosted address. `SITE_BASE_URL` defaults to `/`; set
it to a path ending in `/` when the host serves the site from a subdirectory.
For example, in PowerShell before building:

```powershell
$env:SITE_URL = 'https://your-actual-site.example'
$env:SITE_BASE_URL = '/'
npm.cmd run build
```

Pushing to this private repository does not itself publish the website. Hosting
and any automatic deployment workflow are configured separately.
