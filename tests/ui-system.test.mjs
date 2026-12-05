import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';

const root=resolve(import.meta.dirname,'..');
function files(directory){return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(resolve(directory,entry.name)):[resolve(directory,entry.name)]);}
const sources=files(resolve(root,'src')).filter(path=>/\.(css|astro)$/.test(path));
const cssOf=path=>path.endsWith('.css')?readFileSync(path,'utf8'):[...readFileSync(path,'utf8').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(match=>match[1]).join('\n');
const isArt=path=>/\/(?:HeroWave|PomegranateLight)\.astro$/.test(path);

test('UI colors and absolute font sizes come from the token file',()=>{
 for(const path of sources){
  if(/\/(?:tokens|fonts)\.css$/.test(path)||isArt(path))continue;
  const css=cssOf(path).replace(/\/\*[\s\S]*?\*\//g,'');
  for(const [,property,value] of css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)){
   if(/(?:color|background|border|shadow|outline|fill|stroke)/.test(property))assert.doesNotMatch(value,/#(?:[\da-f]{3,8})\b|\brgba?\(|\bhsla?\(/i,`${relative(root,path)}: ${property} must use a color role`);
   if(property==='font-size')assert.doesNotMatch(value,/[\d.]+(?:px|rem|vw|vh)\b/,`${relative(root,path)}: select a typography token`);
   if(property==='font-family')assert.match(value,/^\s*var\(--/,`${relative(root,path)}: select a font token`);
  }
 }
});

test('page styles cannot redefine the typography of Heading',()=>{
 for(const path of sources.filter(path=>path.endsWith('.astro')&&!isArt(path))){
  for(const [,selector,body] of cssOf(path).matchAll(/([^{}]+)\{([^{}]*)\}/g)){
   if(/\bh[123]\b|\.ui-heading/.test(selector))assert.doesNotMatch(body,/(?:font-(?:size|family|weight|style)|line-height|letter-spacing)\s*:/,`${relative(root,path)}: Heading appearance belongs to ui.css`);
  }
 }
});

test('all UI custom properties have a source definition',()=>{
 const css=sources.filter(path=>!isArt(path)).map(cssOf).join('\n');
 const definitions=new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(match=>match[1]));
 for(const [,name] of css.matchAll(/var\(\s*(--[\w-]+)/g))assert.ok(definitions.has(name),`Missing UI token ${name}`);
 assert.doesNotMatch(css,/var\(--var\(/,'Malformed nested custom property');
});

test('every production page has one shared page heading',()=>{
 for(const path of files(resolve(root,'dist')).filter(path=>path.endsWith('.html'))){
  const html=readFileSync(path,'utf8');
  if(/http-equiv="refresh"/i.test(html))continue;
  const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main,`${path}: missing main`);
  const headings=[...main.matchAll(/<h1\b([^>]*)>/g)];
  assert.equal(headings.length,1,`${relative(root,path)}: one page title is required`);
  assert.match(headings[0][1],/ui-heading--page/,`${relative(root,path)}: use Heading as="h1"`);
 }
});
