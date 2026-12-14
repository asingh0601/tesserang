import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, TngIcon, TngTextPipe, tngText } from 'tesserang';
import {
  TNG_GANTT_LABELS,
  TngGanttChange,
  TngGanttId,
  TngGanttLabels,
  TngGanttRow,
  TngGanttScale,
  TngGanttTask,
} from './gantt-types';

const DAY = 86400000;
const DAY_WIDTH: Record<TngGanttScale, number> = { day: 40, week: 14, month: 4.5 };

function toDay(v: Date | string): number {
  if (!(v instanceof Date) && typeof v !== 'string') return NaN; // a task without a start has no place on the axis
  if (typeof v === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY;
    v = new Date(v);
  }
  return Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()) / DAY;
}

function fromDay(day: number, like: Date | string): Date | string {
  const d = new Date(day * DAY);
  return typeof like === 'string' ? d.toISOString().slice(0, 10) : new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** Day of week, Sunday = 0. */
const dow = (day: number): number => (((day + 4) % 7) + 7) % 7;

interface Segment {
  label: string;
  sub?: string;
  x: number;
  w: number;
}

interface Drag {
  row: TngGanttRow;
  mode: 'move' | 'start' | 'end';
  x0: number;
  s0: number;
  e0: number;
  moved: boolean;
}

interface Bar {
  row: TngGanttRow;
  x: number;
  w: number;
  y: number;
}

interface Link {
  d: string;
  key: string;
}

/**
 * A Gantt chart: a task tree on the left, a day, week or month timeline on the right, progress fills,
 * milestones, finish-to-start dependency arrows and a today line. Drag a bar to move it, drag its ends to
 * resize it, or focus it and use the arrow keys (Shift+arrows change the end).
 *
 * @example
 * ```html
 * <tng-gantt [tasks]="tasks()" scale="month" [readonly]="true" [toolbar]="false" />
 * ```
 */
@Component({
  selector: 'tng-gantt',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './gantt.scss',
  host: { class: 'tng-gantt', '[style.--g-row]': 'rowHeight() + "px"', '[style.--g-label]': 'labelWidth()', '[style.--g-dw]': 'dayWidth() + "px"' },
  template: `
    @if (toolbar()) {
      <div class="tng-gantt__toolbar">
        <div class="tng-gantt__seg" role="group" [attr.aria-label]="undefined | tngText: 'tng.gantt.scale' : 'Scale'">
          @for (s of scales; track s) {
            <button type="button" [class.is-on]="scale() === s" [attr.aria-pressed]="scale() === s" (click)="scale.set(s)">{{ text()[s] }}</button>
          }
        </div>
        <button type="button" class="tng-gantt__today-btn" (click)="scrollToToday()">{{ text().today }}</button>
        <span class="tng-gantt__spacer"></span>
        <ng-content select="[toolbar]" />
      </div>
    }

    <div class="tng-gantt__scroll" #scroller [style.max-height]="height()">
      <div class="tng-gantt__grid" [style.grid-template-columns]="'var(--g-label) ' + width() + 'px'">
        <div class="tng-gantt__corner">{{ text().task }}</div>

        <div class="tng-gantt__head" [style.width.px]="width()">
          <div class="tng-gantt__tier">
            @for (s of head().top; track s.x) {
              <span [style.left.px]="s.x" [style.width.px]="s.w">{{ s.label }}</span>
            }
          </div>
          <div class="tng-gantt__tier tng-gantt__tier--low">
            @for (s of head().bottom; track s.x) {
              <span [style.left.px]="s.x" [style.width.px]="s.w">{{ s.label }}@if (s.sub) {<small>{{ s.sub }}</small>}</span>
            }
          </div>
          @if (todayX() !== null) {
            <i class="tng-gantt__today-flag" [style.left.px]="todayX()!">{{ text().today }}</i>
          }
        </div>

        <div class="tng-gantt__list" role="tree" [attr.aria-label]="undefined | tngText: 'tng.gantt.tasks' : 'Tasks'">
          @for (r of rows(); track r.id) {
            <div
              class="tng-gantt__item"
              role="treeitem"
              [class.is-selected]="selected() === r.id"
              [class.is-group]="r.group"
              [attr.aria-level]="r.depth + 1"
              [attr.aria-expanded]="r.group ? r.expanded : null"
              [style.padding-left.rem]="0.75 + r.depth * 1.1"
              (click)="select(r)"
            >
              @if (r.group) {
                <button type="button" class="tng-gantt__twist" [attr.aria-label]="r.expanded ? text().collapse : text().expand" (click)="toggle(r, $event)">
                  <tng-icon [name]="r.expanded ? 'chevron-down' : 'chevron-right'" />
                </button>
              } @else {
                <span class="tng-gantt__twist-gap"></span>
              }
              <span class="tng-gantt__name">{{ r.task.name }}</span>
              @if (!r.task.milestone) {
                <span class="tng-gantt__dur">{{ text().days(r.e - r.s + 1) }}</span>
              }
            </div>
          }
        </div>

        <div class="tng-gantt__plot" [style.width.px]="width()" [style.height.px]="rows().length * rowHeight()">
          @for (w of weekends(); track w) {
            <i class="tng-gantt__weekend" [style.left.px]="w" [style.width.px]="dayWidth()"></i>
          }
          @for (s of head().bottom; track s.x) {
            <i class="tng-gantt__vline" [style.left.px]="s.x"></i>
          }
          @if (todayX() !== null) {
            <i class="tng-gantt__today" [style.left.px]="todayX()!"></i>
          }

          <svg class="tng-gantt__links" [attr.width]="width()" [attr.height]="rows().length * rowHeight()" aria-hidden="true">
            <defs>
              <marker id="tng-gantt-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0 L8 4 L0 8 z" fill="currentColor" />
              </marker>
            </defs>
            @for (l of links(); track l.key) {
              <path [attr.d]="l.d" marker-end="url(#tng-gantt-arrow)" />
            }
          </svg>

          @for (b of bars(); track b.row.id) {
            @if (b.row.task.milestone) {
              <div
                class="tng-gantt__ms"
                tabindex="0"
                role="button"
                [class.is-selected]="selected() === b.row.id"
                [style.left.px]="b.x"
                [style.top.px]="b.y"
                [style.--g-color]="b.row.task.color ?? null"
                [attr.aria-label]="label(b.row)"
                [title]="label(b.row)"
                (click)="select(b.row)"
              ></div>
            } @else {
              <div
                class="tng-gantt__bar"
                tabindex="0"
                role="button"
                [class.is-group]="b.row.group"
                [class.is-selected]="selected() === b.row.id"
                [class.is-dragging]="drag()?.row?.id === b.row.id"
                [class.is-fixed]="b.row.group || readonly()"
                [style.left.px]="b.x"
                [style.width.px]="b.w"
                [style.top.px]="b.y"
                [style.--g-color]="b.row.task.color ?? null"
                [attr.aria-label]="label(b.row)"
                [title]="label(b.row)"
                (pointerdown)="down($event, b.row, 'move')"
                (pointermove)="move($event)"
                (pointerup)="up($event)"
                (pointercancel)="cancel()"
                (keydown)="key($event, b.row)"
                (click)="select(b.row)"
              >
                @if (!b.row.group) {
                  <span class="tng-gantt__fill" [style.width.%]="b.row.progress"></span>
                }
                <span class="tng-gantt__text">{{ b.row.task.name }}</span>
                @if (!b.row.group && !readonly()) {
                  <i class="tng-gantt__grip tng-gantt__grip--s" (pointerdown)="down($event, b.row, 'start')"></i>
                  <i class="tng-gantt__grip tng-gantt__grip--e" (pointerdown)="down($event, b.row, 'end')"></i>
                }
              </div>
            }
          }
        </div>
      </div>
    </div>
  `,
})
export class TngGantt {
  /** Two-way list of tasks; updated when the user moves or resizes a bar. */
  readonly tasks = model.required<TngGanttTask[]>();
  /** Two-way time scale of the timeline; day by default. */
  readonly scale = model<TngGanttScale>('day');
  /** Two-way id of the selected task, or null for none. */
  readonly selected = model<TngGanttId | null>(null);
  /** Height of one row in px. */
  readonly rowHeight = input(40, { transform: numberAttribute });
  /** CSS width of the task list. */
  readonly labelWidth = input('14rem');
  /** Max height of the scroll area, e.g. "24rem". Leave empty to grow with the rows. */
  readonly height = input<string | null>(null);
  /** Shows the toolbar with the scale switcher. */
  readonly toolbar = input(true, { transform: booleanAttribute });
  /** Turns off dragging and keyboard edits. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** BCP 47 locale used for dates and month names. */
  readonly locale = input('en');
  /** Overrides for the built-in texts. */
  readonly labels = input<Partial<TngGanttLabels>>({});

  /** Emits the task whose bar the user clicks. */
  readonly taskClick = output<TngGanttTask>();
  /** A bar was moved or resized. The `tasks` model is already updated. */
  readonly taskChange = output<TngGanttChange>();

  protected readonly scales: TngGanttScale[] = ['day', 'week', 'month'];
  private readonly i18n = inject(TngI18n);
  protected readonly text = computed<TngGanttLabels>(() => {
    const user = this.labels();
    const t = (k: Exclude<keyof TngGanttLabels, 'days'>): string => tngText(this.i18n, 'tng.gantt.labels.' + k, user[k], TNG_GANTT_LABELS[k]);
    return {
      task: t('task'),
      today: t('today'),
      day: t('day'),
      week: t('week'),
      month: t('month'),
      expand: t('expand'),
      collapse: t('collapse'),
      days: user.days ?? ((n: number) => this.i18n.tr('tng.gantt.labels.days', '{n}d', { n })),
    };
  });
  protected readonly collapsed = signal<ReadonlySet<TngGanttId>>(new Set());
  protected readonly drag = signal<Drag | null>(null);
  private readonly draft = signal<{ id: TngGanttId; s: number; e: number } | null>(null);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  protected readonly dayWidth = computed(() => DAY_WIDTH[this.scale()]);
  private readonly today = toDay(new Date());

  /** All rows in tree order, with summary spans and progress rolled up from children. */
  protected readonly rows = computed<TngGanttRow[]>(() => {
    const tasks = this.tasks();
    const draft = this.draft();
    const collapsed = this.collapsed();
    const ids = new Set(tasks.map((t) => t.id));
    const kids = new Map<TngGanttId | undefined, TngGanttTask[]>();
    for (const t of tasks) {
      const key = t.parent !== undefined && t.parent !== t.id && ids.has(t.parent) ? t.parent : undefined;
      const list = kids.get(key);
      if (list) list.push(t);
      else kids.set(key, [t]);
    }

    const span = (t: TngGanttTask): { s: number; e: number; p: number } => {
      const children = kids.get(t.id);
      if (!children?.length) {
        const own = draft?.id === t.id ? draft : { s: toDay(t.start), e: toDay(t.end ?? t.start) };
        return { s: own.s, e: t.milestone ? own.s : Math.max(own.s, own.e), p: Number.isFinite(t.progress) ? Math.min(100, Math.max(0, t.progress!)) : 0 };
      }
      const parts = children.map(span);
      const s = parts.reduce((m, p) => Math.min(m, p.s), Infinity);
      const e = parts.reduce((m, p) => Math.max(m, p.e), -Infinity);
      const total = parts.reduce((a, p) => a + (p.e - p.s + 1), 0);
      const done = parts.reduce((a, p) => a + (p.e - p.s + 1) * p.p, 0);
      return { s, e, p: total ? done / total : 0 };
    };

    const out: TngGanttRow[] = [];
    const walk = (list: TngGanttTask[], depth: number): void => {
      for (const t of list) {
        const sp = span(t);
        const group = !!kids.get(t.id)?.length;
        const expanded = !collapsed.has(t.id);
        out.push({ task: t, id: t.id, index: out.length, depth, s: sp.s, e: sp.e, progress: sp.p, group, expanded });
        if (group && expanded) walk(kids.get(t.id)!, depth + 1);
      }
    };
    walk(kids.get(undefined) ?? [], 0);
    return out;
  });

  /** Visible range, from the committed task dates (not the drag draft, so the axis does not jump). */
  private readonly range = computed(() => {
    const tasks = this.tasks();
    const scale = this.scale();
    // A task with an unparsable date has no place on the axis; it must not blank the whole chart.
    const starts = tasks.map((t) => toDay(t.start)).filter(Number.isFinite);
    const ends = tasks.map((t) => toDay(t.end ?? t.start)).filter(Number.isFinite);
    let o = (starts.length ? starts.reduce((m, v) => Math.min(m, v), Infinity) : this.today) - 7;
    let e = (ends.length ? ends.reduce((m, v) => Math.max(m, v), -Infinity) : this.today + 30) + 14;
    if (scale === 'month') {
      const a = new Date(o * DAY);
      const b = new Date(e * DAY);
      o = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1) / DAY;
      e = Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + 1, 0) / DAY;
    } else if (scale === 'week') {
      o -= (dow(o) + 6) % 7;
      const n = e - o + 1;
      e += (7 - (n % 7)) % 7;
    }
    return { o, n: e - o + 1 };
  });

  protected readonly width = computed(() => this.range().n * this.dayWidth());

  protected readonly head = computed(() => {
    const { o, n } = this.range();
    const dw = this.dayWidth();
    const scale = this.scale();
    const formats = new Map<string, Intl.DateTimeFormat>();
    const fmt = (day: number, opts: Intl.DateTimeFormatOptions): string => {
      const k = JSON.stringify(opts);
      let f = formats.get(k);
      if (!f) formats.set(k, (f = new Intl.DateTimeFormat(this.locale(), { ...opts, timeZone: 'UTC' })));
      return f.format(new Date(day * DAY));
    };

    const group = (key: (d: number) => string, label: (d: number) => string): Segment[] => {
      const segs: Segment[] = [];
      let cur = '';
      for (let d = o; d < o + n; d++) {
        const k = key(d);
        if (k !== cur) {
          segs.push({ label: label(d), x: (d - o) * dw, w: 0 });
          cur = k;
        }
        const last = segs[segs.length - 1];
        last.w += dw;
      }
      return segs;
    };
    const ym = (d: number): string => {
      const x = new Date(d * DAY);
      return `${x.getUTCFullYear()}-${x.getUTCMonth()}`;
    };

    if (scale === 'month') {
      return {
        top: group((d) => String(new Date(d * DAY).getUTCFullYear()), (d) => fmt(d, { year: 'numeric' })),
        bottom: group(ym, (d) => fmt(d, { month: 'short' })),
      };
    }
    const top = group(ym, (d) => fmt(d, { month: 'long', year: 'numeric' }));
    const bottom: Segment[] = [];
    const step = scale === 'week' ? 7 : 1;
    for (let d = o; d < o + n; d += step) {
      bottom.push({
        label: fmt(d, { day: 'numeric' }),
        sub: scale === 'day' ? fmt(d, { weekday: 'narrow' }) : undefined,
        x: (d - o) * dw,
        w: step * dw,
      });
    }
    return { top, bottom };
  });

  protected readonly weekends = computed<number[]>(() => {
    if (this.scale() === 'month') return [];
    const { o, n } = this.range();
    const dw = this.dayWidth();
    const xs: number[] = [];
    for (let d = o; d < o + n; d++) if (dow(d) === 0 || dow(d) === 6) xs.push((d - o) * dw);
    return xs;
  });

  protected readonly todayX = computed<number | null>(() => {
    const { o, n } = this.range();
    return this.today >= o && this.today < o + n ? (this.today - o + 0.5) * this.dayWidth() : null;
  });

  protected readonly bars = computed<Bar[]>(() => {
    const { o } = this.range();
    const dw = this.dayWidth();
    const rh = this.rowHeight();
    const bh = Math.round(rh * 0.5);
    return this.rows().map((row) => {
      const y = row.index * rh + (rh - (row.task.milestone ? 18 : bh)) / 2;
      return row.task.milestone
        ? { row, x: (row.s - o + 0.5) * dw - 9, w: 18, y }
        : { row, x: (row.s - o) * dw, w: (row.e - row.s + 1) * dw, y };
    });
  });

  protected readonly links = computed<Link[]>(() => {
    const byId = new Map(this.bars().map((b) => [b.row.id, b]));
    const rh = this.rowHeight();
    const out: Link[] = [];
    for (const to of this.bars()) {
      for (const dep of to.row.task.dependsOn ?? []) {
        const from = byId.get(dep);
        if (!from) continue;
        const x1 = from.x + from.w;
        const y1 = from.row.index * rh + rh / 2;
        const x2 = to.x;
        const y2 = to.row.index * rh + rh / 2;
        const d =
          x2 >= x1 + 12
            ? `M${x1} ${y1} H${x1 + 6} V${y2} H${x2}`
            : `M${x1} ${y1} H${x1 + 6} V${y1 + (y2 > y1 ? 1 : -1) * (rh / 2)} H${x2 - 6} V${y2} H${x2}`;
        out.push({ d, key: `${dep}>${to.row.id}` });
      }
    }
    return out;
  });

  constructor() {
    afterNextRender(() => this.scrollToToday());
  }

  /** Scrolls the timeline so today is near the left edge (or the start, if today is outside the range). */
  scrollToToday(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    const x = this.todayX();
    el.scrollTo?.({ left: x === null ? 0 : Math.max(0, x - 120), behavior: 'smooth' });
  }

  private readonly dateFormat = computed(() => new Intl.DateTimeFormat(this.locale(), { dateStyle: 'medium', timeZone: 'UTC' }));

  protected label(r: TngGanttRow): string {
    if (!Number.isFinite(r.s) || !Number.isFinite(r.e)) return r.task.name;
    const fmt = this.dateFormat();
    const f = (d: number): string => fmt.format(new Date(d * DAY));
    const when = r.task.milestone ? f(r.s) : this.i18n.tr('tng.gantt.dateRange', '{start} to {end}', { start: f(r.s), end: f(r.e) });
    return `${r.task.name}, ${when}${r.task.milestone ? '' : `, ${Math.round(r.progress)}%`}`;
  }

  protected select(r: TngGanttRow): void {
    this.selected.set(r.id);
    this.taskClick.emit(r.task);
  }

  protected toggle(r: TngGanttRow, e: Event): void {
    e.stopPropagation();
    this.collapsed.update((s) => {
      const next = new Set(s);
      if (next.has(r.id)) next.delete(r.id);
      else next.add(r.id);
      return next;
    });
  }

  protected down(e: PointerEvent, row: TngGanttRow, mode: Drag['mode']): void {
    if (this.readonly() || row.group || e.button !== 0) return;
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is no longer active; dragging still works without capture */
    }
    this.drag.set({ row, mode, x0: e.clientX, s0: row.s, e0: row.e, moved: false });
  }

  protected move(e: PointerEvent): void {
    const d = this.drag();
    if (!d) return;
    const delta = Math.round((e.clientX - d.x0) / this.dayWidth());
    let s = d.s0;
    let en = d.e0;
    if (d.mode === 'move') {
      s += delta;
      en += delta;
    } else if (d.mode === 'start') {
      s = Math.min(d.s0 + delta, d.e0);
    } else {
      en = Math.max(d.e0 + delta, d.s0);
    }
    d.moved = delta !== 0;
    this.draft.set({ id: d.row.id, s, e: en });
  }

  protected up(e: PointerEvent): void {
    const d = this.drag();
    const draft = this.draft();
    if (!d) return;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    this.cancel();
    if (draft && (draft.s !== d.s0 || draft.e !== d.e0)) this.commit(d.row.task, draft.s, draft.e);
  }

  protected cancel(): void {
    this.drag.set(null);
    this.draft.set(null);
  }

  protected key(e: KeyboardEvent, row: TngGanttRow): void {
    if (e.key === 'Escape' && this.drag()) {
      this.cancel();
      return;
    }
    if (this.readonly() || row.group) return;
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    if (e.shiftKey) this.commit(row.task, row.s, Math.max(row.s, row.e + step));
    else this.commit(row.task, row.s + step, row.e + step);
  }

  private commit(task: TngGanttTask, s: number, e: number): void {
    const start = fromDay(s, task.start);
    const end = fromDay(e, task.end ?? task.start);
    this.tasks.update((list) => list.map((t) => (t.id === task.id ? { ...t, start, end } : t)));
    this.taskChange.emit({ task: { ...task, start, end }, start, end });
  }
}
