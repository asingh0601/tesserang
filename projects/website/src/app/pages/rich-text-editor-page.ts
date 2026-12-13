import { Component, computed, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngRichTextEditor, TngRteImageHandler, TngRteItem, tngSanitizeHtml } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';

const SAMPLE = `<h2>Quarterly update</h2>
<p>Revenue grew <strong>12%</strong> and support tickets fell by <em>a third</em>. Read the <a href="https://example.com/report" target="_blank">full report</a>.</p>
<ul>
  <li>Launched the <u>billing portal</u></li>
  <li>Moved search to the new index
    <ul><li>p95 latency down to 120 ms</li></ul>
  </li>
</ul>
<ul data-task=""><li data-checked="true">Ship dark mode</li><li data-checked="false">Write the migration guide</li></ul>
<blockquote><p>Ship small, ship often.</p></blockquote>
<table>
  <thead><tr><th>Plan</th><th>Seats</th><th>Price</th></tr></thead>
  <tbody><tr><td>Team</td><td>10</td><td>$49</td></tr><tr><td>Business</td><td>50</td><td>$199</td></tr></tbody>
</table>
<p>Water is H<sub>2</sub>O; E = mc<sup>2</sup>. Call <code>export()</code> to download.</p>`;

const HOSTILE = `<p onclick="alert(1)">Hello <b>world</b></p>
<script>alert('xss')</script>
<a href="javascript:alert(1)">bad link</a>
<a href="https://example.com">good link</a>
<img src="https://picsum.photos/seed/tng/120/60" alt="Sample" onerror="alert(1)">
<img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+">
<p style="color:#dc2626;position:fixed;background:url(javascript:alert(1))">Red text</p>`;

@Component({
  imports: [TngRichTextEditor, FormsModule, ReactiveFormsModule, DemoBlock],
  template: `
    <h1>Rich text editor</h1>
    <p class="lead">
      A WYSIWYG editor whose value is an HTML string. Whatever is typed, pasted, dropped, loaded or edited in the source tab goes through an
      allow-list sanitiser, so the value is safe to store and to render. It works with <code>ngModel</code>, reactive forms and Signal Forms
      (<code>[formField]</code>), has a collapsing toolbar, tables, task lists, links, images (with your own upload), clean paste from Word and Google
      Docs, an HTML source tab and a character limit.
    </p>

    <web-demo title="Basic, with ngModel" [code]="basicCode" [ts]="basicTs">
      <tng-rich-text-editor [(ngModel)]="html" placeholder="Start writing..." minHeight="16rem" />
      <details class="out">
        <summary>The value ({{ html().length }} characters of HTML)</summary>
        <pre>{{ html() }}</pre>
      </details>
    </web-demo>

    <web-demo title="Reactive form with required and a limit" [code]="formCode" [ts]="formTs">
      <tng-rich-text-editor [formControl]="body" [maxLength]="400" [invalid]="body.invalid && body.touched" placeholder="Describe the problem" minHeight="9rem" />
      <p class="muted">{{ body.invalid && body.touched ? 'A description is required.' : 'Required, up to 400 characters.' }}</p>
      <p class="muted">Status: <code>{{ body.status }}</code>, touched: <code>{{ body.touched }}</code></p>
    </web-demo>

    <web-demo title="Images through your own upload" [code]="imageCode" [ts]="imageTs">
      <tng-rich-text-editor
        [(ngModel)]="withImages"
        [imageHandler]="upload"
        (imageUpload)="uploads.update((l) => [...l, $event.name])"
        (imageError)="uploadError.set($event)"
        placeholder="Paste or drop an image, or use the Image button"
        minHeight="10rem"
        [toolbar]="imageToolbar"
      />
      <p class="muted">Paste, drop or pick an image file: <code>imageUpload</code> fires with the file, <code>imageHandler</code> stores it and returns the URL (here a fake upload that takes 800 ms and returns a placeholder picture).</p>
      <p class="muted">Uploaded so far: {{ uploads().length ? uploads().join(', ') : 'nothing' }} @if (uploadError()) { <span class="err">{{ uploadError() }}</span> }</p>
    </web-demo>

    <web-demo title="Custom toolbar" [code]="toolbarCode" [ts]="toolbarTs">
      <tng-rich-text-editor [(ngModel)]="short" [toolbar]="simpleToolbar" [showSource]="false" [showCounter]="false" placeholder="A minimal editor for comments" minHeight="6rem" />
    </web-demo>

    <web-demo title="Markdown shortcuts and paste options" [code]="mdCode" [ts]="mdTs">
      <tng-rich-text-editor [(ngModel)]="notes" [markdownShortcuts]="true" placeholder="Try typing # Title, - item, 1. step or > quote" minHeight="10rem" />
      <p class="muted">
        Type <code># </code> for a heading, <code>- </code> for a list, <code>1. </code> for a numbered list, <code>[] </code> for a task list,
        <code>&gt; </code> for a quote, a word between backticks for inline code, or three backticks and Enter for a code block.
        Paste cleans Word and Google Docs markup; <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd> pastes plain text.
      </p>
    </web-demo>

    <web-demo title="Read only" [code]="roCode" [ts]="roTs">
      <tng-rich-text-editor [ngModel]="sample" [readonly]="true" minHeight="6rem" [showSource]="false" />
    </web-demo>

    <web-demo title="Disabled and invalid" [code]="stateCode" [ts]="stateTs">
      <tng-rich-text-editor [ngModel]="'<p>Nothing can be changed here.</p>'" [disabled]="true" minHeight="4rem" [showSource]="false" />
      <br />
      <tng-rich-text-editor [ngModel]="'<p>Please fix this field.</p>'" [invalid]="true" minHeight="4rem" [showSource]="false" />
    </web-demo>

    <web-demo title="The sanitiser on its own" [code]="sanitizeCode" [ts]="sanitizeCode">
      <p class="muted">
        <code>tngSanitizeHtml(html, options)</code> parses in a detached document and rebuilds the tree from an allow-list. Edit the input; the output
        is what the editor would store.
      </p>
      <div class="cols">
        <label>
          <span class="muted">Untrusted input</span>
          <textarea class="ta" rows="9" [value]="hostile()" (input)="hostile.set($any($event.target).value)" aria-label="Untrusted HTML"></textarea>
        </label>
        <div>
          <span class="muted">Sanitised output</span>
          <pre class="out">{{ cleaned() }}</pre>
        </div>
      </div>
    </web-demo>

    <h2>How it edits</h2>
    <ul>
      <li>
        The editing surface is a <code>contenteditable</code> element, but <strong>formatting does not use <code>document.execCommand</code></strong>.
        Bold, lists, headings, links, tables, colours and the rest are implemented with <code>Selection</code>, <code>Range</code> and plain DOM
        operations, and undo and redo are the editor's own history of sanitised snapshots (about 200 steps, typing is grouped).
        The browser still does typing, caret movement, spell-check, IME composition, copy and cut. Enter, Backspace at the start of a block, Tab in
        lists and tables, paste and drop are handled by the editor so every browser behaves the same.
      </li>
      <li>Blocks are <code>p</code>, <code>h1</code> to <code>h6</code>, <code>pre</code>, lists, <code>blockquote</code>, tables and <code>hr</code>. A list item holds its text directly; a table cell holds paragraphs.</li>
      <li>Limits: merged table cells (<code>colspan</code>, <code>rowspan</code>) are kept but not created, and the row and column commands assume a plain grid. Indent and outdent act on list items only.</li>
    </ul>

    <h2>Safety</h2>
    <ul>
      <li>
        Every value in and out passes <code>tngSanitizeHtml</code>: scripts, styles, frames, forms, svg, math and event handlers are dropped; only the style
        properties colour, background colour, font size and text alignment survive, with validated values; links keep <code>http</code>,
        <code>https</code>, <code>mailto</code>, <code>tel</code> and relative addresses (whitespace hidden in the scheme and <code>//host</code> are refused) and get
        <code>rel="noopener noreferrer"</code>; images keep <code>http</code>, <code>https</code> and relative sources, plus <code>data:image/png|jpeg|gif|webp|avif</code> only with
        <code>allowDataImages</code>.
      </li>
      <li>Without a DOM (server rendering that has no <code>DOMParser</code>) the sanitiser escapes everything, so the result is text, never markup.</li>
      <li>The editing area is filled with <code>innerHTML</code> only from sanitiser output. Still sanitise on the server too: a client check is never your only defence.</li>
    </ul>

    <h2>Keyboard</h2>
    <ul>
      <li><kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>B</kbd> bold, <kbd>I</kbd> italic, <kbd>U</kbd> underline, <kbd>Shift</kbd>+<kbd>X</kbd> strikethrough, <kbd>K</kbd> link, <kbd>Z</kbd> undo, <kbd>Y</kbd> or <kbd>Shift</kbd>+<kbd>Z</kbd> redo, <kbd>Shift</kbd>+<kbd>V</kbd> paste as plain text.</li>
      <li>The toolbar is one tab stop with a roving tabindex: arrow keys, <kbd>Home</kbd> and <kbd>End</kbd> move inside it, <kbd>Esc</kbd> returns to the text, and <kbd>Alt</kbd>+<kbd>F10</kbd> jumps from the text to the toolbar.</li>
      <li>On a menu button <kbd>Enter</kbd>, <kbd>Space</kbd> or <kbd>Down</kbd> opens the menu; arrows, <kbd>Home</kbd> and <kbd>End</kbd> move, <kbd>Esc</kbd> closes and returns to the button.</li>
      <li><kbd>Tab</kbd> in a list indents, <kbd>Shift</kbd>+<kbd>Tab</kbd> outdents; in a table it moves between cells (and adds a row after the last one). Elsewhere <kbd>Tab</kbd> leaves the editor, so it is never a keyboard trap.</li>
      <li><kbd>Enter</kbd> on an empty list item or empty quote line steps out; <kbd>Backspace</kbd> at the start of a heading, code block or item turns it back into a paragraph.</li>
    </ul>

    <h2>Accessibility</h2>
    <ul>
      <li>The surface is <code>role="textbox"</code> with <code>aria-multiline</code>, <code>aria-readonly</code> and <code>aria-invalid</code>; the counter is its description. Tool buttons have names and <code>aria-pressed</code> for toggles; menus use <code>role="menu"</code> with radio items.</li>
      <li>The link and image dialogs are labelled, validate with an <code>aria-invalid</code> field and a <code>role="alert"</code> message, close with <kbd>Esc</kbd> and return the focus to the button that opened them.</li>
      <li>Uploading, a reached character limit and image errors are announced in a polite live region. All texts come from the <code>labels</code> input.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .err { color: var(--tng-danger); }
    .out { margin: 0.75rem 0 0; }
    .out pre, pre.out { margin: 0.5rem 0 0; padding: 0.6rem 0.8rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); overflow: auto; max-height: 14rem; font-size: 0.8rem; white-space: pre-wrap; word-break: break-word; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border); border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; }
    .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 1rem; }
    .ta { box-sizing: border-box; width: 100%; padding: 0.6rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: inherit; font: 0.8rem ui-monospace, Menlo, Consolas, monospace; }
  `,
})
export class RichTextEditorPage {
  protected readonly sample = SAMPLE;
  protected readonly html = signal(SAMPLE);
  protected readonly body = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  protected readonly withImages = signal('<p>Drop a picture below this line.</p>');
  protected readonly short = signal('');
  protected readonly notes = signal('');
  protected readonly uploads = signal<string[]>([]);
  protected readonly uploadError = signal('');
  protected readonly hostile = signal(HOSTILE);
  protected readonly cleaned = computed(() => tngSanitizeHtml(this.hostile(), { allowDataImages: false }));

  protected readonly imageToolbar: TngRteItem[] = ['bold', 'italic', '|', 'image', 'link'];
  protected readonly simpleToolbar: TngRteItem[] = ['bold', 'italic', 'underline', '|', 'bulletList', 'numberedList', '|', 'link', 'clear'];

  protected readonly upload: TngRteImageHandler = (file) =>
    new Promise<string>((resolve) => setTimeout(() => resolve('https://picsum.photos/seed/' + encodeURIComponent(file.name) + '/320/160'), 800));

  protected readonly basicCode = `<tng-rich-text-editor
  [(ngModel)]="html"
  placeholder="Start writing..."
  minHeight="16rem" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngRichTextEditor } from 'tesserang/editors';

@Component({
  imports: [FormsModule, TngRichTextEditor],
  templateUrl: './article.html',
})
export class Article {
  // The value is an HTML string, already sanitised by the editor.
  protected readonly html = signal('<h2>Title</h2><p>Hello <strong>world</strong>.</p>');
}`;
  protected readonly formCode = `<tng-rich-text-editor
  [formControl]="body"
  [maxLength]="400"
  [invalid]="body.invalid && body.touched"
  placeholder="Describe the problem" />`;
  protected readonly formTs = `// An empty document is the empty string, so Validators.required works.
body = new FormControl('', { nonNullable: true, validators: [Validators.required] });`;
  protected readonly imageCode = `<tng-rich-text-editor
  [(ngModel)]="withImages"
  [imageHandler]="upload"
  (imageUpload)="onFile($event)"
  (imageError)="onError($event)" />`;
  protected readonly imageTs = `import { TngRteImageHandler } from 'tesserang/editors';

// Called for every picked, pasted or dropped image file. Return the public URL.
upload: TngRteImageHandler = async (file) => {
  const body = new FormData();
  body.append('file', file);
  const res = await fetch('/api/uploads', { method: 'POST', body });
  if (!res.ok) throw new Error('Upload failed');
  return (await res.json()).url;
};

// Without a handler, set allowDataImages to embed small images as data: URLs instead.`;
  protected readonly toolbarCode = `<tng-rich-text-editor
  [(ngModel)]="short"
  [toolbar]="simpleToolbar"
  [showSource]="false"
  [showCounter]="false" />`;
  protected readonly toolbarTs = `import { TngRteItem } from 'tesserang/editors';

// '|' starts a new group. When the editor is narrow the tail of the list moves into a More menu.
simpleToolbar: TngRteItem[] = ['bold', 'italic', 'underline', '|', 'bulletList', 'numberedList', '|', 'link', 'clear'];

// All ids: undo redo format bold italic underline strike subscript superscript color highlight size align
// bulletList numberedList taskList outdent indent quote code codeBlock link image table rule clear`;
  protected readonly mdCode = `<tng-rich-text-editor
  [(ngModel)]="notes"
  [markdownShortcuts]="true" />

<!-- [pasteAsPlainText]="true" makes every paste plain text -->`;
  protected readonly mdTs = `notes = signal('');`;
  protected readonly roCode = `<tng-rich-text-editor [ngModel]="article" [readonly]="true" [showSource]="false" />`;
  protected readonly roTs = `article = '<h2>Quarterly update</h2><p>Read only.</p>';`;
  protected readonly stateCode = `<tng-rich-text-editor [ngModel]="text" [disabled]="true" />
<tng-rich-text-editor [ngModel]="text" [invalid]="true" />`;
  protected readonly stateTs = `text = '<p>Nothing can be changed here.</p>';`;
  protected readonly sanitizeCode = `import { tngSanitizeHtml, tngCleanPastedHtml } from 'tesserang/editors';

const safe = tngSanitizeHtml(untrusted, {
  allowDataImages: false,   // data:image/... sources are dropped
  allowImages: true,
  allowTables: true,
  allowStyles: true,        // colour, background-color, font-size, text-align only
});

// Pasted Word / Google Docs markup becomes plain structure first:
const pasted = tngCleanPastedHtml(clipboardHtml);`;
}
