// Renders the TesseraNG logo to PNG (transparent background) using Chrome: the mark alone and the mark with the wordmark.
//   node tools/make-logo-png.mjs [outDir]      (default: projects/website/public/logo)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] ?? join(root, 'projects/website/public/logo');
const mark = readFileSync(join(root, 'projects/website/public/logo/mark.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
const page = await browser.newPage();

async function shot(file, width, height, html) {
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;background:transparent;width:${width}px;height:${height}px">${html}</body></html>`);
  writeFileSync(join(out, file), await page.screenshot({ type: 'png', omitBackground: true }));
  console.log(file, `${width}x${height}`);
}

// the mark alone, 1024 square with a little padding
await shot('tesserang-mark.png', 1024, 1024, `<div style="width:1024px;height:1024px;padding:64px;box-sizing:border-box">${mark}</div>`);

// mark + wordmark (dark text for light backgrounds, light text for dark backgrounds)
for (const [suffix, ink, accent] of [['', '#0c1a26', '#0369a1'], ['-on-dark', '#f1f5f9', '#7dd3fc']]) {
  await shot(
    `tesserang-logo${suffix}.png`,
    2700,
    800,
    `<div style="display:flex;align-items:center;gap:56px;height:800px;padding:0 120px;box-sizing:border-box;font-family:'Segoe UI',Arial,sans-serif">
      <div style="width:560px;height:560px;flex:none">${mark}</div>
      <div style="font-size:340px;font-weight:800;letter-spacing:-10px;line-height:1;color:${ink}">Tessera<span style="color:${accent}">NG</span></div>
    </div>`,
  );
}
await browser.close();
