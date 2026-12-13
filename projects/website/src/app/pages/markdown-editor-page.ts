import { Component, computed, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngMarkdownEditor, TngMarkdownView, tngParseMarkdown } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';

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
  imports: [TngMarkdownEditor, FormsModule, ReactiveFormsModule, DemoBlock],
  template: `
    <h1>Markdown editor</h1>
    <p class="lead">
      A textarea with a formatting toolbar and a live preview. The preview is built from a parsed tree with
      <code>createElement</code> and <code>textContent</code>, never <code>innerHTML</code>, so pasted or hostile Markdown cannot run code.
      The value is the Markdown source and it works with <code>ngModel</code>, reactive forms and Signal Forms.
    </p>

    <web-demo title="Split view with ngModel" [code]="basicCode" [ts]="basicTs">
      <tng-markdown-editor label="Release notes" [(ngModel)]="text" [(view)]="view" minHeight="22rem" />
      <p class="muted">{{ text().length }} characters of source.</p>
    </web-demo>

    <web-demo title="Reactive form with a limit" [code]="formCode" [ts]="formTs">
      <tng-markdown-editor label="Comment" ariaLabel="Comment" [formControl]="comment" [maxLength]="280" minHeight="9rem" placeholder="Write a comment. **Markdown** works." [invalid]="comment.invalid && comment.touched" />
      <p class="muted">{{ comment.invalid && comment.touched ? 'A comment is required.' : 'Required, up to 280 characters.' }}</p>
    </web-demo>

    <web-demo title="Read only and disabled" [code]="roCode" [ts]="roTs">
      <tng-markdown-editor label="Read only" [ngModel]="'**Locked** text with a [link](https://example.com).'" [readonly]="true" view="preview" minHeight="5rem" />
      <br />
      <tng-markdown-editor label="Disabled" [ngModel]="'Nothing can be changed.'" [disabled]="true" view="write" minHeight="5rem" [toolbar]="false" />
    </web-demo>

    <web-demo title="The parser on its own" [code]="astCode" [ts]="astCode">
      <p class="muted">
        <code>tngParseMarkdown('# Hi **there**')</code> returns a typed tree you can render yourself or inspect:
      </p>
      <pre class="out">{{ ast() }}</pre>
    </web-demo>

    <h2>Keys and editing</h2>
    <ul>
      <li><kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>B</kbd> bold, <kbd>I</kbd> italic, <kbd>K</kbd> link. Undo and redo are the textarea's own (<kbd>Ctrl</kbd>+<kbd>Z</kbd>, <kbd>Ctrl</kbd>+<kbd>Y</kbd>); every toolbar action goes through the browser's editing command so it can be undone.</li>
      <li><kbd>Enter</kbd> inside a list item or quote continues it (numbered lists count up, task items start unchecked); <kbd>Enter</kbd> on an empty item ends the list.</li>
      <li><kbd>Tab</kbd> on a list item indents it and <kbd>Shift</kbd>+<kbd>Tab</kbd> outdents it. Anywhere else <kbd>Tab</kbd> moves focus on, so the editor is never a keyboard trap.</li>
      <li>The toolbar is one tab stop; use the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd> to move inside it.</li>
    </ul>

    <h2>What the preview allows</h2>
    <ul>
      <li>Headings (ATX and underlined), paragraphs, hard breaks, emphasis, strong, strikethrough, inline code, fenced and indented code (no highlighting), block quotes, nested bullet, numbered and task lists, tables with alignment, horizontal rules.</li>
      <li>Links: <code>http</code>, <code>https</code>, <code>mailto</code>, <code>tel</code> and relative URLs only, with <code>rel="noopener noreferrer"</code>. Images: <code>https</code> and relative only. Anything else (<code>javascript:</code>, <code>data:</code>, <code>//host</code>, hidden characters in the scheme) is shown as plain text.</li>
      <li>Raw HTML is never interpreted; it appears as text.</li>
    </ul>

    <h2>Accessibility</h2>
    <ul>
      <li>The toolbar has <code>role="toolbar"</code> with a roving tab stop; every button has an accessible name (all texts come from the <code>labels</code> input). The Write, Split and Preview buttons are a group of toggle buttons (<code>aria-pressed</code>).</li>
      <li>At 600px and below the split view stacks the textarea above the preview. The preview is a focusable region so it can be scrolled by keyboard.</li>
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
