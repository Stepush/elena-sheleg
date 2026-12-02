import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {stableStyleReload} from '../scripts/stable-style-reload.mjs';

for (const path of ['pages/about.astro','styles/global.css','styles/header.css','styles/fonts.css']) {
 test(`invalidate SSR and client CSS before reloading after ${path}`, () => {
  const events=[];
  const server={environments:{
   ssr:{moduleGraph:{invalidateAll(){events.push('ssr');}}},
   client:{moduleGraph:{invalidateAll(){events.push('client');}}}
  },ws:{send(message){events.push(message);}}};
  const plugin=stableStyleReload();
  assert.equal(plugin.apply,'serve');
  assert.equal(plugin.handleHotUpdate.order,'post');
  assert.deepEqual(plugin.handleHotUpdate.handler({file:fileURLToPath(new URL(`../src/${path}`,import.meta.url)),server}),[]);
  assert.deepEqual(events,['ssr','client',{type:'full-reload'}]);
 });
}

test('leave unrelated edits to the normal hot update pipeline',()=>{
 const plugin=stableStyleReload();
 for(const path of ['../src/data/site.ts','../tests/example.css']) {
  assert.equal(plugin.handleHotUpdate.handler({file:fileURLToPath(new URL(path,import.meta.url)),server:{}}),undefined);
 }
});
