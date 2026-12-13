// Takes the static screenshots shown on the landing page (light and dark WebP) from the real docs demos, so the page carries images
// and no live components. Needs the built site served on a port:
//   (cd dist/website/browser && python -m http.server 4310)   then   node tools/make-home-shots.mjs
import { mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'projects/website/public/home');
mkdirSync(out, { recursive: true });
const base = process.env.BASE ?? 'http://localhost:4310';
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = ['grid', 'gantt', 'chart', 'scheduler', 'kpi-grid', 'flow-editor'];

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: 1100, height: 900, deviceScaleFactor: 1 });
for (const scheme of ['light', 'dark']) {
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
  for (const slug of SHOTS) {
    await page.goto(`${base}/${slug}`, { waitUntil: 'networkidle0' });
    const stage = await page.$('.demo__stage');
    if (!stage) throw new Error(`no demo on /${slug}`);
    await new Promise((r) => setTimeout(r, 400));
    const file = join(out, `${slug}-${scheme}.webp`);
    await stage.screenshot({ path: file, type: 'webp', quality: 80 });
    const box = await stage.boundingBox();
    console.log(`${slug}-${scheme}.webp ${Math.round(box.width)}x${Math.round(box.height)} ${Math.round(statSync(file).size / 1024)} kB`);
  }
}
await browser.close();
