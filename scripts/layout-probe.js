(() => {
 let frames = [];
 let shifts = [];
 let failures = new Set();
 let baseline;
 let last = '';
 let remaining = 0;
 let active = false;
 let segmentStart = 0;
 const typographyBaselines = new Map();
 let typography = [];
 const selectors = ['.header-space','.site-header','.header-inner','.brand','.desktop-nav','main','main h1','main > :first-child'];
 const fail = message => failures.add(message);
 const rounded = number => Math.round(number * 100) / 100;
 function output(done = false) {
  document.documentElement.setAttribute('data-layout-diagnostics', JSON.stringify({
   timeOrigin:performance.timeOrigin, frames, shifts, typography, failures:[...failures],
   result:failures.size ? 'failed' : done ? 'passed' : 'running'
  }));
  document.documentElement.setAttribute('data-layout-check-status', done ? 'done' : 'running');
  document.documentElement.setAttribute('data-layout-check-result', failures.size ? 'failed' : done ? 'passed' : 'running');
 }
 const supportsShifts = typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes.includes('layout-shift');
 if (supportsShifts) new PerformanceObserver(list => {
  for (const entry of list.getEntries()) {
   if (entry.startTime < segmentStart) continue;
   shifts.push({value:entry.value, input:entry.hadRecentInput, sources:entry.sources?.map(source => ({node:source.node?.className, from:source.previousRect.toJSON(), to:source.currentRect.toJSON()}))});
   if (!entry.hadRecentInput) fail('Unexpected visible layout shift');
  }
  output(!active);
 }).observe({type:'layout-shift', buffered:true});

 function inspect() {
  const header = document.querySelector('.site-header');
  const space = document.querySelector('.header-space');
  const main = document.querySelector('main');
  if (!header || !space || !main) {fail('Header, reserved space or main is missing');return;}
  const style = getComputedStyle(header);
  const rect = header.getBoundingClientRect();
  if (style.position !== 'fixed') fail(`Header position is ${style.position}`);
  if (Math.abs(rect.top) > 1) fail('Header left the top of the viewport');
  if (rect.height < 1 || style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) fail('Header is hidden');
  // View Transition snapshots own hit testing during swaps; test occlusion once settled.
  if (remaining === 1 && !document.querySelector('dialog[open]')) {
   const front = document.elementFromPoint(rect.left + rect.width / 2, Math.min(rect.height / 2, 60));
   if (front && !header.contains(front)) fail('Page content covers the header');
  }
  const position = {space:space.getBoundingClientRect().height, main:main.getBoundingClientRect().top + scrollY};
  baseline ??= position;
  if (Math.abs(position.space - baseline.space) > 1) fail('Reserved header space changed during scroll');
  if (Math.abs(position.main - baseline.main) > 1) fail('Main content moved inside the document');
 }
 function sample() {
  inspect();
  const state = {page:location.pathname,scrollY,fonts:document.fonts.status,rects:selectors.map(selector => {
   const rect = document.querySelector(selector)?.getBoundingClientRect();
   return rect ? [selector,rect.x,rect.y,rect.width,rect.height,rounded(rect.y + scrollY)] : [selector];
  })};
  const signature = JSON.stringify(state);
  if (signature !== last) {frames.push({t:Math.round(performance.now()),...state});last=signature;}
  if (--remaining > 0) {output();requestAnimationFrame(sample);return;}
  active = false;
  // Compare the same page after round trips, not just its final layout in isolation.
  typography = ['.brand-name','main h1','main h2','main p'].flatMap(selector => {
   const element = document.querySelector(selector);
   if (!element) return [];
   const style = getComputedStyle(element);
   return [[selector, style.fontFamily, style.fontSize, style.fontWeight, style.fontStyle, style.lineHeight, style.letterSpacing, style.marginTop, style.marginBottom]];
  });
  const typographyKey = `${location.pathname}:${innerWidth}:${innerHeight}`;
  const typographySignature = JSON.stringify(typography);
  const previous = typographyBaselines.get(typographyKey);
  if (previous && previous !== typographySignature) fail('Typography or text spacing changed after returning to the same page');
  else typographyBaselines.set(typographyKey, typographySignature);
  // Check settled behavior after CSS transitions and scroll restoration finish.
  const header = document.querySelector('.site-header');
  if (scrollY > 40 && header) {
   if (!header.classList.contains('is-compact')) fail('Header did not enter its compact state');
   const color = getComputedStyle(header).backgroundColor;
   if (color === 'transparent' || color === 'rgba(0, 0, 0, 0)') fail('Scrolled header has no solid background');
  }
  output(true);
 }
 function watch() {
  remaining = 90;
  if (active) return;
  active = true;
  output();
  requestAnimationFrame(sample);
 }
 function start() {
  frames = []; shifts = []; failures = new Set(); baseline = undefined; last = '';
  if (!supportsShifts) fail('Browser does not support Layout Shift measurements');
  watch();
 }
 document.addEventListener('keydown', event => {if (event.altKey && event.shiftKey && event.code === 'KeyL') start();});
 document.addEventListener('DOMContentLoaded', start);
 document.addEventListener('astro:after-swap', () => {segmentStart = performance.now();start();});
 window.addEventListener('scroll', watch, {passive:true});
 window.addEventListener('resize', start, {passive:true});
})();
