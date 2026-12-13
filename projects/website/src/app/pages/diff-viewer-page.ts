import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngDiffViewer, tngDiffLines, tngDiffStats, tngDiffWords } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './diff-viewer-page.en.json';

registerEn('diff-viewer', en);

const BEFORE = `import { Component } from '@angular/core';

@Component({
  selector: 'app-greeting',
  template: '<h1>Hello, {{ name }}</h1>',
})
export class Greeting {
  name = 'world';

  constructor() {
    console.log('created');
  }

  shout(): string {
    return this.name.toUpperCase();
  }

  // utilities
  private pad(n: number): string {
    return String(n).padStart(2, '0');
  }

  private clamp(n: number): number {
    return Math.max(0, n);
  }
}`;

const AFTER = `import { Component, input } from '@angular/core';

@Component({
  selector: 'app-greeting',
  template: '<h1>Hello, {{ name() }}!</h1>',
})
export class Greeting {
  readonly name = input('world');

  shout(): string {
    return this.name().toUpperCase();
  }

  // utilities
  private pad(n: number): string {
    return String(n).padStart(3, '0');
  }

  private clamp(n: number): number {
    return Math.max(0, n);
  }
}
`;

@Component({
  imports: [TngDiffViewer, TngButton, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'diff-viewer.title' | t }}</h1>
    <p class="lead">{{ 'diff-viewer.lead' | t }}</p>

    <web-demo [title]="'diff-viewer.demos.side' | t" [code]="sideCode" [ts]="sideTs">
      <tng-diff-viewer [original]="before" [modified]="after" originalLabel="greeting.ts (before)" modifiedLabel="greeting.ts (after)" />
    </web-demo>

    <web-demo [title]="'diff-viewer.demos.inline' | t" [code]="inlineCode" [ts]="sideTs">
      <tng-diff-viewer [original]="before" [modified]="after" mode="inline" [contextLines]="1" />
    </web-demo>

    <web-demo [title]="'diff-viewer.demos.live.title' | t" [code]="liveCode" [ts]="liveTs">
      <div class="two">
        <label>{{ 'diff-viewer.demos.live.original' | t }} <textarea class="field" rows="4" [ngModel]="a()" (ngModelChange)="a.set($event)"></textarea></label>
        <label>{{ 'diff-viewer.demos.live.modified' | t }} <textarea class="field" rows="4" [ngModel]="b()" (ngModelChange)="b.set($event)"></textarea></label>
      </div>
      <div class="row">
        <button tng-button size="sm" variant="outline" (click)="mode.set(mode() === 'inline' ? 'side-by-side' : 'inline')">{{ 'diff-viewer.demos.live.mode' | t: { mode: mode() } }}</button>
      </div>
      <tng-diff-viewer [original]="a()" [modified]="b()" [mode]="mode()" [collapseUnchanged]="false" />
    </web-demo>

    <web-demo [title]="'diff-viewer.demos.engine.title' | t" [code]="engineCode" [ts]="engineCode">
      <p class="muted" [tHtml]="'diff-viewer.demos.engine.text'" [tHtmlParams]="{ added: stats().added, removed: stats().removed, unchanged: stats().unchanged }"></p>
      <pre class="out">{{ words }}</pre>
    </web-demo>

    <h2>{{ 'diff-viewer.notes.title' | t }}</h2>
    <ul>
      <li [tHtml]="'diff-viewer.notes.algorithm'"></li>
      <li [tHtml]="'diff-viewer.notes.large'"></li>
      <li [tHtml]="'diff-viewer.notes.narrow'"></li>
      <li [tHtml]="'diff-viewer.notes.selection'"></li>
    </ul>

    <h2>{{ 'diff-viewer.a11y.title' | t }}</h2>
    <ul>
      <li [tHtml]="'diff-viewer.a11y.colour'"></li>
      <li [tHtml]="'diff-viewer.a11y.names'"></li>
      <li>{{ 'diff-viewer.a11y.scroll' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.75rem; margin-bottom: 0.75rem; }
    .two label { display: block; font-weight: 600; }
    .field { display: block; width: 100%; margin-top: 0.25rem; padding: 0.5rem 0.65rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: 0.85rem ui-monospace, Menlo, Consolas, monospace; }
    .row { margin-bottom: 0.75rem; }
    .out { margin: 0; padding: 0.6rem 0.8rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); overflow-x: auto; }
  `,
})
export class DiffViewerPage {
  protected readonly before = BEFORE;
  protected readonly after = AFTER;
  protected readonly a = signal('Shipping to a single address.\nPayment by card only.\nDelivery in 3 to 5 days.');
  protected readonly b = signal('Shipping to a single address.\nPayment by card or bank transfer.\nDelivery in 2 to 4 days.\nFree returns for 30 days.');
  protected readonly mode = signal<'side-by-side' | 'inline'>('side-by-side');
  protected readonly stats = computed(() => tngDiffStats(tngDiffLines(this.a(), this.b())));
  protected readonly words = tngDiffWords('the quick brown fox', 'the quick red fox')
    .map((p) => (p.type === 'equal' ? p.text : p.type === 'add' ? `[+${p.text}]` : `[-${p.text}]`))
    .join('');

  protected readonly sideCode = `<tng-diff-viewer
  [original]="before"
  [modified]="after"
  originalLabel="greeting.ts (before)"
  modifiedLabel="greeting.ts (after)" />`;
  protected readonly inlineCode = `<tng-diff-viewer [original]="before" [modified]="after" mode="inline" [contextLines]="1" />`;
  protected readonly sideTs = `import { Component } from '@angular/core';
import { TngDiffViewer } from 'tesserang';

@Component({
  imports: [TngDiffViewer],
  template: '<tng-diff-viewer [original]="before" [modified]="after" />',
})
export class Review {
  before = 'line one\\nline two';
  after = 'line one\\nline 2';
}`;
  protected readonly liveCode = `<textarea [ngModel]="a()" (ngModelChange)="a.set($event)"></textarea>
<textarea [ngModel]="b()" (ngModelChange)="b.set($event)"></textarea>

<tng-diff-viewer [original]="a()" [modified]="b()" [mode]="mode()" [collapseUnchanged]="false" />`;
  protected readonly liveTs = `a = signal('Delivery in 3 to 5 days.');
b = signal('Delivery in 2 to 4 days.');
mode = signal<'side-by-side' | 'inline'>('side-by-side');`;
  protected readonly engineCode = `import { tngDiffLines, tngDiffWords, tngDiffStats } from 'tesserang';

const ops = tngDiffLines(oldText, newText);
// [{ type: 'equal' | 'add' | 'remove', text, aIndex, bIndex }, ...]
const { added, removed, unchanged } = tngDiffStats(ops);

const parts = tngDiffWords('the quick brown fox', 'the quick red fox');
// [{ type: 'equal', text: 'the quick ' }, { type: 'remove', text: 'brown' },
//  { type: 'add', text: 'red' }, { type: 'equal', text: ' fox' }]`;
}
