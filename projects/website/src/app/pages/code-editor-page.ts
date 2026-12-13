import { Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngCodeCaret, TngCodeEditor, TngCompletionAccepted, TngCompletionItem, TngCompletionProvider } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';

const SAMPLES: Record<string, string> = {
  ts: `import { signal } from '@angular/core';

interface Todo {
  id: number;
  title: string;
  done: boolean;
}

/* Keeps the list in a signal. */
export class TodoStore {
  private readonly items = signal<Todo[]>([]);

  add(title: string): Todo {
    const todo = { id: Date.now(), title, done: false };
    this.items.update((all) => [...all, todo]);
    return todo; // returned for the caller
  }

  readonly remaining = () => this.items().filter((t) => !t.done).length;
}
`,
  json: `{
  "name": "tesserang",
  "private": false,
  "version": "1.4.0",
  "keywords": ["angular", "ui"],
  "engines": { "node": ">=20" },
  "sideEffects": false,
  "author": null
}
`,
  html: `<!-- A small card -->
<section class="card" id="intro" data-state="open">
  <h2>Hello &amp; welcome</h2>
  <p>Edit me, <a href="/docs" target="_blank">then read the docs</a>.</p>
  <button type="button" disabled>Save</button>
</section>
`,
  css: `/* Theme tokens */
:root {
  --brand: #0d9488;
  --radius: 8px;
}

@media (min-width: 40rem) {
  .card:hover > h2 {
    color: var(--brand);
    margin: 0 0 0.5rem;
    transition: color 140ms ease;
  }
}
`,
  sql: `-- Orders per customer this year
SELECT c.name, COUNT(*) AS orders, SUM(o.total) AS revenue
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.created_at >= '2026-01-01' AND o.status <> 'cancelled'
GROUP BY c.name
HAVING COUNT(*) > 3
ORDER BY revenue DESC
LIMIT 10;
`,
  markdown: `# Release notes

A **small** release with *three* changes, see [the docs](https://example.com).

- Faster search
- \`--tng-radius\` token
> Thanks to everyone who reported bugs.

\`\`\`ts
const answer = 42;
\`\`\`
`,
  plain: 'Plain text has no highlighting.\nIt still has line numbers, undo and redo.',
};

@Component({
  imports: [TngCodeEditor, ReactiveFormsModule, DemoBlock],
  template: `
    <h1>Code editor</h1>
    <p class="lead">
      A light editor with line numbers, a current-line highlight, indent and outdent with Tab, auto-closing brackets, undo and redo, and built-in highlighting
      for JSON, HTML, CSS, JavaScript, TypeScript, SQL and Markdown. No dependency; it follows the <code>--tng-*</code> tokens, dark mode included.
    </p>

    <web-demo title="Pick a language" [code]="basicCode" [ts]="basicTs">
      <label class="pick">
        Language
        <select class="sel" (change)="setLang($any($event.target).value)">
          @for (l of langs; track l) {
            <option [value]="l" [selected]="l === lang()">{{ l }}</option>
          }
        </select>
      </label>
      <tng-code-editor [value]="source()" (valueChange)="source.set($event)" [language]="lang()" height="17rem" ariaLabel="Source code" (caretChange)="caret.set($event)" />
      <p class="muted">Line {{ caret().line }}, column {{ caret().column }}{{ caret().selected ? ' (' + caret().selected + ' selected)' : '' }}</p>
    </web-demo>

    <web-demo title="Read-only" [code]="readCode">
      <tng-code-editor [value]="samples['sql']" language="sql" [readOnly]="true" height="12rem" ariaLabel="Query (read-only)" />
    </web-demo>

    <web-demo title="Inside a reactive form" [code]="formCode" [ts]="formTs">
      <tng-code-editor [formControl]="json" language="json" height="11rem" ariaLabel="Configuration" />
      <p class="muted" [class.bad]="!jsonOk()">{{ jsonOk() ? 'Valid JSON' : 'Not valid JSON yet' }}</p>
    </web-demo>

    <web-demo title="Ten thousand lines" [code]="bigCode">
      <tng-code-editor [value]="big" language="ts" height="18rem" ariaLabel="Large file" />
      <p class="muted">Only the lines in view are drawn, so typing and scrolling stay smooth.</p>
    </web-demo>

    <web-demo title="Autocomplete" [code]="completeCode" [ts]="completeTs">
      <p class="muted">Type <code>sel</code>, <code>this.</code> or <code>Math.</code>, or press Ctrl+Space. Arrow keys choose, Enter or Tab accept, Escape closes.</p>
      <tng-code-editor
        [(value)]="script"
        language="ts"
        height="13rem"
        ariaLabel="Script with suggestions"
        [autoComplete]="true"
        [completions]="words"
        [completionProvider]="provider"
        (completionAccepted)="lastAccepted.set($event.item.label)"
      />
      <p class="muted">{{ lastAccepted() ? 'Last accepted: ' + lastAccepted() : 'Nothing accepted yet' }}</p>
    </web-demo>

    <h2>Autocomplete</h2>
    <p>
      Set <code>autoComplete</code> to show a suggestion list under the caret. Give it a fixed list with <code>completions</code>, or a function with
      <code>completionProvider</code> that looks at the text before the caret and returns the right list (after <code>this.</code>, inside a tag, and so on).
      When both are set the provider wins; return <code>null</code> for no suggestions. Suggestions are filtered by what is typed and ranked: a prefix beats the start of a word
      (<code>cS</code> for <code>myCoolSignal</code>), which beats letters found in order; ties go to what you accepted before, then alphabetical order. An item's
      <code>insert</code> may contain <code>$0</code> to mark where the caret ends up, and new lines in it keep the line's indent.
    </p>
    <ul>
      <li>The list opens as you type letters and the characters in <code>completionTriggers</code> (default <code>.&lt;[(*#@|:</code>), and by hand with Ctrl+Space.</li>
      <li>It never opens while an input method is composing, in a read-only or disabled editor, or with a range selected, and it closes when the editor loses focus, the caret moves sideways or you click in the text.</li>
      <li>Only the caret's line is read to find the word, so it stays fast in a 10,000 line text. A provider that throws is ignored.</li>
      <li>Accessibility: the text area becomes a <code>combobox</code> (<code>aria-expanded</code>, <code>aria-controls</code>, <code>aria-activedescendant</code>), the list is a <code>listbox</code> of <code>option</code>s, and a polite live region announces how many suggestions there are. Escape closes the list first; the next Escape then Tab leaves the editor as before. The list does not animate with reduced motion and is kept inside the editor, also on a phone.</li>
    </ul>

    <h2>Why a textarea with a highlighted layer</h2>
    <p>
      The text you type lives in a real <code>textarea</code> whose own text is transparent; the coloured text is drawn behind it, line by line, and moved with its scroll
      position. That keeps what native controls do best: the caret, selection, drag and drop, spell and IME composition, mobile keyboards, accessibility
      names and form integration. A <code>contenteditable</code> would need all of that rebuilt. The price is that lines do not wrap and every line has the same fixed
      height (<code>lineHeight</code>), which is also what lets the editor draw only the visible lines.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The editor is a labelled textarea (<code>ariaLabel</code>) described by a hint. The gutter and the highlight layer are hidden from assistive technology.</li>
      <li><strong>Tab inserts an indent, so it would trap keyboard users: press Escape, then Tab, to move focus on.</strong> This is announced once. In read-only mode Tab always moves focus.</li>
      <li>Shift+Tab outdents. With several lines selected, Tab and Shift+Tab indent and outdent every selected line.</li>
      <li>Ctrl or Cmd with Z undoes, with Y or Shift+Z redoes. Quick typing is one undo step. Mobile undo gestures are routed to the same history.</li>
      <li>Enter keeps the current indent and adds one level after an opening bracket. Typing <kbd>(</kbd> <kbd>[</kbd> <kbd>{{ '{' }}</kbd> <kbd>"</kbd> <kbd>'</kbd> or a backtick adds the closing character, typing the closer steps over it, Backspace between a pair removes both, and a selection is wrapped.</li>
      <li>Colours have at least 4.5:1 contrast against the background in both light and dark.</li>
    </ul>

    <h2>Limits</h2>
    <ul>
      <li>Lines longer than 2000 characters are shown without colours so a minified file cannot stall the page.</li>
      <li>Highlighting is lexical (it colours tokens, it does not parse), which is right for an editor in a form and not meant to replace a language server.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .bad { color: var(--tng-danger); }
    .pick { display: inline-flex; align-items: center; gap: 0.5rem; margin-bottom: 0.6rem; font-size: 0.875rem; font-weight: 600; color: var(--tng-text-muted); }
    .sel { height: 2.25rem; padding: 0 0.6rem; font: inherit; color: var(--tng-text); background: var(--tng-surface); border: 1px solid var(--tng-border-strong); border-radius: 8px; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class CodeEditorPage {
  protected readonly samples = SAMPLES;
  protected readonly langs = Object.keys(SAMPLES);
  protected readonly lang = signal('ts');
  protected readonly source = signal(SAMPLES['ts']);
  protected readonly caret = signal<TngCodeCaret>({ line: 1, column: 1, selected: 0 });

  protected readonly script = signal('const total = 0;\n');
  protected readonly lastAccepted = signal('');
  protected readonly words: TngCompletionItem[] = [
    { label: 'select', kind: 'function', detail: 'pick one option' },
    { label: 'selectAll', kind: 'function', detail: 'pick every option' },
    { label: 'signal', insert: 'signal($0)', kind: 'function', detail: 'writable signal' },
    { label: 'computed', insert: 'computed(() => $0)', kind: 'function', detail: 'derived signal' },
    { label: 'for loop', insert: 'for (const item of $0) {\n  \n}', kind: 'snippet', documentation: 'Loops over a list.' },
  ];
  protected readonly provider: TngCompletionProvider = (ctx) => {
    if (/Math\.\w*$/.test(ctx.before)) return ['abs', 'ceil', 'floor', 'max', 'min', 'round'].map((label) => ({ label, kind: 'function' as const, detail: 'Math' }));
    if (/this\.\w*$/.test(ctx.before)) return [{ label: 'total', kind: 'property' }, { label: 'add', kind: 'function' }];
    return this.words;
  };

  protected readonly json = new FormControl('{\n  "retries": 3,\n  "hosts": ["a.example.com"]\n}', { nonNullable: true });
  protected readonly jsonOk = computed(() => {
    try {
      JSON.parse(this.jsonValue());
      return true;
    } catch {
      return false;
    }
  });
  private readonly jsonValue = signal(this.json.value);

  protected readonly big = Array.from({ length: 10000 }, (_, i) => `export const value${i} = compute(${i}, "row ${i}"); // line ${i + 1}`).join('\n');

  constructor() {
    this.json.valueChanges.subscribe((v) => this.jsonValue.set(v));
  }

  protected setLang(l: string): void {
    this.lang.set(l);
    this.source.set(SAMPLES[l]);
  }

  protected readonly basicCode = `<tng-code-editor [(value)]="source" [language]="lang" height="17rem" ariaLabel="Source code" (caretChange)="caret.set($event)" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngCodeCaret, TngCodeEditor } from 'tesserang/editors';

@Component({
  imports: [TngCodeEditor],
  template: \`<!-- the HTML tab -->\`,
})
export class Snippet {
  lang = signal('ts'); // json, html, css, js, ts, sql, markdown or plain
  source = signal('const answer = 42;');
  caret = signal<TngCodeCaret>({ line: 1, column: 1, selected: 0 });
}`;
  protected readonly completeCode = `<tng-code-editor
  [(value)]="script"
  language="ts"
  [autoComplete]="true"
  [completions]="words"
  [completionProvider]="provider"
  (completionAccepted)="lastAccepted.set($event.item.label)" />`;
  protected readonly completeTs = `import { TngCompletionItem, TngCompletionProvider } from 'tesserang/editors';

words: TngCompletionItem[] = [
  { label: 'select', kind: 'function', detail: 'pick one option' },
  { label: 'signal', insert: 'signal($0)', kind: 'function' },   // $0 = where the caret goes
  { label: 'for loop', insert: 'for (const item of $0) {\\n  \\n}', kind: 'snippet' },
];

// context-aware: ctx has text, caret, line, before (line up to the caret) and word
provider: TngCompletionProvider = (ctx) => {
  if (/Math\\.\\w*$/.test(ctx.before)) return [{ label: 'floor' }, { label: 'round' }];
  return this.words;               // or null for no suggestions
};`;
  protected readonly readCode = `<tng-code-editor [value]="query" language="sql" [readOnly]="true" height="12rem" ariaLabel="Query (read-only)" />`;
  protected readonly formCode = `<tng-code-editor [formControl]="json" language="json" height="11rem" ariaLabel="Configuration" />`;
  protected readonly formTs = `json = new FormControl('{ "retries": 3 }', { nonNullable: true });`;
  protected readonly bigCode = `<tng-code-editor [value]="big" language="ts" height="18rem" ariaLabel="Large file" />`;
}
