import { Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngCodeCaret, TngCodeEditor, TngCompletionAccepted, TngCompletionItem, TngCompletionProvider } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './code-editor-page.en.json';

registerEn('code-editor', en);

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
  imports: [TngCodeEditor, ReactiveFormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'code-editor.title' | t }}</h1>
    <p class="lead" [tHtml]="'code-editor.lead'"></p>

    <web-demo [title]="'code-editor.pick.title' | t" [code]="basicCode" [ts]="basicTs">
      <label class="pick">
        {{ 'code-editor.pick.language' | t }}
        <select class="sel" (change)="setLang($any($event.target).value)">
          @for (l of langs; track l) {
            <option [value]="l" [selected]="l === lang()">{{ l }}</option>
          }
        </select>
      </label>
      <tng-code-editor [value]="source()" (valueChange)="source.set($event)" [language]="lang()" height="17rem" ariaLabel="Source code" (caretChange)="caret.set($event)" />
      <p class="muted">{{ (caret().selected ? 'code-editor.pick.caretSelected' : 'code-editor.pick.caret') | t: { line: caret().line, column: caret().column, selected: caret().selected } }}</p>
    </web-demo>

    <web-demo [title]="'code-editor.readOnly.title' | t" [code]="readCode">
      <tng-code-editor [value]="samples['sql']" language="sql" [readOnly]="true" height="12rem" ariaLabel="Query (read-only)" />
    </web-demo>

    <web-demo [title]="'code-editor.form.title' | t" [code]="formCode" [ts]="formTs">
      <tng-code-editor [formControl]="json" language="json" height="11rem" ariaLabel="Configuration" />
      <p class="muted" [class.bad]="!jsonOk()">{{ (jsonOk() ? 'code-editor.form.valid' : 'code-editor.form.invalid') | t }}</p>
    </web-demo>

    <web-demo [title]="'code-editor.big.title' | t" [code]="bigCode">
      <tng-code-editor [value]="big" language="ts" height="18rem" ariaLabel="Large file" />
      <p class="muted">{{ 'code-editor.big.note' | t }}</p>
    </web-demo>

    <web-demo [title]="'code-editor.complete.title' | t" [code]="completeCode" [ts]="completeTs">
      <p class="muted" [tHtml]="'code-editor.complete.hint'"></p>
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
      <p class="muted">{{ (lastAccepted() ? 'code-editor.complete.accepted' : 'code-editor.complete.none') | t: { value: lastAccepted() } }}</p>
    </web-demo>

    <h2>{{ 'code-editor.autocomplete.heading' | t }}</h2>
    <p [tHtml]="'code-editor.autocomplete.intro'"></p>
    <ul>
      <li [tHtml]="'code-editor.autocomplete.opens'"></li>
      <li [tHtml]="'code-editor.autocomplete.never'"></li>
      <li [tHtml]="'code-editor.autocomplete.fast'"></li>
      <li [tHtml]="'code-editor.autocomplete.a11y'"></li>
    </ul>

    <h2>{{ 'code-editor.why.heading' | t }}</h2>
    <p [tHtml]="'code-editor.why.body'"></p>

    <h2>{{ 'code-editor.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'code-editor.a11y.label'"></li>
      <li [tHtml]="'code-editor.a11y.tab'"></li>
      <li [tHtml]="'code-editor.a11y.outdent'"></li>
      <li [tHtml]="'code-editor.a11y.undo'"></li>
      <li [tHtml]="'code-editor.a11y.enter'"></li>
      <li [tHtml]="'code-editor.a11y.contrast'"></li>
    </ul>

    <h2>{{ 'code-editor.limits.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'code-editor.limits.long'"></li>
      <li [tHtml]="'code-editor.limits.lexical'"></li>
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
