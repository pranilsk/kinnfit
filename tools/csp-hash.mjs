// BUG-002 (v6.4.3): the import map in src/index.html must stay inline, so the CSP allows it by its sha256 hash instead of
// 'unsafe-inline'. Its text changes every release (version numbers), so run this after every version bump:
//   node tools/csp-hash.mjs
// It rewrites the one 'sha256-…' in script-src of src/_headers. tests/unit/small3.test.js fails the gate if it is stale.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Browsers hash the script text after turning CRLF into LF, so do the same (Windows checkouts have CRLF).
export function importMapHash(html) {
  const m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('no import map in index.html');
  return "'sha256-" + createHash('sha256').update(m[1].replace(/\r\n?/g, '\n'), 'utf8').digest('base64') + "'";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const src = new URL('../src/', import.meta.url);
  const hash = importMapHash(readFileSync(new URL('index.html', src), 'utf8'));
  const file = new URL('_headers', src), h = readFileSync(file, 'utf8');
  const out = h.replace(/(script-src 'self') (?:'sha256-[A-Za-z0-9+/=]+'|'unsafe-inline')/, '$1 ' + hash);
  if (!out.includes(hash)) throw new Error("script-src 'self' not found in src/_headers");
  writeFileSync(file, out);
  console.log('CSP import map hash: ' + hash);
}
