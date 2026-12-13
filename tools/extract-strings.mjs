// Crawls every docs route in a real browser and writes the English text nodes and attributes it renders
// to tools/i18n/source-en.json (a sorted array). Run with the dev server on port 4300:
//   node tools/extract-strings.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.BASE ?? 'http://localhost:4300';
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const routesSrc = readFileSync(join(root, 'projects/website/src/app/app.routes.ts'), 'utf8');
const routes = ['/', ...[...routesSrc.matchAll(/path: '([^'*][^']*)'/g)].map((m) => '/' + m[1]).filter((p) => !p.includes(':'))];

const collect = () => {
  const out = new Set();
  const skip = new Set(['PRE', 'CODE', 'SCRIPT', 'STYLE', 'SVG', 'TEXTAREA', 'NOSCRIPT']);
  const walk = (n) => {
    if (n.nodeType === 3) {
      const t = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (t && /\p{L}/u.test(t)) out.add(t);
      return;
    }
    if (n.nodeType !== 1 || skip.has(n.tagName.toUpperCase()) || n.getAttribute('translate') === 'no') return;
    for (const a of ['placeholder', 'aria-label', 'title', 'alt']) {
      const v = n.getAttribute(a)?.replace(/\s+/g, ' ').trim();
      if (v && /\p{L}/u.test(v)) out.add(v);
    }
    for (const c of n.childNodes) walk(c);
  };
  walk(document.body);
  return [...out];
};

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
const all = new Set();
for (const w of [1280, 390]) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: 900 });
  for (const r of routes) {
    await page.goto(base + r, { waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {});
    await new Promise((res) => setTimeout(res, 600));
    // open every <details> so API reference text is present
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    const found = await page.evaluate(collect);
    found.forEach((s) => all.add(s));
    process.stdout.write(`${w} ${r} ${found.length}\n`);
  }
  await page.close();
}
await browser.close();

mkdirSync(join(root, 'tools/i18n'), { recursive: true });
const list = [...all].sort((a, b) => a.localeCompare(b));
writeFileSync(join(root, 'tools/i18n/source-en.json'), JSON.stringify(list, null, 1));
console.log('strings:', list.length);
