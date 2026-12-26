// Store apps: copy src/ into native-web/ for Capacitor, leaving out files that must never ship inside the app.
// Same idea as the deploy workflow (it removes SETUP.txt and firestore.rules before publishing the site).
// Not a build: the files are copied as they are. Run through `npm run cap:sync`.
import { cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const out = join(root, 'native-web');

// Owner notes, the rules file, Cloudflare-only files and the design-system page are not part of the app.
export const LEAVE_OUT = ['SETUP.txt', 'firestore.rules', '_headers', '404.html', 'ds.html', 'ds.js', 'robots.txt'];

export function copyWeb() {
  if (existsSync(out)) rmSync(out, { recursive: true, force: true });
  cpSync(src, out, { recursive: true, filter: (from) => !LEAVE_OUT.some((f) => from === join(src, f)) });
  const left = LEAVE_OUT.filter((f) => existsSync(join(out, f)));
  if (left.length) throw new Error('cap-web: still present: ' + left.join(', '));
  if (!existsSync(join(out, 'index.html'))) throw new Error('cap-web: index.html missing');
  return readdirSync(out).length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const n = copyWeb();
  console.log('native-web/ ready (' + n + ' top-level entries).');
}
