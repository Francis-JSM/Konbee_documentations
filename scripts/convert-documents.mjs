import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import {DOMParser} from '@xmldom/xmldom';
import {load} from 'cheerio';
import sanitizeHtml from 'sanitize-html';

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docsRoot = path.join(siteRoot, 'docs', 'content-intelligence');
const contentRoot = path.join(siteRoot, 'content', 'docs');
const articlesRoot = path.join(siteRoot, 'data', 'articles');
const downloadsRoot = path.join(siteRoot, 'public', 'downloads');
const catalog = JSON.parse(await fs.readFile(new URL('./documents.json', import.meta.url), 'utf8'));
const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const mathNamespace = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
const normalize = (value) => value.normalize('NFKC').replace(/\s+/gu, ' ').trim();
const parseXml = (value) => new DOMParser().parseFromString(value.replace(/^\uFEFF/, ''), 'text/xml');

function paragraphText(node) {
  if (node.namespaceURI === wordNamespace && node.localName === 't') return node.textContent;
  if (node.namespaceURI === wordNamespace && ['br', 'tab', 'cr'].includes(node.localName)) return ' ';
  return Array.from(node.childNodes || [], paragraphText).join('');
}

function readParagraphs(xml) {
  return Array.from(xml.getElementsByTagNameNS(wordNamespace, 'p'), paragraphText).filter((text) => normalize(text));
}

function escapeHeading(value) {
  const entities = {'<': '&lt;', '>': '&gt;', '{': '&#123;', '}': '&#125;'};
  return Array.from(value, (character) => {
    if (entities[character]) return entities[character];
    return '\\`*_[]#'.includes(character) ? '\\' + character : character;
  }).join('');
}

function slugToOutputPath(slug) {
  const normalized = slug.replace(/^\/+/, '').replace(/\/+$/, '');
  return path.join(contentRoot, `${normalized}.mdx`);
}

const plans = [];
const report = [];
for (const entry of catalog) {
  const sourcePath = path.resolve(docsRoot, entry.source);
  if (!sourcePath.startsWith(docsRoot + path.sep)) throw new Error(`Source outside the library: ${entry.source}`);
  const buffer = await fs.readFile(sourcePath);
  const zip = await JSZip.loadAsync(buffer);
  const xml = parseXml(await zip.file('word/document.xml').async('string'));
  if (xml.getElementsByTagNameNS(mathNamespace, 'oMath').length || xml.getElementsByTagNameNS(wordNamespace, 'altChunk').length) {
    throw new Error(`${entry.source} contains math or embedded content requiring a dedicated conversion.`);
  }

  const paragraphs = readParagraphs(xml);
  const tables = xml.getElementsByTagNameNS(wordNamespace, 'tbl').length;
  const drawings = xml.getElementsByTagNameNS(wordNamespace, 'drawing').length;
  const notes = [];
  for (const name of Object.keys(zip.files).sort()) {
    if (!/^word\/(header|footer)\d*\.xml$/.test(name)) continue;
    const part = parseXml(await zip.file(name).async('string'));
    for (const note of readParagraphs(part)) {
      if (!notes.some((existing) => normalize(existing) === normalize(note))) notes.push(note.trim());
    }
  }

  const converted = await mammoth.convertToHtml({buffer}, {
    styleMap: [
      "p[style-name='Title'] => p.docx-original-title:fresh",
      "p[style-name='Subtitle'] => p.docx-subtitle:fresh",
    ],
  });
  const html = sanitizeHtml(converted.value, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'sup', 'sub'],
    allowedAttributes: {
      '*': ['id', 'class'],
      a: ['href', 'name', 'id', 'title'],
      img: ['src', 'alt', 'width', 'height'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan', 'scope'],
      ol: ['start', 'type'],
      li: ['value'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {img: ['data']},
  });
  const $ = load(html);
  const audit = load(html);
  audit('br').replaceWith(' ');
  audit('p,li,td,th,h1,h2,h3,h4,h5,h6').append(' ');
  const renderedText = normalize(audit('body').text());
  const missing = paragraphs.filter((paragraph) => !renderedText.includes(normalize(paragraph)));
  if (missing.length || $('table').length !== tables || $('img').length !== drawings) {
    throw new Error(JSON.stringify({source: entry.source, missingParagraphs: missing.slice(0, 8), expectedTables: tables, actualTables: $('table').length, expectedImages: drawings, actualImages: $('img').length}));
  }

  const topLevelHeadings = $('body').children('h1,h2,h3,h4,h5,h6').toArray();
  const minimumLevel = topLevelHeadings.length ? Math.min(...topLevelHeadings.map((heading) => Number(heading.tagName.slice(1)))) : 1;
  const fragments = [];
  const lines = [];
  let currentHtml = '';
  let headingNumber = 0;
  const flushHtml = () => {
    if (!currentHtml.trim()) return;
    fragments.push(currentHtml);
    lines.push(`<NativeDocContent html={article.fragments[${fragments.length - 1}]} />`, '');
    currentHtml = '';
  };
  for (const element of $('body').contents().toArray()) {
    if (element.type === 'tag' && /^h[1-6]$/.test(element.tagName)) {
      flushHtml();
      const text = $(element).text().trim();
      const level = Math.min(6, Number(element.tagName.slice(1)) - minimumLevel + 2);
      const slug = normalize(text).toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-').slice(0, 100) || 'section';
      const id = `section-${++headingNumber}-${slug}`;
      // Keep Word bookmarks available for links within the original document.
      const bookmarks = $(element).find('[id]').toArray().map((node) => `<a id="${$(node).attr('id').replace(/"/g, '&quot;')}"></a>`).join('');
      if (bookmarks) {
        fragments.push(bookmarks);
        lines.push(`<NativeDocContent html={article.fragments[${fragments.length - 1}]} />`, '');
      }
      lines.push(`${'#'.repeat(level)} ${escapeHeading(text)} {/* #${id} */}`, '');
    } else {
      currentHtml += $.html(element);
    }
  }
  flushHtml();

  const article = {fragments, notes};
  const outputPath = slugToOutputPath(entry.slug);
  const downloadName = `${entry.id}.docx`;
  const downloadPath = path.join(downloadsRoot, downloadName);
  const downloadHref = `/downloads/${downloadName}`;
  const page = [
    '---',
    `title: ${JSON.stringify(entry.title)}`,
    '---',
    '',
    "import {NativeDocContent, SourceDocumentNotes, DocxDownload} from '@/components/NativeDocument';",
    `import article from '@/data/articles/${entry.id}.json';`,
    '',
    `{/* Source SHA-256: ${createHash('sha256').update(buffer).digest('hex')} */}`,
    '',
    ...lines,
    '<SourceDocumentNotes notes={article.notes} />',
    '',
    `<DocxDownload href={${JSON.stringify(downloadHref)}} />`,
    '',
  ].join('\n');
  plans.push({
    outputPath,
    page,
    articlePath: path.join(articlesRoot, `${entry.id}.json`),
    article,
    downloadPath,
    sourceBuffer: buffer,
  });
  report.push({
    id: entry.id,
    source: entry.source,
    page: path.relative(siteRoot, outputPath).replace(/\\/g, '/'),
    route: entry.slug,
    sha256: createHash('sha256').update(buffer).digest('hex'),
    paragraphs: paragraphs.length,
    missingParagraphs: missing.length,
    tables,
    images: drawings,
    headings: headingNumber,
    notes: notes.length,
    conversionMessages: converted.messages,
  });
}

await fs.mkdir(articlesRoot, {recursive: true});
await fs.mkdir(downloadsRoot, {recursive: true});
for (const plan of plans) {
  await fs.mkdir(path.dirname(plan.outputPath), {recursive: true});
  await fs.writeFile(plan.articlePath, JSON.stringify(plan.article), 'utf8');
  await fs.writeFile(plan.outputPath, plan.page, 'utf8');
  await fs.writeFile(plan.downloadPath, plan.sourceBuffer);
}
await fs.writeFile(path.join(siteRoot, 'document-conversion-report.json'), JSON.stringify({documents: report, allBodyParagraphsRetained: true, allTablesRetained: true, allImagesRetained: true}, null, 2) + '\n', 'utf8');
console.log(`Converted ${report.length} Word documents into full website pages; retained all ${report.reduce((sum, document) => sum + document.paragraphs, 0)} body paragraphs, ${report.reduce((sum, document) => sum + document.tables, 0)} tables and ${report.reduce((sum, document) => sum + document.images, 0)} images.`);
