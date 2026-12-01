import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';

// Serve the production build with a test-only probe; never modify dist/ or ship the probe.
const root = resolve(import.meta.dirname, '../dist');
const probe = readFileSync(resolve(import.meta.dirname, 'layout-probe.js'));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.pdf':'application/pdf'};
const server = createServer((request, response) => {
 const url = new URL(request.url, 'http://127.0.0.1');
 if (url.pathname === '/__layout-probe.js') {
  response.writeHead(200, {'Content-Type':'text/javascript'});
  response.end(probe);
  return;
 }
 try {
  let path = resolve(root, '.' + decodeURIComponent(url.pathname));
  if (path !== root && !path.startsWith(root + sep)) throw new Error('Invalid path');
  if (!extname(path)) path = resolve(path, 'index.html');
  let content = readFileSync(path);
  if (extname(path) === '.html') content = Buffer.from(content.toString().replace('<head>', '<head><script src="/__layout-probe.js"></script>'));
  response.writeHead(200, {'Content-Type':types[extname(path)] || 'application/octet-stream','Cache-Control':'no-store'});
  response.end(content);
 } catch {
  response.writeHead(404);
  response.end('Not found');
 }
});
server.listen(4323, '127.0.0.1', () => console.log('Layout QA: http://127.0.0.1:4323/ — inspect data-layout-diagnostics on <html> after navigation.'));
