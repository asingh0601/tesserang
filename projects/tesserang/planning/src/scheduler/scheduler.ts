import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  addDays,
  dayAt,
  dayDiff,
  lastMs,
  layoutOverlaps,
  layoutWeek,
  minutesOfDay,
  shiftDate,
  startOfDay,
  startOfWeek,
  TngSchedulerEvent,
  TngSchedulerEventChange,
  TngSchedulerEventPick,
  TngSchedulerSlot,
  TngSchedulerView,
  viewRange,
} from './scheduler-utils';
import { TngI18n, TngIcon, tngText } from 'tesserang';

export type { TngSchedulerEvent, TngSchedulerEventChange, TngSchedulerEventPick, TngSchedulerSlot, TngSchedulerView } from './scheduler-utils';

import { AgendaGroup, AllDayRow, CellRef, Drag, MonthCell, MonthMore, MonthWeek, NEv, Popover, SlotRow, TgDay, makeFmt } from './scheduler-internal';

/**
 * A calendar with month, week, day and agenda views. Events are placed from the `events` input and are never changed:
 * edits (drag, resize, Alt+arrow keys) are reported through `eventChange` and the host applies them.
 * All dates are local time of the browser; no time zone conversion is done.
 * Keyboard: arrows move between cells, Home and End jump along the row or day, PageUp and PageDown change the period,
 * Enter selects a cell, Alt+arrows move a focused event and Alt+Shift+Up or Down resize it.
 *
 * @example
 * ```html
 * <tng-scheduler [events]="events()" [date]="day" view="day" [slotMinutes]="15" [hourStart]="8" [hourEnd]="18" [views]="['day', 'agenda']" />
 * ```
 */
@Component({
  selector: 'tng-scheduler',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './scheduler.scss',
  imports: [NgTemplateOutlet, TngIcon],
  host: {
    class: 'tng-scheduler tng-sch',
    '[class.tng-sch--dragging]': 'dragging()',
    '(document:pointerdown)': 'onDocDown($event)',
  },
  template: `
    <div class="tng-sch__toolbar" role="group" [attr.aria-label]="tx().ariaLabel">
      <div class="tng-sch__nav">
        <button type="button" class="tng-sch__btn tng-sch__btn--icon" [attr.aria-label]="tx().previous" (click)="step(-1)">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <button type="button" class="tng-sch__btn tng-sch__btn--icon" [attr.aria-label]="tx().next" (click)="step(1)">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <button type="button" class="tng-sch__btn" (click)="goToday()">{{ tx().today }}</button>
      </div>
      <div class="tng-sch__title" role="heading" aria-level="2">{{ title() }}</div>
      <div class="tng-sch__views" role="group" [attr.aria-label]="tx().views">
        @for (v of views(); track v) {
          <button type="button" class="tng-sch__btn tng-sch__btn--view" [attr.aria-pressed]="view() === v" (click)="setView(v)">{{ viewLabel(v) }}</button>
        }
      </div>
    </div>
    <div class="tng-sch__sr" role="status" aria-live="polite">{{ announcement() }}</div>

    <div class="tng-sch__main" (pointerdown)="onPointerDown($event)" (click)="onClick($event)" (keydown)="onKeydown($event)">
      @switch (view()) {
        @case ('month') {
          <div class="tng-sch__frame tng-sch__grid tng-sch__month" role="grid" [attr.aria-label]="title()" aria-colcount="7">
            <div class="tng-sch__mhead" role="row">
              @for (h of weekdayHeads(); track $index) {
                <div class="tng-sch__dow" role="columnheader" [attr.aria-label]="h.long">{{ h.short }}</div>
              }
            </div>
            @for (w of monthWeeks(); track w.key) {
              <div class="tng-sch__week" role="row" [style.grid-template-rows]="w.rows">
                @for (c of w.cells; track c.t) {
                  <div
                    class="tng-sch__cell"
                    role="gridcell"
                    data-kind="day"
                    [attr.data-t]="c.t"
                    [attr.tabindex]="tab('day', c.t)"
                    [attr.aria-label]="c.label"
                    [class.is-other]="c.other"
                    [class.is-today]="c.today"
                    [class.is-sel]="inSel(c.t, 'day')"
                    [style.grid-column]="c.col"
                  >
                    <span class="tng-sch__num">{{ c.num }}</span>
                  </div>
                }
                @for (s of w.segs; track s.key) {
                  <button
                    type="button"
                    class="tng-sch__ev tng-sch__ev--bar"
                    [class.is-before]="s.before"
                    [class.is-after]="s.after"
                    [class.is-edit]="canEdit(s.n)"
                    [class.is-drag]="preview()?.key === s.n.key"
                    [class.is-muted]="s.n.ev.muted"
                    [class]="s.n.ev.className || ''"
                    [attr.data-id]="s.n.key"
                    [attr.aria-label]="s.n.label"
                    [style.grid-column]="s.gc"
                    [style.grid-row]="s.gr"
                    [style.--ev]="s.n.color"
                  >
                    @if (eventTpl(); as et) {
                      <ng-container [ngTemplateOutlet]="et" [ngTemplateOutletContext]="{ $implicit: s.n.ev, view: view(), compact: true }" />
                    } @else {
                      @if (s.showTime) {
                        <span class="tng-sch__evt">{{ s.n.startText }}</span>
                      }
                      @if (s.n.ev.icon) {
                        <tng-icon class="tng-sch__evi" [name]="s.n.ev.icon" />
                      }
                      <span class="tng-sch__evn">{{ s.n.ev.title }}</span>
                    }
                  </button>
                }
                @for (m of w.mores; track m.t) {
                  <button
                    type="button"
                    class="tng-sch__more"
                    [attr.data-more]="m.t"
                    [attr.aria-label]="m.label"
                    aria-haspopup="dialog"
                    [style.grid-column]="m.col"
                    [style.grid-row]="m.row"
                  >+{{ m.count }} {{ tx().more }}</button>
                }
              </div>
            }
          </div>
        }
        @case ('agenda') {
          <div class="tng-sch__frame tng-sch__agenda" [attr.aria-label]="title()" role="region">
            @for (g of agendaGroups(); track g.t) {
              <section class="tng-sch__ag-day" [attr.aria-label]="g.label">
                <h3 class="tng-sch__ag-date" [class.is-today]="g.t === todayT()">{{ g.label }}</h3>
                <ul class="tng-sch__ag-list">
                  @for (n of g.items; track n.key) {
                    <li>
                      <button
                        type="button"
                        class="tng-sch__ev tng-sch__ev--row"
                        [class.is-muted]="n.ev.muted"
                        [class]="n.ev.className || ''"
                        [attr.data-id]="n.key"
                        [attr.aria-label]="n.label"
                        [style.--ev]="n.color"
                      >
                        @if (eventTpl(); as et) {
                          <ng-container [ngTemplateOutlet]="et" [ngTemplateOutletContext]="{ $implicit: n.ev, view: view(), compact: false }" />
                        } @else {
                          <span class="tng-sch__evt">{{ n.timeText }}</span>
                          @if (n.ev.icon) {
                            <tng-icon class="tng-sch__evi" [name]="n.ev.icon" />
                          }
                          <span class="tng-sch__evn">{{ n.ev.title }}</span>
                        }
                      </button>
                    </li>
                  }
                </ul>
              </section>
            } @empty {
              <p class="tng-sch__empty">{{ tx().empty }}</p>
            }
          </div>
        }
        @default {
          <div class="tng-sch__frame tng-sch__grid tng-sch__scroll" role="grid" [attr.aria-label]="title()" [attr.aria-colcount]="tgDays().length">
            <div
              class="tng-sch__tg"
              [class.is-wide]="tgDays().length > 3"
              [style.--n]="tgDays().length"
              [style.--tng-sch-slot-h]="slotHeight() + 'rem'"
            >
              <div class="tng-sch__head" role="row">
                <div class="tng-sch__corner" role="presentation"></div>
                @for (d of tgDays(); track d.t) {
                  <div class="tng-sch__dh" role="columnheader" [class.is-today]="d.today" [attr.aria-label]="d.long">
                    <span class="tng-sch__dh-dow">{{ d.dow }}</span>
                    <span class="tng-sch__dh-num">{{ d.num }}</span>
                  </div>
                }
              </div>
              <div class="tng-sch__allday" role="row" [style.grid-template-rows]="allDay().rows">
                <div class="tng-sch__adl" role="rowheader"><span>{{ tx().allDay }}</span></div>
                @for (d of tgDays(); track d.t) {
                  <div
                    class="tng-sch__adc"
                    role="gridcell"
                    data-kind="allday"
                    [attr.data-t]="d.t"
                    [attr.tabindex]="tab('allday', d.t)"
                    [attr.aria-label]="d.long + ', ' + tx().allDay"
                    [class.is-sel]="inSel(d.t, 'allday')"
                    [style.grid-column]="d.i + 2"
                  ></div>
                }
                @for (s of allDay().segs; track s.key) {
                  <button
                    type="button"
                    class="tng-sch__ev tng-sch__ev--bar"
                    [class.is-before]="s.before"
                    [class.is-after]="s.after"
                    [class.is-edit]="canEdit(s.n)"
                    [class.is-drag]="preview()?.key === s.n.key"
                    [class.is-muted]="s.n.ev.muted"
                    [class]="s.n.ev.className || ''"
                    [attr.data-id]="s.n.key"
                    [attr.aria-label]="s.n.label"
                    [style.grid-column]="s.gc"
                    [style.grid-row]="s.gr"
                    [style.--ev]="s.n.color"
                  >
                    @if (eventTpl(); as et) {
                      <ng-container [ngTemplateOutlet]="et" [ngTemplateOutletContext]="{ $implicit: s.n.ev, view: view(), compact: true }" />
                    } @else {
                      @if (s.n.ev.icon) {
                        <tng-icon class="tng-sch__evi" [name]="s.n.ev.icon" />
                      }
                      <span class="tng-sch__evn">{{ s.n.ev.title }}</span>
                    }
                  </button>
                }
              </div>
              <div class="tng-sch__tbody">
                @for (r of slotRows(); track r.m) {
                  <div class="tng-sch__srow" role="row" [class.is-hour]="r.hour">
                    <div class="tng-sch__tl" role="rowheader"><span>{{ r.label }}</span></div>
                    @for (c of r.cells; track c.t) {
                      <div
                        class="tng-sch__slot"
                        role="gridcell"
                        data-kind="slot"
                        [attr.data-t]="c.t"
                        [attr.tabindex]="tab('slot', c.t)"
                        [attr.aria-label]="c.label"
                        [class.is-sel]="inSel(c.t, 'slot')"
                      ></div>
                    }
                  </div>
                }
                <div class="tng-sch__layer" role="presentation">
                  @for (d of tgDays(); track d.t) {
                    <div class="tng-sch__col">
                      @for (s of d.segs; track s.key) {
                        <button
                          type="button"
                          class="tng-sch__ev tng-sch__ev--blk"
                          [class.is-short]="s.short"
                          [class.is-edit]="canEdit(s.n)"
                          [class.is-drag]="preview()?.key === s.n.key"
                          [class.is-muted]="s.n.ev.muted"
                          [class]="s.n.ev.className || ''"
                          [attr.data-id]="s.n.key"
                          [attr.aria-label]="s.n.label"
                          [style.top.%]="s.top"
                          [style.height.%]="s.height"
                          [style.left]="s.left"
                          [style.width]="s.width"
                          [style.--ev]="s.n.color"
                        >
                          @if (eventTpl(); as et) {
                            <ng-container [ngTemplateOutlet]="et" [ngTemplateOutletContext]="{ $implicit: s.n.ev, view: view(), compact: s.short }" />
                          } @else {
                            <span class="tng-sch__evn">
                              @if (s.n.ev.icon) {
                                <tng-icon class="tng-sch__evi" [name]="s.n.ev.icon" />
                              }
                              {{ s.n.ev.title }}
                            </span>
                            <span class="tng-sch__evt">{{ s.n.timeText }}</span>
                          }
                          @if (canEdit(s.n) && s.endsHere) {
                            <span class="tng-sch__grip" data-resize aria-hidden="true"></span>
                          }
                        </button>
                      }
                      @if (d.today && nowTop() !== null) {
                        <div class="tng-sch__now" aria-hidden="true" [style.top.%]="nowTop()"></div>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        }
      }
    </div>

    @if (popover(); as p) {
      <div
        class="tng-sch__pop"
        role="dialog"
        [attr.aria-label]="p.label"
        [style.top.px]="p.top"
        [style.left.px]="p.left"
        (keydown)="onPopKey($event)"
      >
        <div class="tng-sch__pop-head">
          <span class="tng-sch__pop-title">{{ p.label }}</span>
          <button type="button" class="tng-sch__pop-close" [attr.aria-label]="tx().close" (click)="closePopover(true)">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
          </button>
        </div>
        <ul class="tng-sch__pop-list">
          @for (n of p.items; track n.key) {
            <li>
              <button type="button" class="tng-sch__ev tng-sch__ev--row" [class.is-muted]="n.ev.muted" [class]="n.ev.className || ''" [attr.data-id]="n.key" [attr.aria-label]="n.label" [style.--ev]="n.color" (click)="popPick(n, $event)">
                @if (eventTpl(); as et) {
                  <ng-container [ngTemplateOutlet]="et" [ngTemplateOutletContext]="{ $implicit: n.ev, view: view(), compact: false }" />
                } @else {
                  <span class="tng-sch__evt">{{ n.timeText }}</span>
                  @if (n.ev.icon) {
                    <tng-icon class="tng-sch__evi" [name]="n.ev.icon" />
                  }
                  <span class="tng-sch__evn">{{ n.ev.title }}</span>
                }
              </button>
            </li>
          }
        </ul>
      </div>
    }
  `,
})
export class TngScheduler {
  /** Events to show. The array and its events are never changed by the component. */
  readonly events = input<TngSchedulerEvent[]>([]);
  /** Focus date; the visible period is the one containing it. */
  readonly date = model<Date>(new Date());
  /** The date shown; an invalid or missing date falls back to today. */
  private readonly cur = computed(() => {
    const d = this.date();
    return d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  });
  /** Current view: month, week, day or agenda. */
  readonly view = model<TngSchedulerView>('month');
  /** Views offered in the view switcher, in order. */
  readonly views = input<TngSchedulerView[]>(['month', 'week', 'day', 'agenda']);
  /** First day of the week, 0 for Sunday to 6 for Saturday. */
  readonly firstDayOfWeek = input(0, { transform: numberAttribute });
  /** BCP 47 locale for names and times; defaults to the `lang` of the page. */
  readonly locale = input<string>();
  /** First hour (0 to 23) shown in the week and day views. */
  readonly hourStart = input(0, { transform: numberAttribute });
  /** Hour (1 to 24) where the week and day views end. */
  readonly hourEnd = input(24, { transform: numberAttribute });
  /** Length of one time slot in minutes; drags snap to it. */
  readonly slotMinutes = input(30, { transform: numberAttribute });
  /** Lets users drag events to move them and drag the bottom edge to resize them. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** Lets users click or drag over empty cells to pick a range (`slotSelect`). */
  readonly selectable = input(true, { transform: booleanAttribute });
  /** Shows a line at the current time in the week and day views. */
  readonly nowIndicator = input(true, { transform: booleanAttribute });
  /** Most event rows shown in one month cell before "+N more". */
  readonly maxEventsPerDay = input(3, { transform: numberAttribute });
  /** Number of days the agenda view lists, starting at the focus date. */
  readonly agendaDays = input(30, { transform: numberAttribute });
  /** Colours by `resource` key, used when an event has no colour of its own. */
  readonly resourceColors = input<Record<string, string>>({});
  /** Accessible name of the toolbar. */
  readonly ariaLabel = input('Calendar');
  /** Label of the button that jumps to today. */
  readonly todayLabel = input('Today');
  /** Label of the month view button. */
  readonly monthLabel = input('Month');
  /** Label of the week view button. */
  readonly weekLabel = input('Week');
  /** Label of the day view button. */
  readonly dayLabel = input('Day');
  /** Label of the agenda view button. */
  readonly agendaLabel = input('Agenda');
  /** Accessible name of the previous period button. */
  readonly previousLabel = input('Previous');
  /** Accessible name of the next period button. */
  readonly nextLabel = input('Next');
  /** Label of the all-day row and all-day events. */
  readonly allDayLabel = input('All day');
  /** Word after the count in the "+N more" button. */
  readonly moreLabel = input('more');
  /** Text of the agenda when no event is in the period. */
  readonly emptyLabel = input('No events in this period');
  /** Accessible name of the view switcher group. */
  readonly viewsLabel = input('View');
  /** Accessible name of the button that closes the "more" popover. */
  readonly closeLabel = input('Close');

  /** Only events with one of these `resource` keys are shown; null (default) shows all. An event without a resource is hidden when this list is set. */
  readonly resources = input<readonly string[] | null>(null);
  /** Hour (0 to 24, fractions allowed) the week and day views scroll to when they open or the view changes, while the rest of the day stays reachable by scrolling. Unset scrolls to 8:00. */
  readonly scrollToHour = input<number | null>(null, { transform: (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v)) });
  /** Which pointers may drag or resize events: `any` (default; touch needs a long press) or `mouse` (touch and pen never start a drag, so the page can offer its own "Move to..." action). */
  readonly dragPointer = input<'mouse' | 'any'>('any');
  /**
   * Template (`#event`) that replaces the content of every event chip. Context: `$implicit` is the event, `view` the current view, `compact` true where space is tight (month bars, short blocks).
   * The chip itself (colour, position, `className`, `muted`, click, drag) stays the scheduler's.
   */
  private readonly eventRef = contentChild('event', { read: TemplateRef });
  protected readonly eventTpl = computed(() => this.eventRef() ?? null);

  /** Scrolls the week or day view so `hour` (0 to 24, fractions allowed) is at the top of the time grid. Does nothing in other views or when the grid does not scroll. */
  scrollToHourNow(hour: number): void {
    const sc = this.host.querySelector<HTMLElement>('.tng-sch__scroll');
    const body = sc?.querySelector<HTMLElement>('.tng-sch__tbody');
    if (!sc || !body || !Number.isFinite(hour)) return;
    const h0 = this.h0();
    const h1 = this.h1();
    const frac = (Math.min(h1, Math.max(h0, hour)) - h0) / (h1 - h0);
    const stuck = ['.tng-sch__head', '.tng-sch__allday'].reduce((sum, q) => sum + (sc.querySelector<HTMLElement>(q)?.getBoundingClientRect().height ?? 0), 0);
    const bodyTop = body.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
    sc.scrollTop = Math.max(0, bodyTop + body.getBoundingClientRect().height * frac - stuck);
  }

  /** Emits the event the user clicked, pressed Enter on, or picked in the "more" popover. */
  readonly eventClick = output<TngSchedulerEvent>();
  /** Like `eventClick`, with the chip's screen rectangle so you can anchor your own popover to it. */
  readonly eventPick = output<TngSchedulerEventPick>();
  /** Emits the range picked by clicking or dragging over empty cells, or by pressing Enter on a cell. */
  readonly slotSelect = output<TngSchedulerSlot>();
  /** Emits the new start and end after an event was dragged, resized or moved by keyboard. */
  readonly eventChange = output<TngSchedulerEventChange>();

  private readonly i18n = inject(TngI18n);
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tx = computed(() => {
    const i = this.i18n;
    return {
      ariaLabel: tngText(i, 'tng.scheduler.ariaLabel', this.ariaLabel(), 'Calendar'),
      today: tngText(i, 'tng.scheduler.todayLabel', this.todayLabel(), 'Today'),
      month: tngText(i, 'tng.scheduler.monthLabel', this.monthLabel(), 'Month'),
      week: tngText(i, 'tng.scheduler.weekLabel', this.weekLabel(), 'Week'),
      day: tngText(i, 'tng.scheduler.dayLabel', this.dayLabel(), 'Day'),
      agenda: tngText(i, 'tng.scheduler.agendaLabel', this.agendaLabel(), 'Agenda'),
      previous: tngText(i, 'tng.scheduler.previousLabel', this.previousLabel(), 'Previous'),
      next: tngText(i, 'tng.scheduler.nextLabel', this.nextLabel(), 'Next'),
      allDay: tngText(i, 'tng.scheduler.allDayLabel', this.allDayLabel(), 'All day'),
      more: tngText(i, 'tng.scheduler.moreLabel', this.moreLabel(), 'more'),
      empty: tngText(i, 'tng.scheduler.emptyLabel', this.emptyLabel(), 'No events in this period'),
      views: tngText(i, 'tng.scheduler.viewsLabel', this.viewsLabel(), 'View'),
      close: tngText(i, 'tng.scheduler.closeLabel', this.closeLabel(), 'Close'),
    };
  });

  protected readonly now = signal(new Date());
  protected readonly preview = signal<{ key: string; s: number; e: number } | null>(null);
  protected readonly selection = signal<{ s: number; e: number; allDay: boolean } | null>(null);
  protected readonly dragging = signal(false);
  protected readonly popover = signal<Popover | null>(null);
  private readonly focusT = signal<number | null>(null);
  private readonly focusAllDay = signal(false);

  private drag: Drag | null = null;
  private suppressClick = false;
  private popFrom: HTMLElement | null = null;

  private readonly lang = this.doc.documentElement?.lang || 'en';
  private readonly fmt = computed(() => makeFmt(this.locale() || this.lang));
  private readonly fdow = computed(() => (((Math.trunc(this.firstDayOfWeek()) || 0) % 7) + 7) % 7);
  private readonly h0 = computed(() => Math.min(23, Math.max(0, Math.trunc(this.hourStart()) || 0)));
  private readonly h1 = computed(() => Math.min(24, Math.max(this.h0() + 1, Math.trunc(this.hourEnd()) || 24)));
  private readonly slot = computed(() => Math.min(120, Math.max(5, Math.trunc(this.slotMinutes()) || 30)));
  private readonly agendaN = computed(() => Math.max(1, Math.trunc(this.agendaDays()) || 30));

  /** The visible days of the current view. */
  protected readonly range = computed(() => viewRange(this.view(), this.cur(), this.fdow(), this.agendaN()));
  protected readonly todayT = computed(() => startOfDay(this.now()).getTime());
  protected readonly slotHeight = computed(() => Math.max(1.1, (3 * this.slot()) / 60));

  protected readonly title = computed(() => {
    const f = this.fmt();
    const d = this.cur();
    const v = this.view();
    if (v === 'month') return f.month.format(d);
    if (v === 'day') return f.dateLong.format(d);
    const r = this.range();
    return f.range.formatRange(r.start, addDays(r.start, r.days - 1));
  });
  protected readonly announcement = computed(() => `${this.viewLabel(this.view())}: ${this.title()}`);

  private readonly norm = computed(() => {
    const f = this.fmt();
    const rc = this.resourceColors();
    const adl = this.tx().allDay;
    const out: NEv[] = [];
    const only = this.resources();
    for (const ev of this.events() ?? []) {
      if (only && (ev?.resource === undefined || !only.includes(ev.resource))) continue;
      const s = typeof ev?.start?.getTime === 'function' ? ev.start.getTime() : undefined;
      if (s === undefined || !Number.isFinite(s)) continue;
      const e = typeof ev.end?.getTime === 'function' ? ev.end.getTime() : NaN;
      const color = ev.color ?? (ev.resource !== undefined ? (rc[ev.resource] ?? null) : null);
      out.push(new NEv(ev, String(ev.id), s, Number.isFinite(e) ? e : s, color, f, adl));
    }
    out.sort((a, b) => a.s - b.s || b.e - a.e);
    return out;
  });
  private readonly byKey = computed(() => new Map(this.norm().map((n) => [n.key, n])));

  private readonly ranged = computed(() => {
    const r = this.range();
    const a = r.start.getTime();
    const b = addDays(r.start, r.days).getTime();
    return this.norm().filter((n) => n.s < b && lastMs(n.s, n.e) >= a);
  });
  private readonly displayed = computed(() => {
    const p = this.preview();
    const base = this.ranged();
    return p ? base.map((n) => (n.key === p.key ? n.withTimes(p.s, p.e) : n)) : base;
  });

  protected readonly weekdayHeads = computed(() => {
    const f = this.fmt();
    const start = startOfWeek(new Date(2024, 0, 7), this.fdow());
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      return { short: f.dowShort.format(d), long: f.dowLong.format(d) };
    });
  });

  private readonly dayLong = computed(() => {
    const f = this.fmt();
    const r = this.range();
    return Array.from({ length: r.days }, (_, i) => f.dateLong.format(addDays(r.start, i)));
  });

  protected readonly monthWeeks = computed<MonthWeek[]>(() => {
    if (this.view() !== 'month') return [];
    const r = this.range();
    const evs = this.displayed();
    const max = Math.max(1, Math.trunc(this.maxEventsPerDay()) || 3);
    const dl = this.dayLong();
    const todayT = this.todayT();
    const month = this.cur().getMonth();
    const more = this.tx().more;
    const weeks: MonthWeek[] = [];
    for (let w = 0; w < r.days / 7; w++) {
      const rowStart = addDays(r.start, w * 7);
      const a = rowStart.getTime();
      const b = addDays(rowStart, 7).getTime();
      const lay = layoutWeek(
        evs.filter((n) => n.s < b && lastMs(n.s, n.e) >= a),
        rowStart,
        7,
        max,
      );
      const hasMore = lay.hidden.some((h) => h > 0);
      const laneRows = lay.lanes + (hasMore ? 1 : 0);
      const cells: MonthCell[] = [];
      const mores: MonthMore[] = [];
      for (let i = 0; i < 7; i++) {
        const day = addDays(rowStart, i);
        const t = day.getTime();
        cells.push({ t, num: day.getDate(), label: dl[w * 7 + i], other: day.getMonth() !== month, today: t === todayT, col: i + 1 });
        if (lay.hidden[i] > 0) {
          mores.push({ t, count: lay.hidden[i], col: i + 1, row: lay.lanes + 2, label: `${lay.hidden[i]} ${more}, ${dl[w * 7 + i]}` });
        }
      }
      weeks.push({
        key: a,
        rows: `1.65rem ${laneRows > 0 ? `repeat(${laneRows}, 1.45rem) ` : ''}minmax(0, 1fr)`,
        cells,
        mores,
        segs: lay.segs.map((s) => ({
          key: `${s.item.key}:${w}`,
          n: s.item,
          gc: `${s.col + 1} / span ${s.span}`,
          gr: s.lane + 2,
          before: s.before,
          after: s.after,
          showTime: !s.item.allDay && !s.item.banded,
        })),
      });
    }
    return weeks;
  });

  /** Day columns of the week and day views, with their positioned timed events. */
  protected readonly tgDays = computed<TgDay[]>(() => {
    const v = this.view();
    if (v !== 'week' && v !== 'day') return [];
    const f = this.fmt();
    const r = this.range();
    const dl = this.dayLong();
    const todayT = this.todayT();
    const h0m = this.h0() * 60;
    const h1m = this.h1() * 60;
    const total = h1m - h0m;
    const slot = this.slot();
    const timed = this.displayed().filter((n) => !n.banded);
    const days: TgDay[] = [];
    for (let i = 0; i < r.days; i++) {
      const day = addDays(r.start, i);
      const dayStart = day.getTime();
      const dayEnd = addDays(day, 1).getTime();
      const items: { n: NEv; sMin: number; eMin: number; ends: boolean; short: boolean }[] = [];
      for (const n of timed) {
        if (n.s >= dayEnd || lastMs(n.s, n.e) < dayStart) continue;
        let sMin = n.s >= dayStart ? minutesOfDay(new Date(n.s)) : 0;
        let eMin = n.e >= dayEnd ? 1440 : minutesOfDay(new Date(n.e));
        if (sMin >= h1m || (n.e > n.s && eMin <= h0m)) continue;
        sMin = Math.max(sMin, h0m);
        eMin = Math.min(eMin, h1m);
        const vis = Math.min(Math.max(eMin, sMin + Math.min(slot, 30)), h1m);
        items.push({ n, sMin, eMin: vis, ends: n.e <= dayEnd && eMin === vis, short: vis - sMin <= 30 });
      }
      const lay = layoutOverlaps(items.map((it) => ({ s: it.sMin, e: it.eMin })));
      days.push({
        t: dayStart,
        i,
        long: dl[i],
        dow: f.dowShort.format(day),
        num: day.getDate(),
        today: dayStart === todayT,
        segs: items.map((it, k) => ({
          key: `${it.n.key}:${i}`,
          n: it.n,
          top: ((it.sMin - h0m) / total) * 100,
          height: ((it.eMin - it.sMin) / total) * 100,
          left: `calc(${(lay[k].col / lay[k].cols) * 100}% + 1px)`,
          width: `calc(${100 / lay[k].cols}% - 3px)`,
          short: it.short,
          endsHere: it.ends,
        })),
      });
    }
    return days;
  });

  protected readonly allDay = computed<AllDayRow>(() => {
    const v = this.view();
    if (v !== 'week' && v !== 'day') return { rows: '1.6rem', segs: [] };
    const r = this.range();
    const lay = layoutWeek(
      this.displayed().filter((n) => n.banded),
      r.start,
      r.days,
    );
    return {
      rows: `repeat(${Math.max(1, lay.lanes)}, 1.6rem)`,
      segs: lay.segs.map((s) => ({
        key: `${s.item.key}:ad`,
        n: s.item,
        gc: `${s.col + 2} / span ${s.span}`,
        gr: s.lane + 1,
        before: s.before,
        after: s.after,
        showTime: false,
      })),
    };
  });

  protected readonly slotRows = computed<SlotRow[]>(() => {
    const v = this.view();
    if (v !== 'week' && v !== 'day') return [];
    const f = this.fmt();
    const r = this.range();
    const dl = this.dayLong();
    const h0m = this.h0() * 60;
    const h1m = this.h1() * 60;
    const slot = this.slot();
    const days = Array.from({ length: r.days }, (_, i) => addDays(r.start, i));
    const rows: SlotRow[] = [];
    for (let m = h0m; m < h1m; m += slot) {
      const onHour = m % 60 === 0;
      const timeText = f.time.format(dayAt(r.start, m));
      rows.push({
        m,
        hour: onHour,
        label: onHour ? f.hour.format(dayAt(r.start, m)) : slot >= 60 ? timeText : '',
        cells: days.map((d, i) => ({ t: dayAt(d, m).getTime(), label: `${dl[i]}, ${timeText}` })),
      });
    }
    return rows;
  });

  protected readonly agendaGroups = computed<AgendaGroup[]>(() => {
    if (this.view() !== 'agenda') return [];
    const r = this.range();
    const dl = this.dayLong();
    const buckets: NEv[][] = Array.from({ length: r.days }, () => []);
    for (const n of this.displayed()) {
      const a = Math.max(0, dayDiff(r.start, new Date(n.s)));
      const b = Math.min(r.days - 1, dayDiff(r.start, new Date(lastMs(n.s, n.e))));
      for (let i = a; i <= b; i++) buckets[i].push(n);
    }
    const groups: AgendaGroup[] = [];
    buckets.forEach((items, i) => {
      if (!items.length) return;
      items.sort((x, y) => Number(y.banded) - Number(x.banded) || x.s - y.s);
      groups.push({ t: addDays(r.start, i).getTime(), label: dl[i], items });
    });
    return groups;
  });

  protected readonly nowTop = computed<number | null>(() => {
    const v = this.view();
    if ((v !== 'week' && v !== 'day') || !this.nowIndicator()) return null;
    const m = minutesOfDay(this.now());
    const h0m = this.h0() * 60;
    const h1m = this.h1() * 60;
    return m < h0m || m >= h1m ? null : ((m - h0m) / (h1m - h0m)) * 100;
  });

  /** Time (ms) of the cell that holds the roving tab stop. */
  protected readonly activeT = computed(() => this.snap(this.focusT() ?? this.cur().getTime()));
  private readonly activeDayT = computed(() => startOfDay(new Date(this.activeT())).getTime());

  constructor() {
    effect(() => {
      this.view();
      this.cur();
      untracked(() => this.popover.set(null));
    });
    effect(() => {
      const v = this.view();
      this.range();
      this.scrollToHour();
      if (v === 'week' || v === 'day') untracked(() => afterNextRender(() => this.scrollToWork(), { injector: this.injector }));
    });
    afterNextRender(() => {
      const id = setInterval(() => this.now.set(new Date()), 60_000);
      this.destroyRef.onDestroy(() => clearInterval(id));
    });
    this.destroyRef.onDestroy(() => this.endDrag());
  }

  /** Moves the focus date to today. */
  goToday(): void {
    this.focusT.set(null);
    this.date.set(new Date());
  }

  /** Moves the visible period one step back (-1) or forward (1). */
  step(dir: number): void {
    const d = this.cur();
    this.focusT.set(null);
    this.date.set(this.view() === 'month' ? new Date(d.getFullYear(), d.getMonth() + dir, 1) : shiftDate(this.view(), d, dir, this.agendaN()));
  }

  protected setView(v: TngSchedulerView): void {
    this.view.set(v);
  }

  protected viewLabel(v: TngSchedulerView): string {
    switch (v) {
      case 'month':
        return this.tx().month;
      case 'week':
        return this.tx().week;
      case 'day':
        return this.tx().day;
      default:
        return this.tx().agenda;
    }
  }

  protected tab(kind: string, t: number): number {
    const a = this.activeT();
    if (kind === 'allday') return this.focusAllDay() && t === this.activeDayT() ? 0 : -1;
    if (kind === 'slot') return !this.focusAllDay() && t === a ? 0 : -1;
    return t === a ? 0 : -1;
  }

  protected inSel(t: number, kind: string): boolean {
    const s = this.selection();
    if (!s || t < s.s || t >= s.e) return false;
    return kind === 'slot' ? !s.allDay : s.allDay;
  }

  /** Snaps a time to the nearest valid cell start of the current view. */
  private snap(t: number): number {
    const r = this.range();
    const d = new Date(t);
    let day = startOfDay(d);
    let replaced = false;
    const di = dayDiff(r.start, day);
    if (di < 0 || di >= r.days) {
      const cur = startOfDay(this.cur());
      const ci = dayDiff(r.start, cur);
      day = ci >= 0 && ci < r.days ? cur : r.start;
      replaced = true;
    }
    const v = this.view();
    if (v === 'month' || v === 'agenda') return day.getTime();
    const h0m = this.h0() * 60;
    const slot = this.slot();
    const last = h0m + Math.floor((this.h1() * 60 - h0m - 1) / slot) * slot;
    const m = replaced ? h0m : minutesOfDay(d);
    return dayAt(day, Math.min(last, Math.max(h0m, h0m + Math.floor((m - h0m) / slot) * slot))).getTime();
  }

  private scrollToWork(): void {
    const hour = this.scrollToHour();
    if (hour !== null) return this.scrollToHourNow(hour);
    const sc = this.host.querySelector<HTMLElement>('.tng-sch__scroll');
    const body = this.host.querySelector<HTMLElement>('.tng-sch__tbody');
    if (!sc || !body) return;
    const h0m = this.h0() * 60;
    const total = this.h1() * 60 - h0m;
    const work = Math.min(Math.max(8 * 60, h0m), this.h1() * 60 - 60);
    sc.scrollTop = ((work - h0m) / total) * body.offsetHeight;
  }

  // ---- pointer interaction ------------------------------------------------------------------------------------------

  private cellAt(x: number, y: number): CellRef | null {
    const list = this.doc.elementsFromPoint?.(x, y) ?? [];
    for (const el of list) {
      if (!(el instanceof HTMLElement) || !this.host.contains(el)) continue;
      const t = el.dataset['t'];
      const kind = el.dataset['kind'];
      if (t !== undefined && kind) return { t: Number(t), kind };
    }
    return null;
  }

  protected onPointerDown(e: PointerEvent): void {
    if (e.button !== 0 || this.view() === 'agenda' || this.drag) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-more]')) return;
    const evEl = target.closest<HTMLElement>('.tng-sch__ev');
    const c0 = this.cellAt(e.clientX, e.clientY);
    let kind: Drag['kind'];
    let n: NEv | null = null;
    if (evEl) {
      n = this.byKey().get(evEl.dataset['id'] ?? '') ?? null;
      if (!n || !this.canEdit(n) || !c0) return;
      if (e.pointerType !== 'mouse' && this.dragPointer() === 'mouse') return;
      kind = target.closest('[data-resize]') ? 'resize' : 'move';
    } else if (c0 && this.selectable()) {
      kind = 'select';
      this.focusT.set(c0.t);
      this.focusAllDay.set(c0.kind === 'allday');
    } else {
      return;
    }
    const touch = e.pointerType !== 'mouse';
    const d: Drag = { kind, pointerId: e.pointerId, touch, x: e.clientX, y: e.clientY, started: false, c0, n, timer: null };
    this.drag = d;
    if (touch) {
      d.timer = setTimeout(() => {
        if (this.drag === d) this.beginDrag(d);
      }, 350);
    }
    this.doc.addEventListener('pointermove', this.onMove);
    this.doc.addEventListener('pointerup', this.onUp);
    this.doc.addEventListener('pointercancel', this.onCancel);
    this.doc.addEventListener('keydown', this.onDragKey);
  }

  private beginDrag(d: Drag): void {
    if (d.started) return;
    d.started = true;
    this.dragging.set(true);
    this.closePopover(false);
    if (d.touch) this.doc.addEventListener('touchmove', this.blockTouch, { passive: false });
    this.apply(d, d.c0);
  }

  private readonly blockTouch = (e: Event): void => {
    if (e.cancelable) e.preventDefault();
  };

  private readonly onMove = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (!d.started) {
      if (d.touch) {
        if (dist > 8) this.endDrag();
        return;
      }
      if (dist < 4) return;
      this.beginDrag(d);
    }
    this.apply(d, this.cellAt(e.clientX, e.clientY));
  };

  private readonly onUp = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    if (d.started) {
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false));
      this.commit(d);
    } else if (d.kind === 'select' && d.c0) {
      this.emitCell(d.c0);
    }
    this.endDrag();
  };

  private readonly onCancel = (e: PointerEvent): void => {
    if (this.drag && e.pointerId === this.drag.pointerId) this.endDrag();
  };

  private readonly onDragKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.drag) {
      e.preventDefault();
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false));
      this.endDrag();
    }
  };

  private endDrag(): void {
    const d = this.drag;
    if (d?.timer) clearTimeout(d.timer);
    this.drag = null;
    this.doc.removeEventListener('pointermove', this.onMove);
    this.doc.removeEventListener('pointerup', this.onUp);
    this.doc.removeEventListener('pointercancel', this.onCancel);
    this.doc.removeEventListener('keydown', this.onDragKey);
    this.doc.removeEventListener('touchmove', this.blockTouch);
    if (this.preview()) this.preview.set(null);
    if (this.selection()) this.selection.set(null);
    if (this.dragging()) this.dragging.set(false);
  }

  /** Updates the drag preview or the selection for the cell under the pointer. */
  private apply(d: Drag, c1: CellRef | null): void {
    const c0 = d.c0;
    if (!c1 || !c0) return;
    if (d.kind === 'select') {
      const allDay = c0.kind !== 'slot';
      let lo: number;
      let hi: number;
      let end: number;
      if (allDay) {
        const a = startOfDay(new Date(c0.t)).getTime();
        const b = startOfDay(new Date(c1.t)).getTime();
        lo = Math.min(a, b);
        hi = Math.max(a, b);
        end = addDays(new Date(hi), 1).getTime();
      } else {
        const t1 = c1.kind === 'slot' ? dayAt(startOfDay(new Date(c0.t)), minutesOfDay(new Date(c1.t))).getTime() : c0.t;
        lo = Math.min(c0.t, t1);
        hi = Math.max(c0.t, t1);
        end = hi + this.slot() * 60_000;
      }
      const cur = this.selection();
      if (!cur || cur.s !== lo || cur.e !== end || cur.allDay !== allDay) this.selection.set({ s: lo, e: end, allDay });
      return;
    }
    const orig = d.n ? this.byKey().get(d.n.key) : null;
    if (!orig) return;
    let s: number;
    let e: number;
    if (d.kind === 'move') {
      const dd = dayDiff(new Date(c0.t), new Date(c1.t));
      const dm = c0.kind === 'slot' && c1.kind === 'slot' && !orig.banded ? minutesOfDay(new Date(c1.t)) - minutesOfDay(new Date(c0.t)) : 0;
      s = addDays(new Date(orig.s), dd).getTime() + dm * 60_000;
      e = addDays(new Date(orig.e), dd).getTime() + dm * 60_000;
    } else {
      if (c1.kind !== 'slot' || c0.kind !== 'slot') return;
      s = orig.s;
      e = Math.max(orig.e + (c1.t - c0.t), orig.s + this.slot() * 60_000);
    }
    const cur = this.preview();
    if (!cur || cur.s !== s || cur.e !== e) this.preview.set({ key: orig.key, s, e });
  }

  private commit(d: Drag): void {
    if (d.kind === 'select') {
      const s = this.selection();
      if (s) this.slotSelect.emit({ start: new Date(s.s), end: new Date(s.e), allDay: s.allDay });
      return;
    }
    const p = this.preview();
    const orig = d.n ? this.byKey().get(d.n.key) : null;
    if (p && orig && (p.s !== orig.s || p.e !== orig.e)) {
      this.eventChange.emit({ event: orig.ev, start: new Date(p.s), end: new Date(p.e) });
    }
  }

  private emitCell(c: CellRef): void {
    const t = new Date(c.t);
    if (c.kind === 'slot') this.slotSelect.emit({ start: t, end: new Date(c.t + this.slot() * 60_000), allDay: false });
    else this.slotSelect.emit({ start: t, end: addDays(t, 1), allDay: true });
  }

  // ---- click, popover ------------------------------------------------------------------------------------------------

  protected onClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    const more = target.closest<HTMLElement>('[data-more]');
    if (more) {
      this.openPopover(more);
      return;
    }
    const evEl = target.closest<HTMLElement>('.tng-sch__ev');
    if (!evEl || this.suppressClick) return;
    const n = this.byKey().get(evEl.dataset['id'] ?? '');
    if (n) this.emitPick(n, evEl);
  }

  private emitPick(n: NEv, el: Element | null): void {
    this.eventClick.emit(n.ev);
    if (el) this.eventPick.emit({ event: n.ev, anchor: el.getBoundingClientRect() });
  }

  /** Whether the user may drag, resize or keyboard-move this event: the `editable` input, unless the event itself sets `editable`. */
  protected canEdit(n: NEv): boolean {
    return n.ev.editable ?? this.editable();
  }

  private openPopover(btn: HTMLElement): void {
    const t = Number(btn.dataset['more']);
    const b = addDays(new Date(t), 1).getTime();
    const items = this.displayed()
      .filter((n) => n.s < b && lastMs(n.s, n.e) >= t)
      .sort((x, y) => Number(y.banded) - Number(x.banded) || x.s - y.s);
    const hr = this.host.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const w = Math.min(288, hr.width - 8);
    const left = Math.max(4, Math.min(br.left - hr.left, hr.width - w - 4));
    this.popFrom = btn;
    this.popover.set({ t, label: this.fmt().dateLong.format(t), top: br.bottom - hr.top + 2, left, items });
    afterNextRender(() => this.host.querySelector<HTMLElement>('.tng-sch__pop .tng-sch__ev')?.focus(), { injector: this.injector });
  }

  protected closePopover(restore: boolean): void {
    if (!this.popover()) return;
    const from = this.popFrom;
    this.popover.set(null);
    this.popFrom = null;
    if (restore) {
      afterNextRender(
        () => {
          const t = from?.dataset['more'];
          const again = t ? this.host.querySelector<HTMLElement>(`[data-more="${t}"]`) : null;
          (again ?? this.host.querySelector<HTMLElement>('.tng-sch__cell[tabindex="0"]'))?.focus();
        },
        { injector: this.injector },
      );
    }
  }

  protected popPick(n: NEv, ev?: Event): void {
    const el = (ev?.currentTarget as Element | null) ?? null;
    const rect = el?.getBoundingClientRect();
    this.closePopover(false);
    this.eventClick.emit(n.ev);
    if (rect) this.eventPick.emit({ event: n.ev, anchor: rect });
  }

  protected onPopKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.closePopover(true);
    } else if (e.key === 'Tab') {
      const items = Array.from(this.host.querySelectorAll<HTMLElement>('.tng-sch__pop button'));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = this.doc.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  protected onDocDown(e: Event): void {
    if (this.popover() && !(e.target as Element | null)?.closest?.('.tng-sch__pop, [data-more]')) this.closePopover(false);
  }

  // ---- keyboard ------------------------------------------------------------------------------------------------------

  protected onKeydown(e: KeyboardEvent): void {
    const target = e.target as HTMLElement;
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      this.page(e.key === 'PageDown' ? 1 : -1);
      return;
    }
    const evEl = target.closest<HTMLElement>('.tng-sch__ev');
    if (evEl) {
      this.eventKey(e, evEl);
      return;
    }
    const cell = target.closest<HTMLElement>('[role="gridcell"]');
    if (!cell || e.ctrlKey || e.metaKey || e.altKey) return;
    this.cellKey(e, cell);
  }

  private page(dir: number): void {
    const v = this.view();
    const cur = new Date(this.activeT());
    this.focusT.set(shiftDate(v, cur, dir, this.agendaN()).getTime());
    this.date.set(shiftDate(v, this.cur(), dir, this.agendaN()));
    if (v !== 'agenda') this.focusCell();
  }

  private cellKey(e: KeyboardEvent, cell: HTMLElement): void {
    const month = this.view() === 'month';
    const cur = new Date(this.activeT());
    const slot = this.slot();
    const h0m = this.h0() * 60;
    const lastStart = this.snap(dayAt(cur, 24 * 60 - 1).getTime());
    let next: Date = cur;
    let allDay = this.focusAllDay();
    switch (e.key) {
      case 'ArrowLeft':
        next = addDays(cur, -1);
        break;
      case 'ArrowRight':
        next = addDays(cur, 1);
        break;
      case 'ArrowUp':
        if (month) next = addDays(cur, -7);
        else if (!allDay) {
          if (minutesOfDay(cur) - slot < h0m) allDay = true;
          else next = new Date(cur.getTime() - slot * 60_000);
        }
        break;
      case 'ArrowDown':
        if (month) next = addDays(cur, 7);
        else if (allDay) {
          allDay = false;
          next = dayAt(cur, h0m);
        } else if (cur.getTime() < lastStart) next = new Date(cur.getTime() + slot * 60_000);
        break;
      case 'Home':
        next = month ? startOfWeek(cur, this.fdow()) : dayAt(cur, h0m);
        break;
      case 'End':
        next = month ? addDays(startOfWeek(cur, this.fdow()), 6) : new Date(lastStart);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (this.selectable()) this.emitCell({ t: Number(cell.dataset['t']), kind: cell.dataset['kind'] ?? 'day' });
        return;
      default:
        return;
    }
    e.preventDefault();
    this.focusAllDay.set(allDay);
    this.focusT.set(next.getTime());
    const r = this.range();
    const di = dayDiff(r.start, next);
    if (di < 0 || di >= r.days) this.date.set(next);
    this.focusCell();
  }

  private focusCell(): void {
    afterNextRender(() => this.host.querySelector<HTMLElement>('.tng-sch__grid [role="gridcell"][tabindex="0"]')?.focus(), {
      injector: this.injector,
    });
  }

  /** Alt+arrows move the focused event, Alt+Shift+Up/Down resize it (needs `editable`). */
  private eventKey(e: KeyboardEvent, el: HTMLElement): void {
    if (!e.altKey || el.closest('.tng-sch__pop') || this.view() === 'agenda') return;
    const n = this.byKey().get(el.dataset['id'] ?? '');
    if (!n || !this.canEdit(n)) return;
    const month = this.view() === 'month';
    const slotMs = this.slot() * 60_000;
    let dd = 0;
    let dm = 0;
    switch (e.key) {
      case 'ArrowLeft':
        dd = -1;
        break;
      case 'ArrowRight':
        dd = 1;
        break;
      case 'ArrowUp':
        if (month) dd = -7;
        else dm = -this.slot();
        break;
      case 'ArrowDown':
        if (month) dd = 7;
        else dm = this.slot();
        break;
      default:
        return;
    }
    e.preventDefault();
    let s = n.s;
    let en = n.e;
    if (e.shiftKey) {
      if (month || n.banded || dm === 0) return;
      en = Math.max(en + dm * 60_000, s + slotMs);
    } else if (n.banded || month) {
      if (dm !== 0) return;
      s = addDays(new Date(s), dd).getTime();
      en = addDays(new Date(en), dd).getTime();
    } else {
      s = addDays(new Date(s), dd).getTime() + dm * 60_000;
      en = addDays(new Date(en), dd).getTime() + dm * 60_000;
    }
    if (s === n.s && en === n.e) return;
    this.eventChange.emit({ event: n.ev, start: new Date(s), end: new Date(en) });
    const id = n.key;
    afterNextRender(
      () => Array.from(this.host.querySelectorAll<HTMLElement>('.tng-sch__main [data-id]')).find((x) => x.dataset['id'] === id)?.focus(),
      { injector: this.injector },
    );
  }
}
