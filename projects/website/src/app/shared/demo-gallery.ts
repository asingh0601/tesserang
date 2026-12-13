/**
 * Sample pictures and files for the lightbox and file-preview demos, made at run time on a canvas or from strings, so the site ships no media
 * and has no licence to track. Needs a browser (canvas); the functions return empty results without one.
 */

export interface DemoPhoto {
  src: string;
  thumb: string;
  caption: string;
  alt: string;
  downloadName: string;
}

const SCENES: { title: string; sky: [string, string]; hills: string[]; sun: string }[] = [
  { title: 'Harbour at dusk', sky: ['#1e3a8a', '#f59e0b'], hills: ['#7c3aed', '#4c1d95', '#1e1b4b'], sun: '#fff7d6' },
  { title: 'Pine ridge in the morning', sky: ['#0ea5e9', '#bae6fd'], hills: ['#166534', '#14532d', '#052e16'], sun: '#fef9c3' },
  { title: 'Desert road', sky: ['#9a3412', '#fed7aa'], hills: ['#c2410c', '#9a3412', '#431407'], sun: '#fffbeb' },
  { title: 'Glacier lake', sky: ['#0f172a', '#67e8f9'], hills: ['#0e7490', '#155e75', '#083344'], sun: '#ecfeff' },
  { title: 'Autumn valley', sky: ['#7f1d1d', '#fde68a'], hills: ['#b45309', '#92400e', '#451a03'], sun: '#fffbeb' },
  { title: 'City lights', sky: ['#020617', '#a855f7'], hills: ['#312e81', '#1e1b4b', '#0f0a2e'], sun: '#f5d0fe' },
];

function scene(i: number, width: number, height: number, quality: number): string {
  const s = SCENES[i % SCENES.length];
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const x = c.getContext('2d');
  if (!x) return '';
  const g = x.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, s.sky[0]);
  g.addColorStop(1, s.sky[1]);
  x.fillStyle = g;
  x.fillRect(0, 0, width, height);
  x.fillStyle = s.sun;
  x.beginPath();
  x.arc(width * (0.25 + ((i * 0.17) % 0.5)), height * 0.38, height * 0.09, 0, Math.PI * 2);
  x.fill();
  s.hills.forEach((col, k) => {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(0, height);
    for (let px = 0; px <= width; px += Math.max(8, width / 60)) x.lineTo(px, height * (0.6 + k * 0.1) + Math.sin(px / (width / 9) + k + i) * height * 0.05);
    x.lineTo(width, height);
    x.fill();
  });
  x.fillStyle = 'rgba(255,255,255,0.92)';
  x.font = `700 ${Math.round(height * 0.07)}px system-ui, sans-serif`;
  x.textAlign = 'left';
  x.fillText(`${i + 1}`, width * 0.04, height * 0.12);
  return c.toDataURL('image/jpeg', quality);
}

/** Photos for the demos: a canvas picture and a small thumbnail each, with a caption. */
export function makeDemoPhotos(count = 6): DemoPhoto[] {
  if (typeof document === 'undefined') return [];
  return Array.from({ length: count }, (_, i) => ({
    src: scene(i, 1400, 900, 0.82),
    thumb: scene(i, 160, 104, 0.7),
    caption: `${SCENES[i % SCENES.length].title}${i >= SCENES.length ? ` (${Math.floor(i / SCENES.length) + 1})` : ''}`,
    alt: `A painted landscape: ${SCENES[i % SCENES.length].title.toLowerCase()}`,
    downloadName: `landscape-${i + 1}.jpg`,
  }));
}

/** A one-page PDF with real cross-reference offsets, so the browser's viewer opens it. */
export function makeDemoPdf(): Blob {
  const content = ['BT /F1 28 Tf 72 720 Td (Quarterly summary) Tj ET', 'BT /F1 14 Tf 72 680 Td (This PDF was made in the browser by the docs site.) Tj ET', 'BT /F1 14 Tf 72 660 Td (It is shown by the browser\'s own viewer.) Tj ET'].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) pdf += `${String(o).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([pdf], { type: 'application/pdf' });
}

/** A small JSON document on one line, to show the pretty-printing. */
export const demoJson = '{"invoice":{"id":"INV-2041","customer":{"name":"Northwind Traders","vat":null},"lines":[{"sku":"A-100","qty":3,"price":19.5},{"sku":"B-220","qty":1,"price":249}],"paid":false,"tags":["Q4","priority"]}}';

/** A CSV with quoted fields, a doubled quote and a comma and a newline inside quotes. */
export const demoCsv = 'Name,Team,Notes,Hours\n"Okafor, Ada",Platform,"Led the ""cutover"" week",42\nLena Fischer,Design,Prototype review,36.5\nRavi Menon,Support,"Night shift\nweekend cover",40\nMaya Cohen,Platform,,38\n';

/** A short source file. */
export const demoCode = `import { Component } from '@angular/core';

@Component({
  selector: 'app-hello',
  template: '<h1>Hello, {{ name }}</h1>',
})
export class Hello {
  name = 'world';
}
`;

/** Text that tries to inject markup: it must be shown as plain characters. */
export const demoHostile = `<script>alert('not run')</script>
<img src=x onerror="alert('not run')">
<svg onload="alert('not run')"></svg>
<a href="javascript:alert('not run')">click</a>
&lt;already escaped&gt; &amp; "quotes" and 'apostrophes'
`;

/** A long text to show the size cap. */
export function demoLongText(lines = 4000): string {
  return Array.from({ length: lines }, (_, i) => `${String(i + 1).padStart(5, '0')}  The quick brown fox jumps over the lazy dog.`).join('\n');
}
