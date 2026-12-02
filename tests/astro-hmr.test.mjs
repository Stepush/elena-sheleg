import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const astroRoot = dirname(require.resolve('astro/package.json'));
const { handleHotUpdate } = await import(pathToFileURL(resolve(astroRoot, 'dist/vite-plugin-astro/hmr.js')));

test('Astro invalidates stale CSS when markup and styles change together', async () => {
 const file = '/src/pages/about.astro';
 const metadata = new Map([[file, {
  originalCode: '<h1>Before</h1><style>h1{font-size:96px}</style>',
  css: [{ code: 'h1{font-size:96px}', dependencies: [] }]
 }]]);
 await handleHotUpdate({
  file,
  read: async () => '<h1>After</h1><style>h1{font-size:72px}</style>',
  modules: []
 }, {
  logger: { debug() {} },
  compile() { throw new Error('Mixed edits should invalidate metadata, not compile partial CSS'); },
  astroFileToCompileMetadata: metadata
 });
 assert.equal(metadata.has(file), false, 'The next style request must compile fresh CSS instead of returning the old 96px rule');
});

test('Astro still refreshes CSS-only edits without a full reload', async () => {
 const file = '/src/pages/about.astro';
 const metadata = new Map([[file, { originalCode: '<h1>Same</h1><style>h1{font-size:96px}</style>', css: [] }]]);
 const styleModule = { id: `${file}?astro&type=style&index=0&lang.css` };
 const source = '<h1>Same</h1><style>h1{font-size:72px}</style>';
 const updates = await handleHotUpdate({file, read: async () => source, modules: [styleModule]}, {
  logger: { debug() {} },
  compile: async (code, filename) => metadata.set(filename, {originalCode: code, css: [{code:'h1{font-size:72px}', dependencies:[]}]}),
  astroFileToCompileMetadata: metadata
 });
 assert.deepEqual(updates, [styleModule]);
 assert.equal(metadata.get(file).originalCode, source);
});
