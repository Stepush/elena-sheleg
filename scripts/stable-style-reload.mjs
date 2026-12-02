import { fileURLToPath } from 'node:url';

// Astro 6 can keep old virtual SSR CSS after CSS-only HMR. A full invalidation
// and page reload keep rendered HTML, scoped styles, and Vite's style nodes in sync.
export function stableStyleReload() {
 const sourceDirectory = fileURLToPath(new URL('../src/', import.meta.url));
 return {
  name: 'site:stable-style-reload',
  apply: 'serve',
  handleHotUpdate: {
   order: 'post',
   handler(context) {
    if (!context.file.startsWith(sourceDirectory) || !/\.(astro|css)$/.test(context.file)) return;
    for (const environment of Object.values(context.server.environments)) {
     environment.moduleGraph.invalidateAll();
    }
    context.server.ws.send({type:'full-reload'});
    // Do not also apply partial CSS updates to style nodes replaced by ClientRouter.
    return [];
   }
  }
 };
}
