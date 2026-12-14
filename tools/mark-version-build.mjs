// Run after `ng build website` on Cloudflare Pages. A build of any branch other than main (for example the v22 branch behind
// v22.tesserang.dev) is an older or preview copy of the docs: keep it out of search results, and let the canonical links
// (set at runtime and during prerender) keep pointing at the latest docs on tesserang.dev.
//   node tools/mark-version-build.mjs            (reads CF_PAGES_BRANCH, set by Cloudflare Pages; unset = local build, does nothing)
import { appendFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const branch = process.env.CF_PAGES_BRANCH ?? '';
const production = process.env.MAIN_BRANCH ?? 'main';
if (!branch || branch === production) {
  console.log(`mark-version-build: ${branch ? `production branch (${branch})` : 'no CF_PAGES_BRANCH'}, nothing to do`);
  process.exit(0);
}

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist/website/browser');
writeFileSync(join(out, 'robots.txt'), `# Branch build "${branch}": not for search engines. The latest docs are at https://tesserang.dev\nUser-agent: *\nDisallow: /\n`);
if (existsSync(join(out, 'sitemap.xml'))) rmSync(join(out, 'sitemap.xml'));
appendFileSync(join(out, '_headers'), '\n/*\n  X-Robots-Tag: noindex, nofollow\n');
console.log(`mark-version-build: "${branch}" marked noindex (robots.txt, X-Robots-Tag, no sitemap)`);
