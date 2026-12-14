import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl, SafeUrl } from '@angular/platform-browser';
import { TngI18n, tngText } from 'tesserang';
import {
  tngPreviewBaseMime,
  tngPreviewDecode,
  tngPreviewDefaultLabels,
  tngPreviewDetect,
  tngPreviewExtension,
  tngPreviewFormat,
  tngPreviewFormatSize,
  tngPreviewIsTextKind,
  tngPreviewKindFromMime,
  tngPreviewKindFromName,
  tngPreviewLooksBinary,
  tngPreviewNameFromUrl,
  tngPreviewParseCsv,
  tngPreviewSafeUrl,
  TngFilePreviewLabels,
  TngPreviewKind,
} from './file-preview-logic';
import { tngCanFormat, tngFormatCode, tngFormatJson, TngFormatIndent } from '../code-editor/code-format';
import { tngCodeLanguage, tngCodeTokenize, TngCodeLanguage, TngCodeToken } from '../code-editor/code-logic';

/** What a finished preview reports. */
export interface TngFilePreviewInfo {
  /** The kind that was shown. */
  kind: TngPreviewKind;
  /** The file name, when known. */
  name: string;
  /** The size in bytes, when known (not known for an address that is only handed to the browser). */
  size: number | null;
  /** The MIME type that was used, when known. */
  mime: string;
}

/** Why a file could not be shown. */
export type TngFilePreviewFailure = 'invalid-url' | 'too-large' | 'empty' | 'binary' | 'unsupported' | 'network' | 'media';

/** What a failed preview reports. */
export interface TngFilePreviewError {
  /** The reason, to react to in code. */
  reason: TngFilePreviewFailure;
  /** The text shown to the user. */
  message: string;
  /** The file name, when known. */
  name: string;
}

type Status = 'idle' | 'loading' | 'ready' | 'empty' | 'too-large' | 'unsupported' | 'binary' | 'error' | 'invalid-url';

function readBlobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer().then((b) => new Uint8Array(b));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(blob);
  });
}

/**
 * Shows a file from an address, a `Blob` or a `File`: pictures, PDFs (in the browser's own viewer), plain text and code (size-capped and
 * always shown as text), JSON (pretty-printed), CSV and TSV (as a table), audio and video, and a download card for everything else. The type is
 * taken from the MIME type, then from the file extension. Nothing from the file is ever run or inserted as HTML, object addresses are
 * revoked when the file changes or the component is destroyed, and files over `maxSize` are refused with a message.
 *
 * @example
 * ```html
 * <tng-file-preview [source]="file" (loaded)="ready($event)" (failed)="problem($event)" />
 * <tng-file-preview source="/reports/summary.pdf" height="40rem" />
 * ```
 */
@Component({
  selector: 'tng-file-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-file-preview',
    role: 'region',
    '[attr.aria-label]': 'regionLabel()',
    '[attr.aria-busy]': 'status() === "loading" ? "true" : null',
    '[style.--tng-fp-height]': 'height()',
  },
  template: `
    @if (showHeader() && (resolvedName() || sizeText())) {
      <div class="tng-file-preview__head">
        <span class="tng-file-preview__name" [attr.title]="resolvedName() || null">{{ resolvedName() }}</span>
        @if (typeLabel(); as t) {
          <span class="tng-file-preview__badge">{{ t }}</span>
        }
        @if (sizeText(); as s) {
          <span class="tng-file-preview__size">{{ s }}</span>
        }
        <span class="tng-file-preview__spacer"></span>
        @if (showDownload() && downloadHref(); as href) {
          <a class="tng-file-preview__download" [href]="href" [attr.download]="downloadName()" [attr.target]="isBlobSource() ? null : '_blank'" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>
            {{ text().download }}
          </a>
        }
      </div>
    }

    <div class="tng-file-preview__body">
      @switch (status()) {
        @case ('idle') {
          <p class="tng-file-preview__note">{{ text().empty }}</p>
        }
        @case ('loading') {
          <p class="tng-file-preview__note" role="status"><span class="tng-file-preview__spinner" aria-hidden="true"></span>{{ text().loading }}</p>
        }
        @case ('ready') {
          @if (mediaFailed()) {
            <div class="tng-file-preview__card" role="alert">
              <p>{{ text().error }}</p>
              @if (downloadHref(); as href) {
                <a class="tng-file-preview__button" [href]="href" [attr.download]="downloadName()">{{ text().download }}</a>
              }
            </div>
          } @else {
            @switch (kind()) {
              @case ('image') {
                <div class="tng-file-preview__image">
                  <img [src]="mediaUrl()" [alt]="resolvedName()" (load)="onMediaLoad()" (error)="onMediaError()" />
                </div>
              }
              @case ('pdf') {
                <object class="tng-file-preview__pdf" type="application/pdf" [data]="pdfUrl()" [attr.aria-label]="resolvedName() || text().region" (load)="onMediaLoad()" (error)="onMediaError()">
                  <div class="tng-file-preview__card">
                    <p>{{ text().pdfFallback }}</p>
                    @if (downloadHref(); as href) {
                      <a class="tng-file-preview__button" [href]="href" [attr.download]="downloadName()">{{ text().download }}</a>
                    }
                  </div>
                </object>
              }
              @case ('audio') {
                <div class="tng-file-preview__audio">
                  <audio controls preload="metadata" [src]="mediaUrl()" [attr.aria-label]="resolvedName() || null" (loadedmetadata)="onMediaLoad()" (error)="onMediaError()"></audio>
                </div>
              }
              @case ('video') {
                <video class="tng-file-preview__video" controls playsinline preload="metadata" [src]="mediaUrl()" [attr.aria-label]="resolvedName() || null" (loadedmetadata)="onMediaLoad()" (error)="onMediaError()"></video>
              }
              @case ('csv') {
                @if (note()) {
                  <p class="tng-file-preview__hint">{{ note() }}</p>
                }
                <div class="tng-file-preview__scroll" tabindex="0" role="region" [attr.aria-label]="text().textArea">
                  <table class="tng-file-preview__table">
                    @if (csvHeader() && rows().length > 0) {
                      <thead>
                        <tr>
                          @for (cell of rows()[0]; track $index) {
                            <th scope="col">{{ cell }}</th>
                          }
                        </tr>
                      </thead>
                    }
                    <tbody>
                      @for (row of bodyRows(); track $index) {
                        <tr>
                          @for (cell of row; track $index) {
                            <td>{{ cell }}</td>
                          }
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
              @default {
                @if (note()) {
                  <p class="tng-file-preview__hint">{{ note() }}</p>
                }
                @if (formatTools() && canFormat()) {
                  <div class="tng-file-preview__tools">
                    <label class="tng-file-preview__field">
                      <span>{{ text().format }}</span>
                      <select (change)="setMode($any($event.target).value)">
                        <option value="raw" [selected]="mode() === 'raw'">{{ text().formatAsIs }}</option>
                        <option value="2" [selected]="mode() === '2'">{{ text().formatSpaces2 }}</option>
                        <option value="4" [selected]="mode() === '4'">{{ text().formatSpaces4 }}</option>
                        <option value="tab" [selected]="mode() === 'tab'">{{ text().formatTabs }}</option>
                        @if (kind() === 'json') {
                          <option value="min" [selected]="mode() === 'min'">{{ text().formatMinified }}</option>
                        }
                      </select>
                    </label>
                    @if (kind() === 'json' && !jsonInvalid()) {
                      <label class="tng-file-preview__check">
                        <input type="checkbox" [checked]="sortKeys()" (change)="sortKeys.set($any($event.target).checked)" />
                        <span>{{ text().sortKeys }}</span>
                      </label>
                    }
                  </div>
                }
                <div class="tng-file-preview__scroll" tabindex="0" role="region" [attr.aria-label]="text().textArea">
                  <pre class="tng-file-preview__pre" [class.is-wrapped]="wrap()"><code>@if (lines(); as ls) {@for (ln of ls; track $index) {<span class="tng-file-preview__line">@for (tk of ln; track $index) {<span [class]="'tng-file-preview__t-' + tk.t">{{ tk.s }}</span>}{{ $last ? '' : '\n' }}</span>}} @else {<span>{{ shown() }}</span>}</code></pre>
                </div>
              }
            }
          }
        }
        @default {
          <div class="tng-file-preview__card" [attr.role]="status() === 'error' || status() === 'invalid-url' ? 'alert' : 'status'">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5" /></svg>
            <p>{{ message() }}</p>
            @if (downloadHref(); as href) {
              <a class="tng-file-preview__button" [href]="href" [attr.download]="downloadName()" [attr.target]="isBlobSource() ? null : '_blank'" rel="noopener noreferrer">{{ text().download }}</a>
            }
          </div>
        }
      }
    </div>
  `,
  styleUrl: './file-preview.scss',
})
export class TngFilePreview {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly sanitizer = inject(DomSanitizer);

  /** What to preview: an address (string), a `Blob` or a `File`. Empty shows a note. */
  readonly source = input<string | Blob | File | null>(null);
  /** File name used for the header, the extension check and the download; defaults to the name of a `File` or the end of the address. */
  readonly name = input<string>('');
  /** MIME type that overrides the one of the `Blob` or the address. */
  readonly type = input<string>('');
  /** Files larger than this many bytes are not previewed (a `Blob` is checked at once, an address needs a text file or a Content-Length header). */
  readonly maxSize = input(52_428_800, { transform: numberAttribute });
  /** How many bytes of a text, code, JSON or CSV file are read and shown; the rest is cut with a note. */
  readonly maxTextSize = input(1_048_576, { transform: numberAttribute });
  /** How many CSV rows are shown. */
  readonly maxRows = input(500, { transform: numberAttribute });
  /** Treat the first CSV row as column headings. */
  readonly csvHeader = input(true, { transform: booleanAttribute });
  /** Wrap long lines of text instead of scrolling sideways. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Show the bar with the file name, type, size and download link. */
  readonly showHeader = input(true, { transform: booleanAttribute });
  /** Show the download link. */
  readonly showDownload = input(true, { transform: booleanAttribute });
  /** Height of the preview area (any CSS length); text and tables scroll inside it. */
  readonly height = input('32rem');
  /** Colours JSON and code by syntax. */
  readonly highlight = input(true, { transform: booleanAttribute });
  /** Shows the format menu (indent, minify, sort keys) above JSON and code. */
  readonly formatTools = input(true, { transform: booleanAttribute });
  /** Replaces some or all of the English texts, for translation. */
  readonly labels = input<Partial<TngFilePreviewLabels>>({});

  /** Emits when the file is shown (a picture or media file has loaded, or text has been read). */
  readonly loaded = output<TngFilePreviewInfo>();
  /** Emits when the file cannot be shown, with the reason. */
  readonly failed = output<TngFilePreviewError>();

  private readonly i18n = inject(TngI18n);
  protected readonly text = computed<TngFilePreviewLabels>(() => {
    const user = this.labels();
    const out = { ...tngPreviewDefaultLabels } as Record<string, string>;
    for (const k of Object.keys(tngPreviewDefaultLabels) as (keyof TngFilePreviewLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.filePreview.labels.' + k, user[k], tngPreviewDefaultLabels[k]);
    }
    return out as unknown as TngFilePreviewLabels;
  });
  protected readonly status = signal<Status>('idle');
  protected readonly kind = signal<TngPreviewKind>('unsupported');
  protected readonly resolvedName = signal('');
  protected readonly size = signal<number | null>(null);
  protected readonly mime = signal('');
  protected readonly mediaUrl = signal<string | null>(null);
  protected readonly downloadHref = signal<string | SafeUrl | null>(null);
  protected readonly isBlobSource = signal(false);
  protected readonly content = signal('');
  protected readonly rows = signal<string[][]>([]);
  protected readonly truncated = signal(false);
  protected readonly rowsCut = signal(false);
  protected readonly jsonInvalid = signal(false);
  protected readonly mediaFailed = signal(false);
  protected readonly jsonMode = signal<'raw' | '2' | '4' | 'tab' | 'min'>('2');
  protected readonly codeMode = signal<'raw' | '2' | '4' | 'tab' | 'min'>('raw');
  protected readonly sortKeys = signal(false);

  protected readonly language = computed<TngCodeLanguage>(() => {
    const k = this.kind();
    if (k === 'json') return 'json';
    return k === 'code' ? tngCodeLanguage(tngPreviewExtension(this.resolvedName())) : 'plain';
  });
  protected readonly canFormat = computed(() => (this.kind() === 'json' ? !this.truncated() : this.kind() === 'code' && tngCanFormat(this.language())));
  protected readonly mode = computed(() => (this.kind() === 'json' ? this.jsonMode() : this.codeMode()));

  /** The text as shown: JSON is pretty-printed by default, code stays as it is until a format is picked. */
  protected readonly shown = computed(() => {
    const raw = this.content();
    const k = this.kind();
    const tools = this.formatTools();
    if (k === 'json') {
      if (this.truncated() || this.jsonInvalid()) return raw;
      const m = tools ? this.jsonMode() : '2';
      if (m === 'raw') return raw;
      return tngFormatJson(raw, { minify: m === 'min', indent: m === 'min' ? undefined : ((m === 'tab' ? 'tab' : Number(m)) as TngFormatIndent), sortKeys: tools && this.sortKeys() }) ?? raw;
    }
    if (k === 'code' && tools && this.canFormat() && this.codeMode() !== 'raw') {
      const m = this.codeMode();
      return tngFormatCode(raw, this.language(), (m === 'tab' ? 'tab' : Number(m)) as TngFormatIndent);
    }
    return raw;
  });

  /** Coloured lines, or null when the text is plain, colouring is off, or the file is too long to colour smoothly. */
  protected readonly lines = computed<TngCodeToken[][] | null>(() => {
    const lang = this.language();
    if (!this.highlight() || lang === 'plain') return null;
    const text = this.shown();
    if (text.length > 400_000) return null;
    return tngCodeTokenize(text, lang);
  });

  protected setMode(value: string): void {
    const v = (['raw', '2', '4', 'tab', 'min'].includes(value) ? value : 'raw') as 'raw' | '2' | '4' | 'tab' | 'min';
    if (this.kind() === 'json') this.jsonMode.set(v);
    else this.codeMode.set(v === 'min' ? 'raw' : v);
  }

  protected readonly regionLabel = computed(() => this.resolvedName() || this.text().region);
  protected readonly sizeText = computed(() => {
    const s = this.size();
    return s == null ? '' : tngPreviewFormatSize(s);
  });
  protected readonly typeLabel = computed(() => {
    const ext = tngPreviewExtension(this.resolvedName());
    if (ext) return ext.toUpperCase();
    const m = tngPreviewBaseMime(this.mime());
    return m ? (m.split('/')[1] ?? m).replace(/^x-/, '').toUpperCase() : '';
  });
  protected readonly downloadName = computed(() => this.resolvedName() || 'download');
  protected readonly bodyRows = computed(() => (this.csvHeader() ? this.rows().slice(1) : this.rows()));
  protected readonly pdfUrl = computed<SafeResourceUrl | null>(() => {
    const u = this.mediaUrl();
    return u ? this.sanitizer.bypassSecurityTrustResourceUrl(u) : null;
  });
  protected readonly note = computed(() => {
    const t = this.text();
    const parts: string[] = [];
    if (this.jsonInvalid()) parts.push(t.jsonInvalid);
    if (this.truncated()) parts.push(tngPreviewFormat(t.truncated, { size: tngPreviewFormatSize(this.maxTextSize()) }));
    if (this.rowsCut() && this.kind() === 'csv') parts.push(tngPreviewFormat(t.rowsTruncated, { n: this.maxRows() }));
    return parts.join(' ');
  });
  protected readonly message = computed(() => {
    const t = this.text();
    switch (this.status()) {
      case 'empty':
        return t.emptyFile;
      case 'too-large':
        return tngPreviewFormat(t.tooLarge, { size: tngPreviewFormatSize(this.size() ?? 0), max: tngPreviewFormatSize(this.maxSize()) });
      case 'unsupported':
        return t.unsupported;
      case 'binary':
        return t.binary;
      case 'invalid-url':
        return t.invalidUrl;
      default:
        return t.error;
    }
  });

  private runId = 0;
  private abort: AbortController | null = null;
  private objectUrls: string[] = [];
  private settled = false;

  constructor() {
    effect(() => {
      const source = this.source();
      const name = this.name();
      const type = this.type();
      this.maxSize();
      this.maxTextSize();
      this.maxRows();
      if (!this.browser) return;
      untracked(() => void this.load(source, name, type));
    });
    inject(DestroyRef).onDestroy(() => {
      this.runId++;
      this.abort?.abort();
      this.release();
    });
  }

  private release(): void {
    for (const u of this.objectUrls) {
      try {
        URL.revokeObjectURL(u);
      } catch {
        /* nothing to revoke */
      }
    }
    this.objectUrls = [];
  }

  private makeUrl(blob: Blob): string | null {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
    try {
      const u = URL.createObjectURL(blob);
      this.objectUrls.push(u);
      return u;
    } catch {
      return null;
    }
  }

  private reset(): void {
    this.status.set('idle');
    this.kind.set('unsupported');
    this.resolvedName.set('');
    this.size.set(null);
    this.mime.set('');
    this.mediaUrl.set(null);
    this.downloadHref.set(null);
    this.isBlobSource.set(false);
    this.content.set('');
    this.rows.set([]);
    this.truncated.set(false);
    this.rowsCut.set(false);
    this.jsonInvalid.set(false);
    this.mediaFailed.set(false);
    this.settled = false;
  }

  private fail(reason: TngFilePreviewFailure, status: Status): void {
    this.status.set(status);
    this.settled = true;
    this.failed.emit({ reason, message: this.message(), name: this.resolvedName() });
  }

  private done(): void {
    if (this.settled) return;
    this.settled = true;
    this.loaded.emit({ kind: this.kind(), name: this.resolvedName(), size: this.size(), mime: this.mime() });
  }

  /** Called when a picture, audio or video has loaded, or a PDF frame has opened. */
  protected onMediaLoad(): void {
    this.done();
  }

  /** Called when a picture, audio, video or PDF frame failed. */
  protected onMediaError(): void {
    if (this.mediaFailed()) return;
    this.mediaFailed.set(true);
    this.settled = true;
    this.failed.emit({ reason: 'media', message: this.text().error, name: this.resolvedName() });
  }

  private async load(source: string | Blob | File | null, nameIn: string, typeIn: string): Promise<void> {
    const run = ++this.runId;
    this.abort?.abort();
    this.release();
    this.reset();
    if (source == null || source === '') return;
    const ac = new AbortController();
    this.abort = ac;
    const stale = () => run !== this.runId;
    this.status.set('loading');
    try {
      if (typeof source !== 'string') await this.fromBlob(source, nameIn, typeIn, stale);
      else await this.fromUrl(source, nameIn, typeIn, ac.signal, stale);
    } catch {
      if (stale() || ac.signal.aborted) return;
      this.fail('network', 'error');
    }
  }

  private async fromBlob(blob: Blob, nameIn: string, typeIn: string, stale: () => boolean): Promise<void> {
    const name = nameIn || (blob as File).name || '';
    const mime = typeIn || blob.type || '';
    const kind = tngPreviewDetect(mime, name);
    this.resolvedName.set(name);
    this.mime.set(tngPreviewBaseMime(mime));
    this.kind.set(kind);
    this.size.set(blob.size);
    this.isBlobSource.set(true);
    const url = this.makeUrl(kind === 'pdf' && tngPreviewBaseMime(blob.type) !== 'application/pdf' ? blob.slice(0, blob.size, 'application/pdf') : blob);
    this.downloadHref.set(url ? this.sanitizer.bypassSecurityTrustUrl(url) : null);
    if (blob.size === 0) return this.fail('empty', 'empty');
    if (blob.size > this.maxSize()) return this.fail('too-large', 'too-large');
    if (kind === 'unsupported') return this.fail('unsupported', 'unsupported');
    if (tngPreviewIsTextKind(kind)) {
      const cap = Math.max(0, this.maxTextSize());
      const bytes = await readBlobBytes(blob.size > cap ? blob.slice(0, cap) : blob);
      if (stale()) return;
      this.showText(bytes, blob.size > cap, kind, name);
      return;
    }
    if (!url) return this.fail('network', 'error');
    this.mediaUrl.set(url);
    this.status.set('ready');
    // browsers fire no reliable load event for a PDF frame, so it counts as shown once it is handed over
    if (kind === 'pdf') this.done();
  }

  private async fromUrl(raw: string, nameIn: string, typeIn: string, signal: AbortSignal, stale: () => boolean): Promise<void> {
    const url = tngPreviewSafeUrl(raw, true);
    const squeezed = url ? url.replace(/[\x00-\x20]/g, '') : '';
    const isData = /^data:/i.test(squeezed);
    const name = nameIn || (url && !isData ? tngPreviewNameFromUrl(url) : '');
    const dataMime = isData ? (/^data:([^;,]*)/i.exec(squeezed)?.[1] ?? '') : '';
    const mime = typeIn || dataMime;
    this.resolvedName.set(name);
    this.mime.set(tngPreviewBaseMime(mime));
    if (!url) return this.fail('invalid-url', 'invalid-url');
    let kind = tngPreviewKindFromMime(mime) ?? tngPreviewKindFromName(name);
    if (kind === 'pdf' && isData) return this.fail('invalid-url', 'invalid-url');
    this.downloadHref.set(this.sanitizer.bypassSecurityTrustUrl(url));
    this.kind.set(kind ?? 'unsupported');
    if (kind === 'image' || kind === 'audio' || kind === 'video' || kind === 'pdf') {
      this.mediaUrl.set(url);
      this.status.set('ready');
      if (kind === 'pdf') this.done();
      return;
    }
    const res = await fetch(url, { signal, referrerPolicy: 'no-referrer' });
    if (stale()) return;
    if (!res.ok) {
      void res.body?.cancel();
      return this.fail('network', 'error');
    }
    const headerMime = tngPreviewBaseMime(res.headers.get('content-type'));
    if (headerMime) this.mime.set(headerMime);
    if (!kind) kind = tngPreviewKindFromMime(headerMime) ?? 'unsupported';
    this.kind.set(kind);
    const lengthHeader = res.headers.get('content-length');
    // Only a plain non-negative integer counts: "", "-5" or "abc" must not become a size of 0, -5 or NaN.
    const length = lengthHeader != null && /^\s*\d{1,15}\s*$/.test(lengthHeader) ? Number(lengthHeader) : NaN;
    if (Number.isFinite(length)) this.size.set(length);
    if (kind === 'image' || kind === 'audio' || kind === 'video' || kind === 'pdf') {
      void res.body?.cancel();
      this.mediaUrl.set(url);
      this.status.set('ready');
      if (kind === 'pdf') this.done();
      return;
    }
    if (kind === 'unsupported') {
      void res.body?.cancel();
      return this.fail('unsupported', 'unsupported');
    }
    const known = this.size();
    if (known != null && known > this.maxSize()) {
      void res.body?.cancel();
      return this.fail('too-large', 'too-large');
    }
    const cap = Math.max(0, this.maxTextSize());
    const { bytes, cut } = await this.readBody(res, cap);
    if (stale()) return;
    if (bytes.length === 0 && !cut) {
      this.size.set(0);
      return this.fail('empty', 'empty');
    }
    if (this.size() == null && !cut) this.size.set(bytes.length);
    this.showText(bytes, cut, kind, name);
  }

  private async readBody(res: Response, cap: number): Promise<{ bytes: Uint8Array; cut: boolean }> {
    if (!res.body) {
      const all = new Uint8Array(await res.arrayBuffer());
      return { bytes: all.length > cap ? all.slice(0, cap) : all, cut: all.length > cap };
    }
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    let cut = false;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.length;
      if (total > cap) {
        cut = true;
        void reader.cancel();
        break;
      }
    }
    const out = new Uint8Array(Math.min(total, cap));
    let at = 0;
    for (const c of chunks) {
      const part = c.subarray(0, Math.max(0, out.length - at));
      out.set(part, at);
      at += part.length;
      if (at >= out.length) break;
    }
    return { bytes: out, cut };
  }

  private showText(bytes: Uint8Array, cut: boolean, kind: TngPreviewKind, name: string): void {
    if (tngPreviewLooksBinary(bytes)) return this.fail('binary', 'binary');
    const text = tngPreviewDecode(bytes, cut);
    this.truncated.set(cut);
    if (kind === 'json') {
      if (!cut && tngFormatJson(text) == null) this.jsonInvalid.set(true);
    } else if (kind === 'csv') {
      const parsed = tngPreviewParseCsv(text, tngPreviewExtension(name) === 'tsv' ? '\t' : undefined, Math.max(1, this.maxRows()) + (this.csvHeader() ? 1 : 0));
      this.rows.set(parsed.rows);
      this.rowsCut.set(parsed.truncated);
    }
    this.content.set(text);
    this.status.set('ready');
    this.done();
  }
}
