import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngFilePreview, TngFilePreviewError, TngFilePreviewInfo } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { demoCode, demoCsv, demoHostile, demoJson, demoLongText, makeDemoPdf } from '../shared/demo-gallery';
import { makePicture, makeToneWav, makeVideo } from '../shared/demo-media';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './file-preview-page.en.json';

registerEn('file-preview', en);

interface Status {
  key: string;
  params?: Record<string, string | number>;
}

interface Sample {
  id: string;
  label: string;
  source: Blob | string | null;
  name?: string;
}

@Component({
  imports: [TngFilePreview, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'file-preview.title' | t }}</h1>
    <p class="lead" [tHtml]="'file-preview.lead'"></p>

    <web-demo [title]="'file-preview.demos.samples.title' | t" [code]="samplesCode" [ts]="samplesTs">
      <div class="picker" role="group" [attr.aria-label]="'file-preview.demos.samples.group' | t">
        @for (s of samples(); track s.id) {
          <button tng-button size="sm" [variant]="s.id === pick() ? 'solid' : 'outline'" [attr.aria-pressed]="s.id === pick()" (click)="choose(s)">{{ s.label | t }}</button>
        }
      </div>
      <tng-file-preview [source]="current()?.source ?? null" [name]="current()?.name ?? ''" height="22rem" (loaded)="onLoaded($event)" (failed)="onFailed($event)" />
      <p class="muted" aria-live="polite">@if (status(); as s) { {{ s.key | t: s.params }} }</p>
    </web-demo>

    <web-demo [title]="'file-preview.demos.pick.title' | t" [code]="pickCode" [ts]="pickTs">
      <input type="file" class="file" [attr.aria-label]="'file-preview.demos.pick.input' | t" (change)="onPick($event)" />
      <tng-file-preview [source]="picked()" height="20rem" />
    </web-demo>

    <web-demo [title]="'file-preview.demos.url.title' | t" [code]="urlCode" [ts]="urlTs">
      <div class="picker" role="group" [attr.aria-label]="'file-preview.demos.url.group' | t">
        <button tng-button size="sm" variant="outline" (click)="url.set(picture())">{{ 'file-preview.demos.url.picture' | t }}</button>
        <button tng-button size="sm" variant="outline" (click)="url.set('/assets/not-here.txt')">{{ 'file-preview.demos.url.missing' | t }}</button>
        <button tng-button size="sm" variant="outline" (click)="url.set('javascript:alert(1)')">{{ 'file-preview.demos.url.unsafe' | t }}</button>
      </div>
      <tng-file-preview [source]="url()" height="16rem" (failed)="onFailed($event)" />
    </web-demo>

    <web-demo [title]="'file-preview.demos.limits.title' | t" [code]="limitCode" [ts]="limitTs">
      <div class="picker" role="group" [attr.aria-label]="'file-preview.demos.limits.group' | t">
        <button tng-button size="sm" variant="outline" (click)="limitCase.set('text')">{{ 'file-preview.demos.limits.long' | t }}</button>
        <button tng-button size="sm" variant="outline" (click)="limitCase.set('big')">{{ 'file-preview.demos.limits.big' | t }}</button>
      </div>
      <tng-file-preview [source]="longText()" [name]="limitCase() === 'text' ? 'server.log' : 'huge.log'" [maxTextSize]="600" [maxSize]="limitCase() === 'text' ? 1048576 : 2048" height="14rem" />
    </web-demo>

    <web-demo [title]="'file-preview.demos.texts.title' | t" [code]="textsCode" [ts]="textsTs">
      <tng-file-preview [source]="null" [showHeader]="false" [labels]="{ empty: 'Elija un archivo para ver una vista previa.' }" />
    </web-demo>

    <h2>{{ 'file-preview.behaviour.title' | t }}</h2>
    <ul>
      <li [tHtml]="'file-preview.behaviour.detection'"></li>
      <li [tHtml]="'file-preview.behaviour.text'"></li>
      <li [tHtml]="'file-preview.behaviour.json'"></li>
      <li [tHtml]="'file-preview.behaviour.pdf'"></li>
      <li [tHtml]="'file-preview.behaviour.revoked'"></li>
      <li [tHtml]="'file-preview.behaviour.cors'"></li>
    </ul>

    <h2>{{ 'file-preview.a11y.title' | t }}</h2>
    <ul>
      <li [tHtml]="'file-preview.a11y.region'"></li>
      <li [tHtml]="'file-preview.a11y.table'"></li>
      <li [tHtml]="'file-preview.a11y.labels'"></li>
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
  protected readonly status = signal<Status | null>(null);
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
        { id: 'text', label: 'file-preview.samples.text', source: text('Meeting notes\n\n- Ship the 2.4 release on Thursday\n- Rotate the API keys\n- Ask Lena about the invoice export\n'), name: 'notes.txt' },
        { id: 'code', label: 'file-preview.samples.code', source: text(demoCode, 'text/typescript'), name: 'hello.component.ts' },
        { id: 'json', label: 'file-preview.samples.json', source: text(demoJson, 'application/json'), name: 'invoice.json' },
        { id: 'csv', label: 'file-preview.samples.csv', source: text(demoCsv, 'text/csv'), name: 'hours.csv' },
        { id: 'pdf', label: 'file-preview.samples.pdf', source: makeDemoPdf(), name: 'summary.pdf' },
        { id: 'audio', label: 'file-preview.samples.audio', source: makeToneWav(6), name: 'tune.wav' },
        { id: 'hostile', label: 'file-preview.samples.hostile', source: text(demoHostile, 'text/html'), name: 'page.html' },
        { id: 'empty', label: 'file-preview.samples.empty', source: new Blob([], { type: 'text/plain' }), name: 'empty.txt' },
        { id: 'zip', label: 'file-preview.samples.zip', source: new Blob([new Uint8Array([80, 75, 3, 4])], { type: 'application/zip' }), name: 'archive.zip' },
        { id: 'binary', label: 'file-preview.samples.binary', source: new Blob([new Uint8Array([65, 0, 66, 0, 200, 255])], { type: 'text/plain' }), name: 'fake.txt' },
      ];
      this.samples.set(base);
      this.current.set(base[0]);
      this.longText.set(text(demoLongText()));
      makePicture(1200, 750).then((b) => {
        if (!b) return;
        const sample: Sample = { id: 'image', label: 'file-preview.samples.image', source: b, name: 'landscape.png' };
        this.samples.update((s) => [...s.slice(0, 5), sample, ...s.slice(5)]);
        const u = URL.createObjectURL(b);
        this.urls.push(u);
        this.picture.set(u);
      });
      this.samples.update((s) => [...s.slice(0, 6), { id: 'video', label: 'file-preview.samples.video', source: null, name: 'clip.webm' }, ...s.slice(6)]);
    });
    inject(DestroyRef).onDestroy(() => this.urls.forEach((u) => URL.revokeObjectURL(u)));
  }

  protected async choose(s: Sample): Promise<void> {
    this.pick.set(s.id);
    this.status.set(null);
    if (s.id === 'video' && !s.source) {
      this.current.set(null);
      this.status.set({ key: 'file-preview.status.recording' });
      const b = await makeVideo(3);
      if (!b) {
        this.status.set({ key: 'file-preview.status.noRecorder' });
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
    const base = i.name ? 'file-preview.status.loaded' : 'file-preview.status.loadedNoName';
    const key = i.size == null ? base : base + 'Size';
    this.status.set({ key, params: { kind: i.kind, name: i.name ?? '', size: i.size ?? 0 } });
  }

  protected onFailed(e: TngFilePreviewError): void {
    this.status.set({ key: 'file-preview.status.failed', params: { reason: e.reason } });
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
