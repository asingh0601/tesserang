import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngImportAutoMap, tngImportDecode, TngCsvResult, TngImportField, TngImportValidator, tngParseCsvAsync } from './import-parse';

export * from './import-parse';

/** A cell that failed validation. */
export interface TngImportCellError {
  /** 1-based number of the data row (the header is not counted). */
  row: number;
  /** Key of the target field. */
  field: string;
  /** The message from the validator. */
  message: string;
  /** The value that failed. */
  value: string;
}

/** A row that was left out of the import. */
export interface TngImportSkippedRow {
  /** 1-based number of the data row (the header is not counted). */
  row: number;
  /** `error`: the row still had errors, `manual`: the user skipped it, `empty`: every mapped cell was blank. */
  reason: 'error' | 'manual' | 'empty';
}

/** What the wizard emits when the user confirms. */
export interface TngImportResult {
  /** The rows to import, as objects keyed by the target field keys (after each field's `transform`). */
  rows: Record<string, unknown>[];
  /** The rows that were left out and why. */
  skipped: TngImportSkippedRow[];
  /** The cell errors of the skipped rows, for an error report. */
  errors: TngImportCellError[];
  /** The mapping used: field key to the file column name (empty for fields left unmapped). */
  mapping: Record<string, string>;
}

/** Every text of the import wizard; pass a partial object to the `labels` input to translate or reword. `{name}` parts are filled in. */
export interface TngImportLabels {
  stepUpload: string;
  stepMap: string;
  stepPreview: string;
  stepConfirm: string;
  steps: string;
  dropTitle: string;
  dropHint: string;
  chooseFile: string;
  chooseAnother: string;
  pasteLabel: string;
  pastePlaceholder: string;
  pasteButton: string;
  pastedName: string;
  delimiterLabel: string;
  delimiterAuto: string;
  delimiterComma: string;
  delimiterSemicolon: string;
  delimiterTab: string;
  delimiterPipe: string;
  headerCheck: string;
  tooLarge: string;
  emptyFile: string;
  readFailed: string;
  summary: string;
  truncated: string;
  ragged: string;
  warnings: string;
  encodingUtf8: string;
  encodingUtf16: string;
  encodingFallback: string;
  reading: string;
  samplePreview: string;
  mapIntro: string;
  mapField: string;
  mapColumn: string;
  mapSamples: string;
  mapSkip: string;
  mapRequired: string;
  mapMissing: string;
  noSamples: string;
  validating: string;
  previewIntro: string;
  onlyErrors: string;
  errorSummary: string;
  noErrors: string;
  skipRow: string;
  skipAllErrors: string;
  unskipAll: string;
  rowNumber: string;
  skipped: string;
  cellLabel: string;
  requiredError: string;
  noRows: string;
  previous: string;
  next: string;
  pageStatus: string;
  confirmTitle: string;
  confirmRows: string;
  confirmSkipped: string;
  confirmNothing: string;
  fixErrors: string;
  back: string;
  cancel: string;
  import: string;
  importing: string;
}

/** The English texts used when `labels` does not override them. */
export const TNG_IMPORT_LABELS: TngImportLabels = {
  stepUpload: 'Upload',
  stepMap: 'Map columns',
  stepPreview: 'Preview',
  stepConfirm: 'Confirm',
  steps: 'Import steps',
  dropTitle: 'Drop a CSV or TSV file here',
  dropHint: 'Up to {limit} and {rows} rows. Formulas are never run.',
  chooseFile: 'Choose file',
  chooseAnother: 'Choose another file',
  pasteLabel: 'Or paste the data',
  pastePlaceholder: 'name,email\nAda Lovelace,ada@example.com',
  pasteButton: 'Use pasted text',
  pastedName: 'Pasted data',
  delimiterLabel: 'Separator',
  delimiterAuto: 'Detect automatically',
  delimiterComma: 'Comma',
  delimiterSemicolon: 'Semicolon',
  delimiterTab: 'Tab',
  delimiterPipe: 'Pipe',
  headerCheck: 'The first row contains column names',
  tooLarge: 'That file is {size}, over the limit of {limit}.',
  emptyFile: 'No rows were found in that file.',
  readFailed: 'The file could not be read.',
  summary: '{name}: {rows} rows, {cols} columns, separator: {sep}.',
  truncated: 'Only the first {n} rows were read.',
  ragged: '{n} rows had a different number of columns and were adjusted.',
  warnings: '{n} rows had misplaced quotes; check the preview.',
  encodingUtf8: 'Read as UTF-8.',
  encodingUtf16: 'Read as {enc}.',
  encodingFallback: 'The file is not valid UTF-8, so it was read as Windows-1252. Accented letters may look wrong; save the file as UTF-8 to be sure.',
  reading: 'Reading the file, {pct}%',
  samplePreview: 'First rows of the file',
  mapIntro: 'Match every field to a column of your file. Fields marked required must be mapped.',
  mapField: 'Field',
  mapColumn: 'Column in your file',
  mapSamples: 'Sample values',
  mapSkip: 'Do not import',
  mapRequired: 'required',
  mapMissing: 'Map the required fields to continue: {names}.',
  noSamples: 'no values',
  validating: 'Checking rows, {pct}%',
  previewIntro: 'Fix a cell by typing in it, or skip the rows you do not want. Rows with errors cannot be imported.',
  onlyErrors: 'Show only rows with errors',
  errorSummary: '{rows} rows have errors ({cells} cells).',
  noErrors: 'No errors found.',
  skipRow: 'Skip row {n}',
  skipAllErrors: 'Skip all rows with errors',
  unskipAll: 'Include all rows again',
  rowNumber: 'Row',
  skipped: 'Skip',
  cellLabel: '{field}, row {n}',
  requiredError: 'This value is required',
  noRows: 'No rows to show.',
  previous: 'Previous page',
  next: 'Next',
  pageStatus: 'Rows {from} to {to} of {total}',
  confirmTitle: 'Ready to import',
  confirmRows: '{n} rows will be imported.',
  confirmSkipped: '{n} rows will be skipped.',
  confirmNothing: 'There is nothing to import: every row is skipped.',
  fixErrors: 'Fix or skip the {n} rows with errors to continue.',
  back: 'Back',
  cancel: 'Cancel',
  import: 'Import',
  importing: 'Importing...',
};

const SEPARATORS: { value: string; label: keyof TngImportLabels }[] = [
  { value: 'auto', label: 'delimiterAuto' },
  { value: ',', label: 'delimiterComma' },
  { value: ';', label: 'delimiterSemicolon' },
  { value: '\t', label: 'delimiterTab' },
  { value: '|', label: 'delimiterPipe' },
];

let uid = 0;

function fmt(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

function sizeText(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1).replace(/\.0$/, '') + ' KB';
  return (bytes / 1048576).toFixed(1).replace(/\.0$/, '') + ' MB';
}

/** @internal */
export interface TngImportMapRow {
  field: TngImportField;
  index: number;
  col: number;
  samples: string[];
}

/**
 * A step-by-step import of a CSV or TSV file: upload (file picker, drop or pasted text), map the columns to your fields, preview and fix
 * the cells that fail validation, then confirm. The file is parsed in the browser in chunks, so 100,000 rows do not freeze the page,
 * and cells are only ever read as text: nothing is evaluated. Emits `complete` with the rows, the skipped rows and the errors.
 *
 * @example
 * ```html
 * <tng-import-wizard [fields]="fields" (complete)="save($event.rows)" (cancel)="close()" />
 * ```
 */
@Component({
  selector: 'tng-import-wizard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './import-wizard.scss',
  host: { class: 'tng-import' },
  template: `
    <ol class="tng-import__steps" [attr.aria-label]="t().steps">
      @for (s of stepNames(); track $index) {
        <li
          class="tng-import__step"
          [class.is-current]="$index === step()"
          [class.is-done]="$index < step()"
          [attr.aria-current]="$index === step() ? 'step' : null"
        >
          <span class="tng-import__step-num" aria-hidden="true">{{ $index < step() ? '✓' : $index + 1 }}</span>
          <span class="tng-import__step-label">{{ s }}</span>
        </li>
      }
    </ol>

    <div class="tng-import__sr" role="status" aria-live="polite">{{ status() }}</div>

    <div class="tng-import__body">
      @switch (step()) {
        @case (0) {
          <h3 #heading class="tng-import__title" tabindex="-1">{{ t().stepUpload }}</h3>
          <div
            class="tng-import__drop"
            [class.is-over]="dragging()"
            [class.is-busy]="parsing()"
            (dragover)="onDragOver($event)"
            (dragleave)="dragging.set(false)"
            (drop)="onDrop($event)"
          >
            <svg class="tng-import__drop-icon" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3" />
            </svg>
            <p class="tng-import__drop-title">{{ t().dropTitle }}</p>
            <p class="tng-import__hint">{{ dropHint() }}</p>
            <button type="button" class="tng-import__btn tng-import__btn--primary" [disabled]="parsing()" (click)="picker.click()">
              {{ parsed() ? t().chooseAnother : t().chooseFile }}
            </button>
            <input #picker class="tng-import__file" type="file" tabindex="-1" aria-hidden="true" [accept]="accept()" (change)="onPick($event)" />
          </div>

          <div class="tng-import__paste">
            <label class="tng-import__label" [for]="id + '-paste'">{{ t().pasteLabel }}</label>
            <textarea
              class="tng-import__textarea"
              [id]="id + '-paste'"
              rows="3"
              spellcheck="false"
              [placeholder]="t().pastePlaceholder"
              [value]="pasted()"
              (input)="pasted.set($any($event.target).value)"
            ></textarea>
            <button type="button" class="tng-import__btn" [disabled]="parsing() || !pasted().trim()" (click)="usePasted()">{{ t().pasteButton }}</button>
          </div>

          @if (parsing()) {
            <div class="tng-import__progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="pct()" [attr.aria-label]="fmt(t().reading, { pct: pct() })">
              <span [style.width.%]="pct()"></span>
            </div>
          }
          @if (loadError(); as err) {
            <p class="tng-import__alert tng-import__alert--error" role="alert">{{ err }}</p>
          }
          @if (parsed(); as p) {
            @if (!parsing()) {
              <div class="tng-import__summary">
                <p>{{ summaryText() }}</p>
                @if (encodingNote()) {
                  <p class="tng-import__note" [class.is-warn]="encodingWarn()">{{ encodingNote() }}</p>
                }
                @if (truncatedNote()) {
                  <p class="tng-import__note is-warn">{{ truncatedNote() }}</p>
                }
                @if (raggedNote()) {
                  <p class="tng-import__note is-warn">{{ raggedNote() }}</p>
                }
                @if (p.warnings.length) {
                  <p class="tng-import__note is-warn">{{ fmt(t().warnings, { n: p.warnings.length }) }}</p>
                }
                <div class="tng-import__options">
                  <label class="tng-import__inline">
                    <span>{{ t().delimiterLabel }}</span>
                    <select class="tng-import__select" (change)="onDelimiter($any($event.target).value)">
                      @for (o of separators; track o.value) {
                        <option [value]="o.value" [selected]="o.value === delimiterChoice()">{{ t()[o.label] }}</option>
                      }
                    </select>
                  </label>
                  <label class="tng-import__check">
                    <input type="checkbox" [checked]="hasHeader()" (change)="onHeader($any($event.target).checked)" />
                    <span>{{ t().headerCheck }}</span>
                  </label>
                </div>
                <div class="tng-import__scroll" tabindex="0" role="region" [attr.aria-label]="t().samplePreview">
                  <table class="tng-import__table">
                    <caption class="tng-import__sr">{{ t().samplePreview }}</caption>
                    <thead>
                      <tr>
                        @for (h of headers(); track $index) {
                          <th scope="col">{{ h }}</th>
                        }
                      </tr>
                    </thead>
                    <tbody>
                      @for (r of sampleRows(); track $index) {
                        <tr>
                          @for (h of headers(); track $index) {
                            <td>{{ r[$index] }}</td>
                          }
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
          }
        }

        @case (1) {
          <h3 #heading class="tng-import__title" tabindex="-1">{{ t().stepMap }}</h3>
          <p class="tng-import__hint">{{ t().mapIntro }}</p>
          <div class="tng-import__map" role="table" [attr.aria-label]="t().stepMap">
            <div class="tng-import__map-head" role="row">
              <span role="columnheader">{{ t().mapField }}</span>
              <span role="columnheader">{{ t().mapColumn }}</span>
              <span role="columnheader">{{ t().mapSamples }}</span>
            </div>
            @for (m of mapRows(); track m.field.key) {
              <div class="tng-import__map-row" role="row" [class.is-missing]="m.field.required && m.col < 0">
                <span class="tng-import__map-field" role="cell">
                  <label [for]="id + '-map-' + m.index">{{ m.field.label }}</label>
                  @if (m.field.required) {
                    <span class="tng-import__req">{{ t().mapRequired }}</span>
                  }
                </span>
                <span role="cell">
                  <select class="tng-import__select" [id]="id + '-map-' + m.index" (change)="setMap(m.index, +$any($event.target).value)">
                    <option value="-1" [selected]="m.col < 0">{{ t().mapSkip }}</option>
                    @for (h of headers(); track $index) {
                      <option [value]="$index" [selected]="$index === m.col">{{ h }}</option>
                    }
                  </select>
                </span>
                <span class="tng-import__samples" role="cell">
                  @if (m.col < 0) {
                    <span class="tng-import__muted">-</span>
                  } @else if (!m.samples.length) {
                    <span class="tng-import__muted">{{ t().noSamples }}</span>
                  } @else {
                    @for (s of m.samples; track $index) {
                      <span class="tng-import__chip">{{ s }}</span>
                    }
                  }
                </span>
              </div>
            }
          </div>
          @if (missingRequired().length) {
            <p class="tng-import__alert tng-import__alert--warn" role="status">{{ fmt(t().mapMissing, { names: missingRequired().join(', ') }) }}</p>
          }
        }

        @case (2) {
          <h3 #heading class="tng-import__title" tabindex="-1">{{ t().stepPreview }}</h3>
          <p class="tng-import__hint">{{ t().previewIntro }}</p>
          @if (validating()) {
            <div class="tng-import__progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="pct()" [attr.aria-label]="fmt(t().validating, { pct: pct() })">
              <span [style.width.%]="pct()"></span>
            </div>
          } @else {
            <div class="tng-import__toolbar">
              @if (errorRows() > 0) {
                <p class="tng-import__alert tng-import__alert--error">{{ fmt(t().errorSummary, { rows: errorRows().toLocaleString(), cells: errorCells().toLocaleString() }) }}</p>
              } @else {
                <p class="tng-import__alert tng-import__alert--ok">{{ t().noErrors }}</p>
              }
              <label class="tng-import__check">
                <input type="checkbox" [checked]="onlyErrors()" (change)="toggleOnlyErrors($any($event.target).checked)" />
                <span>{{ t().onlyErrors }}</span>
              </label>
              @if (errorRows() > 0) {
                <button type="button" class="tng-import__btn" (click)="skipAllErrors()">{{ t().skipAllErrors }}</button>
              }
              @if (skippedCount() > 0) {
                <button type="button" class="tng-import__btn" (click)="unskipAll()">{{ t().unskipAll }}</button>
              }
            </div>
            <div class="tng-import__scroll" tabindex="0" role="region" [attr.aria-label]="t().stepPreview">
              <table class="tng-import__table tng-import__table--preview">
                <caption class="tng-import__sr">{{ t().stepPreview }}</caption>
                <thead>
                  <tr>
                    <th scope="col" class="tng-import__col-num">{{ t().rowNumber }}</th>
                    <th scope="col" class="tng-import__col-skip">{{ t().skipped }}</th>
                    @for (f of fields(); track f.key) {
                      <th scope="col">{{ f.label }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (r of pageRows(); track r.i) {
                    <tr [class.is-skipped]="r.skipped" [class.has-error]="r.errors">
                      <td class="tng-import__col-num">{{ r.i + 1 }}</td>
                      <td class="tng-import__col-skip">
                        <input type="checkbox" [checked]="r.skipped" [disabled]="r.empty" [attr.aria-label]="fmt(t().skipRow, { n: r.i + 1 })" (change)="setSkip(r.i, $any($event.target).checked)" />
                      </td>
                      @for (c of r.cells; track c.key) {
                        <td [class.is-error]="!!c.error">
                          <input
                            class="tng-import__cell"
                            type="text"
                            [value]="c.value"
                            [disabled]="c.disabled"
                            [attr.aria-label]="fmt(t().cellLabel, { field: c.label, n: r.i + 1 })"
                            [attr.aria-invalid]="c.error ? 'true' : null"
                            [attr.aria-describedby]="c.error ? id + '-e-' + r.i + '-' + c.key : null"
                            (change)="onEdit(r.i, c.key, $any($event.target).value)"
                          />
                          @if (c.error) {
                            <span class="tng-import__cell-error" [id]="id + '-e-' + r.i + '-' + c.key">{{ c.error }}</span>
                          }
                        </td>
                      }
                    </tr>
                  } @empty {
                    <tr>
                      <td [attr.colspan]="fields().length + 2" class="tng-import__muted">{{ t().noRows }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="tng-import__pager">
              <button type="button" class="tng-import__btn" [disabled]="page() === 0" (click)="setPage(page() - 1)">{{ t().previous }}</button>
              <span aria-live="polite">{{ pageStatus() }}</span>
              <button type="button" class="tng-import__btn" [disabled]="page() >= pageCount() - 1" (click)="setPage(page() + 1)">{{ t().next }}</button>
            </div>
          }
        }

        @case (3) {
          <h3 #heading class="tng-import__title" tabindex="-1">{{ t().confirmTitle }}</h3>
          <ul class="tng-import__facts">
            <li>{{ fmt(t().confirmRows, { n: importCount().toLocaleString() }) }}</li>
            @if (skippedCount() > 0) {
              <li>{{ fmt(t().confirmSkipped, { n: skippedCount().toLocaleString() }) }}</li>
            }
          </ul>
          @if (importCount() === 0) {
            <p class="tng-import__alert tng-import__alert--warn" role="status">{{ t().confirmNothing }}</p>
          }
          <dl class="tng-import__mapping">
            @for (m of mapRows(); track m.field.key) {
              @if (m.col >= 0) {
                <dt>{{ m.field.label }}</dt>
                <dd>{{ headers()[m.col] }}</dd>
              }
            }
          </dl>
        }
      }
    </div>

    <div class="tng-import__footer">
      <button type="button" class="tng-import__btn tng-import__btn--ghost" (click)="cancel.emit()">{{ t().cancel }}</button>
      <span class="tng-import__spacer"></span>
      @if (blockReason(); as why) {
        <span class="tng-import__why" [id]="id + '-why'">{{ why }}</span>
      }
      @if (step() > 0) {
        <button type="button" class="tng-import__btn" (click)="back()">{{ t().back }}</button>
      }
      @if (step() < 3) {
        <button type="button" class="tng-import__btn tng-import__btn--primary" [disabled]="!canNext()" [attr.aria-describedby]="blockReason() ? id + '-why' : null" (click)="next()">
          {{ t().next }}
        </button>
      } @else {
        <button type="button" class="tng-import__btn tng-import__btn--primary" [disabled]="importCount() === 0 || finishing()" (click)="finishImport()">
          {{ finishing() ? t().importing : t().import }}
        </button>
      }
    </div>
  `,
})
export class TngImportWizard {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** The fields the finished rows contain: key, label, required, synonyms for the automatic mapping, validators and an optional transform. */
  readonly fields = input.required<TngImportField[]>();
  /** Extra validators per field key, added to the ones on the field itself. A validator returns an error message or null. */
  readonly validators = input<Record<string, TngImportValidator[]>>({});
  /** Largest file accepted, in bytes (default 10 MB). */
  readonly maxFileSize = input(10 * 1024 * 1024, { transform: numberAttribute });
  /** Most data rows read; further rows are ignored with a note (default 100,000). */
  readonly maxRows = input(100000, { transform: numberAttribute });
  /** Value of the file picker's `accept` attribute. */
  readonly accept = input('.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain');
  /** Whether the first row holds column names. Two-way bindable; the user can change it after loading a file. */
  readonly hasHeader = model(true);
  /** Remove spaces around every cell before validating (default true). */
  readonly trim = input(true, { transform: booleanAttribute });
  /** How many rows the preview shows per page. */
  readonly pageSize = input(20, { transform: numberAttribute });
  /** Replaces any of the texts; give only the ones you change, for example for another language. */
  readonly labels = input<Partial<TngImportLabels>>({});
  /** Emits when the user confirms the import. */
  readonly complete = output<TngImportResult>();
  /** Emits when the user cancels at any step. */
  readonly cancel = output<void>();
  /** Emits the step index (0 to 3) whenever the step changes. */
  readonly stepChange = output<number>();

  protected readonly id = `tng-import-${++uid}`;
  protected readonly separators = SEPARATORS;
  protected readonly fmt = fmt;
  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngImportLabels>(() => {
    const user = this.labels();
    const out = { ...TNG_IMPORT_LABELS, ...user };
    for (const k of Object.keys(TNG_IMPORT_LABELS) as (keyof TngImportLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.importWizard.labels.' + k, user[k], TNG_IMPORT_LABELS[k]);
    }
    return out;
  });
  protected readonly stepNames = computed(() => [this.t().stepUpload, this.t().stepMap, this.t().stepPreview, this.t().stepConfirm]);

  protected readonly step = signal(0);
  protected readonly status = signal('');
  protected readonly pasted = signal('');
  protected readonly dragging = signal(false);
  protected readonly parsing = signal(false);
  protected readonly validating = signal(false);
  protected readonly finishing = signal(false);
  protected readonly pct = signal(0);
  protected readonly loadError = signal('');
  protected readonly parsed = signal<TngCsvResult | null>(null);
  protected readonly sourceName = signal('');
  protected readonly encodingNote = signal('');
  protected readonly encodingWarn = signal(false);
  protected readonly delimiterChoice = signal('auto');
  protected readonly mapping = signal<number[]>([]);
  protected readonly onlyErrors = signal(false);
  protected readonly page = signal(0);
  /** Bumped whenever the validation state changes (the state itself lives in mutable maps for speed). */
  private readonly rev = signal(0);

  private readonly headingRef = viewChild<ElementRef<HTMLElement>>('heading');

  private text = '';
  private readonly errs = new Map<number, Record<string, string>>();
  private readonly edits = new Map<number, Record<string, string>>();
  private readonly skips = new Set<number>();
  private readonly empties = new Set<number>();
  private readonly touched = new Set<number>();
  private parseToken: { cancelled: boolean } = { cancelled: false };
  private validateToken: { cancelled: boolean } = { cancelled: false };

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.parseToken.cancelled = true;
      this.validateToken.cancelled = true;
    });
  }

  // ------------------------------------------------------------------ derived data

  private readonly start = computed(() => (this.hasHeader() ? 1 : 0));
  protected readonly width = computed(() => {
    const rows = this.parsed()?.rows ?? [];
    // With a header row the header decides the column count, so one row with a stray extra cell cannot add a phantom column.
    if (this.hasHeader() && rows.length && rows[0].length) return rows[0].length;
    let w = 0;
    for (const r of rows) if (r.length > w) w = r.length;
    return w;
  });
  protected readonly dataCount = computed(() => Math.min(this.maxRows(), Math.max(0, (this.parsed()?.rows.length ?? 0) - this.start())));
  protected readonly headers = computed(() => {
    const first = this.parsed()?.rows[0] ?? [];
    return Array.from({ length: this.width() }, (_, i) => {
      const h = this.hasHeader() ? (first[i] ?? '').trim() : '';
      return h || `Column ${i + 1}`;
    });
  });
  protected readonly sampleRows = computed(() => (this.parsed()?.rows ?? []).slice(this.start(), this.start() + 5));
  protected readonly dropHint = computed(() => fmt(this.t().dropHint, { limit: sizeText(this.maxFileSize()), rows: this.maxRows().toLocaleString() }));
  protected readonly summaryText = computed(() => {
    const sep = this.parsed()?.delimiter ?? ',';
    const t = this.t();
    const label = sep === '\t' ? t.delimiterTab : sep === ';' ? t.delimiterSemicolon : sep === '|' ? t.delimiterPipe : t.delimiterComma;
    return fmt(t.summary, { name: this.sourceName(), rows: this.dataCount().toLocaleString(), cols: this.width(), sep: label.toLowerCase() });
  });
  protected readonly truncatedNote = computed(() => {
    const p = this.parsed();
    if (!p) return '';
    return p.truncated || p.rows.length - this.start() > this.maxRows() ? fmt(this.t().truncated, { n: this.maxRows().toLocaleString() }) : '';
  });
  protected readonly raggedNote = computed(() => {
    const rows = this.parsed()?.rows ?? [];
    const w = this.width();
    let n = 0;
    const end = this.start() + this.dataCount();
    for (let i = this.start(); i < end; i++) if (rows[i].length !== w) n++;
    return n ? fmt(this.t().ragged, { n: n.toLocaleString() }) : '';
  });

  protected readonly mapRows = computed<TngImportMapRow[]>(() => {
    const map = this.mapping();
    return this.fields().map((field, index) => {
      const col = map[index] ?? -1;
      const samples: string[] = [];
      if (col >= 0) {
        const limit = Math.min(this.dataCount(), 60);
        for (let i = 0; i < limit && samples.length < 3; i++) {
          const v = this.raw(i, col).trim();
          if (v && !samples.includes(v)) samples.push(v.length > 40 ? v.slice(0, 39) + '…' : v);
        }
      }
      return { field, index, col, samples };
    });
  });
  protected readonly missingRequired = computed(() => this.mapRows().filter(m => m.field.required && m.col < 0).map(m => m.field.label));

  protected readonly errorRows = computed(() => {
    this.rev();
    let n = 0;
    for (const i of this.errs.keys()) if (!this.skips.has(i)) n++;
    return n;
  });
  protected readonly errorCells = computed(() => {
    this.rev();
    let n = 0;
    for (const [i, e] of this.errs) if (!this.skips.has(i)) n += Object.keys(e).length;
    return n;
  });
  protected readonly skippedCount = computed(() => {
    this.rev();
    let n = this.skips.size;
    for (const i of this.empties) if (!this.skips.has(i)) n++;
    return n;
  });
  protected readonly importCount = computed(() => Math.max(0, this.dataCount() - this.skippedCount()));

  private readonly listing = computed<number[] | null>(() => {
    this.rev();
    if (!this.onlyErrors()) return null;
    const set = new Set<number>(this.errs.keys());
    for (const i of this.touched) set.add(i);
    return [...set].sort((a, b) => a - b);
  });
  protected readonly total = computed(() => this.listing()?.length ?? this.dataCount());
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / Math.max(1, this.pageSize()))));
  protected readonly pageStatus = computed(() => {
    const total = this.total();
    const from = total ? this.page() * this.pageSize() + 1 : 0;
    const to = Math.min(total, (this.page() + 1) * this.pageSize());
    return fmt(this.t().pageStatus, { from: from.toLocaleString(), to: to.toLocaleString(), total: total.toLocaleString() });
  });
  protected readonly pageRows = computed(() => {
    this.rev();
    const size = Math.max(1, this.pageSize());
    const from = Math.min(this.page(), this.pageCount() - 1) * size;
    const list = this.listing();
    const idx: number[] = list ? list.slice(from, from + size) : Array.from({ length: Math.max(0, Math.min(size, this.dataCount() - from)) }, (_, k) => from + k);
    const fields = this.fields();
    const map = this.mapping();
    return idx.map(i => {
      const e = this.errs.get(i);
      return {
        i,
        skipped: this.skips.has(i) || this.empties.has(i),
        empty: this.empties.has(i),
        errors: !!e && !this.skips.has(i),
        cells: fields.map((f, fi) => ({ key: f.key, label: f.label, value: this.cell(i, fi), error: e?.[f.key] ?? '', disabled: (map[fi] ?? -1) < 0 })),
      };
    });
  });

  protected readonly blockReason = computed(() => {
    const s = this.step();
    if (s === 1 && this.missingRequired().length) return fmt(this.t().mapMissing, { names: this.missingRequired().join(', ') });
    if (s === 2 && !this.validating() && this.errorRows() > 0) return fmt(this.t().fixErrors, { n: this.errorRows().toLocaleString() });
    return '';
  });
  protected readonly canNext = computed(() => {
    if (this.blockReason() || this.parsing() || this.validating()) return false;
    return this.step() !== 0 || (!!this.parsed() && this.dataCount() > 0);
  });

  // ------------------------------------------------------------------ public

  /** Returns the wizard to the first step and forgets the loaded file. */
  reset(): void {
    this.parseToken.cancelled = true;
    this.validateToken.cancelled = true;
    this.text = '';
    this.parsed.set(null);
    this.sourceName.set('');
    this.encodingNote.set('');
    this.loadError.set('');
    this.pasted.set('');
    this.mapping.set([]);
    this.clearValidation();
    this.parsing.set(false);
    this.validating.set(false);
    this.finishing.set(false);
    this.onlyErrors.set(false);
    this.page.set(0);
    this.goTo(0);
  }

  /** Loads CSV or TSV text as if the user had pasted it, and parses it. Resolves when the parse has finished. */
  loadText(text: string, name?: string): Promise<void> {
    this.text = text;
    this.sourceName.set(name ?? this.t().pastedName);
    return this.parseNow();
  }

  // ------------------------------------------------------------------ upload

  protected onDragOver(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) void this.readFile(f);
  }

  protected onPick(e: Event): void {
    const el = e.target as HTMLInputElement;
    const f = el.files?.[0];
    if (f) void this.readFile(f);
    el.value = '';
  }

  protected usePasted(): void {
    this.encodingNote.set('');
    this.encodingWarn.set(false);
    void this.loadText(this.pasted());
  }

  private async readFile(file: File): Promise<void> {
    this.loadError.set('');
    if (file.size > this.maxFileSize()) {
      this.fail(fmt(this.t().tooLarge, { size: sizeText(file.size), limit: sizeText(this.maxFileSize()) }));
      return;
    }
    try {
      const dec = tngImportDecode(await file.arrayBuffer());
      this.encodingWarn.set(dec.fallback);
      this.encodingNote.set(
        dec.fallback ? this.t().encodingFallback : dec.encoding === 'utf-8' ? this.t().encodingUtf8 : fmt(this.t().encodingUtf16, { enc: dec.encoding.toUpperCase() }),
      );
      await this.loadText(dec.text, file.name);
    } catch {
      this.fail(this.t().readFailed);
    }
  }

  private fail(message: string): void {
    this.parsed.set(null);
    this.loadError.set(message);
    this.status.set(message);
  }

  protected onDelimiter(v: string): void {
    this.delimiterChoice.set(v);
    if (this.text) void this.parseNow();
  }

  protected onHeader(v: boolean): void {
    this.hasHeader.set(v);
    this.clearValidation();
    this.automap();
  }

  private async parseNow(): Promise<void> {
    this.parseToken.cancelled = true;
    const token = { cancelled: false };
    this.parseToken = token;
    this.loadError.set('');
    this.parsing.set(true);
    this.pct.set(0);
    const result = await tngParseCsvAsync(this.text, {
      delimiter: this.delimiterChoice(),
      maxRows: this.maxRows() + 1,
      token,
      onProgress: f => this.pct.set(Math.round(f * 100)),
    });
    if (token.cancelled) return;
    this.parsing.set(false);
    this.clearValidation();
    if (!result.rows.length) {
      this.fail(this.t().emptyFile);
      return;
    }
    this.parsed.set(result);
    this.automap();
    this.status.set(this.summaryText());
  }

  private automap(): void {
    this.mapping.set(tngImportAutoMap(this.headers(), this.fields()));
  }

  // ------------------------------------------------------------------ mapping

  protected setMap(fieldIndex: number, col: number): void {
    this.mapping.update(m => {
      const c = m.slice();
      c[fieldIndex] = col;
      return c;
    });
    this.clearValidation();
  }

  // ------------------------------------------------------------------ cells and validation

  private raw(i: number, col: number): string {
    const v = this.parsed()?.rows[this.start() + i]?.[col] ?? '';
    return this.trim() ? v.trim() : v;
  }

  private cell(i: number, fi: number): string {
    const f = this.fields()[fi];
    const edited = this.edits.get(i)?.[f.key];
    if (edited !== undefined) return edited;
    const col = this.mapping()[fi] ?? -1;
    return col < 0 ? '' : this.raw(i, col);
  }

  private record(i: number): Record<string, string> {
    const out: Record<string, string> = {};
    this.fields().forEach((f, fi) => (out[f.key] = this.cell(i, fi)));
    return out;
  }

  private validateRow(i: number): void {
    const fields = this.fields();
    const map = this.mapping();
    const extra = this.validators();
    const rec = this.record(i);
    let blank = true;
    let found: Record<string, string> | null = null;
    fields.forEach((f, fi) => {
      if ((map[fi] ?? -1) < 0) return;
      const v = rec[f.key];
      if (v.trim() !== '') blank = false;
      let msg: string | null | undefined = f.required && v.trim() === '' ? this.t().requiredError : null;
      if (!msg && v !== '') {
        for (const fn of [...(f.validators ?? []), ...(extra[f.key] ?? [])]) {
          msg = fn(v, rec);
          if (msg) break;
        }
      }
      if (msg) (found ??= {})[f.key] = msg;
    });
    if (blank) {
      this.empties.add(i);
      this.errs.delete(i);
      return;
    }
    this.empties.delete(i);
    if (found) this.errs.set(i, found);
    else this.errs.delete(i);
  }

  private clearValidation(): void {
    this.validateToken.cancelled = true;
    this.errs.clear();
    this.edits.clear();
    this.skips.clear();
    this.empties.clear();
    this.touched.clear();
    this.rev.update(v => v + 1);
  }

  private async runValidation(): Promise<void> {
    this.validateToken.cancelled = true;
    const token = { cancelled: false };
    this.validateToken = token;
    this.errs.clear();
    this.empties.clear();
    this.validating.set(true);
    this.pct.set(0);
    const n = this.dataCount();
    for (let i = 0; i < n; i++) {
      this.validateRow(i);
      if ((i + 1) % 4000 === 0) {
        this.pct.set(Math.round(((i + 1) / n) * 100));
        await new Promise<void>(r => setTimeout(r, 0));
        if (token.cancelled) return;
      }
    }
    this.validating.set(false);
    this.page.set(0);
    this.rev.update(v => v + 1);
    this.status.set(this.errorRows() ? fmt(this.t().errorSummary, { rows: this.errorRows(), cells: this.errorCells() }) : this.t().noErrors);
  }

  protected onEdit(i: number, key: string, value: string): void {
    const cur = this.edits.get(i) ?? {};
    cur[key] = this.trim() ? value.trim() : value;
    this.edits.set(i, cur);
    this.touched.add(i);
    this.validateRow(i);
    this.rev.update(v => v + 1);
  }

  protected setSkip(i: number, on: boolean): void {
    if (on) this.skips.add(i);
    else this.skips.delete(i);
    this.rev.update(v => v + 1);
  }

  protected skipAllErrors(): void {
    for (const i of this.errs.keys()) this.skips.add(i);
    this.rev.update(v => v + 1);
  }

  protected unskipAll(): void {
    this.skips.clear();
    this.rev.update(v => v + 1);
  }

  protected toggleOnlyErrors(on: boolean): void {
    this.touched.clear();
    this.onlyErrors.set(on);
    this.page.set(0);
  }

  protected setPage(p: number): void {
    this.touched.clear();
    this.page.set(Math.max(0, Math.min(this.pageCount() - 1, p)));
  }

  // ------------------------------------------------------------------ navigation and result

  protected next(): void {
    if (!this.canNext()) return;
    if (this.step() === 1) void this.runValidation();
    this.goTo(this.step() + 1);
  }

  protected back(): void {
    this.goTo(Math.max(0, this.step() - 1));
  }

  private goTo(s: number): void {
    this.step.set(s);
    this.stepChange.emit(s);
    afterNextRender(() => this.headingRef()?.nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }

  protected async finishImport(): Promise<void> {
    if (this.finishing()) return;
    this.finishing.set(true);
    await new Promise<void>(r => setTimeout(r, 0));
    try {
      this.buildAndEmit();
    } finally {
      // A throwing `transform` must not leave the button stuck on "Importing".
      this.finishing.set(false);
    }
  }

  private buildAndEmit(): void {
    const fields = this.fields();
    const map = this.mapping();
    const headers = this.headers();
    const rows: Record<string, unknown>[] = [];
    const skipped: TngImportSkippedRow[] = [];
    const errors: TngImportCellError[] = [];
    const n = this.dataCount();
    for (let i = 0; i < n; i++) {
      const skip = this.skips.has(i);
      const empty = this.empties.has(i) && !skip;
      if (empty || skip) {
        const e = this.errs.get(i);
        skipped.push({ row: i + 1, reason: empty ? 'empty' : e ? 'error' : 'manual' });
        if (e) {
          const rec = this.record(i);
          for (const [field, message] of Object.entries(e)) errors.push({ row: i + 1, field, message, value: rec[field] ?? '' });
        }
        continue;
      }
      const rec = this.record(i);
      const out: Record<string, unknown> = {};
      for (const f of fields) out[f.key] = f.transform ? f.transform(rec[f.key]) : rec[f.key];
      rows.push(out);
    }
    const mapping: Record<string, string> = {};
    fields.forEach((f, fi) => (mapping[f.key] = (map[fi] ?? -1) >= 0 ? headers[map[fi]] : ''));
    this.complete.emit({ rows, skipped, errors, mapping });
  }
}
