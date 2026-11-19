import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {DOMParser} from '@xmldom/xmldom';
import {load} from 'cheerio';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const report = JSON.parse(await fs.readFile(path.join(site, 'document-conversion-report.json'), 'utf8'));
const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const normalize = (text) => text.normalize('NFKC').replace(/\s+/gu, ' ').trim();
function sourceText(node) {
  if (node.namespaceURI === ns && node.localName === 't') return node.textContent;
  if (node.namespaceURI === ns && ['tab', 'br', 'cr'].includes(node.localName)) return ' ';
  return Array.from(node.childNodes || [], sourceText).join('');
}

async function readBuiltPage(route) {
  const relative = route.replace(/^\//, '');
  const candidates = [
    path.join(site, 'out', `${relative}.html`),
    path.join(site, 'out', relative, 'index.html'),
  ];
  for (const candidate of candidates) {
    try {
      return await fs.readFile(candidate, 'utf8');
    } catch {
      // try next
    }
  }
  throw new Error(`Built page not found for ${route}`);
}

function articleRoot($) {
  const candidates = [
    $('#nd-page'),
    $('article'),
    $('[data-page-content]'),
    $('main'),
  ];
  for (const candidate of candidates) {
    if (candidate.length && candidate.find('.docx-content').length) return candidate.first();
  }
  return $.root();
}

let verifiedParagraphs = 0;
for (const document of report.documents) {
  const bytes = await fs.readFile(path.join(site, 'docs', 'content-intelligence', document.source));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), document.sha256, `${document.id}: Word source changed`);
  const zip = await JSZip.loadAsync(bytes);
  const xml = new DOMParser().parseFromString((await zip.file('word/document.xml').async('string')).replace(/^\uFEFF/, ''), 'text/xml');
  const paragraphs = Array.from(xml.getElementsByTagNameNS(ns, 'p'), sourceText).map(normalize).filter(Boolean);
  const html = await readBuiltPage(document.route);
  const $ = load(html);
  const article = articleRoot($);
  assert.ok(article.find('.docx-content').length > 0, `${document.id}: missing website article content`);
  assert.equal(article.find('.docx-content table').length, document.tables, `${document.id}: table count`);
  assert.equal(article.find('.docx-content img').length, document.images, `${document.id}: image count`);
  assert.equal(article.find('.docx-download-footer a[download]').length, 1, `${document.id}: DOCX button`);
  const download = article.find('.docx-download-footer').last();
  assert.ok(download.length === 1, `${document.id}: DOCX button must be present`);
  const followingText = normalize(download.nextAll().text());
  assert.equal(followingText, '', `${document.id}: DOCX button must be at the end`);
  assert.equal(article.find('iframe').length, 0, `${document.id}: article must not use an iframe`);
  const clone = load(`<div>${article.html()}</div>`);
  clone('header,.docx-source-metadata,.docx-download-footer,.hash-link,nav,aside,button,script,style').remove();
  clone('br').replaceWith(' ');
  clone('p,li,td,th,h1,h2,h3,h4,h5,h6').append(' ');
  const text = normalize(clone.root().text());
  let cursor = 0;
  for (const paragraph of paragraphs) {
    const offset = text.indexOf(paragraph, cursor);
    assert.ok(offset >= 0, `${document.id}: missing or out-of-order paragraph: ${paragraph.slice(0, 160)}`);
    cursor = offset + paragraph.length;
    verifiedParagraphs++;
  }
}

const searchRaw = await fs.readFile(path.join(site, 'out', 'api', 'search'), 'utf8');
const searchPayload = JSON.parse(searchRaw);
assert.ok(searchPayload, 'The full-text search index was not generated');

const searchIds = searchPayload?.internalDocumentIDStore?.internalIdToId;
assert.ok(Array.isArray(searchIds) && searchIds.length, 'The full-text search index was not generated');
assert.ok(
  searchIds.every((id) => {
    const value = String(id);
    return (
      value === '/' ||
      /^\/-\d+$/.test(value) ||
      value.startsWith('/extraction') ||
      value.startsWith('/vision') ||
      value.startsWith('/audio') ||
      value.startsWith('/metrics') ||
      value.startsWith('/reviews') ||
      value.startsWith('/metric-engine')
    );
  }),
  'Search includes unrelated starter content',
);

for (const document of report.documents) {
  assert.ok(
    searchIds.some((id) => id === document.route || String(id).startsWith(`${document.route}-`)),
    `${document.id}: not in the search index`,
  );
}
console.log(`Verified all ${verifiedParagraphs} Word body paragraphs in order in ${report.documents.length} static website pages, with original tables, images and DOCX buttons. Full-text search indexes all guides.`);
