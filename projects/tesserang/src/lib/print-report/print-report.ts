import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  formatPageText,
  marginToMm,
  PageBlock,
  pageCounterContent,
  pageSizeMm,
  paginate,
  PrintOrientation,
  PrintPageSize,
  PX_PER_MM,
} from './print-report-math';
import { TngI18n, tngText } from '../i18n/i18n';

/** Where the page number is printed in the page margin. */
export type TngPageNumberPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

const POSITIONS: readonly TngPageNumberPosition[] = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
const PRINTING_CLASS = 'tng-pr-printing';
const CHAIN_CLASS = 'tng-pr-chain';
const PAGE_STYLE_ID = 'tng-pr-page-style';

/**
 * A paged document for printing. It shows the report on a paper-sized sheet with estimated page boundaries, and
 * `print()` opens the browser's print dialog showing only the report (everything else on the page is hidden
 * while printing), on the chosen paper size, with page numbers in the margin and the header and footer slots
 * repeated on every page. Slots: `[tngReportHeader]`, `[tngReportFooter]` and the default content; mark break
 * points with the `tngPageBreak` directive. Printing always uses light colours.
 *
 * @example
 * ```html
 * <tng-print-report />
 * ```
 */
@Component({
  selector: 'tng-print-report',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './print-report.scss',
  host: {
    class: 'tng-pr',
    role: 'region',
    '[attr.aria-label]': 'regionLabel()',
    '[class.tng-pr--plain]': '!preview()',
    '[class.tng-pr--repeat-head]': 'repeatTableHeader()',
    '[style.--tng-pr-m]': 'marginMm() + "mm"',
  },
  template: `
    <div #stage class="tng-pr__stage" [style.height.px]="stageHeight()">
      <div class="tng-pr__scale" [style.width.px]="sheetPx().width" [style.transform]="'scale(' + scale() + ')'">
        <div #sheet class="tng-pr__sheet" [style.width.mm]="size().width" [style.min-height.mm]="size().height" [style.padding.mm]="marginMm()">
          @if (watermark()) {
            <div class="tng-pr__wm" aria-hidden="true">{{ watermark() }}</div>
          }
          <div class="tng-pr__hdr"><ng-content select="[tngReportHeader]" /></div>
          <div #content class="tng-pr__content">
            <ng-content />
            @if (preview()) {
              @for (g of guides(); track g.page) {
                <div class="tng-pr__guide" aria-hidden="true" [style.top.px]="g.top">
                  <span class="tng-pr__chip">{{ g.text }}</span>
                </div>
              }
            }
          </div>
          <div class="tng-pr__ftr"><ng-content select="[tngReportFooter]" /></div>
        </div>
      </div>
    </div>
    @if (preview()) {
      <p class="tng-pr__count" aria-live="polite">{{ pagesText() }}</p>
    }
  `,
})
export class TngPrintReport {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly stageRef = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly sheetRef = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly contentRef = viewChild.required<ElementRef<HTMLElement>>('content');

  /** Paper size. */
  readonly pageSize = input<PrintPageSize>('A4');
  /** Portrait or landscape paper. */
  readonly orientation = input<PrintOrientation>('portrait');
  /** Margin on every side: millimetres as a number, or a length such as `20mm`, `1in`, `2cm`. */
  readonly margin = input<number | string>(15);
  /** Page number text; `{page}` and `{pages}` are replaced. Printed with the browser's page counters. */
  readonly pageNumberText = input('Page {page} of {pages}');
  /** Prints the page number in the margin (needs a browser that supports page margin boxes, e.g. Chrome 131+ or Edge). */
  readonly pageNumbers = input(true, { transform: booleanAttribute });
  /** Which margin box holds the page number. */
  readonly pageNumberPosition = input<TngPageNumberPosition>('bottom-center');
  /** A diagonal word printed faintly behind every page, such as `DRAFT`. */
  readonly watermark = input('');
  /** Repeats table header rows on every printed page that a table spans. */
  readonly repeatTableHeader = input(true, { transform: booleanAttribute });
  /** Shows the paper sheet with page boundaries on screen; off shows the plain content. */
  readonly preview = input(true, { transform: booleanAttribute });
  /** Accessible name of the report region. */
  readonly ariaLabel = input('Printable report');
  /** Text under the preview; `{pages}` is replaced by the estimated page count. */
  readonly pagesLabel = input('Estimated pages: {pages}');

  private readonly starts = signal<number[]>([0]);
  protected readonly scale = signal(1);
  private readonly sheetHeight = signal(0);

  protected readonly marginMm = computed(() => marginToMm(this.margin()));
  protected readonly size = computed(() => pageSizeMm(this.pageSize(), this.orientation()));
  protected readonly sheetPx = computed(() => ({
    width: this.size().width * PX_PER_MM,
    height: this.size().height * PX_PER_MM,
  }));
  /** Height in pixels of the printable area of one page. */
  private readonly pageContentPx = computed(() => Math.max(40, (this.size().height - 2 * this.marginMm()) * PX_PER_MM));

  /** The estimated number of pages. */
  readonly pageCount = computed(() => this.starts().length);
  protected readonly stageHeight = computed(() => Math.max(this.sheetHeight(), this.sheetPx().height) * this.scale());
  private readonly i18n = inject(TngI18n);
  private readonly numberText = computed(() => tngText(this.i18n, 'tng.printReport.pageNumberText', this.pageNumberText(), 'Page {page} of {pages}'));
  protected readonly regionLabel = computed(() => tngText(this.i18n, 'tng.printReport.ariaLabel', this.ariaLabel(), 'Printable report'));
  protected readonly pagesText = computed(() =>
    tngText(this.i18n, 'tng.printReport.pagesLabel', this.pagesLabel(), 'Estimated pages: {pages}').replace('{pages}', String(this.pageCount())),
  );
  protected readonly guides = computed(() =>
    this.starts()
      .map((top, i) => ({ page: i + 1, top, text: formatPageText(this.numberText(), i + 1, this.starts().length) }))
  );

  private afterPrintBound = () => this.cleanup();

  constructor() {
    const destroyRef = inject(DestroyRef);
    effect(() => {
      // Re-measure when the paper or margins change.
      this.pageContentPx();
      this.size();
      untracked(() => this.measure());
    });
    afterNextRender(() => {
      this.measure();
      const win = this.doc.defaultView;
      const RO = win && 'ResizeObserver' in win ? (win as unknown as { ResizeObserver: typeof ResizeObserver }).ResizeObserver : null;
      if (RO) {
        const ro = new RO(() => this.measure());
        ro.observe(this.contentRef().nativeElement);
        ro.observe(this.stageRef().nativeElement);
        destroyRef.onDestroy(() => ro.disconnect());
      }
    });
    destroyRef.onDestroy(() => {
      this.doc.defaultView?.removeEventListener('afterprint', this.afterPrintBound);
      this.cleanup();
    });
  }

  /** Opens the print dialog with only this report visible; the page is restored afterwards. */
  print(): void {
    const win = this.doc.defaultView;
    if (!this.browser || !win) return;
    this.cleanup();
    this.prepare();
    win.addEventListener('afterprint', this.afterPrintBound, { once: true });
    win.print();
  }

  private measure(): void {
    if (!this.browser) return;
    const stage = this.stageRef().nativeElement;
    const sheet = this.sheetRef().nativeElement;
    const content = this.contentRef().nativeElement;
    const avail = stage.clientWidth;
    const sheetW = this.sheetPx().width;
    const scale = this.preview() && avail > 0 && avail < sheetW ? avail / sheetW : 1;
    this.scale.set(scale);
    this.sheetHeight.set(sheet.offsetHeight);
    const base = content.getBoundingClientRect().top;
    const read = (el: HTMLElement): PageBlock => {
      const r = el.getBoundingClientRect();
      const t = (el.dataset['tngPb'] ?? '').split(' ');
      return { top: (r.top - base) / scale, height: r.height / scale, before: t.includes('before'), after: t.includes('after'), avoid: t.includes('avoid') };
    };
    const blocks: PageBlock[] = [];
    const seen = new Set<Element>();
    for (const c of Array.from(content.children) as HTMLElement[]) {
      if (c.classList.contains('tng-pr__guide')) continue;
      blocks.push(read(c));
      seen.add(c);
    }
    for (const c of Array.from(content.querySelectorAll<HTMLElement>('[data-tng-pb]'))) {
      if (!seen.has(c)) blocks.push(read(c));
    }
    const next = paginate(blocks, this.pageContentPx());
    const cur = this.starts();
    if (next.length !== cur.length || next.some((v, i) => Math.abs(v - cur[i]) > 0.5)) this.starts.set(next);
  }

  private prepare(): void {
    const body = this.doc.body;
    body.classList.add(PRINTING_CLASS);
    for (let el = this.host.nativeElement.parentElement; el && el !== body; el = el.parentElement) el.classList.add(CHAIN_CLASS);
    // only known words reach the stylesheet text, so a wrong runtime value cannot inject CSS
    const known = (['A3', 'A4', 'A5', 'Letter', 'Legal'] as const).find((k) => k === this.pageSize()) ?? 'A4';
    const size = known === 'Letter' || known === 'Legal' ? known.toLowerCase() : known;
    const orientation = this.orientation() === 'landscape' ? 'landscape' : 'portrait';
    const pos = POSITIONS.find((p) => p === this.pageNumberPosition()) ?? 'bottom-center';
    let css = `@page { size: ${size} ${orientation}; margin: ${this.marginMm()}mm;`;
    if (this.pageNumbers()) {
      css += ` @${pos} { content: ${pageCounterContent(this.numberText())}; font: 9pt sans-serif; color: #555; }`;
    }
    css += ' }';
    const style = this.doc.createElement('style');
    style.id = PAGE_STYLE_ID;
    style.textContent = css;
    this.doc.head.appendChild(style);
  }

  private cleanup(): void {
    if (!this.browser) return;
    this.doc.body.classList.remove(PRINTING_CLASS);
    for (const el of Array.from(this.doc.querySelectorAll('.' + CHAIN_CLASS))) el.classList.remove(CHAIN_CLASS);
    this.doc.getElementById(PAGE_STYLE_ID)?.remove();
  }
}
