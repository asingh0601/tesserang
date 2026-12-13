import { Component, signal } from '@angular/core';
import { tngJsonParse, TngJsonCopy, TngJsonEdit, TngJsonViewer } from 'tesserang';
import { TngCodeEditor } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './json-viewer-page.en.json';

registerEn('json-viewer', en);

@Component({
  imports: [TngJsonViewer, TngCodeEditor, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'json-viewer.title' | t }}</h1>
    <p class="lead">{{ 'json-viewer.lead' | t }}</p>

    <web-demo [title]="'json-viewer.browse.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="col">
      <tng-json-viewer [value]="order" [expandDepth]="2" height="22rem" (copied)="lastCopy.set($event)" />
      <p class="muted">{{ 'json-viewer.browse.lastCopy' | t }} {{ lastCopy() ? lastCopy()!.kind + ' = ' + lastCopy()!.text.slice(0, 60) : ('json-viewer.browse.nothingYet' | t) }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'json-viewer.edit.title' | t" [code]="editCode" [ts]="editTs">
      <div class="col">
      <tng-json-viewer [(value)]="config" [editable]="true" [expandDepth]="2" height="20rem" (edited)="lastEdit.set($event)" />
      <p class="muted">{{ 'json-viewer.edit.lastEdit' | t }} {{ lastEdit() ? lastEdit()!.action + ' at ' + lastEdit()!.path.join('.') : ('json-viewer.edit.none' | t) }}</p>
      <tng-code-editor class="out" [value]="pretty(config())" language="json" [readOnly]="true" [highlightLine]="false" height="12rem" [ariaLabel]="'json-viewer.edit.outputLabel' | t" />
      </div>
    </web-demo>

    <web-demo [title]="'json-viewer.text.title' | t" [code]="textCode" [ts]="textTs">
      <div class="col">
      <textarea class="box" rows="4" [value]="raw()" (input)="raw.set($any($event.target).value)" [attr.aria-label]="'json-viewer.text.label' | t"></textarea>
      @if (parsed().ok) {
        <tng-json-viewer [value]="parsedValue()" [expandDepth]="3" height="14rem" />
      } @else {
        <p class="bad" role="alert">{{ parsedError() }}</p>
      }
      </div>
    </web-demo>

    <web-demo [title]="'json-viewer.big.title' | t" [code]="bigCode" [ts]="bigTs">
      <div class="col">
      <p class="muted">{{ 'json-viewer.big.note' | t: { count: bigCount } }}</p>
      <tng-json-viewer [value]="big" [expandDepth]="1" height="22rem" />
      </div>
    </web-demo>

    <web-demo [title]="'json-viewer.texts.title' | t" [code]="textsCode">
      <div class="col">
      <tng-json-viewer
        [value]="order"
        [expandDepth]="1"
        [maxDepth]="2"
        height="14rem"
        [texts]="{ search: 'Find', expandAll: 'Open all', collapseAll: 'Close all', keys: '{n} fields', items: '{n} entries' }"
      />
      </div>
    </web-demo>

    <h2>{{ 'json-viewer.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'json-viewer.a11y.roles'"></li>
      <li [tHtml]="'json-viewer.a11y.navigation'"></li>
      <li [tHtml]="'json-viewer.a11y.copy'"></li>
      <li [tHtml]="'json-viewer.a11y.edit'"></li>
      <li [tHtml]="'json-viewer.a11y.search'"></li>
      <li [tHtml]="'json-viewer.a11y.virtual'"></li>
    </ul>

    <h2>{{ 'json-viewer.safety.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'json-viewer.safety.text'"></li>
      <li [tHtml]="'json-viewer.safety.immutable'"></li>
      <li [tHtml]="'json-viewer.safety.cycles'"></li>
    </ul>

    <h2>{{ 'json-viewer.helpers.heading' | t }}</h2>
    <p [tHtml]="'json-viewer.helpers.intro'"></p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; overflow-wrap: anywhere; }
    .bad { color: var(--tng-danger); margin: 0.5rem 0 0; }
    .col { display: flex; flex: 1 1 100%; flex-direction: column; gap: 0.75rem; min-width: 0; width: 100%; }
    .col > * { min-width: 0; }
    .out { box-sizing: border-box; width: 100%; margin: 0; padding: 0.75rem 0.9rem; max-height: 12rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: 10px; background: var(--tng-surface-raised); font: 0.8rem/1.55 ui-monospace, 'Cascadia Code', Consolas, monospace; scrollbar-width: thin; scrollbar-color: var(--tng-border-strong, var(--tng-border)) transparent; }
    .col .muted { margin: 0; }
    .box { box-sizing: border-box; width: 100%; margin-bottom: 0.75rem; padding: 0.6rem; font: 0.8125rem ui-monospace, Consolas, monospace; color: var(--tng-text); background: var(--tng-surface); border: 1px solid var(--tng-border-strong); border-radius: 8px; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class JsonViewerPage {
  protected readonly lastCopy = signal<TngJsonCopy | null>(null);
  protected readonly lastEdit = signal<TngJsonEdit | null>(null);

  protected readonly order = {
    id: 'ord_20418',
    status: 'paid',
    total: 184.5,
    paid: true,
    note: null,
    customer: { name: 'Maya Fernandez', email: 'maya@example.com', address: { city: 'Valencia', country: 'ES' } },
    items: [
      { sku: 'KB-87', name: 'Mechanical keyboard', qty: 1, price: 129 },
      { sku: 'CB-02', name: 'USB-C cable', qty: 3, price: 18.5 },
    ],
    tags: ['priority', 'gift'],
    'shipping method': 'express',
  };

  protected readonly config = signal<unknown>({
    name: 'billing-worker',
    enabled: true,
    retries: 3,
    endpoints: ['https://api.example.com/v1', 'https://backup.example.com/v1'],
    limits: { rps: 50, burst: 120 },
  });

  protected readonly raw = signal('{"name": "demo", "values": [1, 2, 3], "nested": {"ok": true}');
  private readonly result = () => tngJsonParse(this.raw());
  protected readonly parsed = () => this.result();
  protected readonly parsedValue = () => {
    const r = this.result();
    return r.ok ? r.value : undefined;
  };
  protected readonly parsedError = () => {
    const r = this.result();
    return r.ok ? '' : r.error;
  };

  protected readonly bigCount = 6000;
  protected readonly big = Array.from({ length: this.bigCount }, (_, i) => ({
    id: i,
    name: 'item ' + i,
    tags: ['a', 'b'],
    ok: i % 2 === 0,
    note: null,
    price: Math.round(i * 1.37 * 100) / 100,
  }));

  protected pretty(v: unknown): string {
    return JSON.stringify(v, null, 2);
  }

  protected readonly basicCode = `<tng-json-viewer [value]="order" [expandDepth]="2" height="22rem" (copied)="lastCopy.set($event)" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngJsonCopy, TngJsonViewer } from 'tesserang';

@Component({
  imports: [TngJsonViewer],
  template: \`<!-- the HTML tab -->\`,
})
export class Orders {
  lastCopy = signal<TngJsonCopy | null>(null); // { kind: 'value' | 'path', text }
  order = { id: 'ord_20418', paid: true, items: [{ sku: 'KB-87', qty: 1 }] };
}`;

  protected readonly editCode = `<tng-json-viewer [(value)]="config" [editable]="true" [expandDepth]="2" (edited)="lastEdit.set($event)" />`;
  protected readonly editTs = `config = signal<unknown>({ name: 'billing-worker', enabled: true, retries: 3 });
lastEdit = signal<TngJsonEdit | null>(null); // { action: 'update' | 'add' | 'remove', path }`;

  protected readonly textCode = `@if (result.ok) {
  <tng-json-viewer [value]="result.value" [expandDepth]="3" />
} @else {
  <p role="alert">{{ result.error }}</p>
}`;
  protected readonly textTs = `import { tngJsonParse } from 'tesserang';

const result = tngJsonParse(text); // never throws
// { ok: true, value } or { ok: false, error, position? }`;

  protected readonly bigCode = `<tng-json-viewer [value]="big" [expandDepth]="1" height="22rem" />`;
  protected readonly bigTs = `big = Array.from({ length: 6000 }, (_, i) => ({
  id: i, name: 'item ' + i, tags: ['a', 'b'], ok: i % 2 === 0, note: null, price: i * 1.37,
}));`;

  protected readonly textsCode = `<tng-json-viewer
  [value]="order"
  [expandDepth]="1"
  [maxDepth]="2"
  [texts]="{ search: 'Find', expandAll: 'Open all', keys: '{n} fields', items: '{n} entries' }"
/>`;
}
