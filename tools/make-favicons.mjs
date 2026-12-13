// Renders projects/website/public/favicon.svg to PNG sizes and a multi-size favicon.ico (PNG-embedded) using Chrome.
//   node tools/make-favicons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'projects/website/public');
const svg = readFileSync(join(pub, 'favicon.svg'), 'utf8');
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
const page = await browser.newPage();

async function png(size, { background = 'transparent', padding = 0 } = {}) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  const inner = size - padding * 2;
  await page.setContent(
    `<html><body style="margin:0;background:${background};width:${size}px;height:${size}px;display:grid;place-items:center">` +
      `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body></html>`,
  );
  return page.screenshot({ type: 'png', omitBackground: background === 'transparent' });
}

const sizes = { 16: await png(16), 32: await png(32), 48: await png(48) };
writeFileSync(join(pub, 'favicon-32.png'), sizes[32]);
writeFileSync(join(pub, 'apple-touch-icon.png'), await png(180, { background: '#ffffff', padding: 24 }));
writeFileSync(join(pub, 'icon-192.png'), await png(192, { background: '#ffffff', padding: 24 }));
writeFileSync(join(pub, 'icon-512.png'), await png(512, { background: '#ffffff', padding: 64 }));
await browser.close();

// ICO container with PNG payloads
const list = [16, 32, 48].map((s) => ({ s, data: sizes[s] }));
const head = Buffer.alloc(6 + list.length * 16);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(list.length, 4);
let offset = head.length;
list.forEach(({ s, data }, i) => {
  const o = 6 + i * 16;
  head.writeUInt8(s, o);
  head.writeUInt8(s, o + 1);
  head.writeUInt8(0, o + 2);
  head.writeUInt8(0, o + 3);
  head.writeUInt16LE(1, o + 4);
  head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(data.length, o + 8);
  head.writeUInt32LE(offset, o + 12);
  offset += data.length;
});
writeFileSync(join(pub, 'favicon.ico'), Buffer.concat([head, ...list.map((l) => l.data)]));
console.log('favicons written');
