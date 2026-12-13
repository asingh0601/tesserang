import { Component, computed, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngMarkdownEditor, TngMarkdownView, tngParseMarkdown } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './markdown-editor-page.en.json';

registerEn('markdown-editor', en);

const SAMPLE = `# Release notes

Version **2.4** is out. It adds _dark mode_, fixes ~~two~~ three bugs and ships a new \`export()\` helper.

## What changed

- [x] Dark mode for every page
- [x] Faster search
- [ ] Offline mode
  - cache the last 50 items
  - sync when back online

1. Update the package
2. Run the migration
3. Restart the service

> Tip: read the [upgrade guide](https://example.com/upgrade) before you start.

| Plan | Seats | Price |
|:-----|:-----:|------:|
| Team | 10 | $49 |
| Business | 50 | $199 |

\`\`\`ts
const total = items.reduce((sum, i) => sum + i.price, 0);
\`\`\`

---

Raw HTML such as <b>this</b> stays visible as text.`;

@Component({
  imports: [TngMarkdownEditor, FormsModule, ReactiveFormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'markdown-editor.title' | t }}</h1>
    <p class="lead" [tHtml]="'markdown-editor.lead'"></p>

    <web-demo [title]="'markdown-editor.demos.split.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-markdown-editor label="Release notes" [(ngModel)]="text" [(view)]="view" minHeight="22rem" />
      <p class="muted">{{ 'markdown-editor.demos.split.characters' | t: { count: text().length } }}</p>
    </web-demo>

    <web-demo [title]="'markdown-editor.demos.form.title' | t" [code]="formCode" [ts]="formTs">
      <tng-markdown-editor label="Comment" ariaLabel="Comment" [formControl]="comment" [maxLength]="280" minHeight="9rem" placeholder="Write a comment. **Markdown** works." [invalid]="comment.invalid && comment.touched" />
      <p class="muted">{{ comment.invalid && comment.touched ? ('markdown-editor.demos.form.required' | t) : ('markdown-editor.demos.form.hint' | t) }}</p>
    </web-demo>

    <web-demo [title]="'markdown-editor.demos.readonly.title' | t" [code]="roCode" [ts]="roTs">
      <tng-markdown-editor label="Read only" [ngModel]="'**Locked** text with a [link](https://example.com).'" [readonly]="true" view="preview" minHeight="5rem" />
      <br />
      <tng-markdown-editor label="Disabled" [ngModel]="'Nothing can be changed.'" [disabled]="true" view="write" minHeight="5rem" [toolbar]="false" />
    </web-demo>

    <web-demo [title]="'markdown-editor.demos.parser.title' | t" [code]="astCode" [ts]="astCode">
      <p class="muted" [tHtml]="'markdown-editor.demos.parser.intro'"></p>
      <pre class="out">{{ ast() }}</pre>
    </web-demo>

    <h2>{{ 'markdown-editor.keys.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'markdown-editor.keys.format'"></li>
      <li [tHtml]="'markdown-editor.keys.enter'"></li>
      <li [tHtml]="'markdown-editor.keys.tab'"></li>
      <li [tHtml]="'markdown-editor.keys.toolbar'"></li>
    </ul>

    <h2>{{ 'markdown-editor.preview.heading' | t }}</h2>
    <ul>
      <li>{{ 'markdown-editor.preview.blocks' | t }}</li>
      <li [tHtml]="'markdown-editor.preview.links'"></li>
      <li>{{ 'markdown-editor.preview.html' | t }}</li>
    </ul>

    <h2>{{ 'markdown-editor.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'markdown-editor.a11y.toolbar'"></li>
      <li>{{ 'markdown-editor.a11y.layout' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .out { margin: 0; padding: 0.6rem 0.8rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); overflow: auto; max-height: 16rem; font-size: 0.8rem; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border); border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; }
  `,
})
export class MarkdownEditorPage {
  protected readonly text = signal(SAMPLE);
  protected readonly view = signal<TngMarkdownView>('split');
  protected readonly comment = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(280)] });
  protected readonly ast = computed(() => JSON.stringify(tngParseMarkdown('# Hi **there**\n\n- [x] done'), null, 2));

  protected readonly basicCode = `<tng-markdown-editor
  label="Release notes"
  [(ngModel)]="text"
  [(view)]="view"
  minHeight="22rem" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMarkdownEditor, TngMarkdownView } from 'tesserang/editors';

@Component({
  imports: [FormsModule, TngMarkdownEditor],
  templateUrl: './notes.html',
})
export class Notes {
  protected readonly text = signal('# Release notes');
  protected readonly view = signal<TngMarkdownView>('split');
}`;
  protected readonly formCode = `<tng-markdown-editor
  label="Comment"
  [formControl]="comment"
  [maxLength]="280"
  minHeight="9rem"
  [invalid]="comment.invalid && comment.touched" />`;
  protected readonly formTs = `comment = new FormControl('', { nonNullable: true, validators: [Validators.required] });`;
  protected readonly roCode = `<tng-markdown-editor label="Read only" [ngModel]="note" [readonly]="true" view="preview" />
<tng-markdown-editor label="Disabled" [ngModel]="note" [disabled]="true" view="write" [toolbar]="false" />`;
  protected readonly roTs = `note = '**Locked** text with a [link](https://example.com).';`;
  protected readonly astCode = `import { tngParseMarkdown, tngRenderMarkdown } from 'tesserang/editors';

const tree = tngParseMarkdown('# Hi **there**');
// [{ type: 'heading', level: 1, children: [
//     { type: 'text', value: 'Hi ' },
//     { type: 'strong', children: [{ type: 'text', value: 'there' }] } ] }]

// Render into any element without innerHTML:
tngRenderMarkdown(document, tree, container);`;
}
