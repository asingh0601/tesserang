import { NgTemplateOutlet } from '@angular/common';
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
import { TngSheetEdit, TngSheetEngine } from './spreadsheet-engine';
import { TngSheetResult, TngSheetValue, tngCellAddress, tngColumnLabel, tngIsSheetError, tngShiftFormula } from './spreadsheet-formula';
import {
  TngSheetFormat,
  TngSheetPos,
  TngSheetRange,
  TngSheetStyle,
  tngClampPos,
  tngFillEdits,
  tngFillTarget,
  tngFormatSheetValue,
  tngJumpEdge,
  tngNextInRange,
  tngNormalizeRange,
  tngParseSheetInput,
  tngParseTsv,
  tngRangeAddress,
  tngRangeContains,
  tngRawToText,
  tngSafeColor,
  tngToTsv,
} from './spreadsheet-utils';

/** The texts of the spreadsheet; every one can be translated. */
export interface TngSheetLabels {
  /** Accessible name of the cell address box. */
  cellAddress: string;
  /** Accessible name of the formula bar. */
  formulaBar: string;
  /** Accessible name of the corner button that selects every cell. */
  selectAll: string;
  /** Spoken for an empty cell. */
  empty: string;
  /** Spoken after a range address, as in "A1:B2 selected". */
  selected: string;
  undo: string;
  redo: string;
  bold: string;
  italic: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  format: string;
  formatGeneral: string;
  formatNumber: string;
  formatPercent: string;
  formatCurrency: string;
  formatDate: string;
  formatText: string;
  decimalsLess: string;
  decimalsMore: string;
  textColor: string;
  fillColor: string;
  toolbar: string;
}

const DEFAULT_LABELS: TngSheetLabels = {
  cellAddress: 'Cell address',
  formulaBar: 'Formula bar',
  selectAll: 'Select all cells',
  empty: 'empty',
  selected: 'selected',
  undo: 'Undo',
  redo: 'Redo',
  bold: 'Bold',
  italic: 'Italic',
  alignLeft: 'Align left',
  alignCenter: 'Align centre',
  alignRight: 'Align right',
  format: 'Number format',
  formatGeneral: 'General',
  formatNumber: 'Number',
  formatPercent: 'Percent',
  formatCurrency: 'Currency',
  formatDate: 'Date',
  formatText: 'Plain text',
  decimalsLess: 'Fewer decimals',
  decimalsMore: 'More decimals',
  textColor: 'Text colour',
  fillColor: 'Fill colour',
  toolbar: 'Formatting',
};

/** Emitted when the selection changes. */
export interface TngSheetSelection {
  /** The cell that has focus. */
  active: TngSheetPos;
  /** A1 address of the active cell. */
  address: string;
  /** Every selected rectangle (the last one is the newest). */
  ranges: TngSheetRange[];
  /** A1 address of the newest rectangle, such as `B2:D5`. */
  rangeAddress: string;
}

/** Emitted when the user commits an edit typed into a cell or the formula bar. */
export interface TngSheetCellEdit {
  row: number;
  col: number;
  address: string;
  oldValue: TngSheetValue;
  newValue: TngSheetValue;
}

interface Edit {
  row: number;
  col: number;
  mode: 'replace' | 'edit';
  origin: 'cell' | 'bar';
}

interface HistoryEntry {
  undo: TngSheetEdit[];
  redo: TngSheetEdit[];
  styles?: { before: Record<string, TngSheetStyle>; after: Record<string, TngSheetStyle> };
  select: TngSheetRange;
}

interface Clip {
  text: string;
  cells: TngSheetValue[][];
  origin: TngSheetPos;
  cut: boolean;
}

interface Geom {
  rowH: number;
  hh: number;
  rh: number;
  rows: number;
  cols: number;
  fr: number;
  fc: number;
  fw: number;
  frh: number;
  widths: number[];
  offsets: Float64Array;
  mainW: number;
  bodyH: number;
  totalW: number;
}

interface Win {
  r1: number;
  r2: number;
  c1: number;
  c2: number;
}

interface SheetCell {
  row: number;
  col: number;
  top: number;
  left: number;
  width: number;
  text: string;
  cls: string;
  align: string | null;
  bold: boolean;
  italic: boolean;
  color: string | null;
  bg: string | null;
  selected: boolean;
  active: boolean;
  editing: boolean;
  fill: boolean;
}

interface SheetRow {
  row: number;
  cells: SheetCell[];
}

interface SheetHead {
  index: number;
  left: number;
  width: number;
  label: string;
  cls: string;
}

interface SheetRowHead {
  row: number;
  top: number;
  label: string;
  cls: string;
}

interface SheetView {
  frozenHeads: SheetHead[];
  mainHeads: SheetHead[];
  topRowHeads: SheetRowHead[];
  bodyRowHeads: SheetRowHead[];
  topFrozen: SheetRow[];
  topMain: SheetRow[];
  bodyFrozen: SheetRow[];
  bodyMain: SheetRow[];
}

const MIN_COL_WIDTH = 32;
const OVERSCAN_ROWS = 4;
const OVERSCAN_COLS = 2;
const DEFAULT_ROWS = 20;
const DEFAULT_COLS = 8;
const MAX_STYLE_CELLS = 50000;

function clampInt(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.floor(Number.isFinite(v) ? v : lo)));
}

/** Index of the column whose span holds x (offsets has one more entry than there are columns). */
function findColumn(offsets: Float64Array, x: number): number {
  let lo = 0;
  let hi = offsets.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (offsets[mid] <= x) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * `<tng-spreadsheet [(data)]="cells">` is an editable grid with formulas. `data` is a two dimensional array of raw
 * values; text that starts with `=` is a formula (`=SUM(A1:A9)`). Only the visible cells are in the DOM, so a sheet of
 * 10,000 rows by 50 columns scrolls smoothly. Cells can be selected with the mouse, the keyboard or the headers, edited in
 * place or in the formula bar, copied and pasted as tab separated text, filled by dragging the handle, and every change
 * can be undone.
 *
 * @example
 * ```html
 * <tng-spreadsheet />
 * ```
 */
@Component({
  selector: 'tng-spreadsheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './spreadsheet.scss',
  imports: [NgTemplateOutlet],
  host: { class: 'tng-ss-host' },
  template: `
    @let g = geom();
    @let v = view();
    @let l = L();
    <div class="tng-ss" [class.tng-ss--readonly]="readOnly()">
      @if (toolbar()) {
        <div class="tng-ss__toolbar" role="toolbar" [attr.aria-label]="l.toolbar" (mousedown)="keepFocus($event)">
          <button type="button" class="tng-ss__tb" [attr.aria-label]="l.undo" [title]="l.undo" [disabled]="!canUndo() || readOnly()" (click)="undo(); focusActive()">&#8630;</button>
          <button type="button" class="tng-ss__tb" [attr.aria-label]="l.redo" [title]="l.redo" [disabled]="!canRedo() || readOnly()" (click)="redo(); focusActive()">&#8631;</button>
          <span class="tng-ss__sep" aria-hidden="true"></span>
          <button type="button" class="tng-ss__tb tng-ss__tb--bold" [attr.aria-label]="l.bold" [title]="l.bold" [attr.aria-pressed]="activeStyle()?.bold ? 'true' : 'false'" [disabled]="readOnly()" (click)="toggleStyle('bold'); focusActive()">B</button>
          <button type="button" class="tng-ss__tb tng-ss__tb--italic" [attr.aria-label]="l.italic" [title]="l.italic" [attr.aria-pressed]="activeStyle()?.italic ? 'true' : 'false'" [disabled]="readOnly()" (click)="toggleStyle('italic'); focusActive()">I</button>
          <span class="tng-ss__sep" aria-hidden="true"></span>
          <button type="button" class="tng-ss__tb" [attr.aria-label]="l.alignLeft" [title]="l.alignLeft" [attr.aria-pressed]="activeStyle()?.align === 'left' ? 'true' : 'false'" [disabled]="readOnly()" (click)="setStyle({ align: 'left' }); focusActive()">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 3h12M2 6.5h8M2 10h12M2 13.5h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" /></svg>
          </button>
          <button type="button" class="tng-ss__tb" [attr.aria-label]="l.alignCenter" [title]="l.alignCenter" [attr.aria-pressed]="activeStyle()?.align === 'center' ? 'true' : 'false'" [disabled]="readOnly()" (click)="setStyle({ align: 'center' }); focusActive()">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 3h12M4 6.5h8M2 10h12M4 13.5h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" /></svg>
          </button>
          <button type="button" class="tng-ss__tb" [attr.aria-label]="l.alignRight" [title]="l.alignRight" [attr.aria-pressed]="activeStyle()?.align === 'right' ? 'true' : 'false'" [disabled]="readOnly()" (click)="setStyle({ align: 'right' }); focusActive()">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 3h12M6 6.5h8M2 10h12M6 13.5h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" /></svg>
          </button>
          <span class="tng-ss__sep" aria-hidden="true"></span>
          <select class="tng-ss__select" [attr.aria-label]="l.format" [disabled]="readOnly()" (change)="setStyle({ format: $any($event.target).value }); focusActive()">
            <option value="general" [selected]="(activeStyle()?.format ?? 'general') === 'general'">{{ l.formatGeneral }}</option>
            <option value="number" [selected]="activeStyle()?.format === 'number'">{{ l.formatNumber }}</option>
            <option value="percent" [selected]="activeStyle()?.format === 'percent'">{{ l.formatPercent }}</option>
            <option value="currency" [selected]="activeStyle()?.format === 'currency'">{{ l.formatCurrency }}</option>
            <option value="date" [selected]="activeStyle()?.format === 'date'">{{ l.formatDate }}</option>
            <option value="text" [selected]="activeStyle()?.format === 'text'">{{ l.formatText }}</option>
          </select>
          <button type="button" class="tng-ss__tb" [attr.aria-label]="l.decimalsLess" [title]="l.decimalsLess" [disabled]="readOnly()" (click)="changeDecimals(-1); focusActive()">.0</button>
          <button type="button" class="tng-ss__tb" [attr.aria-label]="l.decimalsMore" [title]="l.decimalsMore" [disabled]="readOnly()" (click)="changeDecimals(1); focusActive()">.00</button>
          <span class="tng-ss__sep" aria-hidden="true"></span>
          <label class="tng-ss__color" [title]="l.textColor">
            <span class="tng-ss__color-a" aria-hidden="true">A</span>
            <input type="color" [attr.aria-label]="l.textColor" [value]="activeStyle()?.color ?? '#000000'" [disabled]="readOnly()" (input)="setStyle({ color: $any($event.target).value })" />
          </label>
          <label class="tng-ss__color" [title]="l.fillColor">
            <span class="tng-ss__color-fill" aria-hidden="true"></span>
            <input type="color" [attr.aria-label]="l.fillColor" [value]="activeStyle()?.background ?? '#ffffff'" [disabled]="readOnly()" (input)="setStyle({ background: $any($event.target).value })" />
          </label>
        </div>
      }
      @if (showFormulaBar()) {
        <div class="tng-ss__bar">
          <span class="tng-ss__addr" [attr.aria-label]="l.cellAddress">{{ activeAddress() }}</span>
          <span class="tng-ss__fx" aria-hidden="true">fx</span>
          <input
            class="tng-ss__formula"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            [attr.aria-label]="l.formulaBar"
            [readOnly]="readOnly()"
            [value]="barText()"
            (focus)="onBarFocus()"
            (input)="editText.set($any($event.target).value)"
            (keydown)="onBarKey($event)"
            (blur)="onBarBlur($event)"
          />
        </div>
      }
      <div
        #viewport
        class="tng-ss__viewport"
        role="grid"
        tabindex="-1"
        [style.height]="height()"
        [attr.aria-label]="ariaText()"
        [attr.aria-rowcount]="g.rows + 1"
        [attr.aria-colcount]="g.cols + 1"
        aria-multiselectable="true"
        [attr.aria-readonly]="readOnly() ? 'true' : null"
        (scroll)="onScroll()"
        (pointerdown)="onPointerDown($event)"
        (click)="onClick($event)"
        (dblclick)="onDblClick($event)"
        (keydown)="onKeydown($event)"
        (copy)="onCopy($event, false)"
        (cut)="onCopy($event, true)"
        (paste)="onPaste($event)"
      >
        <div class="tng-ss__sheet" [style.width.px]="g.totalW">
          <div class="tng-ss__band tng-ss__band--head" role="row" aria-rowindex="1" [style.height.px]="g.hh" [style.width.px]="g.totalW">
            <div class="tng-ss__seg tng-ss__seg--sticky tng-ss__seg--rh" role="presentation" [style.width.px]="g.rh">
              <div role="columnheader" aria-colindex="1" class="tng-ss__corner" data-corner [attr.aria-label]="l.selectAll"></div>
            </div>
            @if (g.fc > 0) {
              <div class="tng-ss__seg tng-ss__seg--sticky tng-ss__seg--fz" role="presentation" [style.left.px]="g.rh" [style.width.px]="g.fw">
                <ng-container *ngTemplateOutlet="headsTpl; context: { $implicit: v.frozenHeads }" />
              </div>
            }
            <div class="tng-ss__seg" role="presentation" [style.width.px]="g.mainW">
              <ng-container *ngTemplateOutlet="headsTpl; context: { $implicit: v.mainHeads }" />
            </div>
          </div>
          @if (g.fr > 0) {
            <div class="tng-ss__band tng-ss__band--top" role="rowgroup" [style.top.px]="g.hh" [style.height.px]="g.frh" [style.width.px]="g.totalW">
              <div class="tng-ss__seg tng-ss__seg--sticky tng-ss__seg--rh" role="presentation" [style.width.px]="g.rh">
                <ng-container *ngTemplateOutlet="rowHeadsTpl; context: { $implicit: v.topRowHeads }" />
              </div>
              @if (g.fc > 0) {
                <div class="tng-ss__seg tng-ss__seg--sticky tng-ss__seg--fz" role="presentation" [style.left.px]="g.rh" [style.width.px]="g.fw">
                  <ng-container *ngTemplateOutlet="rowsTpl; context: { $implicit: v.topFrozen }" />
                </div>
              }
              <div class="tng-ss__seg" role="presentation" [style.width.px]="g.mainW">
                <ng-container *ngTemplateOutlet="rowsTpl; context: { $implicit: v.topMain }" />
              </div>
            </div>
          }
          <div class="tng-ss__band tng-ss__band--body" role="rowgroup" [style.height.px]="g.bodyH" [style.width.px]="g.totalW">
            <div class="tng-ss__seg tng-ss__seg--sticky tng-ss__seg--rh" role="presentation" [style.width.px]="g.rh">
              <ng-container *ngTemplateOutlet="rowHeadsTpl; context: { $implicit: v.bodyRowHeads }" />
            </div>
            @if (g.fc > 0) {
              <div class="tng-ss__seg tng-ss__seg--sticky tng-ss__seg--fz" role="presentation" [style.left.px]="g.rh" [style.width.px]="g.fw">
                <ng-container *ngTemplateOutlet="rowsTpl; context: { $implicit: v.bodyFrozen }" />
              </div>
            }
            <div class="tng-ss__seg" role="presentation" [style.width.px]="g.mainW">
              <ng-container *ngTemplateOutlet="rowsTpl; context: { $implicit: v.bodyMain }" />
            </div>
          </div>
        </div>
      </div>
      <div class="tng-ss__live" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
    </div>

    <ng-template #headsTpl let-heads>
      @for (h of heads; track h.index) {
        <div role="columnheader" [class]="h.cls" [attr.aria-colindex]="h.index + 2" [attr.data-ch]="h.index" [style.left.px]="h.left" [style.width.px]="h.width">
          <span class="tng-ss__headtext">{{ h.label }}</span>
          <span class="tng-ss__resize" [attr.data-resize]="h.index" aria-hidden="true"></span>
        </div>
      }
    </ng-template>

    <ng-template #rowHeadsTpl let-heads>
      @for (h of heads; track h.row) {
        <div role="row" class="tng-ss__row" [attr.aria-rowindex]="h.row + 2">
          <div role="rowheader" [class]="h.cls" [attr.data-rh]="h.row" [style.top.px]="h.top" [style.height.px]="geom().rowH">{{ h.label }}</div>
        </div>
      }
    </ng-template>

    <ng-template #rowsTpl let-rows>
      @for (r of rows; track r.row) {
        <div role="row" class="tng-ss__row" [attr.aria-rowindex]="r.row + 2">
          @for (c of r.cells; track c.col) {
            <div
              role="gridcell"
              [class]="c.cls"
              [attr.data-r]="c.row"
              [attr.data-c]="c.col"
              [attr.aria-colindex]="c.col + 2"
              [attr.aria-selected]="c.selected ? 'true' : 'false'"
              [attr.tabindex]="c.active ? 0 : -1"
              [style.top.px]="c.top"
              [style.left.px]="c.left"
              [style.width.px]="c.width"
              [style.height.px]="geom().rowH"
              [style.text-align]="c.align"
              [style.font-weight]="c.bold ? 700 : null"
              [style.font-style]="c.italic ? 'italic' : null"
              [style.color]="c.color"
              [style.background-color]="c.bg"
            >
              @if (c.editing) {
                <input
                  class="tng-ss__editor"
                  type="text"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                  [attr.aria-label]="L().formulaBar"
                  [value]="editText()"
                  (input)="editText.set($any($event.target).value)"
                  (keydown)="onEditorKey($event)"
                  (blur)="onEditorBlur($event)"
                />
              } @else {
                <span class="tng-ss__text">{{ c.text }}</span>
              }
              @if (c.fill) {
                <span class="tng-ss__fill" data-fill aria-hidden="true"></span>
              }
            </div>
          }
        </div>
      }
    </ng-template>
  `,
})
export class TngSpreadsheet {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');

  /** The raw cell values, row by row. Text that starts with `=` is a formula. Two way: edits write a new array. */
  readonly data = model<TngSheetValue[][]>([]);
  /** Column header labels; missing ones fall back to A, B, ... Z, AA. */
  readonly columns = input<readonly string[]>();
  /** Number of columns when `columns` is not given (default: the widest row, at least 8). */
  readonly columnCount = input<number>();
  /** Number of rows (default: the data length, at least 20). */
  readonly rows = input<number>();
  /** Column widths in pixels by column index; resizing a header writes here. Two way. */
  readonly columnWidths = model<number[]>([]);
  /** Cell styles by A1 address, such as `{ B2: { bold: true, format: 'currency' } }`. Two way: the toolbar writes here. */
  readonly styles = model<Record<string, TngSheetStyle>>({});
  /** Number of rows that stay at the top while scrolling. */
  readonly frozenRows = input(0, { transform: numberAttribute });
  /** Number of columns that stay at the left while scrolling. */
  readonly frozenColumns = input(0, { transform: numberAttribute });
  /** Allows selecting and copying but not editing, pasting, filling, clearing or formatting. */
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Shows the cell address and the formula bar above the grid. */
  readonly showFormulaBar = input(true, { transform: booleanAttribute });
  /** Shows a formatting toolbar (undo, bold, italic, alignment, number format, colours). */
  readonly toolbar = input(false, { transform: booleanAttribute });
  /** Width in pixels of a column that has no entry in `columnWidths`. */
  readonly defaultColumnWidth = input(104, { transform: numberAttribute });
  /** Height in pixels of every row. */
  readonly rowHeight = input(28, { transform: numberAttribute });
  /** CSS height of the scrolling grid. */
  readonly height = input('24rem');
  /** BCP 47 locale used for number, percent, currency and date formats. */
  readonly locale = input('en-US');
  /** ISO 4217 currency code of the currency format. */
  readonly currency = input('USD');
  /** How many edits undo can step back through. */
  readonly maxHistory = input(100, { transform: numberAttribute });
  /** Accessible name of the grid. */
  readonly ariaLabel = input('Spreadsheet');
  /** Overrides for the built-in texts (toolbar, announcements, accessible names). */
  readonly labels = input<Partial<TngSheetLabels>>({});

  /** Emits when the selection or the active cell changes. */
  readonly selectionChange = output<TngSheetSelection>();
  /** Emits when the user commits an edit typed into a cell or the formula bar. */
  readonly cellEdit = output<TngSheetCellEdit>();

  private readonly engine = new TngSheetEngine();
  private readonly rev = signal(0);

  private readonly i18n = inject(TngI18n);
  protected readonly L = computed<TngSheetLabels>(() => {
    const own = this.labels() ?? {};
    const out = { ...DEFAULT_LABELS };
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngSheetLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.spreadsheet.labels.' + k, own[k], DEFAULT_LABELS[k]);
    }
    return out;
  });
  protected readonly ariaText = computed(() => tngText(this.i18n, 'tng.spreadsheet.ariaLabel', this.ariaLabel(), 'Spreadsheet'));

  private readonly rowCount = computed(() => Math.max(1, Math.floor(this.rows() ?? Math.max(this.data()?.length ?? 0, DEFAULT_ROWS))));
  private readonly colCount = computed(() => {
    const cols = this.columns();
    if (cols) return Math.max(1, cols.length);
    const explicit = this.columnCount();
    if (explicit !== undefined) return Math.max(1, Math.floor(explicit));
    let widest = 0;
    for (const row of this.data() ?? []) if (row && row.length > widest) widest = row.length;
    return Math.max(widest, DEFAULT_COLS);
  });

  /** Keeps the engine in step with the `data` model; returns a fresh token whenever anything it shows may have changed. */
  private readonly synced = computed(() => {
    const d = this.data() ?? [];
    const rows = this.rowCount();
    const cols = this.colCount();
    const b = this.engine.bounds;
    if (d !== this.engine.data || b.rows !== rows || b.cols !== cols) this.engine.load(d, { rows, cols });
    this.rev();
    return {};
  });

  protected readonly geom = computed<Geom>(() => {
    const rowH = Math.max(16, this.rowHeight());
    const rows = this.rowCount();
    const n = this.colCount();
    const given = this.columnWidths();
    const def = Math.max(MIN_COL_WIDTH, this.defaultColumnWidth());
    const widths = new Array<number>(n);
    const offsets = new Float64Array(n + 1);
    for (let c = 0; c < n; c++) {
      widths[c] = Math.max(MIN_COL_WIDTH, given[c] ?? def);
      offsets[c + 1] = offsets[c] + widths[c];
    }
    const fr = clampInt(this.frozenRows(), 0, rows);
    const fc = clampInt(this.frozenColumns(), 0, n);
    const rh = Math.max(44, 18 + String(rows).length * 9);
    const fw = offsets[fc];
    return { rowH, hh: rowH, rh, rows, cols: n, fr, fc, fw, frh: fr * rowH, widths, offsets, mainW: offsets[n] - fw, bodyH: (rows - fr) * rowH, totalW: rh + offsets[n] };
  });

  private readonly scrollTop = signal(0);
  private readonly scrollLeft = signal(0);
  private readonly viewW = signal(720);
  private readonly viewH = signal(384);

  private readonly win = computed<Win>(
    () => {
      const g = this.geom();
      const bodyH = Math.max(0, this.viewH() - g.hh - g.frh);
      const bodyW = Math.max(0, this.viewW() - g.rh - g.fw);
      const top = this.scrollTop();
      const left = this.scrollLeft();
      const r1 = Math.max(g.fr, g.fr + Math.floor(top / g.rowH) - OVERSCAN_ROWS);
      const r2 = Math.min(g.rows - 1, g.fr + Math.ceil((top + bodyH) / g.rowH) + OVERSCAN_ROWS);
      const c1 = Math.max(g.fc, findColumn(g.offsets, g.fw + left) - OVERSCAN_COLS);
      const c2 = Math.min(g.cols - 1, findColumn(g.offsets, g.fw + left + bodyW) + OVERSCAN_COLS);
      return { r1, r2, c1, c2 };
    },
    { equal: (a, b) => a.r1 === b.r1 && a.r2 === b.r2 && a.c1 === b.c1 && a.c2 === b.c2 },
  );

  // Selection state. `active` is the cell with the focus ring; `anchor` and `cursor` are the corners of the newest range.
  protected readonly active = signal<TngSheetPos>({ row: 0, col: 0 });
  private readonly ranges = signal<TngSheetRange[]>([{ r1: 0, c1: 0, r2: 0, c2: 0 }]);
  private anchor: TngSheetPos = { row: 0, col: 0 };
  private cursor: TngSheetPos = { row: 0, col: 0 };

  protected readonly edit = signal<Edit | null>(null);
  protected readonly editText = signal('');
  private readonly fillPreview = signal<TngSheetRange | null>(null);
  private readonly cutRange = signal<TngSheetRange | null>(null);

  private undoStack: HistoryEntry[] = [];
  private redoStack: HistoryEntry[] = [];
  protected readonly canUndo = signal(false);
  protected readonly canRedo = signal(false);

  private clip: Clip | null = null;
  private pendingTouch = false;
  private dragCleanup: (() => void) | null = null;

  protected readonly activeAddress = computed(() => tngCellAddress(this.active().row, this.active().col));
  protected readonly activeStyle = computed(() => this.styles()[this.activeAddress()]);

  protected readonly barText = computed(() => {
    if (this.edit()) return this.editText();
    this.synced();
    const a = this.active();
    return tngRawToText(this.engine.raw(a.row, a.col));
  });

  protected readonly announcement = computed(() => {
    this.synced();
    const a = this.active();
    const l = this.L();
    const style = this.styles()[tngCellAddress(a.row, a.col)];
    const text = tngFormatSheetValue(this.engine.value(a.row, a.col), style, this.locale(), this.currency());
    let out = tngCellAddress(a.row, a.col) + ', ' + (text || l.empty);
    const last = this.ranges()[this.ranges().length - 1];
    if (last && (last.r1 !== last.r2 || last.c1 !== last.c2)) out += '. ' + tngRangeAddress(last, (c) => this.colLabel(c)) + ' ' + l.selected;
    return out;
  });

  protected readonly view = computed<SheetView>(() => {
    this.synced();
    const g = this.geom();
    const w = this.win();
    const ranges = this.ranges();
    const active = this.active();
    const ed = this.edit();
    const styles = this.styles();
    const hasStyles = Object.keys(styles).length > 0;
    const fill = this.fillPreview();
    const cut = this.cutRange();
    const locale = this.locale();
    const currency = this.currency();
    const eng = this.engine;
    const last = ranges[ranges.length - 1];
    const handle = !this.readOnly() && last && !ed ? { row: last.r2, col: last.c2 } : null;

    const mkCell = (row: number, col: number, left: number, top: number): SheetCell => {
      const value = eng.value(row, col);
      const style = hasStyles ? styles[tngCellAddress(row, col)] : undefined;
      let sel = false;
      let t = false;
      let b = false;
      let lf = false;
      let rt = false;
      for (const r of ranges) {
        if (row >= r.r1 && row <= r.r2 && col >= r.c1 && col <= r.c2) {
          sel = true;
          if (row === r.r1) t = true;
          if (row === r.r2) b = true;
          if (col === r.c1) lf = true;
          if (col === r.c2) rt = true;
        }
      }
      const isActive = row === active.row && col === active.col;
      const isErr = tngIsSheetError(value);
      let cls = 'tng-ss__cell';
      if (sel) cls += ' is-selected';
      if (isActive) cls += ' is-active';
      if (t) cls += ' is-st';
      if (b) cls += ' is-sb';
      if (lf) cls += ' is-sl';
      if (rt) cls += ' is-sr';
      if (isErr) cls += ' is-error';
      if (fill && tngRangeContains(fill, row, col)) cls += ' is-fill';
      if (cut && tngRangeContains(cut, row, col)) cls += ' is-cut';
      return {
        row,
        col,
        top,
        left,
        width: g.widths[col],
        text: tngFormatSheetValue(value, style, locale, currency),
        cls,
        align: style?.align ?? (typeof value === 'number' ? 'right' : typeof value === 'boolean' || isErr ? 'center' : null),
        bold: !!style?.bold,
        italic: !!style?.italic,
        color: tngSafeColor(style?.color),
        bg: tngSafeColor(style?.background),
        selected: sel,
        active: isActive,
        editing: !!ed && ed.origin === 'cell' && ed.row === row && ed.col === col,
        fill: !!handle && handle.row === row && handle.col === col,
      };
    };

    const mkRow = (row: number, cols: number[], leftOf: (c: number) => number, top: number): SheetRow => ({ row, cells: cols.map((c) => mkCell(row, c, leftOf(c), top)) });

    const frozenCols: number[] = [];
    for (let c = 0; c < g.fc; c++) frozenCols.push(c);
    const mainCols: number[] = [];
    for (let c = w.c1; c <= w.c2; c++) mainCols.push(c);
    if (active.col >= g.fc && (active.col < w.c1 || active.col > w.c2)) mainCols.push(active.col);
    const topRows: number[] = [];
    for (let r = 0; r < g.fr; r++) topRows.push(r);
    const bodyRows: number[] = [];
    for (let r = w.r1; r <= w.r2; r++) bodyRows.push(r);
    if (active.row >= g.fr && (active.row < w.r1 || active.row > w.r2)) bodyRows.push(active.row);

    const colTouched = (c: number): { hl: boolean; full: boolean } => {
      let hl = false;
      let full = false;
      for (const r of ranges) {
        if (c >= r.c1 && c <= r.c2) {
          hl = true;
          if (r.r1 === 0 && r.r2 === g.rows - 1) full = true;
        }
      }
      return { hl, full };
    };
    const rowTouched = (row: number): { hl: boolean; full: boolean } => {
      let hl = false;
      let full = false;
      for (const r of ranges) {
        if (row >= r.r1 && row <= r.r2) {
          hl = true;
          if (r.c1 === 0 && r.c2 === g.cols - 1) full = true;
        }
      }
      return { hl, full };
    };
    const mkHead = (c: number, left: number): SheetHead => {
      const s = colTouched(c);
      return { index: c, left, width: g.widths[c], label: this.colLabel(c), cls: 'tng-ss__colhead' + (s.hl ? ' is-hl' : '') + (s.full ? ' is-full' : '') };
    };
    const mkRowHead = (row: number, top: number): SheetRowHead => {
      const s = rowTouched(row);
      return { row, top, label: String(row + 1), cls: 'tng-ss__rowhead' + (s.hl ? ' is-hl' : '') + (s.full ? ' is-full' : '') };
    };

    return {
      frozenHeads: frozenCols.map((c) => mkHead(c, g.offsets[c])),
      mainHeads: mainCols.map((c) => mkHead(c, g.offsets[c] - g.fw)),
      topRowHeads: topRows.map((r) => mkRowHead(r, r * g.rowH)),
      bodyRowHeads: bodyRows.map((r) => mkRowHead(r, (r - g.fr) * g.rowH)),
      topFrozen: topRows.map((r) => mkRow(r, frozenCols, (c) => g.offsets[c], r * g.rowH)),
      topMain: topRows.map((r) => mkRow(r, mainCols, (c) => g.offsets[c] - g.fw, r * g.rowH)),
      bodyFrozen: bodyRows.map((r) => mkRow(r, frozenCols, (c) => g.offsets[c], (r - g.fr) * g.rowH)),
      bodyMain: bodyRows.map((r) => mkRow(r, mainCols, (c) => g.offsets[c] - g.fw, (r - g.fr) * g.rowH)),
    };
  });

  constructor() {
    afterNextRender(() => {
      const el = this.viewport().nativeElement;
      this.measure();
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => this.measure());
        ro.observe(el);
        this.destroyRef.onDestroy(() => ro.disconnect());
      }
    });
    this.destroyRef.onDestroy(() => this.dragCleanup?.());
  }

  // ---------------------------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------------------------

  /** Steps back the last edit, paste, fill, clear or format change. */
  undo(): void {
    if (this.readOnly()) return;
    const entry = this.undoStack.pop();
    if (!entry) return;
    this.cancelEdit(false);
    if (entry.undo.length) this.commit(this.engine.apply(entry.undo).data);
    if (entry.styles) this.styles.set(entry.styles.before);
    this.redoStack.push(entry);
    this.syncHistoryFlags();
    this.selectRange(entry.select);
  }

  /** Repeats the edit that undo stepped back. */
  redo(): void {
    if (this.readOnly()) return;
    const entry = this.redoStack.pop();
    if (!entry) return;
    this.cancelEdit(false);
    if (entry.redo.length) this.commit(this.engine.apply(entry.redo).data);
    if (entry.styles) this.styles.set(entry.styles.after);
    this.undoStack.push(entry);
    this.syncHistoryFlags();
    this.selectRange(entry.select);
  }

  /** Copies the selection as tab separated text; uses the clipboard API when it is available and keeps an internal copy either way. */
  async copy(): Promise<void> {
    const clip = this.buildClip(false);
    if (!clip) return;
    this.clip = clip;
    await this.writeClipboard(clip.text);
  }

  /** Copies the selection and clears it once it is pasted somewhere (like a spreadsheet cut). */
  async cut(): Promise<void> {
    if (this.readOnly()) return;
    const clip = this.buildClip(true);
    if (!clip) return;
    this.clip = clip;
    this.cutRange.set(this.lastRange());
    await this.writeClipboard(clip.text);
  }

  /** Pastes at the selection, from the clipboard API when it is available and from the last internal copy otherwise. */
  async paste(): Promise<void> {
    if (this.readOnly()) return;
    let text = '';
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) text = await navigator.clipboard.readText();
    } catch {
      text = '';
    }
    if (!text && this.clip) text = this.clip.text;
    if (text) this.pasteText(text);
  }

  /** Applies a style to every selected cell (null or undefined values remove that property). */
  setStyle(patch: Partial<TngSheetStyle>): void {
    if (this.readOnly()) return;
    const range = this.lastRange();
    if ((range.r2 - range.r1 + 1) * (range.c2 - range.c1 + 1) > MAX_STYLE_CELLS) return;
    const before = this.styles();
    const next: Record<string, TngSheetStyle> = { ...before };
    for (let r = range.r1; r <= range.r2; r++) {
      for (let c = range.c1; c <= range.c2; c++) {
        const key = tngCellAddress(r, c);
        const merged: Record<string, unknown> = { ...(next[key] ?? {}) };
        for (const [k, v] of Object.entries(patch)) {
          if (v === undefined || v === null || v === false || (k === 'format' && v === 'general')) delete merged[k];
          else merged[k] = v;
        }
        if (Object.keys(merged).length) next[key] = merged as TngSheetStyle;
        else delete next[key];
      }
    }
    this.styles.set(next);
    this.pushHistory({ undo: [], redo: [], styles: { before, after: next }, select: range });
  }

  /** Selects a rectangle and makes its first cell active. */
  selectRange(range: TngSheetRange): void {
    const g = this.geom();
    const a = tngClampPos({ row: range.r1, col: range.c1 }, g.rows, g.cols);
    const b = tngClampPos({ row: range.r2, col: range.c2 }, g.rows, g.cols);
    this.anchor = a;
    this.cursor = b;
    this.active.set(a);
    this.ranges.set([tngNormalizeRange(a, b)]);
    this.afterSelection(false);
  }

  /** Selects every cell. */
  selectAll(): void {
    const g = this.geom();
    this.anchor = { row: 0, col: 0 };
    this.cursor = { row: g.rows - 1, col: g.cols - 1 };
    this.ranges.set([{ r1: 0, c1: 0, r2: g.rows - 1, c2: g.cols - 1 }]);
    this.afterSelection(false);
  }

  /** Sets the width in pixels of one column. */
  setColumnWidth(col: number, width: number): void {
    const arr = this.columnWidths().slice();
    arr[col] = Math.max(MIN_COL_WIDTH, Math.round(width));
    this.columnWidths.set(arr);
  }

  /** Scrolls a cell into view and gives it keyboard focus. */
  focusCell(row: number, col: number): void {
    const g = this.geom();
    const p = tngClampPos({ row, col }, g.rows, g.cols);
    this.anchor = this.cursor = p;
    this.active.set(p);
    this.ranges.set([tngNormalizeRange(p, p)]);
    this.afterSelection(true);
  }

  // ---------------------------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------------------------

  protected colLabel(c: number): string {
    return this.columns()?.[c] ?? tngColumnLabel(c);
  }

  /** Keeps the focus where it is when a toolbar button is pressed (selects and colour pickers still need it). */
  protected keepFocus(e: MouseEvent): void {
    const t = e.target as HTMLElement;
    if (t.closest('select, input, label')) return;
    e.preventDefault();
  }

  private lastRange(): TngSheetRange {
    const r = this.ranges();
    return r[r.length - 1];
  }

  private measure(): void {
    const el = this.viewport().nativeElement;
    if (el.clientWidth > 0) this.viewW.set(el.clientWidth);
    if (el.clientHeight > 0) this.viewH.set(el.clientHeight);
  }

  protected onScroll(): void {
    const el = this.viewport().nativeElement;
    this.scrollTop.set(el.scrollTop);
    this.scrollLeft.set(el.scrollLeft);
  }

  private ensureVisible(row: number, col: number): void {
    const el = this.viewport().nativeElement;
    const g = this.geom();
    if (row >= g.fr) {
      const top = (row - g.fr) * g.rowH;
      const visible = el.clientHeight - g.hh - g.frh;
      if (visible > 0) {
        if (top < el.scrollTop) el.scrollTop = top;
        else if (top + g.rowH > el.scrollTop + visible) el.scrollTop = top + g.rowH - visible;
      }
    }
    if (col >= g.fc) {
      const left = g.offsets[col] - g.fw;
      const visible = el.clientWidth - g.rh - g.fw;
      if (visible > 0) {
        if (left < el.scrollLeft) el.scrollLeft = left;
        else if (left + g.widths[col] > el.scrollLeft + visible) el.scrollLeft = left + g.widths[col] - visible;
      }
    }
    this.onScroll();
  }

  /** Moves keyboard focus to the active cell once it is rendered. */
  protected focusActive(): void {
    afterNextRender(
      () => {
        const a = this.active();
        this.host.nativeElement.querySelector<HTMLElement>(`[data-r="${a.row}"][data-c="${a.col}"]`)?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private focusEditor(): void {
    afterNextRender(
      () => {
        const ed = this.edit();
        const input = ed?.origin === 'cell' ? this.host.nativeElement.querySelector<HTMLInputElement>('.tng-ss__editor') : null;
        if (input) {
          input.focus({ preventScroll: true });
          const n = input.value.length;
          input.setSelectionRange(n, n);
        }
      },
      { injector: this.injector },
    );
  }

  private emitSelection(): void {
    const a = this.active();
    const last = this.lastRange();
    this.selectionChange.emit({
      active: { ...a },
      address: tngCellAddress(a.row, a.col),
      ranges: this.ranges().map((r) => ({ ...r })),
      rangeAddress: tngRangeAddress(last, (c) => this.colLabel(c)),
    });
  }

  private afterSelection(focus: boolean): void {
    this.ensureVisible(this.cursor.row, this.cursor.col);
    this.emitSelection();
    if (focus) this.focusActive();
  }

  private setLastRange(range: TngSheetRange): void {
    const r = this.ranges();
    this.ranges.set([...r.slice(0, -1), range]);
  }

  private selectCell(row: number, col: number, mode: 'replace' | 'add' | 'extend'): void {
    const p = { row, col };
    if (mode === 'extend') {
      this.cursor = p;
      this.setLastRange(tngNormalizeRange(this.anchor, p));
    } else {
      this.anchor = this.cursor = p;
      this.active.set(p);
      const single = tngNormalizeRange(p, p);
      this.ranges.set(mode === 'add' ? [...this.ranges(), single] : [single]);
    }
    this.afterSelection(false);
  }

  private selectColumn(col: number, mode: 'replace' | 'add' | 'extend'): void {
    const g = this.geom();
    if (mode === 'extend') {
      this.cursor = { row: g.rows - 1, col };
      this.setLastRange({ r1: 0, r2: g.rows - 1, c1: Math.min(this.anchor.col, col), c2: Math.max(this.anchor.col, col) });
    } else {
      this.anchor = { row: 0, col };
      this.cursor = { row: g.rows - 1, col };
      this.active.set({ row: 0, col });
      const rg = { r1: 0, r2: g.rows - 1, c1: col, c2: col };
      this.ranges.set(mode === 'add' ? [...this.ranges(), rg] : [rg]);
    }
    this.afterSelection(false);
  }

  private selectRow(row: number, mode: 'replace' | 'add' | 'extend'): void {
    const g = this.geom();
    if (mode === 'extend') {
      this.cursor = { row, col: g.cols - 1 };
      this.setLastRange({ c1: 0, c2: g.cols - 1, r1: Math.min(this.anchor.row, row), r2: Math.max(this.anchor.row, row) });
    } else {
      this.anchor = { row, col: 0 };
      this.cursor = { row, col: g.cols - 1 };
      this.active.set({ row, col: 0 });
      const rg = { c1: 0, c2: g.cols - 1, r1: row, r2: row };
      this.ranges.set(mode === 'add' ? [...this.ranges(), rg] : [rg]);
    }
    this.afterSelection(false);
  }

  /** Moves the focus ring and (without extend) collapses the selection to that cell. */
  private moveTo(p: TngSheetPos, extend: boolean): void {
    const g = this.geom();
    const pos = tngClampPos(p, g.rows, g.cols);
    if (extend) {
      this.cursor = pos;
      this.setLastRange(tngNormalizeRange(this.anchor, pos));
    } else {
      this.anchor = this.cursor = pos;
      this.active.set(pos);
      this.ranges.set([tngNormalizeRange(pos, pos)]);
    }
    this.afterSelection(true);
  }

  private moveActiveWithin(p: TngSheetPos): void {
    this.active.set(p);
    this.cursor = p;
    this.afterSelection(true);
  }

  // ---------------------------------------------------------------------------------------------
  // Data changes and history
  // ---------------------------------------------------------------------------------------------

  private commit(next: TngSheetValue[][]): void {
    this.data.set(next);
    this.rev.update((v) => v + 1);
  }

  private pushHistory(entry: HistoryEntry): void {
    this.undoStack.push(entry);
    const max = Math.max(1, this.maxHistory());
    while (this.undoStack.length > max) this.undoStack.shift();
    this.redoStack = [];
    this.syncHistoryFlags();
  }

  private syncHistoryFlags(): void {
    this.canUndo.set(this.undoStack.length > 0);
    this.canRedo.set(this.redoStack.length > 0);
  }

  /** Writes raw values as one undoable step. Returns how many cells changed. */
  private applyEdits(edits: TngSheetEdit[], select: TngSheetRange): number {
    if (this.readOnly() || !edits.length) return 0;
    const g = this.geom();
    const inside = edits.filter((e) => e.row >= 0 && e.col >= 0 && e.row < g.rows && e.col < g.cols);
    const res = this.engine.apply(inside);
    if (!res.changes.length) return 0;
    this.commit(res.data);
    this.pushHistory({
      undo: res.changes.map((c) => ({ row: c.row, col: c.col, value: c.before })).reverse(),
      redo: res.changes.map((c) => ({ row: c.row, col: c.col, value: c.after })),
      select,
    });
    return res.changes.length;
  }

  private clearSelection(): void {
    const edits: TngSheetEdit[] = [];
    for (const r of this.ranges()) {
      for (let row = r.r1; row <= r.r2; row++) {
        for (let col = r.c1; col <= r.c2; col++) {
          if (this.engine.raw(row, col) !== null) edits.push({ row, col, value: null });
        }
      }
    }
    this.applyEdits(edits, this.lastRange());
  }

  // ---------------------------------------------------------------------------------------------
  // Editing
  // ---------------------------------------------------------------------------------------------

  private startEdit(mode: 'replace' | 'edit', initial?: string, origin: 'cell' | 'bar' = 'cell'): void {
    if (this.readOnly()) return;
    const a = this.active();
    this.edit.set({ row: a.row, col: a.col, mode, origin });
    this.editText.set(initial ?? tngRawToText(this.engine.raw(a.row, a.col)));
    this.ensureVisible(a.row, a.col);
    if (origin === 'cell') this.focusEditor();
  }

  private cancelEdit(refocus = true): void {
    if (!this.edit()) return;
    this.edit.set(null);
    if (refocus) this.focusActive();
  }

  private commitEdit(move?: 'down' | 'up' | 'right' | 'left'): void {
    const ed = this.edit();
    if (!ed) return;
    const text = this.editText();
    this.edit.set(null);
    const value = tngParseSheetInput(text);
    const before = this.engine.raw(ed.row, ed.col);
    if (!Object.is(before, value)) {
      this.applyEdits([{ row: ed.row, col: ed.col, value }], { r1: ed.row, c1: ed.col, r2: ed.row, c2: ed.col });
      this.cellEdit.emit({ row: ed.row, col: ed.col, address: tngCellAddress(ed.row, ed.col), oldValue: before, newValue: value });
    }
    if (move) this.stepAfterEdit(move);
    else this.focusActive();
  }

  private stepAfterEdit(dir: 'down' | 'up' | 'right' | 'left'): void {
    const a = this.active();
    const step = dir === 'down' || dir === 'right' ? 1 : -1;
    const next = tngNextInRange(this.lastRange(), a, step, dir === 'down' || dir === 'up' ? 'column' : 'row');
    if (next) {
      this.moveActiveWithin(next);
      return;
    }
    const d = dir === 'down' ? { row: 1, col: 0 } : dir === 'up' ? { row: -1, col: 0 } : dir === 'right' ? { row: 0, col: 1 } : { row: 0, col: -1 };
    this.moveTo({ row: a.row + d.row, col: a.col + d.col }, false);
  }

  protected onEditorKey(e: KeyboardEvent): void {
    e.stopPropagation();
    const ed = this.edit();
    if (!ed || e.isComposing) return;
    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        this.commitEdit(e.shiftKey ? 'up' : 'down');
        break;
      case 'Tab':
        e.preventDefault();
        this.commitEdit(e.shiftKey ? 'left' : 'right');
        break;
      case 'Escape':
        e.preventDefault();
        this.cancelEdit();
        break;
      case 'F2':
        e.preventDefault();
        this.edit.set({ ...ed, mode: ed.mode === 'replace' ? 'edit' : 'replace' });
        break;
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
        if (ed.mode === 'replace' && !e.shiftKey) {
          e.preventDefault();
          this.commitEdit(e.key === 'ArrowUp' ? 'up' : e.key === 'ArrowDown' ? 'down' : e.key === 'ArrowLeft' ? 'left' : 'right');
        }
        break;
    }
  }

  protected onEditorBlur(e: FocusEvent): void {
    const ed = this.edit();
    if (!ed || ed.origin !== 'cell') return;
    const to = e.relatedTarget as HTMLElement | null;
    if (to?.classList.contains('tng-ss__formula')) {
      this.edit.set({ ...ed, origin: 'bar', mode: 'edit' });
      return;
    }
    this.commitEdit();
  }

  protected onBarFocus(): void {
    const ed = this.edit();
    if (ed) {
      if (ed.origin !== 'bar') this.edit.set({ ...ed, origin: 'bar', mode: 'edit' });
      return;
    }
    this.startEdit('edit', undefined, 'bar');
  }

  protected onBarKey(e: KeyboardEvent): void {
    if (e.isComposing || this.readOnly()) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      this.commitEdit(e.shiftKey ? 'up' : 'down');
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.cancelEdit();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      this.commitEdit(e.shiftKey ? 'left' : 'right');
    }
  }

  protected onBarBlur(e: FocusEvent): void {
    const ed = this.edit();
    if (!ed || ed.origin !== 'bar') return;
    const to = e.relatedTarget as HTMLElement | null;
    if (to && to.classList.contains('tng-ss__editor')) return;
    this.commitEdit();
  }

  // ---------------------------------------------------------------------------------------------
  // Styles
  // ---------------------------------------------------------------------------------------------

  protected toggleStyle(key: 'bold' | 'italic'): void {
    const on = !this.activeStyle()?.[key];
    this.setStyle({ [key]: on });
  }

  protected changeDecimals(delta: number): void {
    const style = this.activeStyle();
    const fmt: TngSheetFormat = style?.format && style.format !== 'general' && style.format !== 'text' ? style.format : 'number';
    const current = style?.decimals ?? (fmt === 'percent' ? 0 : 2);
    this.setStyle({ format: fmt, decimals: Math.max(0, Math.min(10, current + delta)) });
  }

  // ---------------------------------------------------------------------------------------------
  // Keyboard
  // ---------------------------------------------------------------------------------------------

  protected onKeydown(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.isComposing) return;
    const target = e.target as HTMLElement;
    if (target.classList?.contains('tng-ss__editor')) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key;
    const g = this.geom();
    const from = e.shiftKey ? this.cursor : this.active();

    if (mod && !e.altKey) {
      switch (key.toLowerCase()) {
        case 'a':
          e.preventDefault();
          this.selectAll();
          return;
        case 'z':
          e.preventDefault();
          if (e.shiftKey) this.redo();
          else this.undo();
          return;
        case 'y':
          e.preventDefault();
          this.redo();
          return;
        case 'b':
          e.preventDefault();
          this.toggleStyle('bold');
          return;
        case 'i':
          e.preventDefault();
          this.toggleStyle('italic');
          return;
        case 'c':
        case 'x':
        case 'v':
          return;
      }
    }

    const arrow = key === 'ArrowUp' ? [-1, 0] : key === 'ArrowDown' ? [1, 0] : key === 'ArrowLeft' ? [0, -1] : key === 'ArrowRight' ? [0, 1] : null;
    if (arrow) {
      e.preventDefault();
      const pos = mod ? tngJumpEdge(from, arrow[0], arrow[1], g.rows, g.cols, (r, c) => this.engine.value(r, c) === null) : { row: from.row + arrow[0], col: from.col + arrow[1] };
      this.moveTo(pos, e.shiftKey);
      return;
    }

    switch (key) {
      case 'Home':
        e.preventDefault();
        this.moveTo(mod ? { row: 0, col: 0 } : { row: from.row, col: 0 }, e.shiftKey);
        return;
      case 'End': {
        e.preventDefault();
        const ext = this.engine.extent();
        this.moveTo(mod ? { row: Math.max(0, Math.min(ext.rows, g.rows) - 1), col: Math.max(0, Math.min(ext.cols, g.cols) - 1) } : { row: from.row, col: g.cols - 1 }, e.shiftKey);
        return;
      }
      case 'PageDown':
      case 'PageUp': {
        e.preventDefault();
        const page = Math.max(1, Math.floor((this.viewport().nativeElement.clientHeight - g.hh - g.frh) / g.rowH) - 1);
        this.moveTo({ row: from.row + (key === 'PageDown' ? page : -page), col: from.col }, e.shiftKey);
        return;
      }
      case 'Tab': {
        const step = e.shiftKey ? -1 : 1;
        const next = tngNextInRange(this.lastRange(), this.active(), step, 'row');
        if (next) {
          e.preventDefault();
          this.moveActiveWithin(next);
          return;
        }
        const col = this.active().col + step;
        if (col < 0 || col >= g.cols) return;
        e.preventDefault();
        this.moveTo({ row: this.active().row, col }, false);
        return;
      }
      case 'Enter':
      case 'F2':
        e.preventDefault();
        this.startEdit('edit');
        return;
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        this.clearSelection();
        return;
      case 'Escape':
        if (this.cutRange()) {
          this.cutRange.set(null);
          this.clip = null;
        }
        return;
    }

    if (key.length === 1 && !mod && !e.altKey && !this.readOnly()) {
      e.preventDefault();
      this.startEdit('replace', key);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Pointer
  // ---------------------------------------------------------------------------------------------

  /** The cell under a screen position, accounting for the sticky headers and frozen panes. */
  private cellAt(clientX: number, clientY: number): TngSheetPos {
    const vp = this.viewport().nativeElement;
    const g = this.geom();
    const rect = vp.getBoundingClientRect();
    const x = clientX - rect.left - vp.clientLeft;
    const y = clientY - rect.top - vp.clientTop;
    const cx = x < g.rh + g.fw ? x : x + vp.scrollLeft;
    const cy = y < g.hh + g.frh ? y : y + vp.scrollTop;
    const col = cx <= g.rh ? 0 : findColumn(g.offsets, cx - g.rh);
    const row = cy < g.hh + g.frh ? Math.floor((cy - g.hh) / g.rowH) : g.fr + Math.floor((cy - g.hh - g.frh) / g.rowH);
    return tngClampPos({ row, col }, g.rows, g.cols);
  }

  private listen(onMove: (e: PointerEvent) => void, onEnd: () => void): void {
    this.dragCleanup?.();
    const doc = this.host.nativeElement.ownerDocument;
    const move = (e: PointerEvent): void => onMove(e);
    const cleanup = (): void => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', up);
      this.dragCleanup = null;
    };
    const up = (): void => {
      cleanup();
      onEnd();
    };
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
    doc.addEventListener('pointercancel', up);
    this.dragCleanup = cleanup;
  }

  private autoScroll(e: PointerEvent): void {
    const vp = this.viewport().nativeElement;
    const rect = vp.getBoundingClientRect();
    const g = this.geom();
    const edge = 28;
    if (e.clientY > rect.bottom - edge) vp.scrollTop += 24;
    else if (e.clientY < rect.top + edge + g.hh) vp.scrollTop -= 24;
    if (e.clientX > rect.right - edge) vp.scrollLeft += 32;
    else if (e.clientX < rect.left + edge + g.rh) vp.scrollLeft -= 32;
  }

  protected onPointerDown(e: PointerEvent): void {
    this.pendingTouch = false;
    if (e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t.closest('.tng-ss__editor')) return;
    const resize = t.closest<HTMLElement>('[data-resize]');
    if (resize) {
      this.beginResize(e, Number(resize.dataset['resize']));
      return;
    }
    if (t.closest('[data-fill]') && !this.readOnly()) {
      e.preventDefault();
      this.beginFill();
      return;
    }
    if (this.edit()) this.commitEdit();
    if (e.pointerType === 'touch') {
      this.pendingTouch = true;
      return;
    }
    this.pointerSelect(e, t, true);
  }

  protected onClick(e: MouseEvent): void {
    if (!this.pendingTouch) return;
    this.pendingTouch = false;
    this.pointerSelect(e, e.target as HTMLElement, false);
  }

  protected onDblClick(e: MouseEvent): void {
    const t = e.target as HTMLElement;
    if (t.closest('[data-resize]') || !t.closest('[data-r]')) return;
    this.startEdit('edit');
  }

  private pointerSelect(e: MouseEvent, t: HTMLElement, drag: boolean): void {
    const mode = e.ctrlKey || e.metaKey ? 'add' : e.shiftKey ? 'extend' : 'replace';
    const cell = t.closest<HTMLElement>('[data-r]');
    const colHead = t.closest<HTMLElement>('[data-ch]');
    const rowHead = t.closest<HTMLElement>('[data-rh]');
    if (cell) {
      this.selectCell(Number(cell.dataset['r']), Number(cell.dataset['c']), mode);
      if (drag) this.beginDrag('cell');
    } else if (colHead) {
      this.selectColumn(Number(colHead.dataset['ch']), mode);
      if (drag) this.beginDrag('col');
    } else if (rowHead) {
      this.selectRow(Number(rowHead.dataset['rh']), mode);
      if (drag) this.beginDrag('row');
    } else if (t.closest('[data-corner]')) {
      this.selectAll();
    } else return;
    if (!drag) this.focusActive();
  }

  private beginDrag(kind: 'cell' | 'col' | 'row'): void {
    const g = this.geom();
    this.listen(
      (e) => {
        this.autoScroll(e);
        const p = this.cellAt(e.clientX, e.clientY);
        if (kind === 'cell') {
          if (p.row === this.cursor.row && p.col === this.cursor.col) return;
          this.cursor = p;
          this.setLastRange(tngNormalizeRange(this.anchor, p));
        } else if (kind === 'col') {
          if (p.col === this.cursor.col) return;
          this.cursor = { row: g.rows - 1, col: p.col };
          this.setLastRange({ r1: 0, r2: g.rows - 1, c1: Math.min(this.anchor.col, p.col), c2: Math.max(this.anchor.col, p.col) });
        } else {
          if (p.row === this.cursor.row) return;
          this.cursor = { row: p.row, col: g.cols - 1 };
          this.setLastRange({ c1: 0, c2: g.cols - 1, r1: Math.min(this.anchor.row, p.row), r2: Math.max(this.anchor.row, p.row) });
        }
        this.emitSelection();
      },
      () => this.focusActive(),
    );
  }

  private beginResize(e: PointerEvent, col: number): void {
    e.preventDefault();
    const startX = e.clientX;
    const startW = this.geom().widths[col];
    this.listen(
      (ev) => this.setColumnWidth(col, startW + ev.clientX - startX),
      () => this.focusActive(),
    );
  }

  private beginFill(): void {
    const src = { ...this.lastRange() };
    let target: ReturnType<typeof tngFillTarget> = null;
    this.listen(
      (e) => {
        this.autoScroll(e);
        target = tngFillTarget(src, this.cellAt(e.clientX, e.clientY));
        this.fillPreview.set(target?.range ?? null);
      },
      () => {
        this.fillPreview.set(null);
        const t = target;
        if (!t) return;
        const edits = tngFillEdits(src, t, (r, c) => this.engine.raw(r, c));
        const whole = tngNormalizeRange({ row: Math.min(src.r1, t.range.r1), col: Math.min(src.c1, t.range.c1) }, { row: Math.max(src.r2, t.range.r2), col: Math.max(src.c2, t.range.c2) });
        this.applyEdits(edits, whole);
        this.anchor = { row: whole.r1, col: whole.c1 };
        this.cursor = { row: whole.r2, col: whole.c2 };
        this.active.set(this.anchor);
        this.ranges.set([whole]);
        this.emitSelection();
        this.focusActive();
      },
    );
  }

  // ---------------------------------------------------------------------------------------------
  // Clipboard
  // ---------------------------------------------------------------------------------------------

  private buildClip(cut: boolean): Clip | null {
    const r = this.lastRange();
    const cells: TngSheetValue[][] = [];
    const shown: TngSheetResult[][] = [];
    for (let row = r.r1; row <= r.r2; row++) {
      const raw: TngSheetValue[] = [];
      const val: TngSheetResult[] = [];
      for (let col = r.c1; col <= r.c2; col++) {
        raw.push(this.engine.raw(row, col));
        val.push(this.engine.value(row, col));
      }
      cells.push(raw);
      shown.push(val);
    }
    return { text: tngToTsv(shown), cells, origin: { row: r.r1, col: r.c1 }, cut };
  }

  private async writeClipboard(text: string): Promise<void> {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    } catch {
      // the internal copy still works when the browser refuses
    }
  }

  protected onCopy(e: ClipboardEvent, cut: boolean): void {
    if ((e.target as HTMLElement).classList?.contains('tng-ss__editor')) return;
    if (cut && this.readOnly()) return;
    const clip = this.buildClip(cut);
    if (!clip || !e.clipboardData) return;
    e.clipboardData.setData('text/plain', clip.text);
    e.preventDefault();
    this.clip = clip;
    this.cutRange.set(cut ? this.lastRange() : null);
  }

  protected onPaste(e: ClipboardEvent): void {
    if ((e.target as HTMLElement).classList?.contains('tng-ss__editor') || this.readOnly()) return;
    const text = e.clipboardData?.getData('text/plain') ?? '';
    if (!text) return;
    e.preventDefault();
    this.pasteText(text);
  }

  /** Pastes tab separated text at the selection; text that came from this sheet keeps its formulas and moves their references. */
  private pasteText(text: string): void {
    const internal = this.clip && this.clip.text === text ? this.clip : null;
    const grid: TngSheetValue[][] = internal ? internal.cells : tngParseTsv(text).map((row) => row.map((f) => tngParseSheetInput(f)));
    const h = grid.length;
    const w = grid.reduce((m, r) => Math.max(m, r.length), 0);
    if (!h || !w) return;
    const sel = this.lastRange();
    const g = this.geom();
    const selRows = sel.r2 - sel.r1 + 1;
    const selCols = sel.c2 - sel.c1 + 1;
    const rows = selRows > h && selRows % h === 0 ? selRows : h;
    const cols = selCols > w && selCols % w === 0 ? selCols : w;
    const edits: TngSheetEdit[] = [];
    if (internal?.cut) {
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) edits.push({ row: internal.origin.row + r, col: internal.origin.col + c, value: null });
    }
    for (let dr = 0; dr < rows; dr++) {
      for (let dc = 0; dc < cols; dc++) {
        const row = sel.r1 + dr;
        const col = sel.c1 + dc;
        if (row >= g.rows || col >= g.cols) continue;
        let value = grid[dr % h][dc % w] ?? null;
        if (internal && !internal.cut && typeof value === 'string') {
          value = tngShiftFormula(value, row - (internal.origin.row + (dr % h)), col - (internal.origin.col + (dc % w)));
        }
        edits.push({ row, col, value });
      }
    }
    const target: TngSheetRange = { r1: sel.r1, c1: sel.c1, r2: Math.min(g.rows - 1, sel.r1 + rows - 1), c2: Math.min(g.cols - 1, sel.c1 + cols - 1) };
    this.applyEdits(edits, target);
    if (internal?.cut) {
      this.clip = null;
      this.cutRange.set(null);
    }
    this.anchor = { row: target.r1, col: target.c1 };
    this.cursor = { row: target.r2, col: target.c2 };
    this.active.set(this.anchor);
    this.ranges.set([target]);
    this.emitSelection();
    this.focusActive();
  }
}
