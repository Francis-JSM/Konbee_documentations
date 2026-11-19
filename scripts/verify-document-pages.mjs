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

let verifiedParagraphs = 0;
for (const document of report.documents) {
  const bytes = await fs.readFile(path.join(site, 'docs', 'content-intelligence', document.source));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), document.sha256, `${document.id}: Word source changed`);
  const zip = await JSZip.loadAsync(bytes);
  const xml = new DOMParser().parseFromString((await zip.file('word/document.xml').async('string')).replace(/^\uFEFF/, ''), 'text/xml');
  const paragraphs = Array.from(xml.getElementsByTagNameNS(ns, 'p'), sourceText).map(normalize).filter(Boolean);
  const html = await fs.readFile(path.join(site, 'build', document.route, 'index.html'), 'utf8');
  const $ = load(html);
  const article = $('.theme-doc-markdown');
  assert.equal(article.length, 1, `${document.id}: missing website article`);
  assert.equal(article.find('.docx-content table').length, document.tables, `${document.id}: table count`);
  assert.equal(article.find('.docx-content img').length, document.images, `${document.id}: image count`);
  assert.equal(article.find('.docx-download-footer a[download]').length, 1, `${document.id}: DOCX button`);
  assert.ok(article.children().last().hasClass('docx-download-footer'), `${document.id}: DOCX button must be at the end`);
  assert.equal(article.find('iframe').length, 0, `${document.id}: article must not use an iframe`);
  article.find('header,.docx-source-metadata,.docx-download-footer,.hash-link').remove();
  article.find('br').replaceWith(' ');
  article.find('p,li,td,th,h1,h2,h3,h4,h5,h6').append(' ');
  const text = normalize(article.text());
  let cursor = 0;
  for (const paragraph of paragraphs) {
    const offset = text.indexOf(paragraph, cursor);
    assert.ok(offset >= 0, `${document.id}: missing or out-of-order paragraph: ${paragraph.slice(0, 160)}`);
    cursor = offset + paragraph.length;
    verifiedParagraphs++;
  }
}

const indexes = (await fs.readdir(path.join(site, 'build'))).filter((name) => /^search-index.*\.json$/.test(name));
assert.ok(indexes.length, 'The full-text search index was not generated');
const searchDocuments = [];
for (const name of indexes) {
  const groups = JSON.parse(await fs.readFile(path.join(site, 'build', name), 'utf8'));
  searchDocuments.push(...groups.flatMap((group) => group.documents));
}
for (const document of report.documents) {
  assert.ok(searchDocuments.some((entry) => entry.u === document.route), `${document.id}: not in the search index`);
}
assert.ok(searchDocuments.every((entry) => entry.u.startsWith('/docs/content-intelligence')), 'Search includes unrelated starter content');
console.log(`Verified all ${verifiedParagraphs} Word body paragraphs in order in ${report.documents.length} static website pages, with original tables, images and DOCX buttons. Full-text search indexes all guides.`);
