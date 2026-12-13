// Loads a page of the built site (served on BASE, default http://localhost:4310) on an emulated slow phone and prints layout shifts and LCP.
//   (cd dist/website/browser && python -m http.server 4310)  then  node tools/measure-cls.mjs [/path]
import puppeteer from 'puppeteer-core';

const base = process.env.BASE ?? 'http://localhost:4310';
const path = process.argv[2] ?? '/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 823, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
const cdp = await page.createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.evaluateOnNewDocument(() => {
  window.__cls = { total: 0, shifts: [], lcp: 0 };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) {
      window.__cls.total += e.value;
      window.__cls.shifts.push({ v: +e.value.toFixed(3), t: Math.round(e.startTime), src: (e.sources || []).map((s) => (s.node && (s.node.tagName || '')) + '.' + ((s.node && s.node.className) || '')).slice(0, 2) });
    }
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__cls.lcp = Math.round(e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
});
await page.goto(base + path, { waitUntil: 'load', timeout: 120000 });
await new Promise((r) => setTimeout(r, 4000));
console.log(path, JSON.stringify(await page.evaluate(() => ({ cls: +window.__cls.total.toFixed(3), lcp: window.__cls.lcp, shifts: window.__cls.shifts }))));
await browser.close();
