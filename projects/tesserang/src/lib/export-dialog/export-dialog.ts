import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, model, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngDialog } from '../dialog/dialog';
import {
  TngExportColumn,
  TngExportFormat,
  tngExportBuild,
  tngExportDownload,
  tngExportFilename,
  tngExportPrintHtml,
} from './export-writers';

export * from './export-writers';

/** What the export dialog emits when the user exports. */
export interface TngExportResult {
  /** The file as a Blob, for callers who want to upload it instead of (or as well as) downloading it. */
  blob: Blob;
  /** The sanitised file name, including the extension. */
  filename: string;
  /** The format that was chosen. */
  format: TngExportFormat;
  /** How many data rows were written. */
  rowCount: number;
  /** The keys of the exported columns, in their exported order. */
  columns: string[];
}

/** Every text of the export dialog; pass a partial object to the `labels` input to translate or reword. */
export interface TngExportLabels {
  header: string;
  format: string;
  formatCsv: string;
  formatTsv: string;
  formatJson: string;
  formatHtml: string;
  columns: string;
  selectAll: string;
  selectNone: string;
  moveUp: string;
  moveDown: string;
  rows: string;
  allRows: string;
  selectedRows: string;
  includeHeader: string;
  filename: string;
  delimiter: string;
  delimiterComma: string;
  delimiterSemicolon: string;
  delimiterPipe: string;
  guardFormulas: string;
  guardHint: string;
  bom: string;
  preview: string;
  previewHtml: string;
  nothing: string;
  cancel: string;
  download: string;
  print: string;
  close: string;
}

/** The English texts used when `labels` does not override them. */
export const TNG_EXPORT_LABELS: TngExportLabels = {
  header: 'Export data',
  format: 'Format',
  formatCsv: 'CSV',
  formatTsv: 'TSV',
  formatJson: 'JSON',
  formatHtml: 'Print table',
  columns: 'Columns',
  selectAll: 'All',
  selectNone: 'None',
  moveUp: 'Move {name} up',
  moveDown: 'Move {name} down',
  rows: 'Rows',
  allRows: 'All rows ({n})',
  selectedRows: 'Selected rows only ({n})',
  includeHeader: 'Include a header row',
  filename: 'File name',
  delimiter: 'Separator',
  delimiterComma: 'Comma',
  delimiterSemicolon: 'Semicolon',
  delimiterPipe: 'Pipe',
  guardFormulas: 'Protect against spreadsheet formulas',
  guardHint: 'Text that starts with = + - or @ gets a leading apostrophe so a spreadsheet shows it as text.',
  bom: 'Add a byte order mark (helps Excel with accents)',
  preview: 'Preview',
  previewHtml: 'The table opens in your browser print dialog.',
  nothing: 'Choose at least one column and one row to export.',
  cancel: 'Cancel',
  download: 'Download',
  print: 'Print',
  close: 'Close',
};

const FORMAT_LABEL: Record<TngExportFormat, keyof TngExportLabels> = {
  csv: 'formatCsv',
  tsv: 'formatTsv',
  json: 'formatJson',
  html: 'formatHtml',
};

let uid = 0;

/**
 * A dialog for exporting rows: choose the format (CSV, TSV, JSON or a printable table), which columns to include and in which order,
 * all rows or only the selected ones, the file name and the separator. It builds a Blob, starts the download (or the print dialog) and
 * emits the Blob too. CSV and TSV protect against spreadsheet formula injection by default.
 *
 * @example
 * ```html
 * <tng-export-dialog [(visible)]="open" [rows]="customers" [columns]="columns" [selectedRows]="picked" filename="customers" (exported)="log($event)" />
 * ```
 */
@Component({
  selector: 'tng-export-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngDialog],
  styleUrl: './export-dialog.scss',
  template: `
    <tng-dialog [(visible)]="visible" [header]="t().header" [closeLabel]="t().close" width="40rem">
      <div class="tng-export">
        <fieldset class="tng-export__group">
          <legend>{{ t().format }}</legend>
          <div class="tng-export__formats">
            @for (f of formats(); track f) {
              <label class="tng-export__choice" [class.is-on]="format() === f">
                <input type="radio" [name]="id + '-format'" [value]="f" [checked]="format() === f" (change)="format.set(f)" />
                <span>{{ t()[labelOf(f)] }}</span>
              </label>
            }
          </div>
        </fieldset>

        <fieldset class="tng-export__group">
          <legend>{{ t().columns }}</legend>
          <div class="tng-export__bulk">
            <button type="button" class="tng-export__link" (click)="setAll(true)">{{ t().selectAll }}</button>
            <button type="button" class="tng-export__link" (click)="setAll(false)">{{ t().selectNone }}</button>
          </div>
          <ul class="tng-export__cols">
            @for (c of state(); track c.key; let i = $index; let first = $first; let last = $last) {
              <li class="tng-export__col">
                <label class="tng-export__check">
                  <input type="checkbox" [checked]="c.on" (change)="toggle(c.key, $any($event.target).checked)" />
                  <span>{{ c.label }}</span>
                </label>
                <span class="tng-export__move">
                  <button type="button" class="tng-export__icon" [disabled]="first" [attr.aria-label]="name(t().moveUp, c.label)" (click)="move(i, -1)">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
                  </button>
                  <button type="button" class="tng-export__icon" [disabled]="last" [attr.aria-label]="name(t().moveDown, c.label)" (click)="move(i, 1)">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                </span>
              </li>
            }
          </ul>
        </fieldset>

        <fieldset class="tng-export__group">
          <legend>{{ t().rows }}</legend>
          <label class="tng-export__check">
            <input type="radio" [name]="id + '-scope'" [checked]="scope() === 'all'" (change)="scope.set('all')" />
            <span>{{ nfmt(t().allRows, rows().length) }}</span>
          </label>
          <label class="tng-export__check" [class.is-off]="!selectedRows().length">
            <input type="radio" [name]="id + '-scope'" [checked]="scope() === 'selected'" [disabled]="!selectedRows().length" (change)="scope.set('selected')" />
            <span>{{ nfmt(t().selectedRows, selectedRows().length) }}</span>
          </label>
        </fieldset>

        <div class="tng-export__options">
          <label class="tng-export__field">
            <span>{{ t().filename }}</span>
            <span class="tng-export__filename">
              <input class="tng-export__input" type="text" autocomplete="off" [value]="fileName()" (input)="fileName.set($any($event.target).value)" />
              <span class="tng-export__ext">.{{ extension() }}</span>
            </span>
          </label>
          @if (format() === 'csv') {
            <label class="tng-export__field">
              <span>{{ t().delimiter }}</span>
              <select class="tng-export__input" (change)="delimiter.set($any($event.target).value)">
                <option value="," [selected]="delimiter() === ','">{{ t().delimiterComma }}</option>
                <option value=";" [selected]="delimiter() === ';'">{{ t().delimiterSemicolon }}</option>
                <option value="|" [selected]="delimiter() === '|'">{{ t().delimiterPipe }}</option>
              </select>
            </label>
          }
          <label class="tng-export__check">
            <input type="checkbox" [checked]="header()" (change)="header.set($any($event.target).checked)" />
            <span>{{ t().includeHeader }}</span>
          </label>
          @if (format() === 'csv' || format() === 'tsv') {
            <label class="tng-export__check">
              <input type="checkbox" [checked]="guard()" [attr.aria-describedby]="id + '-guard'" (change)="guard.set($any($event.target).checked)" />
              <span>{{ t().guardFormulas }}</span>
            </label>
            <p class="tng-export__hint" [id]="id + '-guard'">{{ t().guardHint }}</p>
            <label class="tng-export__check">
              <input type="checkbox" [checked]="bom()" (change)="bom.set($any($event.target).checked)" />
              <span>{{ t().bom }}</span>
            </label>
          }
        </div>

        <div class="tng-export__preview">
          <span class="tng-export__preview-title">{{ t().preview }}</span>
          @if (format() === 'html') {
            <p class="tng-export__hint tng-export__hint--flush">{{ t().previewHtml }}</p>
          } @else {
            <pre class="tng-export__pre" tabindex="0" [attr.aria-label]="t().preview">{{ previewText() }}</pre>
          }
        </div>
        @if (blocked()) {
          <p class="tng-export__warn" role="status">{{ t().nothing }}</p>
        }
      </div>
      <ng-container tngFooter>
        <button type="button" class="tng-export__btn" (click)="visible.set(false)">{{ t().cancel }}</button>
        <button type="button" class="tng-export__btn tng-export__btn--primary" [disabled]="blocked()" (click)="run()">
          {{ format() === 'html' ? t().print : t().download }}
        </button>
      </ng-container>
    </tng-dialog>
  `,
})
export class TngExportDialog {
  /** Whether the dialog is open. Two-way bindable. */
  readonly visible = model(false);
  /** All rows that can be exported, as objects. */
  readonly rows = input<readonly any[]>([]);
  /** The columns that can be exported, in their default order: key, label and an optional `format` function. */
  readonly columns = input.required<TngExportColumn[]>();
  /** The rows the user has selected in the table behind the dialog; enables the "selected rows only" choice. */
  readonly selectedRows = input<readonly any[]>([]);
  /** The formats offered, in order. */
  readonly formats = input<TngExportFormat[]>(['csv', 'tsv', 'json', 'html']);
  /** The format that is chosen. Two-way bindable. */
  readonly format = model<TngExportFormat>('csv');
  /** The proposed file name without the extension. */
  readonly filename = input('export');
  /** Title of the printable table; defaults to the file name. */
  readonly title = input('');
  /** Start the download (or the print dialog) when the user exports. Turn it off to only receive the Blob from `exported`. */
  readonly download = input(true, { transform: booleanAttribute });
  /** Close the dialog after exporting. */
  readonly closeOnExport = input(true, { transform: booleanAttribute });
  /** Replaces any of the texts; give only the ones you change. */
  readonly labels = input<Partial<TngExportLabels>>({});
  /** Emits the Blob, file name and details when the user exports. */
  readonly exported = output<TngExportResult>();

  protected readonly id = `tng-export-${++uid}`;
  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngExportLabels>(() => {
    const own = this.labels();
    const out = { ...TNG_EXPORT_LABELS };
    for (const k of Object.keys(TNG_EXPORT_LABELS) as (keyof TngExportLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.exportDialog.labels.' + k, own[k], TNG_EXPORT_LABELS[k]);
    }
    return out;
  });
  protected readonly labelOf = (f: TngExportFormat) => FORMAT_LABEL[f];
  protected readonly state = linkedSignal(() => this.columns().map(c => ({ key: c.key, label: c.label ?? c.key, on: true })));
  protected readonly scope = linkedSignal<'all' | 'selected'>(() => (this.selectedRows().length ? 'selected' : 'all'));
  protected readonly fileName = linkedSignal(() => this.filename());
  protected readonly header = signal(true);
  protected readonly delimiter = signal(',');
  protected readonly guard = signal(true);
  protected readonly bom = signal(true);

  protected readonly extension = computed(() => ({ csv: 'csv', tsv: 'tsv', json: 'json', html: 'html' })[this.format()]);
  private readonly chosen = computed<TngExportColumn[]>(() => {
    const byKey = new Map(this.columns().map(c => [c.key, c]));
    return this.state()
      .filter(s => s.on)
      .map(s => byKey.get(s.key))
      .filter((c): c is TngExportColumn => !!c);
  });
  private readonly source = computed(() => (this.scope() === 'selected' && this.selectedRows().length ? this.selectedRows() : this.rows()));
  protected readonly blocked = computed(() => !this.chosen().length || !this.source().length);

  protected readonly previewText = computed(() => {
    const cols = this.chosen();
    if (!cols.length) return '';
    const built = this.build(this.source().slice(0, 5), cols);
    return built.text.length > 1500 ? built.text.slice(0, 1500) + '\n...' : built.text;
  });

  protected nfmt(tpl: string, n: number): string {
    return tpl.replace('{n}', n.toLocaleString());
  }

  protected name(tpl: string, name: string): string {
    return tpl.replace('{name}', name);
  }

  protected toggle(key: string, on: boolean): void {
    this.state.update(s => s.map(c => (c.key === key ? { ...c, on } : c)));
  }

  protected setAll(on: boolean): void {
    this.state.update(s => s.map(c => ({ ...c, on })));
  }

  protected move(index: number, by: number): void {
    this.state.update(s => {
      const to = index + by;
      if (to < 0 || to >= s.length) return s;
      const copy = s.slice();
      [copy[index], copy[to]] = [copy[to], copy[index]];
      return copy;
    });
  }

  private build(rows: readonly any[], cols: TngExportColumn[]) {
    return tngExportBuild(rows, cols, {
      format: this.format(),
      header: this.header(),
      delimiter: this.delimiter(),
      guardFormulas: this.guard(),
      bom: this.bom(),
      title: this.title() || this.fileName() || undefined,
    });
  }

  /** Builds the file with the current choices, emits it, and starts the download or print dialog. */
  protected run(): void {
    // A second click during the closing animation must not export again.
    if (!this.visible() || this.blocked()) return;
    const cols = this.chosen();
    const rows = this.source();
    const built = this.build(rows, cols);
    const blob = new Blob([built.text], { type: built.mime });
    const filename = tngExportFilename(this.fileName(), built.extension);
    if (this.download()) {
      if (this.format() === 'html') tngExportPrintHtml(built.text);
      else tngExportDownload(blob, filename);
    }
    this.exported.emit({ blob, filename, format: this.format(), rowCount: rows.length, columns: cols.map(c => c.key) });
    if (this.closeOnExport()) this.visible.set(false);
  }
}
