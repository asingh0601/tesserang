import { Component, computed, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngRichTextEditor, TngRteImageHandler, TngRteImageResult, TngRteItem, tngSanitizeHtml } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './rich-text-editor-page.en.json';

registerEn('rich-text-editor', en);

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
  imports: [TngRichTextEditor, FormsModule, ReactiveFormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'rich-text-editor.title' | t }}</h1>
    <p class="lead" [tHtml]="'rich-text-editor.lead'"></p>

    <web-demo [title]="'rich-text-editor.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-rich-text-editor [(ngModel)]="html" [placeholder]="'rich-text-editor.demos.basic.placeholder' | t" minHeight="16rem" />
      <details class="out">
        <summary>{{ 'rich-text-editor.demos.basic.value' | t: { count: html().length } }}</summary>
        <pre>{{ html() }}</pre>
      </details>
    </web-demo>

    <web-demo [title]="'rich-text-editor.demos.form.title' | t" [code]="formCode" [ts]="formTs">
      <tng-rich-text-editor [formControl]="body" [maxLength]="400" [invalid]="body.invalid && body.touched" [placeholder]="'rich-text-editor.demos.form.placeholder' | t" minHeight="9rem" />
      <p class="muted">{{ (body.invalid && body.touched ? 'rich-text-editor.demos.form.required' : 'rich-text-editor.demos.form.limit') | t }}</p>
      <p class="muted" [tHtml]="'rich-text-editor.demos.form.status'" [tHtmlParams]="{ status: body.status, touched: '' + body.touched }"></p>
    </web-demo>

    <web-demo [title]="'rich-text-editor.demos.images.title' | t" [code]="imageCode" [ts]="imageTs">
      <tng-rich-text-editor
        [(ngModel)]="withImages"
        [imageHandler]="upload"
        (imageUpload)="uploads.update((l) => [...l, $event.name])"
        (imageError)="uploadError.set($event)"
        [placeholder]="'rich-text-editor.demos.images.placeholder' | t"
        minHeight="10rem"
        [toolbar]="imageToolbar"
      />
      <p class="muted" [tHtml]="'rich-text-editor.demos.images.text'"></p>
      <p class="muted">{{ 'rich-text-editor.demos.images.uploaded' | t: { list: uploads().length ? uploads().join(', ') : ('rich-text-editor.demos.images.nothing' | t) } }} @if (uploadError()) { <span class="err">{{ uploadError() }}</span> }</p>
    </web-demo>

    <web-demo [title]="'rich-text-editor.demos.toolbar.title' | t" [code]="toolbarCode" [ts]="toolbarTs">
      <tng-rich-text-editor [(ngModel)]="short" [toolbar]="simpleToolbar" [showSource]="false" [showCounter]="false" [placeholder]="'rich-text-editor.demos.toolbar.placeholder' | t" minHeight="6rem" />
    </web-demo>

    <web-demo [title]="'rich-text-editor.demos.markdown.title' | t" [code]="mdCode" [ts]="mdTs">
      <tng-rich-text-editor [(ngModel)]="notes" [markdownShortcuts]="true" [placeholder]="'rich-text-editor.demos.markdown.placeholder' | t" minHeight="10rem" />
      <p class="muted" [tHtml]="'rich-text-editor.demos.markdown.text'"></p>
    </web-demo>

    <web-demo [title]="'rich-text-editor.demos.readonly.title' | t" [code]="roCode" [ts]="roTs">
      <tng-rich-text-editor [ngModel]="sample" [readonly]="true" minHeight="6rem" [showSource]="false" />
    </web-demo>

    <web-demo [title]="'rich-text-editor.demos.states.title' | t" [code]="stateCode" [ts]="stateTs">
      <tng-rich-text-editor [ngModel]="'<p>Nothing can be changed here.</p>'" [disabled]="true" minHeight="4rem" [showSource]="false" />
      <br />
      <tng-rich-text-editor [ngModel]="'<p>Please fix this field.</p>'" [invalid]="true" minHeight="4rem" [showSource]="false" />
    </web-demo>

    <web-demo [title]="'rich-text-editor.demos.sanitiser.title' | t" [code]="sanitizeCode" [ts]="sanitizeCode">
      <p class="muted" [tHtml]="'rich-text-editor.demos.sanitiser.text'"></p>
      <div class="cols">
        <label>
          <span class="muted">{{ 'rich-text-editor.demos.sanitiser.input' | t }}</span>
          <textarea class="ta" rows="9" [value]="hostile()" (input)="hostile.set($any($event.target).value)" [attr.aria-label]="'rich-text-editor.demos.sanitiser.inputAria' | t"></textarea>
        </label>
        <div>
          <span class="muted">{{ 'rich-text-editor.demos.sanitiser.output' | t }}</span>
          <pre class="out">{{ cleaned() }}</pre>
        </div>
      </div>
    </web-demo>

    <h2>{{ 'rich-text-editor.edits.title' | t }}</h2>
    <ul>
      <li [tHtml]="'rich-text-editor.edits.surface'"></li>
      <li [tHtml]="'rich-text-editor.edits.blocks'"></li>
      <li [tHtml]="'rich-text-editor.edits.limits'"></li>
    </ul>

    <h2>{{ 'rich-text-editor.safety.title' | t }}</h2>
    <ul>
      <li [tHtml]="'rich-text-editor.safety.allowList'"></li>
      <li [tHtml]="'rich-text-editor.safety.noDom'"></li>
      <li [tHtml]="'rich-text-editor.safety.innerHtml'"></li>
    </ul>

    <h2>{{ 'rich-text-editor.keyboard.title' | t }}</h2>
    <ul>
      <li [tHtml]="'rich-text-editor.keyboard.shortcuts'"></li>
      <li [tHtml]="'rich-text-editor.keyboard.toolbar'"></li>
      <li [tHtml]="'rich-text-editor.keyboard.menu'"></li>
      <li [tHtml]="'rich-text-editor.keyboard.tab'"></li>
      <li [tHtml]="'rich-text-editor.keyboard.enter'"></li>
    </ul>

    <h2>{{ 'rich-text-editor.a11y.title' | t }}</h2>
    <ul>
      <li [tHtml]="'rich-text-editor.a11y.roles'"></li>
      <li [tHtml]="'rich-text-editor.a11y.dialogs'"></li>
      <li [tHtml]="'rich-text-editor.a11y.live'"></li>
    </ul>

    <h2>{{ 'rich-text-editor.frame.title' | t }}</h2>
    <p [tHtml]="'rich-text-editor.frame.intro'"></p>
    <web-demo [title]="'rich-text-editor.frame.demo' | t" [code]="frameCode" [ts]="frameTs">
      <tng-rich-text-editor
        [(ngModel)]="framed"
        [imageHandler]="uploadSized"
        [maxImageWidth]="maxWidth()"
        [imageTools]="tools()"
        (imageSelect)="selectedImage.set($event ? { alt: $event.alt, width: $event.width } : null)"
        [toolbar]="imageToolbar"
        [placeholder]="'rich-text-editor.demos.images.placeholder' | t"
        minHeight="14rem"
      />
      <div class="frame-opts">
        <label class="frame-check">
          <input type="checkbox" [checked]="tools()" (change)="tools.set($any($event.target).checked)" />
          <span>{{ 'rich-text-editor.frame.tools' | t }}</span>
        </label>
        <label class="frame-check">
          <input type="checkbox" [checked]="maxWidth() > 0" (change)="maxWidth.set($any($event.target).checked ? 320 : 0)" />
          <span>{{ 'rich-text-editor.frame.cap' | t }}</span>
        </label>
      </div>
      <p class="muted" role="status">{{ 'rich-text-editor.frame.selected' | t: { value: selectedImage() ? (selectedImage()!.alt || ('rich-text-editor.frame.noAlt' | t)) + ', ' + selectedImage()!.width + ' px' : ('rich-text-editor.frame.none' | t) } }}</p>
    </web-demo>
    <h3>{{ 'rich-text-editor.frame.keysTitle' | t }}</h3>
    <ul>
      <li [tHtml]="'rich-text-editor.frame.keys'"></li>
      <li [tHtml]="'rich-text-editor.frame.bar'"></li>
      <li [tHtml]="'rich-text-editor.frame.result'"></li>
      <li [tHtml]="'rich-text-editor.frame.a11y'"></li>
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
    .frame-opts { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; margin-top: 0.75rem; }
    .frame-check { display: inline-flex; align-items: center; gap: 0.5rem; }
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

  protected readonly framed = signal('<p>Click the picture to select it, then use the frame.</p><p><img src="https://picsum.photos/seed/tng-frame/480/240" alt="A sample picture" width="240"></p>');
  protected readonly tools = signal(true);
  protected readonly maxWidth = signal(0);
  protected readonly selectedImage = signal<{ alt: string; width: number } | null>(null);
  protected readonly uploadSized: TngRteImageHandler = (file) =>
    new Promise<TngRteImageResult>((resolve) =>
      setTimeout(() => resolve({ url: 'https://picsum.photos/seed/' + encodeURIComponent(file.name) + '/480/240', width: 240, alt: file.name }), 500),
    );

  protected readonly imageToolbar: TngRteItem[] = ['bold', 'italic', '|', 'image', 'link'];
  protected readonly simpleToolbar: TngRteItem[] = ['bold', 'italic', 'underline', '|', 'bulletList', 'numberedList', '|', 'link', 'clear'];

  protected readonly upload: TngRteImageHandler = (file) =>
    new Promise<string>((resolve) => setTimeout(() => resolve('https://picsum.photos/seed/' + encodeURIComponent(file.name) + '/320/160'), 800));

  protected readonly frameCode = `<tng-rich-text-editor
  [(ngModel)]="html"
  [imageTools]="true"
  [maxImageWidth]="320"
  [imageHandler]="upload"
  (imageSelect)="current.set($event)" />`;
  protected readonly frameTs = `import { TngRteImageHandler, TngRteImageResult } from 'tesserang/editors';

// The handler may return a bare URL, or { url, width?, alt? } to insert the picture at a size with alternative text.
upload: TngRteImageHandler = async (file): Promise<TngRteImageResult> => {
  const { url } = await this.api.upload(file);
  return { url, width: 240, alt: file.name };
};

// imageSelect: the selected <img>, or null when the selection is cleared (draw your own bar).
current = signal<HTMLImageElement | null>(null);`;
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
