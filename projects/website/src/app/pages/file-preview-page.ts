import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngFilePreview, TngFilePreviewError, TngFilePreviewInfo } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { demoCode, demoCsv, demoHostile, demoJson, demoLongText, makeDemoPdf } from '../shared/demo-gallery';
import { makePicture, makeToneWav, makeVideo } from '../shared/demo-media';

interface Sample {
  id: string;
  label: string;
  source: Blob | string | null;
  name?: string;
}

@Component({
  imports: [TngFilePreview, TngButton, DemoBlock],
  template: `
    <h1>File preview</h1>
    <p class="lead">
      Shows a file from an address, a <code>Blob</code> or a <code>File</code>: pictures, PDFs in the browser's own viewer, text and code, JSON
      (pretty-printed), CSV as a table, audio and video, and a download card for everything else. The type comes from the MIME type, then from the
      file extension. Content is only ever shown as text, never run or inserted as HTML.
    </p>

    <web-demo title="One component, many kinds of file" [code]="samplesCode" [ts]="samplesTs">
      <div class="picker" role="group" aria-label="Sample files">
        @for (s of samples(); track s.id) {
          <button tng-button size="sm" [variant]="s.id === pick() ? 'solid' : 'outline'" [attr.aria-pressed]="s.id === pick()" (click)="choose(s)">{{ s.label }}</button>
        }
      </div>
      <tng-file-preview [source]="current()?.source ?? null" [name]="current()?.name ?? ''" height="22rem" (loaded)="onLoaded($event)" (failed)="onFailed($event)" />
      <p class="muted" aria-live="polite">{{ status() }}</p>
    </web-demo>

    <web-demo title="Preview a file from the user's computer" [code]="pickCode" [ts]="pickTs">
      <input type="file" class="file" aria-label="Choose a file to preview" (change)="onPick($event)" />
      <tng-file-preview [source]="picked()" height="20rem" />
    </web-demo>

    <web-demo title="From an address, including a missing file and an unsafe address" [code]="urlCode" [ts]="urlTs">
      <div class="picker" role="group" aria-label="Addresses">
        <button tng-button size="sm" variant="outline" (click)="url.set(picture())">Picture at a blob: address</button>
        <button tng-button size="sm" variant="outline" (click)="url.set('/assets/not-here.txt')">A file that is missing (404)</button>
        <button tng-button size="sm" variant="outline" (click)="url.set('javascript:alert(1)')">A javascript: address</button>
      </div>
      <tng-file-preview [source]="url()" height="16rem" (failed)="onFailed($event)" />
    </web-demo>

    <web-demo title="Size limits: maxSize and maxTextSize" [code]="limitCode" [ts]="limitTs">
      <div class="picker" role="group" aria-label="Limits">
        <button tng-button size="sm" variant="outline" (click)="limitCase.set('text')">A long text, first 600 bytes</button>
        <button tng-button size="sm" variant="outline" (click)="limitCase.set('big')">A file over the 2 KB limit</button>
      </div>
      <tng-file-preview [source]="longText()" [name]="limitCase() === 'text' ? 'server.log' : 'huge.log'" [maxTextSize]="600" [maxSize]="limitCase() === 'text' ? 1048576 : 2048" height="14rem" />
    </web-demo>

    <web-demo title="Translated texts and no header" [code]="textsCode" [ts]="textsTs">
      <tng-file-preview [source]="null" [showHeader]="false" [labels]="{ empty: 'Elija un archivo para ver una vista previa.' }" />
    </web-demo>

    <h2>Behaviour worth knowing</h2>
    <ul>
      <li>Type detection: the MIME type first (a <code>File</code> from a picker has one), then the extension. A MIME type of <code>application/octet-stream</code> or an empty one falls back to the extension. For an address the extension decides; the response's Content-Type is used only when the address has no known extension. Use <code>type</code> or <code>name</code> to override.</li>
      <li>Text, code, JSON and CSV are read as UTF-8 up to <code>maxTextSize</code> bytes and shown as text in a <code>pre</code>; HTML, SVG and script files are shown as source, never rendered. A file with NUL bytes is treated as binary and not shown as text. Bad bytes become the replacement character.</li>
      <li>JSON is re-printed with two-space indentation (very large numbers lose precision, as in any <code>JSON.parse</code>); invalid or cut JSON is shown as plain text with a note.</li>
      <li>PDFs open in an <code>object</code> element with a download link inside it as the fallback. There is no PDF engine in the library, so a browser or phone without a built-in viewer shows the link.</li>
      <li>Object addresses made for a <code>Blob</code> are revoked when the source changes or the component is destroyed. Only <code>http</code>, <code>https</code>, <code>blob</code> and relative addresses are accepted, plus <code>data:</code> for pictures, audio, video and text.</li>
      <li>Reading an address as text uses <code>fetch</code>, so it needs the server's CORS headers if it is on another origin; pictures, audio, video and PDFs are handed to the browser without fetch. The <code>loaded</code> and <code>failed</code> outputs report the result with a reason (<code>too-large</code>, <code>empty</code>, <code>binary</code>, <code>unsupported</code>, <code>invalid-url</code>, <code>network</code>, <code>media</code>).</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The component is a <code>region</code> named after the file. The scrolling text and table areas are focusable regions, so the arrow keys, Page Up and Page Down scroll them from the keyboard.</li>
      <li>CSV uses a real <code>table</code> with column headers. Loading is announced with <code>role="status"</code>, errors with <code>role="alert"</code>; audio and video use the browser's own controls.</li>
      <li>Every text is replaceable through <code>labels</code>. Colours come from the <code>--tng-*</code> tokens, so dark mode follows the theme.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .picker { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.75rem; }
    .file { display: block; margin-bottom: 0.75rem; max-width: 100%; color: var(--tng-text); }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class FilePreviewPage {
  protected readonly samples = signal<Sample[]>([]);
  protected readonly pick = signal('text');
  protected readonly status = signal('');
  protected readonly picked = signal<File | null>(null);
  protected readonly url = signal<string | null>(null);
  protected readonly picture = signal('');
  protected readonly limitCase = signal<'text' | 'big'>('text');
  protected readonly longText = signal<Blob | null>(null);
  protected readonly current = signal<Sample | null>(null);
  private readonly urls: string[] = [];

  constructor() {
    afterNextRender(() => {
      const text = (s: string, type = 'text/plain') => new Blob([s], { type });
      const base: Sample[] = [
        { id: 'text', label: 'Text', source: text('Meeting notes\n\n- Ship the 2.4 release on Thursday\n- Rotate the API keys\n- Ask Lena about the invoice export\n'), name: 'notes.txt' },
        { id: 'code', label: 'Code', source: text(demoCode, 'text/typescript'), name: 'hello.component.ts' },
        { id: 'json', label: 'JSON', source: text(demoJson, 'application/json'), name: 'invoice.json' },
        { id: 'csv', label: 'CSV', source: text(demoCsv, 'text/csv'), name: 'hours.csv' },
        { id: 'pdf', label: 'PDF', source: makeDemoPdf(), name: 'summary.pdf' },
        { id: 'audio', label: 'Audio', source: makeToneWav(6), name: 'tune.wav' },
        { id: 'hostile', label: 'Hostile text', source: text(demoHostile, 'text/html'), name: 'page.html' },
        { id: 'empty', label: '0-byte file', source: new Blob([], { type: 'text/plain' }), name: 'empty.txt' },
        { id: 'zip', label: 'Unknown type', source: new Blob([new Uint8Array([80, 75, 3, 4])], { type: 'application/zip' }), name: 'archive.zip' },
        { id: 'binary', label: 'Binary named .txt', source: new Blob([new Uint8Array([65, 0, 66, 0, 200, 255])], { type: 'text/plain' }), name: 'fake.txt' },
      ];
      this.samples.set(base);
      this.current.set(base[0]);
      this.longText.set(text(demoLongText()));
      makePicture(1200, 750).then((b) => {
        if (!b) return;
        const sample: Sample = { id: 'image', label: 'Picture', source: b, name: 'landscape.png' };
        this.samples.update((s) => [...s.slice(0, 5), sample, ...s.slice(5)]);
        const u = URL.createObjectURL(b);
        this.urls.push(u);
        this.picture.set(u);
      });
      this.samples.update((s) => [...s.slice(0, 6), { id: 'video', label: 'Video (records 3 s)', source: null, name: 'clip.webm' }, ...s.slice(6)]);
    });
    inject(DestroyRef).onDestroy(() => this.urls.forEach((u) => URL.revokeObjectURL(u)));
  }

  protected async choose(s: Sample): Promise<void> {
    this.pick.set(s.id);
    this.status.set('');
    if (s.id === 'video' && !s.source) {
      this.current.set(null);
      this.status.set('Recording a 3 second clip in your browser...');
      const b = await makeVideo(3);
      if (!b) {
        this.status.set('This browser cannot record a demo clip.');
        return;
      }
      s.source = b;
    }
    this.current.set({ ...s });
  }

  protected onPick(e: Event): void {
    this.picked.set((e.target as HTMLInputElement).files?.[0] ?? null);
  }

  protected onLoaded(i: TngFilePreviewInfo): void {
    this.status.set(`loaded: ${i.kind}, ${i.name || 'no name'}${i.size == null ? '' : `, ${i.size} bytes`}`);
  }

  protected onFailed(e: TngFilePreviewError): void {
    this.status.set(`failed: ${e.reason}`);
  }

  protected readonly samplesCode = `<tng-file-preview [source]="sample.source" [name]="sample.name" height="22rem"
  (loaded)="onLoaded($event)" (failed)="onFailed($event)" />`;
  protected readonly samplesTs = `import { TngFilePreview, TngFilePreviewError, TngFilePreviewInfo } from 'tesserang/editors';

export class Viewer {
  sample = { source: new Blob(['{"a":1}'], { type: 'application/json' }), name: 'data.json' };

  onLoaded(i: TngFilePreviewInfo) { console.log(i.kind, i.name, i.size); }
  // reason: 'invalid-url' | 'too-large' | 'empty' | 'binary' | 'unsupported' | 'network' | 'media'
  onFailed(e: TngFilePreviewError) { console.warn(e.reason, e.message); }
}`;

  protected readonly pickCode = `<input type="file" (change)="pick($event)" />
<tng-file-preview [source]="file()" height="20rem" />`;
  protected readonly pickTs = `file = signal<File | null>(null);

pick(e: Event) {
  this.file.set((e.target as HTMLInputElement).files?.[0] ?? null);
}`;

  protected readonly urlCode = `<tng-file-preview source="/reports/summary.pdf" height="40rem" />
<tng-file-preview [source]="address" name="landscape.png" (failed)="problem($event)" />`;
  protected readonly urlTs = `// Pictures, audio, video and PDFs are given to the browser as they are. Text, JSON and CSV are read with fetch
// (the server needs CORS headers on another origin). javascript:, file: and similar addresses are refused.
address = '/assets/does-not-exist.txt';`;

  protected readonly limitCode = `<tng-file-preview [source]="blob" name="server.log" [maxTextSize]="600" [maxSize]="2048" />`;
  protected readonly limitTs = `// maxSize: bytes above which the file is refused (default 50 MB).
// maxTextSize: bytes of text that are read and shown (default 1 MB); the rest is cut with a note.
// maxRows: CSV rows shown (default 500).`;

  protected readonly textsCode = `<tng-file-preview [source]="null" [showHeader]="false"
  [labels]="{ empty: 'Elija un archivo para ver una vista previa.' }" />`;
  protected readonly textsTs = `// TngFilePreviewLabels: region, loading, empty, emptyFile, tooLarge, unsupported, error, invalidUrl, binary,
// download, truncated, rowsTruncated, jsonInvalid, pdfFallback, textArea. {size}, {max} and {n} are filled in.`;
}
