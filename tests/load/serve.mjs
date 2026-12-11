// Load-test server: serves src/ as the site, but /fb.js is tests/load/fakefb.js (an in-memory database with a made-up
// community of 20,000 people). Run: node tests/load/serve.mjs [port]  then open http://localhost:5180/?users=20000&friends=300
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), root = join(here, '..', '..', 'src');
const port = +process.env.PORT || +process.argv[2] || 5180;
// The live site's security headers (src/_headers), so anything they block is blocked here too.
const CSP = (/Content-Security-Policy:s*(.+)/.exec(readFileSync(join(root, '_headers'), 'utf8')) || [])[1].trim();
const SLOW = +process.argv[3] || 0; // ms: hold Google's font stylesheet back, as a slow phone connection does
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain'};
http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    if (p === '/slow.css') { await new Promise(r => setTimeout(r, SLOW)); res.writeHead(200, {'Content-Type': 'text/css', 'Cache-Control': 'no-store'}); res.end(''); return; }
    const file = p === '/fb.js' ? join(here, 'fakefb.js') : normalize(join(root, p));
    if (!file.startsWith(root) && p !== '/fb.js') { res.writeHead(403); res.end(); return; }
    let body = await readFile(file);
    if (SLOW && p === '/index.html' && req.url.includes('slowcss')) body = String(body).replace('https://fonts.googleapis.com/css2', '/slow.css');
    // Cloudflare Pages turns plain preload tags into a Link header, which the browser obeys before it reads the page.
    const hints = p === '/index.html' ? [...String(body).matchAll(/<link rel="(preconnect|preload|modulepreload)" href="([^"]+)">/g)].map(m => `<${m[2]}>; rel="${m[1]}"`).join(', ') : '';
    res.writeHead(200, {'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Security-Policy': CSP, ...(hints ? {Link: hints} : {})});
    if (SLOW && hints) { res.flushHeaders(); await new Promise(r => setTimeout(r, SLOW / 2)); } // headers first, page later: a slow phone
    res.end(body);
  } catch (e) { res.writeHead(404); res.end('not found'); }
}).listen(port, () => console.log('load-test server on http://localhost:' + port));
