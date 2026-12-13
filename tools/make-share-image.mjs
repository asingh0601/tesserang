// Renders the 1200x630 social share image (Open Graph and Twitter card) to projects/website/public/og-image.png using Chrome.
//   node tools/make-share-image.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'projects/website/public');
const logo = readFileSync(join(pub, 'favicon.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const chips = ['260+ components', 'Data grid', 'Gantt', 'Charts', 'App shell', 'Light and dark'];
const html = `<html><body style="margin:0;width:1200px;height:630px;font-family:'Segoe UI',Arial,sans-serif;color:#0c1a26;
background:linear-gradient(135deg,#f0f9ff 0%,#e0f2fe 55%,#bae6fd 100%);position:relative;overflow:hidden">
<div style="position:absolute;right:-80px;top:-80px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,#7dd3fc88,transparent 70%)"></div>
<div style="position:absolute;left:80px;top:90px;display:flex;align-items:center;gap:32px">
<div style="width:150px;height:150px">${logo}</div>
<div style="font-size:112px;font-weight:800;letter-spacing:-3px;color:#075985;line-height:1">TesseraNG</div></div>
<div style="position:absolute;left:84px;top:300px;width:900px;font-size:40px;line-height:1.3;color:#1e3a52">An Angular UI suite built from tiles: forms, data grid, Gantt, charts, overlays and a ready app shell.</div>
<div style="position:absolute;left:80px;top:480px;display:flex;gap:12px;flex-wrap:wrap;width:1040px">
${chips.map((c) => `<span style="padding:10px 20px;border-radius:999px;background:#ffffffcc;border:2px solid #7dd3fc;font-size:24px;font-weight:600;color:#075985">${c}</span>`).join('')}
</div>
<div style="position:absolute;right:80px;top:96px;font-size:28px;font-weight:700;color:#0369a1">tesserang.dev</div>
</body></html>`;

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await page.setContent(html);
writeFileSync(join(pub, 'og-image.png'), await page.screenshot({ type: 'png' }));
await browser.close();
console.log('og-image.png written');
