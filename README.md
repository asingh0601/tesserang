# TesseraNG

An Angular UI suite built from tiles: forms, data grid, Gantt chart, charts, overlays, navigation and a ready-made app shell, all driven by one set of design tokens with light and dark modes.

- Standalone, signal-based components with the `tng-` prefix
- Theme with CSS variables (`--tng-*`); change one brand colour and everything follows
- Accessible: roles, keyboard support and visible focus throughout
- Charts through the optional `tesserang/chart` entry point (needs `@angx/ngx-chart-kit` and `chart.js`)

Docs and live demos: https://tesserang.com

## Install

```bash
npm install tesserang
```

## Develop

```bash
npm ci
npx ng serve website --port 4300   # docs site, reads the library source
npx ng build tesserang             # library -> dist/tesserang
npx ng build website               # docs site -> dist/website/browser
```

The docs site is a static Angular app; any static host works. On Cloudflare Pages use the build command `npm ci && npx ng build website` and the output directory `dist/website/browser`.

## Licence

MIT
