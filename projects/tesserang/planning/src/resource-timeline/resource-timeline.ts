import { NgTemplateOutlet } from '@angular/common';
import { TngI18n, tngText } from 'tesserang';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  TNG_RT_ZOOM,
  TngRtBooking,
  TngRtHeaderCell,
  TngRtInvalidReason,
  TngRtResource,
  TngRtRow,
  TngRtSpan,
  TngRtTime,
  TngRtValidation,
  TngRtZoom,
  tngRtBuildRows,
  tngRtCreateCandidate,
  tngRtFindRow,
  tngRtHeaderCells,
  tngRtLanes,
  tngRtLike,
  tngRtMoveCandidate,
  tngRtMs,
  tngRtMsAt,
  tngRtResizeCandidate,
  tngRtRowOffsets,
  tngRtValidate,
  tngRtVisibleRows,
  tngRtX,
} from './resource-timeline-logic';

export * from './resource-timeline-logic';

/** What the move and resize outputs carry. */
export interface TngRtChange {
  /** The booking after the change (same time types as the input). */
  booking: TngRtBooking;
  /** The booking as it was before the change. */
  previous: TngRtBooking;
}

/** What `slotCreate` and `slotClick` carry. */
export interface TngRtSlot {
  /** The resource that was clicked or dragged on. */
  resourceId: string | number;
  /** Start of the slot, snapped. */
  start: Date;
  /** End of the slot, snapped. */
  end: Date;
}

/** What `invalidDrop` carries. */
export interface TngRtInvalid {
  /** Why the drop was refused. */
  reason: TngRtInvalidReason;
  /** The booking that was dragged; missing when a new booking was being created. */
  booking?: TngRtBooking;
  /** Bookings that were in the way. */
  conflicts: TngRtBooking[];
  /** The refused position. */
  slot: TngRtSlot;
}

/** The context of the `#booking` template. */
export interface TngRtBookingContext {
  /** The booking. */
  $implicit: TngRtBooking;
  /** The resource it sits on. */
  resource: TngRtResource;
  /** True while the booking is selected. */
  selected: boolean;
}

/** @internal */
export interface TngRtBar {
  key: string;
  item: Item;
  left: number;
  width: number;
  top: number;
  height: number;
  selected: boolean;
  dragging: boolean;
  grabbed: boolean;
  editable: boolean;
  aria: string;
  resource: TngRtResource;
}

/** @internal */
export interface TngRtGhost {
  left: number;
  width: number;
  ok: boolean;
  label: string;
}

/** @internal */
export interface TngRtRowView {
  row: TngRtRow;
  index: number;
  top: number;
  height: number;
  res: string;
  bars: TngRtBar[];
  ghost: TngRtGhost | null;
}

interface Item {
  key: string;
  b: TngRtBooking;
  res: string;
  s: number;
  e: number;
}

interface Op {
  kind: 'move' | 'resize-start' | 'resize-end' | 'create';
  key?: string;
  origin: TngRtSpan;
  cand: TngRtSpan;
  v: TngRtValidation;
  downMs: number;
  mode: 'pointer' | 'keyboard';
}

interface Pending {
  pointerId: number;
  pointerType: string;
  x: number;
  y: number;
  kind: Op['kind'];
  key?: string;
  res: string;
  downMs: number;
  clickOnly: boolean;
  timer: ReturnType<typeof setTimeout> | null;
}

const HEAD = 56;
let uid = 0;

const DEFAULT_ZOOM_TEXTS: Record<TngRtZoom, string> = { hour: 'Hour', day: 'Day', week: 'Week' };
const DEFAULT_INSTRUCTIONS =
  'Move between bookings with the arrow keys. Press Enter to pick one up, then arrows move it, Shift with Left or Right resizes the end, Control and Shift with Left or Right resizes the start, Enter drops it and Escape cancels. Delete removes it.';
const DEFAULT_SUMMARY = (r: number, b: number, range: string): string => `${r} resources, ${b} bookings, ${range}.`;
const DEFAULT_BOOKING_LABEL = (t: string, r: string, range: string): string => `${t || 'Booking'}, ${r}, ${range}`;
const DEFAULT_INVALID_TEXTS: Record<TngRtInvalidReason, string> = {
  overlap: 'Overlaps another booking',
  range: 'Outside the timeline',
  locked: 'This booking is locked',
  'resource-disabled': 'This resource is not available',
  'unknown-resource': 'Unknown resource',
  'zero-length': 'A booking needs a length',
};
const DEFAULT_PICKED_UP = (n: string): string => `${n} picked up`;
const DEFAULT_DROPPED = (n: string, w: string): string => `${n} moved to ${w}`;
const DEFAULT_DELETED = (n: string): string => `${n} deleted`;

/**
 * A resource timeline (a booking board): rows are rooms, people or machines, columns are time at hour, day or week zoom.
 * Bookings are bars you drag between resources and times, resize by their edges, or create by dragging on empty space; overlaps
 * are refused unless `allowOverlap` is set. Only the rows and bars in view are rendered, so 200 resources and thousands of
 * bookings stay light. Keyboard: Tab to a booking, arrows move between bookings, Enter picks it up, then arrows move it,
 * Shift+arrows resize, Enter drops, Escape cancels, Delete removes.
 *
 * @example
 * ```html
 * <tng-resource-timeline [resources]="rooms" [(bookings)]="bookings" zoom="hour" (slotCreate)="add($event)" />
 * ```
 */
@Component({
  selector: 'tng-resource-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  styleUrl: './resource-timeline.scss',
  host: {
    class: 'tng-rt',
    '[class.tng-rt--disabled]': 'disabled()',
    '[class.tng-rt--dragging]': 'op()?.mode === "pointer"',
    '[style.--tng-rt-height]': 'height()',
    '[style.--tng-rt-row-h]': 'rowHeight() + "px"',
    '[style.--tng-rt-gutter]': 'gutter() + "px"',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'cancelPointer()',
    '(lostpointercapture)': 'cancelPointer()',
    '(touchmove)': 'onTouchMove($event)',
    '(contextmenu)': 'onContextMenu($event)',
    '(dblclick)': 'onDblClick($event)',
    '(keydown)': 'onKeyDown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    @if (showToolbar()) {
      <div class="tng-rt__toolbar">
        <div class="tng-rt__zoom" role="group" [attr.aria-label]="txZoom()">
          @for (z of zooms; track z) {
            <button type="button" class="tng-rt__btn" [attr.aria-pressed]="zoom() === z" (click)="setZoom(z)">{{ txZoomTexts()[z] }}</button>
          }
        </div>
        <button type="button" class="tng-rt__btn tng-rt__btn--solo" (click)="scrollToNow()">{{ txToday() }}</button>
      </div>
    }
    <div class="tng-rt__frame">
      <div
        #scroll
        class="tng-rt__scroll"
        role="grid"
        [attr.tabindex]="rovingRendered() ? -1 : 0"
        [attr.aria-label]="txAria()"
        [attr.aria-describedby]="id + '-help'"
        [attr.aria-rowcount]="rows().length + 1"
        aria-colcount="2"
        (scroll)="syncScroll()"
        (focus)="onScrollerFocus($event)"
      >
        <div class="tng-rt__inner" [style.--tng-rt-w]="gutter() + plotW() + 'px'" [style.--tng-rt-body-h]="totalH() + 'px'">
          <div class="tng-rt__head" role="row" aria-rowindex="1">
            <div class="tng-rt__corner" role="columnheader">{{ txResources() }}</div>
            <div class="tng-rt__htrack" role="columnheader" [attr.aria-label]="txTime()" [style.width.px]="plotW()">
              @for (c of head().top; track c.start) {
                <div class="tng-rt__hcell tng-rt__hcell--top" aria-hidden="true" [style.left.px]="xOf(c.start)" [style.width.px]="xOf(c.end) - xOf(c.start)">
                  <span [style.paddingLeft.px]="shiftOf(xOf(c.start), xOf(c.end) - xOf(c.start), 90)">{{ c.label }}</span>
                </div>
              }
              @for (c of head().bottom; track c.start) {
                <div class="tng-rt__hcell tng-rt__hcell--bottom" aria-hidden="true" [style.left.px]="xOf(c.start)" [style.width.px]="xOf(c.end) - xOf(c.start)">{{ c.label }}</div>
              }
            </div>
          </div>
          <div #body class="tng-rt__body">
            <div class="tng-rt__lines" aria-hidden="true">
              @for (l of lines(); track l) {
                <i class="tng-rt__line" [style.left.px]="l"></i>
              }
              @if (nowX() !== null) {
                <i class="tng-rt__now" [style.left.px]="nowX()"></i>
              }
            </div>
            @for (r of viewRows(); track r.row.key) {
              @if (r.row.kind === 'group') {
                <div class="tng-rt__row tng-rt__row--group" role="row" [style.top.px]="r.top" [style.height.px]="r.height" [attr.aria-rowindex]="r.index + 2">
                  <div class="tng-rt__label" role="rowheader">
                    <button type="button" class="tng-rt__toggle" [attr.aria-expanded]="!r.row.collapsed" (click)="toggleGroup(r.row.group!)">
                      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                      <span class="tng-rt__name">{{ r.row.group }}</span>
                      <span class="tng-rt__count">{{ r.row.count }}</span>
                    </button>
                  </div>
                  <div class="tng-rt__track" role="gridcell"></div>
                </div>
              } @else {
                <div
                  class="tng-rt__row"
                  role="row"
                  [class.tng-rt__row--disabled]="r.row.resource!.disabled"
                  [style.top.px]="r.top"
                  [style.height.px]="r.height"
                  [attr.aria-rowindex]="r.index + 2"
                >
                  <div class="tng-rt__label" role="rowheader" [attr.title]="r.row.resource!.name">
                    @if (resourceTemplate(); as tpl) {
                      <ng-container *ngTemplateOutlet="tpl; context: { $implicit: r.row.resource }" />
                    } @else {
                      <span class="tng-rt__name">{{ r.row.resource!.name }}</span>
                    }
                  </div>
                  <div class="tng-rt__track" role="gridcell" [attr.data-res]="r.res" [attr.aria-label]="r.row.resource!.name">
                    @for (bar of r.bars; track bar.key) {
                      <div
                        class="tng-rt__bar"
                        role="button"
                        aria-roledescription="booking"
                        [class.tng-rt__bar--selected]="bar.selected"
                        [class.tng-rt__bar--dragging]="bar.dragging"
                        [class.tng-rt__bar--grabbed]="bar.grabbed"
                        [class.tng-rt__bar--locked]="!bar.editable"
                        [attr.data-key]="bar.key"
                        [attr.tabindex]="bar.key === rovingKey() ? 0 : -1"
                        [attr.aria-pressed]="bar.selected"
                        [attr.aria-label]="bar.aria"
                        [style.left.px]="bar.left"
                        [style.width.px]="bar.width"
                        [style.top.px]="bar.top"
                        [style.height.px]="bar.height"
                        [style.--tng-rt-bar]="bar.item.b.color || null"
                      >
                        @if (bar.editable) {
                          <span class="tng-rt__handle tng-rt__handle--start" data-edge="start" aria-hidden="true"></span>
                        }
                        <span class="tng-rt__text" [style.marginLeft.px]="shiftOf(bar.left, bar.width, 48)">
                          @if (bookingTemplate(); as tpl) {
                            <ng-container *ngTemplateOutlet="tpl; context: { $implicit: bar.item.b, resource: bar.resource, selected: bar.selected }" />
                          } @else {
                            {{ bar.item.b.title }}
                          }
                        </span>
                        @if (bar.editable) {
                          <span class="tng-rt__handle tng-rt__handle--end" data-edge="end" aria-hidden="true"></span>
                        }
                      </div>
                    }
                    @if (r.ghost; as g) {
                      <div
                        class="tng-rt__bar tng-rt__bar--ghost"
                        [class.tng-rt__bar--invalid]="!g.ok"
                        aria-hidden="true"
                        [style.left.px]="g.left"
                        [style.width.px]="g.width"
                        [style.top.px]="3"
                        [style.height.px]="r.height - 7"
                      >
                        <span class="tng-rt__text">{{ g.label }}</span>
                      </div>
                    }
                  </div>
                </div>
              }
            }
            @if (!rows().length) {
              <p class="tng-rt__empty">{{ txEmpty() }}</p>
            }
          </div>
        </div>
      </div>
      @if (invalidMessage()) {
        <div class="tng-rt__msg" role="alert">{{ invalidMessage() }}</div>
      }
    </div>
    <p class="tng-rt__sr" [id]="id + '-help'">{{ summary() }} {{ txInstructions() }}</p>
    <div class="tng-rt__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
    @if (textAlternative()) {
      <table class="tng-rt__alt">
        <caption>{{ summary() }}</caption>
        <thead><tr><th scope="col">{{ txResources() }}</th><th scope="col">{{ txAltBooking() }}</th><th scope="col">{{ txAltStart() }}</th><th scope="col">{{ txAltEnd() }}</th></tr></thead>
        <tbody>
          @for (a of altRows(); track a.key) {
            <tr><th scope="row">{{ a.resource }}</th><td>{{ a.title }}</td><td>{{ a.start }}</td><td>{{ a.end }}</td></tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class TngResourceTimeline {
  private readonly i18n = inject(TngI18n);
  protected readonly id = `tng-rt-${++uid}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly defaultLocale = inject(LOCALE_ID);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroll');
  private readonly bodyEl = viewChild<ElementRef<HTMLElement>>('body');
  protected readonly zooms: TngRtZoom[] = ['hour', 'day', 'week'];

  /** The rows: rooms, people or machines. Give them a `group` to list them under collapsible headings. */
  readonly resources = input<readonly TngRtResource[]>([]);
  /** The bookings (bars). Two-way bindable: moves, resizes and deletes update it. */
  readonly bookings = model<TngRtBooking[]>([]);
  /** Zoom level of the time axis: `hour`, `day` or `week`. Two-way bindable. */
  readonly zoom = model<TngRtZoom>('day');
  /** First instant of the timeline; defaults to the start of today. */
  readonly rangeStart = input<TngRtTime | null>(null);
  /** Length of the timeline in days. */
  readonly rangeDays = input(28, { transform: numberAttribute });
  /** Width of one unit (an hour, a day or a week by zoom) in pixels; empty uses the zoom's default. */
  readonly columnWidth = input<number | null, unknown>(null, { transform: (v) => (v == null || v === '' ? null : numberAttribute(v, 0) || null) });
  /** Snap size in minutes for moves, resizes and new bookings; empty uses 15 minutes (hour), 1 hour (day) or 1 day (week). */
  readonly snapMinutes = input<number | null, unknown>(null, { transform: (v) => (v == null || v === '' ? null : numberAttribute(v, 0) || null) });
  /** Height of a resource row in pixels. */
  readonly rowHeight = input(44, { transform: numberAttribute });
  /** Height of a group heading row in pixels. */
  readonly groupHeight = input(32, { transform: numberAttribute });
  /** Width of the sticky resource column in pixels on wide screens (it narrows on a phone). */
  readonly resourceColumnWidth = input(190, { transform: numberAttribute });
  /** CSS height of the timeline viewport; the rows scroll inside it. */
  readonly height = input('30rem');
  /** Allows bookings of one resource to overlap (they stack in lanes). */
  readonly allowOverlap = input(false, { transform: booleanAttribute });
  /** Allows creating bookings by dragging on empty space. */
  readonly allowCreate = input(true, { transform: booleanAttribute });
  /** Allows deleting the focused booking with the Delete key. */
  readonly allowDelete = input(true, { transform: booleanAttribute });
  /** Shows the bookings without allowing changes. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the timeline. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a line at the current time. */
  readonly showNow = input(true, { transform: booleanAttribute });
  /** The current moment; set it to freeze the line. Defaults to the clock, refreshed each half minute. */
  readonly now = input<TngRtTime | null>(null);
  /** Shows the zoom buttons and the Today button. */
  readonly showToolbar = input(true, { transform: booleanAttribute });
  /** Renders a visually hidden table of the bookings for screen readers (best for small data sets). */
  readonly textAlternative = input(false, { transform: booleanAttribute });
  /** First day of the week for the week zoom, 0 = Sunday ... 6 = Saturday. */
  readonly weekStart = input(1, { transform: numberAttribute });
  /** Clock style of the hour labels: 12, 24, or `auto` to follow the locale. */
  readonly hourFormat = input<12 | 24 | 'auto'>('auto');
  /** Locale for dates and times; defaults to the application locale. */
  readonly locale = input<string>();
  /** Id of the selected booking. Two-way bindable. */
  readonly selected = model<string | number | null>(null);
  /** Names of the collapsed groups. Two-way bindable. */
  readonly collapsedGroups = model<string[]>([]);
  /** Template of a bar's content; context: `$implicit` (booking), `resource`, `selected`. */
  readonly bookingTemplate = contentChild<TemplateRef<TngRtBookingContext>>('booking');
  /** Template of a resource's name in the left column; context: `$implicit` (resource). */
  readonly resourceTemplate = contentChild<TemplateRef<{ $implicit: TngRtResource }>>('resource');

  /** Accessible name of the timeline. */
  readonly ariaLabel = input('Resource timeline');
  /** Heading of the resource column. */
  readonly resourceHeading = input('Resources');
  /** Accessible name of the time header. */
  readonly timeHeading = input('Time');
  /** Accessible name of the zoom button group. */
  readonly zoomLabel = input('Zoom');
  /** Texts of the three zoom buttons. */
  readonly zoomTexts = input<Record<TngRtZoom, string>>(DEFAULT_ZOOM_TEXTS);
  /** Text of the button that scrolls to the current time. */
  readonly todayLabel = input('Today');
  /** Shown when there are no resources. */
  readonly emptyText = input('No resources to show.');
  /** Keyboard help read with the grid. */
  readonly instructions = input(DEFAULT_INSTRUCTIONS);
  /** Describes the grid for screen readers; receives the number of resources and bookings and the range text. */
  readonly summaryText = input<(resources: number, bookings: number, range: string) => string>(DEFAULT_SUMMARY);
  /** Names a booking for screen readers; receives the title, the resource name and the time range. */
  readonly bookingLabel = input<(title: string, resource: string, range: string) => string>(DEFAULT_BOOKING_LABEL);
  /** Why a drop is refused, by reason. */
  readonly invalidTexts = input<Record<TngRtInvalidReason, string>>(DEFAULT_INVALID_TEXTS);
  /** Spoken when a booking is picked up; receives the booking name. */
  readonly pickedUpText = input<(name: string) => string>(DEFAULT_PICKED_UP);
  /** Spoken when a booking is dropped; receives the name and the new position. */
  readonly droppedText = input<(name: string, where: string) => string>(DEFAULT_DROPPED);
  /** Spoken when a booking is deleted; receives the booking name. */
  readonly deletedText = input<(name: string) => string>(DEFAULT_DELETED);
  /** Spoken when a move is cancelled. */
  readonly cancelledText = input('Cancelled');
  /** Header of the booking column of the text alternative table. */
  readonly altBooking = input('Booking');
  /** Header of the start column of the text alternative table. */
  readonly altStart = input('Start');
  /** Header of the end column of the text alternative table. */
  readonly altEnd = input('End');

  protected readonly txAria = computed(() => tngText(this.i18n, 'tng.resourceTimeline.ariaLabel', this.ariaLabel(), 'Resource timeline'));
  protected readonly txResources = computed(() => tngText(this.i18n, 'tng.resourceTimeline.resourceHeading', this.resourceHeading(), 'Resources'));
  protected readonly txTime = computed(() => tngText(this.i18n, 'tng.resourceTimeline.timeHeading', this.timeHeading(), 'Time'));
  protected readonly txZoom = computed(() => tngText(this.i18n, 'tng.resourceTimeline.zoomLabel', this.zoomLabel(), 'Zoom'));
  protected readonly txToday = computed(() => tngText(this.i18n, 'tng.resourceTimeline.todayLabel', this.todayLabel(), 'Today'));
  protected readonly txEmpty = computed(() => tngText(this.i18n, 'tng.resourceTimeline.emptyText', this.emptyText(), 'No resources to show.'));
  protected readonly txInstructions = computed(() => tngText(this.i18n, 'tng.resourceTimeline.instructions', this.instructions(), DEFAULT_INSTRUCTIONS));
  protected readonly txCancelled = computed(() => tngText(this.i18n, 'tng.resourceTimeline.cancelledText', this.cancelledText(), 'Cancelled'));
  protected readonly txAltBooking = computed(() => tngText(this.i18n, 'tng.resourceTimeline.altBooking', this.altBooking(), 'Booking'));
  protected readonly txAltStart = computed(() => tngText(this.i18n, 'tng.resourceTimeline.altStart', this.altStart(), 'Start'));
  protected readonly txAltEnd = computed(() => tngText(this.i18n, 'tng.resourceTimeline.altEnd', this.altEnd(), 'End'));
  protected readonly txZoomTexts = computed<Record<TngRtZoom, string>>(() => {
    const own = this.zoomTexts();
    const out = { ...DEFAULT_ZOOM_TEXTS };
    for (const k of Object.keys(DEFAULT_ZOOM_TEXTS) as TngRtZoom[]) out[k] = tngText(this.i18n, 'tng.resourceTimeline.zoomTexts.' + k, own?.[k], DEFAULT_ZOOM_TEXTS[k]);
    return out;
  });
  protected readonly txInvalid = computed<Record<TngRtInvalidReason, string>>(() => {
    const own = this.invalidTexts();
    const out = { ...DEFAULT_INVALID_TEXTS };
    for (const k of Object.keys(DEFAULT_INVALID_TEXTS) as TngRtInvalidReason[]) out[k] = tngText(this.i18n, 'tng.resourceTimeline.invalidTexts.' + k, own?.[k], DEFAULT_INVALID_TEXTS[k]);
    return out;
  });
  protected readonly txSummary = computed(() => {
    const fn = this.summaryText();
    return fn !== DEFAULT_SUMMARY
      ? fn
      : (r: number, b: number, range: string) => this.i18n.tr('tng.resourceTimeline.summaryText', '{resources} resources, {bookings} bookings, {range}.', { resources: r, bookings: b, range });
  });
  protected readonly txBookingLabel = computed(() => {
    const fn = this.bookingLabel();
    return fn !== DEFAULT_BOOKING_LABEL
      ? fn
      : (t: string, r: string, range: string) => this.i18n.tr('tng.resourceTimeline.bookingLabel', '{title}, {resource}, {range}', { title: t || this.i18n.tr('tng.resourceTimeline.altBooking', 'Booking'), resource: r, range });
  });
  protected readonly txPickedUp = computed(() => {
    const fn = this.pickedUpText();
    return fn !== DEFAULT_PICKED_UP ? fn : (n: string) => this.i18n.tr('tng.resourceTimeline.pickedUpText', '{name} picked up', { name: n });
  });
  protected readonly txDropped = computed(() => {
    const fn = this.droppedText();
    return fn !== DEFAULT_DROPPED ? fn : (n: string, w: string) => this.i18n.tr('tng.resourceTimeline.droppedText', '{name} moved to {where}', { name: n, where: w });
  });
  protected readonly txDeleted = computed(() => {
    const fn = this.deletedText();
    return fn !== DEFAULT_DELETED ? fn : (n: string) => this.i18n.tr('tng.resourceTimeline.deletedText', '{name} deleted', { name: n });
  });

  /** Emits when a booking is clicked or tapped, or selected with the keyboard. */
  readonly bookingClick = output<TngRtBooking>();
  /** Emits when a booking is double clicked or F2 is pressed on it. */
  readonly bookingDblClick = output<TngRtBooking>();
  /** Emits after a booking was moved to another time or resource. */
  readonly bookingMove = output<TngRtChange>();
  /** Emits after a booking was resized by an edge. */
  readonly bookingResize = output<TngRtChange>();
  /** Emits after a booking was deleted with the keyboard. */
  readonly bookingDelete = output<TngRtBooking>();
  /** Emits when the user dragged out a new slot on empty space; add the booking yourself. */
  readonly slotCreate = output<TngRtSlot>();
  /** Emits when empty space is clicked or tapped. */
  readonly slotClick = output<TngRtSlot>();
  /** Emits when a drop or a new booking was refused, with the reason. */
  readonly invalidDrop = output<TngRtInvalid>();

  // ----- derived data ------------------------------------------------------------------------------------------------

  protected readonly loc = computed(() => this.locale() || this.defaultLocale || 'en');
  private readonly hour12 = computed(() => (this.hourFormat() === 12 ? true : this.hourFormat() === 24 ? false : null));
  protected readonly rows = computed(() => tngRtBuildRows(this.resources(), new Set(this.collapsedGroups())));
  private readonly offsets = computed(() => tngRtRowOffsets(this.rows(), this.rowHeight(), this.groupHeight()));
  protected readonly totalH = computed(() => this.offsets()[this.offsets().length - 1] ?? 0);
  private readonly resMap = computed(() => new Map(this.resources().map((r) => [String(r.id), r] as const)));

  private readonly items = computed<Item[]>(() => {
    const out: Item[] = [];
    for (const b of this.bookings()) {
      const s = tngRtMs(b.start);
      const e = tngRtMs(b.end);
      if (Number.isFinite(s) && Number.isFinite(e)) out.push({ key: String(b.id), b, res: String(b.resourceId), s, e });
    }
    return out;
  });
  private readonly itemMap = computed(() => new Map(this.items().map((i) => [i.key, i] as const)));
  private readonly byRes = computed(() => {
    const m = new Map<string, Item[]>();
    for (const i of this.items()) {
      const l = m.get(i.res);
      if (l) l.push(i);
      else m.set(i.res, [i]);
    }
    for (const l of m.values()) l.sort((a, b) => a.s - b.s || a.e - b.e);
    return m;
  });
  private readonly lanes = computed(() => {
    const m = new Map<string, { lane: Map<string, number>; count: number }>();
    for (const [res, list] of this.byRes()) m.set(res, tngRtLanes(list.map((i) => ({ key: i.key, start: i.s, end: i.e }))));
    return m;
  });

  protected readonly start = computed(() => {
    const v = tngRtMs(this.rangeStart());
    if (Number.isFinite(v)) return v;
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  });
  protected readonly end = computed(() => {
    const d = new Date(this.start());
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + Math.max(1, this.rangeDays()), d.getHours(), d.getMinutes()).getTime();
  });
  private readonly msPerPx = computed(() => {
    const z = TNG_RT_ZOOM[this.zoom()];
    return z.unitMs / (this.columnWidth() ?? z.unitPx);
  });
  private readonly snap = computed(() => (this.snapMinutes() ? this.snapMinutes()! * 60_000 : TNG_RT_ZOOM[this.zoom()].snapMs));
  protected readonly plotW = computed(() => Math.ceil((this.end() - this.start()) / this.msPerPx()));

  // ----- viewport ----------------------------------------------------------------------------------------------------

  protected readonly viewW = signal(800);
  private readonly viewH = signal(480);
  protected readonly scrollLeft = signal(0);
  private readonly scrollTop = signal(0);
  private readonly cullL = signal(0);
  private readonly cullR = signal(1600);
  protected readonly compact = computed(() => this.viewW() < 640);
  protected readonly gutter = computed(() => (this.compact() ? Math.min(96, this.resourceColumnWidth()) : this.resourceColumnWidth()));

  private readonly rowRange = computed(() => tngRtVisibleRows(this.offsets(), this.scrollTop(), this.viewH(), 3), {
    equal: (a, b) => a[0] === b[0] && a[1] === b[1],
  });

  protected readonly head = computed<{ top: TngRtHeaderCell[]; bottom: TngRtHeaderCell[] }>(() =>
    tngRtHeaderCells(this.zoom(), this.start(), this.end(), this.loc(), this.weekStart(), this.hour12(), tngRtMsAt(this.cullL(), this.start(), this.msPerPx()), tngRtMsAt(this.cullR(), this.start(), this.msPerPx())),
  );
  protected readonly lines = computed(() => this.head().bottom.map((c) => Math.round(this.xOf(c.start))));

  private readonly tick = signal(Date.now());
  private readonly nowMs = computed(() => {
    const n = tngRtMs(this.now());
    return Number.isFinite(n) ? n : this.tick();
  });
  protected readonly nowX = computed(() => {
    const n = this.nowMs();
    return this.showNow() && n >= this.start() && n <= this.end() ? tngRtX(n, this.start(), this.msPerPx()) : null;
  });

  // ----- view models -------------------------------------------------------------------------------------------------

  protected readonly op = signal<Op | null>(null);
  protected readonly announcement = signal('');
  protected readonly invalidMessage = signal('');
  private readonly focusKey = signal<string | null>(null);

  protected readonly viewRows = computed<TngRtRowView[]>(() => {
    const rows = this.rows();
    const offs = this.offsets();
    const [from, to] = this.rowRange();
    const o = this.op();
    const sel = this.selected() == null ? null : String(this.selected());
    const l = this.cullL();
    const r = this.cullR();
    const rh = this.rowHeight();
    const out: TngRtRowView[] = [];
    for (let i = from; i < to; i++) {
      const row = rows[i];
      const top = offs[i];
      const height = offs[i + 1] - top;
      if (row.kind === 'group') {
        out.push({ row, index: i, top, height, res: '', bars: [], ghost: null });
        continue;
      }
      const res = String(row.resource!.id);
      const lane = this.lanes().get(res);
      const count = lane?.count ?? 1;
      const barH = Math.max(14, (rh - 7) / count);
      const bars: TngRtBar[] = [];
      for (const it of this.byRes().get(res) ?? []) {
        const left = this.xOf(it.s);
        const width = Math.max(4, this.xOf(it.e) - left);
        if (left + width < l || left > r) continue;
        const editable = !it.b.locked && !this.readonly() && !this.disabled();
        bars.push({
          key: it.key,
          item: it,
          left,
          width,
          top: 3 + (lane?.lane.get(it.key) ?? 0) * ((rh - 7) / count),
          height: barH,
          selected: it.key === sel,
          dragging: !!o && o.key === it.key,
          grabbed: !!o && o.mode === 'keyboard' && o.key === it.key,
          editable,
          aria: this.txBookingLabel()(it.b.title ?? '', row.resource!.name, this.rangeText(it.s, it.e)),
          resource: row.resource!,
        });
      }
      let ghost: TngRtGhost | null = null;
      if (o && o.cand.resource === res) {
        const left = this.xOf(o.cand.start);
        ghost = { left, width: Math.max(4, this.xOf(o.cand.end) - left), ok: o.v.ok, label: this.rangeText(o.cand.start, o.cand.end) };
      }
      out.push({ row, index: i, top, height, res, bars, ghost });
    }
    return out;
  });

  protected readonly rovingKey = computed(() => {
    const items = this.itemMap();
    const f = this.focusKey();
    if (f && items.has(f)) return f;
    if (this.selected() != null && items.has(String(this.selected()))) return String(this.selected());
    for (const row of this.rows()) {
      const first = row.kind === 'resource' ? this.byRes().get(String(row.resource!.id))?.[0] : undefined;
      if (first) return first.key;
    }
    return null;
  });
  protected readonly rovingRendered = computed(() => {
    const k = this.rovingKey();
    return k != null && this.viewRows().some((r) => r.bars.some((b) => b.key === k));
  });

  protected readonly summary = computed(() => this.txSummary()(this.resources().length, this.bookings().length, this.rangeText(this.start(), this.end(), true)));
  protected readonly altRows = computed(() => {
    const out: { key: string; resource: string; title: string; start: string; end: string }[] = [];
    for (const row of this.rows()) {
      if (row.kind !== 'resource') continue;
      for (const it of this.byRes().get(String(row.resource!.id)) ?? []) {
        if (out.length >= 500) return out;
        out.push({ key: it.key, resource: row.resource!.name, title: it.b.title ?? '', start: this.dateText(it.s), end: this.dateText(it.e) });
      }
    }
    return out;
  });

  protected xOf(ms: number): number {
    return tngRtX(ms, this.start(), this.msPerPx());
  }

  /** Padding that keeps a label readable when the start of its cell has scrolled out of view. */
  protected shiftOf(left: number, width: number, reserve: number): number {
    return Math.max(0, Math.min(width - reserve, this.scrollLeft() - left));
  }

  private dateText(ms: number): string {
    const o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' };
    if (this.hour12() !== null) o.hour12 = this.hour12()!;
    try {
      return new Intl.DateTimeFormat(this.loc(), o).format(new Date(ms));
    } catch {
      return new Date(ms).toISOString();
    }
  }

  private rangeText(s: number, e: number, dateOnly = false): string {
    const midnight = (ms: number) => {
      const d = new Date(ms);
      return d.getHours() === 0 && d.getMinutes() === 0;
    };
    const dateOnlyView = dateOnly || (this.zoom() !== 'hour' && midnight(s) && midnight(e));
    const o: Intl.DateTimeFormatOptions = dateOnlyView ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
    if (!dateOnlyView && this.hour12() !== null) o.hour12 = this.hour12()!;
    try {
      const f = new Intl.DateTimeFormat(this.loc(), o);
      return `${f.format(new Date(s))} – ${f.format(new Date(e))}`;
    } catch {
      return `${new Date(s).toISOString()} – ${new Date(e).toISOString()}`;
    }
  }

  constructor() {
    afterNextRender(() => {
      const el = this.scroller()?.nativeElement;
      if (!el) return;
      this.measure();
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => this.measure());
        ro.observe(el);
        this.destroyRef.onDestroy(() => ro.disconnect());
      }
      if (typeof setInterval === 'function') {
        const t = setInterval(() => this.tick.set(Date.now()), 30_000);
        this.destroyRef.onDestroy(() => clearInterval(t));
      }
      this.tick.set(Date.now());
      this.scrollToNow(true);
    });
    this.destroyRef.onDestroy(() => {
      this.cancelPending();
      this.stopLoop();
      if (this.msgTimer) clearTimeout(this.msgTimer);
    });
  }

  private measure(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    this.viewW.set(el.clientWidth);
    this.viewH.set(el.clientHeight);
    this.syncScroll();
  }

  protected syncScroll(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    const l = el.scrollLeft;
    this.scrollLeft.set(l);
    this.scrollTop.set(Math.max(0, el.scrollTop - HEAD));
    const q = 300;
    this.cullL.set(Math.max(0, Math.floor((l - q) / q) * q));
    this.cullR.set(Math.ceil((l + el.clientWidth + q) / q) * q);
  }

  // ----- public API --------------------------------------------------------------------------------------------------

  /** Scrolls so the given time is near the left of the plot; `smooth` is ignored when the user prefers reduced motion. */
  scrollToTime(time: TngRtTime): void {
    const ms = tngRtMs(time);
    const el = this.scroller()?.nativeElement;
    if (!el || !Number.isFinite(ms)) return;
    const x = this.xOf(Math.max(this.start(), Math.min(this.end(), ms)));
    el.scrollLeft = Math.max(0, x - (this.viewW() - this.gutter()) / 3);
    this.syncScroll();
  }

  /** Scrolls to the current time (or the start when it is outside the range). */
  scrollToNow(initial = false): void {
    const n = this.nowMs();
    if (n >= this.start() && n <= this.end()) this.scrollToTime(n);
    else if (!initial) this.scrollToTime(this.start());
  }

  /** Changes the zoom and keeps the time in the middle of the view where it was. */
  setZoom(z: TngRtZoom): void {
    if (z === this.zoom()) return;
    const el = this.scroller()?.nativeElement;
    const mid = el ? tngRtMsAt(el.scrollLeft + (this.viewW() - this.gutter()) / 2, this.start(), this.msPerPx()) : this.start();
    this.zoom.set(z);
    setTimeout(() => {
      const e2 = this.scroller()?.nativeElement;
      if (e2) {
        e2.scrollLeft = Math.max(0, this.xOf(mid) - (this.viewW() - this.gutter()) / 2);
        this.syncScroll();
      }
    });
  }

  /** Expands or collapses a group by name. */
  toggleGroup(name: string): void {
    const set = new Set(this.collapsedGroups());
    if (set.has(name)) set.delete(name);
    else set.add(name);
    this.collapsedGroups.set([...set]);
  }

  // ----- pointer -----------------------------------------------------------------------------------------------------

  private pending: Pending | null = null;
  private lastX = 0;
  private lastY = 0;
  private raf = 0;
  private touchDragging = false;
  private msgTimer: ReturnType<typeof setTimeout> | null = null;

  private span(it: Item): TngRtSpan {
    return { resource: it.res, start: it.s, end: it.e };
  }

  private validate(cand: TngRtSpan, ignore?: string): TngRtValidation {
    const res = this.resMap().get(cand.resource);
    return tngRtValidate(cand, {
      rangeStart: this.start(),
      rangeEnd: this.end(),
      resourceKnown: !!res,
      resourceDisabled: !!res?.disabled,
      siblings: (this.byRes().get(cand.resource) ?? []).map((i) => ({ key: i.key, resource: i.res, start: i.s, end: i.e })),
      ignore,
      allowOverlap: this.allowOverlap(),
    });
  }

  private trackMs(clientX: number): number {
    const rect = this.bodyEl()!.nativeElement.getBoundingClientRect();
    return tngRtMsAt(clientX - rect.left - this.gutter(), this.start(), this.msPerPx());
  }

  private rowAt(clientY: number): TngRtRow | null {
    const rect = this.bodyEl()!.nativeElement.getBoundingClientRect();
    const i = tngRtFindRow(this.offsets(), clientY - rect.top);
    return i >= 0 ? this.rows()[i] : null;
  }

  protected onPointerDown(e: PointerEvent): void {
    if (this.disabled() || (e.pointerType === 'mouse' && e.button !== 0) || this.op()?.mode === 'keyboard') return;
    const t = e.target as Element | null;
    const barEl = t?.closest?.('[data-key]') as HTMLElement | null;
    const trackEl = t?.closest?.('[data-res]') as HTMLElement | null;
    if (!trackEl && !barEl) return;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    if (barEl) {
      const key = barEl.dataset['key']!;
      const it = this.itemMap().get(key);
      if (!it) return;
      this.selectKey(key);
      if (!(it.b.locked || this.readonly())) {
        const edge = (t!.closest('[data-edge]') as HTMLElement | null)?.dataset['edge'];
        const kind: Op['kind'] = edge === 'start' ? 'resize-start' : edge === 'end' ? 'resize-end' : 'move';
        this.beginPending(e, kind, it.res, key);
      } else this.beginPending(e, 'move', it.res, key, true);
      return;
    }
    const res = trackEl!.dataset['res']!;
    if (this.allowCreate() && !this.readonly() && !this.resMap().get(res)?.disabled) this.beginPending(e, 'create', res);
    else this.beginPending(e, 'create', res, undefined, true);
  }

  /** Remembers a press; it becomes a drag after a few pixels (mouse, pen) or a short hold (touch). `clickOnly` never drags. */
  private beginPending(e: PointerEvent, kind: Op['kind'], res: string, key?: string, clickOnly = false): void {
    this.cancelPending();
    const downMs = this.trackMs(e.clientX);
    const p: Pending = { pointerId: e.pointerId, pointerType: e.pointerType, x: e.clientX, y: e.clientY, kind, key, res, downMs, clickOnly, timer: null };
    this.pending = p;
    if (!clickOnly && e.pointerType === 'touch') p.timer = setTimeout(() => this.activate(p), 260);
  }

  private activate(p: Pending): void {
    if (this.pending !== p || p.clickOnly) return;
    if (p.timer) clearTimeout(p.timer);
    this.pending = null;
    let origin: TngRtSpan;
    let cand: TngRtSpan;
    if (p.kind === 'create') {
      cand = tngRtCreateCandidate(p.res, p.downMs, p.downMs, this.start(), this.snap());
      origin = cand;
    } else {
      const it = this.itemMap().get(p.key!);
      if (!it) return;
      origin = this.span(it);
      cand = origin;
    }
    this.touchDragging = p.pointerType === 'touch';
    this.op.set({ kind: p.kind, key: p.key, origin, cand, v: this.validate(cand, p.key), downMs: p.downMs, mode: 'pointer' });
    try {
      this.scroller()?.nativeElement.setPointerCapture(p.pointerId);
    } catch {
      /* the pointer may already be gone */
    }
    this.startLoop();
  }

  protected onPointerMove(e: PointerEvent): void {
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    const p = this.pending;
    if (p && p.pointerId === e.pointerId) {
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (p.pointerType === 'touch') {
        if (dist > 8) this.cancelPending();
      } else if (dist > 3) {
        this.activate(p);
        this.updateCandidate();
      }
      return;
    }
    if (this.op()?.mode === 'pointer') this.updateCandidate();
  }

  private updateCandidate(): void {
    const o = this.op();
    if (!o || o.mode !== 'pointer') return;
    const ms = this.trackMs(this.lastX);
    let cand: TngRtSpan;
    if (o.kind === 'create') cand = tngRtCreateCandidate(o.origin.resource, o.downMs, ms, this.start(), this.snap());
    else if (o.kind === 'move') {
      const row = this.rowAt(this.lastY);
      const res = row?.kind === 'resource' ? String(row.resource!.id) : o.cand.resource;
      cand = tngRtMoveCandidate(o.origin, ms - o.downMs, this.snap(), res);
    } else cand = tngRtResizeCandidate(o.origin, o.kind === 'resize-start' ? 'start' : 'end', ms - o.downMs, this.snap(), this.snap());
    if (cand.start === o.cand.start && cand.end === o.cand.end && cand.resource === o.cand.resource) return;
    this.op.set({ ...o, cand, v: this.validate(cand, o.key) });
  }

  protected onPointerUp(e: PointerEvent): void {
    const p = this.pending;
    if (p && p.pointerId === e.pointerId) {
      this.cancelPending();
      this.click(p);
      return;
    }
    const o = this.op();
    if (!o || o.mode !== 'pointer') return;
    this.stopLoop();
    this.releaseCapture(e.pointerId);
    this.touchDragging = false;
    this.op.set(null);
    this.commit(o);
  }

  protected cancelPointer(): void {
    this.cancelPending();
    if (this.op()?.mode === 'pointer') {
      this.op.set(null);
      this.stopLoop();
    }
    this.touchDragging = false;
  }

  private click(p: Pending): void {
    if (p.key) {
      const it = this.itemMap().get(p.key);
      if (it) this.bookingClick.emit(it.b);
      return;
    }
    const start = tngRtCreateCandidate(p.res, p.downMs, p.downMs, this.start(), this.snap());
    const res = this.resMap().get(p.res);
    if (res) this.slotClick.emit({ resourceId: res.id, start: new Date(start.start), end: new Date(start.end) });
  }

  private commit(o: Op): void {
    if (!o.v.ok) {
      this.refuse(o);
      return;
    }
    if (o.cand.resource === o.origin.resource && o.cand.start === o.origin.start && o.cand.end === o.origin.end && o.kind !== 'create') return;
    const res = this.resMap().get(o.cand.resource)!;
    if (o.kind === 'create') {
      this.slotCreate.emit({ resourceId: res.id, start: new Date(o.cand.start), end: new Date(o.cand.end) });
      return;
    }
    const it = this.itemMap().get(o.key!);
    if (!it) return;
    const updated: TngRtBooking = { ...it.b, resourceId: res.id, start: tngRtLike(it.b.start, o.cand.start), end: tngRtLike(it.b.end, o.cand.end) };
    this.bookings.set(this.bookings().map((b) => (b === it.b ? updated : b)));
    const change: TngRtChange = { booking: updated, previous: it.b };
    // A keyboard grab can both move and resize; a change of length counts as a resize.
    const resized = o.kind !== 'move' || o.cand.end - o.cand.start !== o.origin.end - o.origin.start;
    if (!resized) this.bookingMove.emit(change);
    else this.bookingResize.emit(change);
    const name = it.b.title || String(it.b.id);
    this.announcement.set(this.txDropped()(name, `${res.name}, ${this.rangeText(o.cand.start, o.cand.end)}`));
  }

  private refuse(o: Op): void {
    const reason = o.v.reason ?? 'overlap';
    const res = this.resMap().get(o.cand.resource) ?? this.resMap().get(o.origin.resource);
    const text = this.txInvalid()[reason];
    this.flash(text);
    this.announcement.set(text);
    if (!res) return;
    this.invalidDrop.emit({
      reason,
      booking: o.key ? this.itemMap().get(o.key)?.b : undefined,
      conflicts: o.v.conflicts.map((k) => this.itemMap().get(k)?.b).filter((b): b is TngRtBooking => !!b),
      slot: { resourceId: res.id, start: new Date(o.cand.start), end: new Date(o.cand.end) },
    });
  }

  private flash(text: string): void {
    this.invalidMessage.set(text);
    if (this.msgTimer) clearTimeout(this.msgTimer);
    this.msgTimer = setTimeout(() => this.invalidMessage.set(''), 2600);
  }

  private cancelPending(): void {
    if (this.pending?.timer) clearTimeout(this.pending.timer);
    this.pending = null;
  }

  private releaseCapture(id: number): void {
    try {
      const el = this.scroller()?.nativeElement;
      if (el?.hasPointerCapture?.(id)) el.releasePointerCapture(id);
    } catch {
      /* already released */
    }
  }

  protected onTouchMove(e: TouchEvent): void {
    if (this.touchDragging && e.cancelable) e.preventDefault();
  }

  protected onContextMenu(e: Event): void {
    if (this.pending || this.touchDragging) e.preventDefault();
  }

  /** Scrolls the viewport while the pointer rests near an edge during a drag. */
  private startLoop(): void {
    if (typeof requestAnimationFrame !== 'function') return;
    const tick = () => {
      this.raf = 0;
      const o = this.op();
      if (!o || o.mode !== 'pointer') return;
      const el = this.scroller()?.nativeElement;
      if (el) {
        const r = el.getBoundingClientRect();
        const edge = 48;
        const speed = (d: number) => Math.max(3, Math.ceil(20 * Math.min(1, (edge - Math.max(0, d)) / edge)));
        const before = el.scrollLeft + el.scrollTop * 10_000;
        const left = r.left + this.gutter();
        if (this.lastX > r.right - edge) el.scrollLeft += speed(r.right - this.lastX);
        else if (this.lastX < left + edge && el.scrollLeft > 0) el.scrollLeft -= speed(this.lastX - left);
        if (o.kind === 'move') {
          if (this.lastY > r.bottom - edge) el.scrollTop += speed(r.bottom - this.lastY);
          else if (this.lastY < r.top + HEAD + edge) el.scrollTop -= speed(this.lastY - r.top - HEAD);
        }
        if (el.scrollLeft + el.scrollTop * 10_000 !== before) {
          this.syncScroll();
          this.updateCandidate();
        }
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  protected onDblClick(e: MouseEvent): void {
    const key = (e.target as Element | null)?.closest?.('[data-key]')?.getAttribute('data-key');
    const it = key ? this.itemMap().get(key) : null;
    if (it) this.bookingDblClick.emit(it.b);
  }

  // ----- selection and keyboard --------------------------------------------------------------------------------------

  private selectKey(key: string): void {
    const it = this.itemMap().get(key);
    this.focusKey.set(key);
    if (it) this.selected.set(it.b.id);
  }

  protected onScrollerFocus(e: FocusEvent): void {
    if (e.target !== this.scroller()?.nativeElement) return;
    const k = this.rovingKey();
    if (k) this.focusBooking(k);
  }

  protected onFocusOut(e: FocusEvent): void {
    const o = this.op();
    if (o?.mode !== 'keyboard') return;
    const next = e.relatedTarget as Node | null;
    if (!next || !this.host.nativeElement.contains(next)) this.cancelGrab(true);
  }

  private focusBooking(key: string): void {
    const it = this.itemMap().get(key);
    if (!it) return;
    this.focusKey.set(key);
    this.reveal(it.res, it.s, it.e);
    const focus = () => this.host.nativeElement.querySelector<HTMLElement>(`[data-key="${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(key) : key}"]`)?.focus({ preventScroll: true });
    setTimeout(focus);
    setTimeout(focus, 40);
  }

  /** Scrolls the minimum needed to bring a time span and a resource row into view. */
  private reveal(res: string, s: number, e: number): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    const x0 = this.xOf(s);
    const x1 = this.xOf(e);
    const vis = this.viewW() - this.gutter();
    if (x0 < el.scrollLeft) el.scrollLeft = Math.max(0, x0 - 24);
    else if (x1 > el.scrollLeft + vis) el.scrollLeft = Math.min(x1 - vis + 24, Math.max(0, x0 - 24));
    const i = this.rows().findIndex((r) => r.kind === 'resource' && String(r.resource!.id) === res);
    if (i >= 0) {
      const top = this.offsets()[i] + HEAD;
      const bottom = this.offsets()[i + 1] + HEAD;
      if (top - HEAD < el.scrollTop) el.scrollTop = Math.max(0, top - HEAD);
      else if (bottom > el.scrollTop + el.clientHeight) el.scrollTop = bottom - el.clientHeight;
    }
    this.syncScroll();
  }

  private neighbour(it: Item, key: string): string | null {
    const list = this.byRes().get(it.res) ?? [];
    const i = list.findIndex((x) => x.key === it.key);
    const rows = this.rows();
    switch (key) {
      case 'ArrowLeft': return list[i - 1]?.key ?? null;
      case 'ArrowRight': return list[i + 1]?.key ?? null;
      case 'Home': return list[0]?.key ?? null;
      case 'End': return list[list.length - 1]?.key ?? null;
      default: {
        const dir = key === 'ArrowUp' ? -1 : 1;
        let r = rows.findIndex((x) => x.kind === 'resource' && String(x.resource!.id) === it.res) + dir;
        for (; r >= 0 && r < rows.length; r += dir) {
          if (rows[r].kind !== 'resource') continue;
          const cands = this.byRes().get(String(rows[r].resource!.id));
          if (!cands?.length) continue;
          return cands.reduce((best, c) => (Math.abs(c.s - it.s) < Math.abs(best.s - it.s) ? c : best)).key;
        }
        return null;
      }
    }
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (this.disabled()) return;
    const barEl = (e.target as Element | null)?.closest?.('[data-key]') as HTMLElement | null;
    if (!barEl) return;
    const key = barEl.dataset['key']!;
    const it = this.itemMap().get(key);
    if (!it) return;
    const o = this.op();
    if (o?.mode === 'keyboard') {
      this.grabbedKey(e, o);
      return;
    }
    switch (e.key) {
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.selectKey(key);
        this.bookingClick.emit(it.b);
        if (!it.b.locked && !this.readonly()) this.grab(it);
        return;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
      case 'Home':
      case 'End': {
        const n = this.neighbour(it, e.key);
        e.preventDefault();
        if (n) this.focusBooking(n);
        return;
      }
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        this.remove(it);
        return;
      case 'F2':
        e.preventDefault();
        this.bookingDblClick.emit(it.b);
        return;
    }
  }

  private grab(it: Item): void {
    const origin = this.span(it);
    this.op.set({ kind: 'move', key: it.key, origin, cand: origin, v: this.validate(origin, it.key), downMs: 0, mode: 'keyboard' });
    this.announcement.set(this.txPickedUp()(it.b.title || String(it.b.id)));
  }

  private cancelGrab(silent = false): void {
    if (this.op()?.mode !== 'keyboard') return;
    this.op.set(null);
    if (!silent) this.announcement.set(this.txCancelled());
  }

  private grabbedKey(e: KeyboardEvent, o: Op): void {
    const step = this.snap();
    const it = this.itemMap().get(o.key!);
    if (!it) return;
    let cand: TngRtSpan | null = null;
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        this.cancelGrab();
        return;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!o.v.ok) {
          this.refuse(o);
          return;
        }
        this.op.set(null);
        this.commit(o);
        return;
      case 'ArrowLeft':
      case 'ArrowRight': {
        const d = e.key === 'ArrowLeft' ? -step : step;
        if (e.shiftKey && (e.ctrlKey || e.metaKey)) cand = tngRtResizeCandidate(o.cand, 'start', d, step, step);
        else if (e.shiftKey) cand = tngRtResizeCandidate(o.cand, 'end', d, step, step);
        else cand = { ...o.cand, start: o.cand.start + d, end: o.cand.end + d };
        break;
      }
      case 'ArrowUp':
      case 'ArrowDown': {
        const rows = this.rows();
        const dir = e.key === 'ArrowUp' ? -1 : 1;
        let r = rows.findIndex((x) => x.kind === 'resource' && String(x.resource!.id) === o.cand.resource) + dir;
        while (r >= 0 && r < rows.length && rows[r].kind !== 'resource') r += dir;
        if (r >= 0 && r < rows.length) cand = { ...o.cand, resource: String(rows[r].resource!.id) };
        break;
      }
      case 'Tab':
        this.cancelGrab(true);
        return;
      default:
        return;
    }
    e.preventDefault();
    if (!cand) return;
    const v = this.validate(cand, o.key);
    this.op.set({ ...o, cand, v });
    this.reveal(cand.resource, cand.start, cand.end);
    const res = this.resMap().get(cand.resource);
    this.announcement.set(`${res?.name ?? ''}, ${this.rangeText(cand.start, cand.end)}${v.ok ? '' : '. ' + this.txInvalid()[v.reason!]}`);
    if (!v.ok) this.flash(this.txInvalid()[v.reason!]);
  }

  private remove(it: Item): void {
    if (it.b.locked || this.readonly() || !this.allowDelete()) return;
    const list = this.byRes().get(it.res) ?? [];
    const i = list.findIndex((x) => x.key === it.key);
    const next = list[i + 1]?.key ?? list[i - 1]?.key ?? null;
    this.bookings.set(this.bookings().filter((b) => b !== it.b));
    this.bookingDelete.emit(it.b);
    this.announcement.set(this.txDeleted()(it.b.title || String(it.b.id)));
    this.focusKey.set(next);
    if (next) this.focusBooking(next);
  }
}
