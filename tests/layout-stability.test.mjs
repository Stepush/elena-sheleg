import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { headerStyleViolations } from './layout-rules.mjs';

const output = resolve(import.meta.dirname, '../dist');
function* htmlFiles(directory) {
 for (const entry of readdirSync(directory, { withFileTypes: true })) {
  const path = resolve(directory, entry.name);
  if (entry.isDirectory()) yield* htmlFiles(path);
  else if (entry.name.endsWith('.html')) yield path;
 }
}
const property = (rule, name) => rule.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`))?.[1].trim();
const assetPath = url => resolve(output, url.replace(/^\//, ''));

const covers = (range, code) => range.split(',').some(part => {
 const [first, last = first] = part.trim().replace(/^U\+/i, '').split('-');
 return code >= parseInt(first, 16) && code <= parseInt(last, 16);
});
let checkedPages = 0;

// Check the built pages: source-only checks miss dropped preloads and CSS bundling changes.
for (const path of htmlFiles(output)) {
 const html = readFileSync(path, 'utf8');
 if (/<meta[^>]+http-equiv="refresh"/i.test(html)) continue;
 checkedPages++;
 test(`${path.slice(output.length)}: stable fonts and fixed header`, () => {
  assert.match(html, /class="site-header(?:\s|")/, 'Every non-redirect page must include its header');
  assert.match(html, /class="header-space(?:\s|")/, 'The header must reserve page space from the initial HTML');
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(match => match[0]);
  const href = link => link.match(/href="([^"]+)"/)?.[1];
  const preloads = new Set(links.filter(link => /rel="preload"/.test(link) && /as="font"/.test(link)).map(href));
  const fontStyle = html.match(/<style\b[^>]*data-astro-transition-persist="site-fonts"[^>]*>([\s\S]*?)<\/style>/)?.[1];
  assert.ok(fontStyle?.includes('@font-face'), 'Keep font faces in a persistent head style across navigation');
  const css = fontStyle + '\n' + links.filter(link => /rel="stylesheet"/.test(link)).map(link => readFileSync(assetPath(href(link)), 'utf8')).join('\n');
  const faces = [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].map(match => match[1]);
  assert.ok(faces.length > 0, 'Font declarations must be present in the built CSS');
  for (const face of faces) {
   const family = property(face, 'font-family');
   assert.equal(property(face, 'font-display'), 'optional', `${family}: late font swaps move the header and content`);
   assert.ok(property(face, 'unicode-range'), `${family}: Cyrillic and Latin subsets must have explicit ranges`);
   const fontUrl = property(face, 'src')?.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
   assert.ok(fontUrl && preloads.has(fontUrl), `${family}: preload ${fontUrl} before first paint`);
   assert.ok(readFileSync(assetPath(fontUrl)).length > 0, `Missing font file ${fontUrl}`);
  }
  for (const [family, weight, style] of [['Manrope','400','normal'],['Manrope','500','normal'],['Cormorant Garamond','400','normal'],['Cormorant Garamond','400','italic']]) {
   const variants = faces.filter(face => property(face, 'font-family').replace(/[\"']/g, '') === family && property(face, 'font-weight') === weight && property(face, 'font-style') === style);
   for (const letter of ['Е', 'E', '1']) {
    assert.equal(variants.filter(face => covers(property(face, 'unicode-range'), letter.codePointAt(0))).length, 1, `${family} ${weight} ${style}: ${letter} must resolve to exactly one font subset`);
   }
  }
  assert.deepEqual(headerStyleViolations(css), [], 'Header CSS must stay fixed regardless of stylesheet order');
  assert.ok(!html.includes('/layout-diagnostics.js'), 'Do not ship temporary layout diagnostics');
 });
}

assert.ok(checkedPages > 0, "No built pages were checked; run the Astro build first");
