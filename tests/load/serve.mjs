// Load-test server: serves src/ as the site, but /fb.js is tests/load/fakefb.js (an in-memory database with a made-up
// community of 20,000 people). Run: node tests/load/serve.mjs [port]  then open http://localhost:5180/?users=20000&friends=300
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), root = join(here, '..', '..', 'src');
const port = +process.argv[2] || 5180;
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain'};
http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const file = p === '/fb.js' ? join(here, 'fakefb.js') : normalize(join(root, p));
    if (!file.startsWith(root) && p !== '/fb.js') { res.writeHead(403); res.end(); return; }
    const body = await readFile(file);
    res.writeHead(200, {'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    res.end(body);
  } catch (e) { res.writeHead(404); res.end('not found'); }
}).listen(port, () => console.log('load-test server on http://localhost:' + port));
