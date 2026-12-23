import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('./public/', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8' };
const port = Number(process.env.PORT || 3000);
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/time') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ now: Date.now() }));
  }
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  const route = ['/alpha', '/beta'].includes(pathname) ? pathname + '.html' : pathname;
  const target = path.resolve(root, '.' + route);
  if (!target.startsWith(root)) { res.writeHead(403); return res.end('Forbidden'); }
  try {
    const bytes = await readFile(target);
    res.writeHead(200, { 'Content-Type': types[path.extname(target)] || 'application/octet-stream' });
    res.end(bytes);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(port, () => console.log('Alpha / Beta running at http://localhost:' + port));
