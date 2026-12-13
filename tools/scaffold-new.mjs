// One-off scaffold: stub components, docs pages, routes, nav entries and public-api exports for the new components.
// Agents then fill the stubs in. Safe to re-run: it skips anything that already exists.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'projects/tesserang/src/lib');
const site = join(root, 'projects/website/src/app');

// folder, file, [class, selector] list, route, page class, label, category, description
const items = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : [
  ['split-button', 'split-button', [['TngSplitButton', 'tng-split-button']], 'split-button', 'SplitButtonPage', 'Split button', 'Form', 'A button with a menu of related actions.'],
  ['ifta-label', 'ifta-label', [['TngIftaLabel', 'tng-ifta-label']], 'ifta-label', 'IftaLabelPage', 'Ifta label', 'Form', 'A label that sits inside the top of the field.'],
  ['style-class', 'style-class', [['TngStyleClass', '[tngStyleClass]']], 'style-class', 'StyleClassPage', 'Style class', 'Display', 'Toggle or add a CSS class on another element from a click.'],
  ['dynamic-dialog', 'dynamic-dialog', [['TngDialogService', 'service']], 'dynamic-dialog', 'DynamicDialogPage', 'Dynamic dialog', 'Overlay', 'Open any component in a dialog from code and get its result.'],
  ['command-palette', 'command-palette', [['TngCommandPalette', 'tng-command-palette']], 'command-palette', 'CommandPalettePage', 'Command palette', 'Overlay', 'A Ctrl+K style searchable list of commands.'],
  ['time-picker', 'time-picker', [['TngTimePicker', 'tng-time-picker']], 'time-picker', 'TimePickerPage', 'Time picker', 'Form', 'Hours, minutes and optional seconds, 12 or 24 hour.'],
  ['mention', 'mention', [['TngMention', 'tng-mention']], 'mention', 'MentionPage', 'Mention', 'Form', 'A text area that suggests names after an @ or other trigger.'],
  ['kanban', 'kanban', [['TngKanban', 'tng-kanban']], 'kanban', 'KanbanPage', 'Kanban board', 'Data', 'Columns of cards you drag between lists.'],
  ['signature-pad', 'signature-pad', [['TngSignaturePad', 'tng-signature-pad']], 'signature-pad', 'SignaturePadPage', 'Signature pad', 'Form', 'Draw a signature with mouse, touch or pen.'],
  ['scheduler', 'scheduler', [['TngScheduler', 'tng-scheduler']], 'scheduler', 'SchedulerPage', 'Scheduler', 'Data', 'Month, week and day calendar views with events.'],
  ['tour', 'tour', [['TngTour', 'tng-tour']], 'tour', 'TourPage', 'Product tour', 'Overlay', 'Highlight parts of the page step by step to guide new users.'],
  ['empty-state', 'empty-state', [['TngEmptyState', 'tng-empty-state'], ['TngResult', 'tng-result']], 'empty-state', 'EmptyStatePage', 'Empty state and result', 'Display', 'Standard layouts for no data, success, error and not found.'],
  ['sparkline', 'sparkline', [['TngSparkline', 'tng-sparkline'], ['TngGauge', 'tng-gauge']], 'sparkline', 'SparklinePage', 'Sparkline and gauge', 'Data', 'Tiny trend lines and dial gauges drawn as SVG.'],
  ['qr-code', 'qr-code', [['TngQrCode', 'tng-qr-code']], 'qr-code', 'QrCodePage', 'QR code', 'Display', 'A QR code generated in the browser, no image service.'],
];

const api = join(root, 'projects/tesserang/src/public-api.ts');
const routes = join(site, 'app.routes.ts');
const nav = join(site, 'nav.ts');
let apiSrc = readFileSync(api, 'utf8');
let routesSrc = readFileSync(routes, 'utf8');
let navSrc = readFileSync(nav, 'utf8');

for (const [folder, file, comps, route, pageClass, label, category, desc] of items) {
  const dir = join(lib, folder);
  mkdirSync(dir, { recursive: true });
  const f = join(dir, `${file}.ts`);
  if (!existsSync(f)) {
    const body = comps
      .map(([cls, sel]) =>
        sel.startsWith('pipe:')
          ? `@Pipe({ name: '${sel.slice(5)}' })\nexport class ${cls} implements PipeTransform {\n  transform(value: unknown): unknown {\n    return value;\n  }\n}\n`
          : sel === 'service'
          ? `@Injectable({ providedIn: 'root' })\nexport class ${cls} {}\n`
          : sel.startsWith('[')
            ? `@Directive({ selector: '${sel}' })\nexport class ${cls} {}\n`
            : `@Component({\n  selector: '${sel}',\n  changeDetection: ChangeDetectionStrategy.OnPush,\n  encapsulation: ViewEncapsulation.None,\n  template: '<ng-content />',\n})\nexport class ${cls} {}\n`,
      )
      .join('\n');
    writeFileSync(f, `import { ChangeDetectionStrategy, Component, Directive, Injectable, Pipe, PipeTransform, ViewEncapsulation } from '@angular/core';\n\n${body}`);
  }
  const line = `export * from './lib/${folder}/${file}';`;
  if (!apiSrc.includes(line)) apiSrc = apiSrc.trimEnd() + `\n${line}\n`;

  const page = join(site, 'pages', `${route}-page.ts`);
  if (!existsSync(page)) {
    writeFileSync(
      page,
      `import { Component } from '@angular/core';\n\n@Component({\n  template: \`\n    <h1>${label}</h1>\n    <p class="lead">${desc}</p>\n  \`,\n})\nexport class ${pageClass} {}\n`,
    );
  }
  if (!routesSrc.includes(`path: '${route}'`)) {
    routesSrc = routesSrc.replace(
      /\n(\s*\{ path: '\*\*')/,
      `\n  { path: '${route}', title: '${label} · TesseraNG', loadComponent: () => import('./pages/${route}-page').then((m) => m.${pageClass}) },\n$1`,
    );
  }
  if (!navSrc.includes(`link: '/${route}'`)) {
    const tags = comps.map(([c, s]) => `'${s === 'service' || s.startsWith('[') || s.startsWith('pipe:') ? c : s}'`).join(', ');
    navSrc = navSrc.replace(
      /(\n\];?\s*\n)(?=[^]*export const (CATEGORY_HUE|EXTRA_API_TAGS))/,
      `\n  { label: '${label}', link: '/${route}', category: '${category}', desc: '${desc}', tags: [${tags}] },$1`,
    );
  }
}
writeFileSync(api, apiSrc);
writeFileSync(routes, routesSrc);
writeFileSync(nav, navSrc);
console.log('scaffolded', items.length);
