import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { headerStyleViolations, ownedHeaderRules } from './layout-rules.mjs';
const fixed = '.site-header{position:fixed;inset:0 0 auto}';

test('reject the old conflicting rules in either stylesheet order', () => {
 for (const conflict of ['.site-header{position:relative}', '.header-home{position:absolute}']) {
  for (const css of [fixed + conflict, conflict + fixed]) assert.ok(headerStyleViolations(css).length > 0);
 }
});
test('reject a removed fixed declaration or a hidden header', () => {
 for (const css of ['', fixed + '.site-header{display:none}', fixed + '.site-header{visibility:hidden}', fixed + '.site-header{opacity:0}']) assert.ok(headerStyleViolations(css).length > 0);
});
test('reject containing blocks that make fixed positioning scroll with an ancestor', () => {
 for (const css of ['body{transform:translateZ(0)}', '.header-space{filter:blur(0)}', 'html{contain:paint}', 'body{will-change:transform}']) assert.ok(headerStyleViolations(fixed + css).length > 0);
});
test('reject shrinking page space with the compact header', () => {
 assert.ok(headerStyleViolations(fixed + '.is-compact~main{padding-top:80px}').length > 0);
 assert.ok(headerStyleViolations(fixed + '.is-compact .header-space{height:80px}').length > 0);
});
test('allow the header row to move without moving the page', () => {
 assert.deepEqual(headerStyleViolations(fixed + '.header-inner{transform:translateY(-16px)}.header-space{height:113px}'), []);
});
test('header layout has one stylesheet owner', () => {
 const src = resolve(import.meta.dirname, '../src');
 function scan(directory) {
  for (const entry of readdirSync(directory, {withFileTypes:true})) {
   const path = resolve(directory, entry.name);
   if (entry.isDirectory()) {scan(path);continue;}
   if (path === resolve(src, 'styles/header.css')) continue;
   if (!/\.(css|astro)$/.test(path)) continue;
   const text = readFileSync(path, 'utf8');
   const css = path.endsWith('.astro') ? [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(match=>match[1]).join('\n') : text;
   assert.equal(ownedHeaderRules(css).length, 0, `Move header layout rules from ${path} to src/styles/header.css`);
  }
 }
 scan(src);
});
