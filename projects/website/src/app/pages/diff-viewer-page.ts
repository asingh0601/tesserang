import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngDiffViewer, tngDiffLines, tngDiffStats, tngDiffWords } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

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
  imports: [TngDiffViewer, TngButton, FormsModule, DemoBlock],
  template: `
    <h1>Diff viewer</h1>
    <p class="lead">
      Compare two texts side by side or inline, with line numbers, word level highlights inside changed lines and long
      unchanged regions folded away. The diff engine is exported too, so you can compute a diff without drawing it.
    </p>

    <web-demo title="Side by side" [code]="sideCode" [ts]="sideTs">
      <tng-diff-viewer [original]="before" [modified]="after" originalLabel="greeting.ts (before)" modifiedLabel="greeting.ts (after)" />
    </web-demo>

    <web-demo title="Inline, one line of context" [code]="inlineCode" [ts]="sideTs">
      <tng-diff-viewer [original]="before" [modified]="after" mode="inline" [contextLines]="1" />
    </web-demo>

    <web-demo title="Compare what you type" [code]="liveCode" [ts]="liveTs">
      <div class="two">
        <label>Original <textarea class="field" rows="4" [ngModel]="a()" (ngModelChange)="a.set($event)"></textarea></label>
        <label>Modified <textarea class="field" rows="4" [ngModel]="b()" (ngModelChange)="b.set($event)"></textarea></label>
      </div>
      <div class="row">
        <button tng-button size="sm" variant="outline" (click)="mode.set(mode() === 'inline' ? 'side-by-side' : 'inline')">Mode: {{ mode() }}</button>
      </div>
      <tng-diff-viewer [original]="a()" [modified]="b()" [mode]="mode()" [collapseUnchanged]="false" />
    </web-demo>

    <web-demo title="The engine on its own" [code]="engineCode" [ts]="engineCode">
      <p class="muted">
        <code>tngDiffLines</code> on the two inputs above gives {{ stats().added }} added, {{ stats().removed }} removed and {{ stats().unchanged }} unchanged lines;
        <code>tngDiffWords('the quick brown fox', 'the quick red fox')</code> gives:
      </p>
      <pre class="out">{{ words }}</pre>
    </web-demo>

    <h2>Notes</h2>
    <ul>
      <li><strong>Algorithm.</strong> Myers' O(ND) difference on interned lines after trimming the common head and tail. Two 20,000 line files with a few edits compare in milliseconds. When the texts differ by more than 3,000 edits the exact search stops and the changed region is shown as one replacement, with a notice (<code>approximateText</code>). Above <code>maxLines</code> (20,000) per side nothing is compared and a message is shown.</li>
      <li><strong>Large results.</strong> At most <code>pageSize</code> rows are drawn; a button reveals more.</li>
      <li><strong>Narrow screens.</strong> A side-by-side viewer switches to inline at 600px and below (<code>responsive</code>). Long lines scroll horizontally inside the viewer.</li>
      <li><strong>Selection.</strong> Line numbers and markers cannot be selected, so copying a range of lines copies only the code.</li>
    </ul>

    <h2>Accessibility</h2>
    <ul>
      <li>Changes never rely on colour: added lines carry a <code>+</code> marker and removed lines a <code>-</code>; changed words are also underlined (added) or struck through (removed).</li>
      <li>Each marker has an accessible name (<code>added</code> / <code>removed</code>, both inputs) and the summary is a live <code>status</code> region.</li>
      <li>The scrollable area is focusable, so a keyboard user can scroll long lines with the arrow keys; the collapse buttons are ordinary buttons.</li>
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
