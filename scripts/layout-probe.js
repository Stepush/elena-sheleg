(() => {
 let frames = [];
 let last = '';
 let recording = 0;
 let shifts = [];
 const output = () => document.documentElement.setAttribute('data-layout-diagnostics', JSON.stringify({timeOrigin:performance.timeOrigin,frames,shifts}));
 new PerformanceObserver(list => {
  for (const entry of list.getEntries()) shifts.push({value:entry.value, input:entry.hadRecentInput, sources:entry.sources?.map(s => ({node:s.node?.className, from:s.previousRect.toJSON(), to:s.currentRect.toJSON()}))});
  output();
 }).observe({type:'layout-shift', buffered:true});
 function start() {
  const id = ++recording;
  document.documentElement.setAttribute('data-layout-check-status', 'running');
  frames = []; shifts = []; last = '';
  let count = 0;
  function sample() {
   if (id !== recording) return;
   const selectors = ['.header-space','.site-header','.header-inner','.brand','.desktop-nav','main','main h1','main > :first-child'];
   const state = {page:location.pathname,scrollY,fonts:document.fonts.status,rects:selectors.map(s=>{const el=document.querySelector(s); const r=el?.getBoundingClientRect();return r ? [s,r.x,r.y,r.width,r.height,Math.round((r.y + scrollY) * 100) / 100] : [s];})};
   const signature = JSON.stringify(state);
   if (signature !== last) {frames.push({t:Math.round(performance.now()),...state});last=signature;output();}
   if (++count < 90) requestAnimationFrame(sample);
   else document.documentElement.setAttribute('data-layout-check-status', 'done');
  }
  requestAnimationFrame(sample);
 }
 document.addEventListener('keydown', event => {
  if (event.altKey && event.shiftKey && event.code === 'KeyL') start();
 });
 document.addEventListener('DOMContentLoaded',start);
 document.addEventListener('astro:after-swap', start);
})();
