// Fails when an inline <script> in the built index.html is not allowed by the CSP in public/_headers.
// Angular's critical-CSS step inlines one small script; if a CLI upgrade changes it, its sha256 changes and the
// page would load without its stylesheet under the CSP. Run after `ng build`:  node tools/check-csp.mjs
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const html = readFileSync('dist/website/browser/index.html', 'utf8');
const headers = readFileSync('projects/website/public/_headers', 'utf8');
const csp = /Content-Security-Policy:\s*(.+)/.exec(headers)?.[1] ?? '';
let bad = 0;
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
  // a data block (JSON-LD for search engines) is never executed, so the CSP does not apply to it
  if (/type="application\/ld\+json"/.test(m[1])) continue;
  const hash = `sha256-${createHash('sha256').update(m[2]).digest('base64')}`;
  const ok = csp.includes(`'${hash}'`);
  console.log(`${ok ? 'ok     ' : 'MISSING'} ${hash}`);
  if (!ok) bad++;
}
if (/\son[a-z]+="/i.test(html)) {
  console.log('MISSING inline event handler attribute in index.html');
  bad++;
}
process.exit(bad ? 1 : 0);
