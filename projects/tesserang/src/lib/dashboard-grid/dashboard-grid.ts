import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import {
  TngDashboardItem,
  tngGridCompact,
  tngGridEqual,
  tngGridMove,
  tngGridPlace,
  tngGridRestore,
  tngGridResize,
  tngGridRows,
  tngGridSerialize,
} from './dashboard-grid-engine';

/** Template context of a dashboard widget: `let-item` is the widget, `editing` tells whether the grid is in edit mode. */
export interface TngDashboardWidgetContext {
  /** The widget's layout entry. */
  $implicit: TngDashboardItem;
  /** The widget's layout entry (same as `$implicit`). */
  item: TngDashboardItem;
  /** True while the grid is in edit mode. */
  editing: boolean;
}

/** Every text the dashboard grid speaks or shows; `{title}`, `{x}`, `{y}`, `{w}` and `{h}` are replaced. */
export interface TngDashboardTexts {
  /** Accessible name of the whole grid. */
  gridLabel: string;
  /** Name of a widget that has no `title`. */
  untitled: string;
  /** Accessible name of the remove button. */
  remove: string;
  /** Description read with each widget in edit mode. */
  hint: string;
  /** Announced when move mode starts. */
  moveStart: string;
  /** Announced after each arrow key move. */
  moved: string;
  /** Announced after each Shift and arrow key resize. */
  resized: string;
  /** Announced when a key press cannot change anything. */
  blocked: string;
  /** Announced when the widget is dropped. */
  dropped: string;
  /** Announced when move mode is cancelled. */
  cancelled: string;
  /** Announced when a widget is removed. */
  removed: string;
  /** Announced when a widget is added. */
  added: string;
}

const DEFAULT_TEXTS: TngDashboardTexts = {
  gridLabel: 'Dashboard',
  untitled: 'Widget',
  remove: 'Remove {title}',
  hint: 'Press Space or Enter to move this widget with the arrow keys; hold Shift to resize.',
  moveStart: '{title} picked up at column {x}, row {y}. Arrow keys move, Shift with arrow keys resizes, Space or Enter drops, Escape cancels.',
  moved: '{title} at column {x}, row {y}.',
  resized: '{title} is now {w} columns by {h} rows.',
  blocked: '{title} cannot go further.',
  dropped: '{title} placed at column {x}, row {y}, {w} columns by {h} rows.',
  cancelled: 'Cancelled. {title} is back at column {x}, row {y}.',
  removed: '{title} removed.',
  added: '{title} added.',
};

/**
 * Marks an `ng-template` as the content of the widget with that id. The id `*` is the fallback for widgets without their own template.
 *
 * @example
 * ```html
 * <ng-template tngDashboardWidget="sales" let-item>Sales chart</ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[tngDashboardWidget]' })
export class TngDashboardWidgetDef {
  /** Id of the widget this template renders. */
  readonly id = input.required<string | number>({ alias: 'tngDashboardWidget' });
  /** @internal */
  readonly template = inject<TemplateRef<TngDashboardWidgetContext>>(TemplateRef);
}

type Dir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const DIRS: Dir[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

interface Active {
  id: string | number;
  mode: 'move' | 'resize';
  via: 'pointer' | 'keyboard';
  start: TngDashboardItem;
  base: TngDashboardItem[];
  dir?: Dir;
  px: number;
  py: number;
  dx: number;
  dy: number;
  cellW: number;
  cellH: number;
  rtl: boolean;
  pointerId: number;
}

let uid = 0;

/**
 * A grid of widgets you can drag and resize. Bind `[(layout)]` to a list of `{ id, x, y, w, h }` cells (12 columns by
 * default), give each widget a template with `tngDashboardWidget`, and switch `[(editing)]` on to arrange them. Widgets
 * snap to cells, push others down (or compact upwards), and work by keyboard: focus a widget, press Space or Enter, move
 * with the arrow keys, resize with Shift and the arrows, drop with Space or Enter, cancel with Escape. Narrow containers
 * show a single column in reading order. The layout maths is exported as pure functions (`tngGridMove` and friends).
 *
 *     <tng-dashboard-grid [(layout)]="layout" [editing]="true"><ng-template tngDashboardWidget="a">A</ng-template></tng-dashboard-grid>
 *
 * @example
 * ```html
 * <tng-dashboard-grid [(layout)]="layout" [(editing)]="editing" [rowHeight]="72">
 *   <ng-template tngDashboardWidget="sales" let-item>Sales</ng-template>
 *   <ng-template tngDashboardWidget="orders">Orders</ng-template>
 * </tng-dashboard-grid>
 * ```
 */
@Component({
  selector: 'tng-dashboard-grid',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './dashboard-grid.scss',
  host: {
    '[class]': '"tng-dgrid" + (stacked() ? " tng-dgrid--stacked" : "") + (editing() ? " tng-dgrid--editing" : "") + (active() ? " tng-dgrid--busy" : "")',
    '[style.--tng-dgrid-cols]': 'cols()',
    '[style.--tng-dgrid-gap.px]': 'gap()',
    '[style.--tng-dgrid-row.px]': 'rowHeight()',
  },
  template: `
    <div class="tng-dgrid__canvas" role="group" [attr.aria-label]="t().gridLabel" [style.height.px]="canvasHeight()">
      @for (it of ordered(); track it.id) {
        <div
          class="tng-dgrid__item"
          role="group"
          [class.tng-dgrid__item--dragging]="isFollowing(it.id)"
          [class.tng-dgrid__item--active]="active()?.id === it.id"
          [class.tng-dgrid__item--locked]="it.locked"
          [attr.data-tng-id]="it.id"
          [attr.aria-label]="label(it)"
          [attr.aria-describedby]="canEdit() && !it.locked ? hintId : null"
          [attr.aria-roledescription]="canEdit() && !it.locked ? roleText() : null"
          [attr.tabindex]="canEdit() && !it.locked ? 0 : null"
          [style.--tng-x]="rect(it).x"
          [style.--tng-y]="rect(it).y"
          [style.--tng-w]="rect(it).w"
          [style.--tng-h]="rect(it).h"
          [style.transform]="followTransform(it.id)"
          (keydown)="onKey($event, it)"
          (focusout)="onFocusOut($event, it)"
        >
          <div class="tng-dgrid__body">
            @if (templateFor(it.id); as tpl) {
              <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: it, item: it, editing: editing() }" />
            } @else {
              {{ label(it) }}
            }
          </div>
          @if (canEdit() && !it.locked) {
            <div class="tng-dgrid__tools">
              <span class="tng-dgrid__grip" aria-hidden="true" (pointerdown)="onPointerDown($event, it, 'move')" (pointermove)="onPointerMove($event)" (pointerup)="onPointerUp($event)" (pointercancel)="onPointerCancel($event)">
                <svg viewBox="0 0 16 16" width="16" height="16" focusable="false"><path fill="currentColor" d="M5 3h2v2H5zm4 0h2v2H9zM5 7h2v2H5zm4 0h2v2H9zM5 11h2v2H5zm4 0h2v2H9z" /></svg>
              </span>
              @if (removable()) {
                <button type="button" class="tng-dgrid__remove" [attr.aria-label]="fmt(t().remove, it)" (click)="removeWidget(it.id)">
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M4 4l8 8M12 4l-8 8" /></svg>
                </button>
              }
            </div>
            @for (d of dirs; track d) {
              <span
                class="tng-dgrid__resize tng-dgrid__resize--{{ d }}"
                aria-hidden="true"
                (pointerdown)="onPointerDown($event, it, 'resize', d)"
                (pointermove)="onPointerMove($event)"
                (pointerup)="onPointerUp($event)"
                (pointercancel)="onPointerCancel($event)"
              ></span>
            }
          }
        </div>
      }
      @if (placeholder(); as p) {
        <div class="tng-dgrid__placeholder" aria-hidden="true" [style.--tng-x]="p.x" [style.--tng-y]="p.y" [style.--tng-w]="p.w" [style.--tng-h]="p.h"></div>
      }
    </div>
    <span class="tng-dgrid__sr" [id]="hintId">{{ t().hint }}</span>
    <span class="tng-dgrid__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</span>
  `,
})
export class TngDashboardGrid {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  /** The widgets and where they are. Updated when a drag, resize, add or remove finishes. */
  readonly layout = model<TngDashboardItem[]>([]);
  /** Edit mode: widgets can be dragged, resized and removed. Off means read-only. */
  readonly editing = model(false);
  /** Number of columns. */
  readonly columns = input(12, { transform: numberAttribute });
  /** Height of one row in px. */
  readonly rowHeight = input(80, { transform: numberAttribute });
  /** Space between cells in px. */
  readonly gap = input(12, { transform: numberAttribute });
  /** Let widgets float up into free space (on) or stay where they are put and only get pushed down (off). */
  readonly compact = input(true, { transform: booleanAttribute });
  /** Container width in px below which the grid becomes one column in reading order (edit mode is off there). Use 0 to never stack. */
  readonly breakpoint = input(560, { transform: numberAttribute });
  /** Show a remove button on each widget in edit mode. */
  readonly removable = input(true, { transform: booleanAttribute });
  /** localStorage key to save the layout under after every change and restore it on load. Leave empty to not persist. */
  readonly storageKey = input('');
  /** Overrides for every text (labels and announcements). */
  readonly texts = input<Partial<TngDashboardTexts>>({});
  /** Emits the id of a widget after it was removed. */
  readonly widgetRemoved = output<string | number>();

  /** Widget templates declared inside the grid. */
  readonly widgetDefs = contentChildren(TngDashboardWidgetDef);

  protected readonly hintId = `tng-dgrid-hint-${++uid}`;
  protected readonly dirs = DIRS;
  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngDashboardTexts>(() => {
    const user = this.texts() as Record<string, string | undefined>;
    const out: Record<string, string> = {};
    for (const [k, en] of Object.entries(DEFAULT_TEXTS)) out[k] = tngText(this.i18n, 'tng.dashboardGrid.texts.' + k, user[k], en);
    return { ...DEFAULT_TEXTS, ...this.texts(), ...out } as TngDashboardTexts;
  });
  protected readonly roleText = computed(() => tngText(this.i18n, 'tng.dashboardGrid.movableWidget', undefined, 'movable widget'));
  protected readonly announcement = signal('');
  protected readonly active = signal<Active | null>(null);
  private readonly draft = signal<TngDashboardItem[] | null>(null);
  private readonly width = signal(0);

  protected readonly cols = computed(() => Math.max(1, Math.min(1000, Math.trunc(this.columns()) || 12)));
  /** Whether the container is narrower than the breakpoint, so widgets are stacked. */
  readonly stacked = computed(() => this.breakpoint() > 0 && this.width() > 0 && this.width() < this.breakpoint());
  protected readonly canEdit = computed(() => this.editing() && !this.stacked());

  /** The cleaned, overlap-free layout that is shown. */
  private readonly base = computed(() => tngGridCompact(this.layout(), this.cols(), this.compact()));
  private readonly view = computed(() => this.draft() ?? this.base());
  private readonly templates = computed(() => new Map(this.widgetDefs().map((d) => [String(d.id()), d.template])));

  protected readonly ordered = computed(() => {
    const list = this.base();
    if (!this.stacked()) return list;
    return [...list].sort((a, b) => a.y - b.y || a.x - b.x);
  });

  protected readonly canvasHeight = computed(() => {
    if (this.stacked()) return null;
    const rows = tngGridRows(this.view());
    return rows > 0 ? rows * (this.rowHeight() + this.gap()) - this.gap() : 0;
  });

  protected readonly placeholder = computed(() => {
    const a = this.active();
    if (!a || a.via !== 'pointer' || a.mode !== 'move') return null;
    return this.view().find((i) => i.id === a.id) ?? null;
  });

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      this.width.set(el.clientWidth);
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => this.width.set(el.clientWidth));
        ro.observe(el);
        this.destroyRef.onDestroy(() => ro.disconnect());
      }
      const key = this.storageKey();
      if (key) {
        try {
          const saved = localStorage.getItem(key);
          if (saved) this.layout.set(tngGridRestore(saved, this.cols(), this.compact()));
        } catch {
          /* storage unavailable */
        }
      }
    });
  }

  // ---------------------------------------------------------------- public API

  /**
   * Adds a widget in the first free spot (or at its `x` and `y`). Returns false when the id is already used or empty.
   */
  addWidget(item: Partial<TngDashboardItem> & { id: string | number }): boolean {
    const before = this.base();
    const next = tngGridPlace(before, item, this.cols(), this.compact());
    if (next.length === before.length) return false;
    this.commit(next);
    const added = next.find((i) => i.id === item.id)!;
    this.say(this.t().added, added);
    return true;
  }

  /** Removes a widget by id. Returns false when there is no such widget. */
  removeWidget(id: string | number): boolean {
    const before = this.base();
    const gone = before.find((i) => i.id === id);
    if (!gone) return false;
    this.cancelInteraction();
    this.commit(tngGridCompact(before.filter((i) => i.id !== id), this.cols(), this.compact()));
    this.say(this.t().removed, gone);
    this.widgetRemoved.emit(id);
    return true;
  }

  /** The layout as a JSON string for saving. */
  serialize(): string {
    return tngGridSerialize(this.base());
  }

  /** Loads a saved layout (JSON string or array); bad data is repaired or dropped. */
  restore(data: unknown): void {
    this.cancelInteraction();
    this.commit(tngGridRestore(data, this.cols(), this.compact()));
  }

  // ---------------------------------------------------------------- template helpers

  protected templateFor(id: string | number): TemplateRef<TngDashboardWidgetContext> | undefined {
    const map = this.templates();
    return map.get(String(id)) ?? map.get('*');
  }

  protected label(it: TngDashboardItem): string {
    return it.title || `${this.t().untitled} ${it.id}`;
  }

  protected fmt(template: string, it: TngDashboardItem): string {
    const sizes: Record<string, string> = { title: this.label(it), x: String(it.x + 1), y: String(it.y + 1), w: String(it.w), h: String(it.h) };
    return template.replace(/\{(title|x|y|w|h)\}/g, (_, k: string) => sizes[k]);
  }

  /** Rectangle drawn for a widget: its live position, or where it started while a pointer drag carries it. */
  protected rect(it: TngDashboardItem): TngDashboardItem {
    const a = this.active();
    if (a && a.via === 'pointer' && a.mode === 'move' && a.id === it.id) return a.start;
    return this.view().find((i) => i.id === it.id) ?? it;
  }

  protected isFollowing(id: string | number): boolean {
    const a = this.active();
    return !!a && a.via === 'pointer' && a.mode === 'move' && a.id === id;
  }

  protected followTransform(id: string | number): string | null {
    const a = this.active();
    if (!a || !this.isFollowing(id)) return null;
    return `translate(${a.dx}px, ${a.dy}px)`;
  }

  // ---------------------------------------------------------------- pointer

  protected onPointerDown(e: PointerEvent, it: TngDashboardItem, mode: 'move' | 'resize', dir?: Dir): void {
    if (e.button !== 0 || !this.canEdit() || it.locked || this.active()) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
    const canvas = this.host.nativeElement.querySelector('.tng-dgrid__canvas') as HTMLElement;
    const width = canvas.getBoundingClientRect().width || 1;
    const cols = this.cols();
    const gap = this.gap();
    const base = this.base();
    this.active.set({
      id: it.id,
      mode,
      via: 'pointer',
      start: base.find((i) => i.id === it.id) ?? it,
      base,
      dir,
      px: e.clientX,
      py: e.clientY,
      dx: 0,
      dy: 0,
      cellW: (width + gap) / cols,
      cellH: this.rowHeight() + gap,
      rtl: getComputedStyle(this.host.nativeElement).direction === 'rtl',
      pointerId: e.pointerId,
    });
    this.draft.set(base);
  }

  protected onPointerMove(e: PointerEvent): void {
    const a = this.active();
    if (!a || a.via !== 'pointer' || e.pointerId !== a.pointerId) return;
    const dx = e.clientX - a.px;
    const dy = e.clientY - a.py;
    const cx = Math.round(dx / a.cellW) * (a.rtl ? -1 : 1);
    const cy = Math.round(dy / a.cellH);
    const s = a.start;
    let next: TngDashboardItem[];
    if (a.mode === 'move') {
      next = tngGridMove(a.base, a.id, s.x + cx, s.y + cy, this.cols(), this.compact());
      this.active.set({ ...a, dx, dy });
    } else {
      const dir = a.dir!;
      const minW = s.minW ?? 1;
      const maxW = s.maxW ?? this.cols();
      const minH = s.minH ?? 1;
      const maxH = s.maxH ?? 1000;
      let x = s.x;
      let y = s.y;
      let w = s.w;
      let h = s.h;
      if (dir.includes('e')) w = Math.min(maxW, Math.max(minW, s.w + cx));
      if (dir.includes('w')) {
        w = Math.min(maxW, Math.max(minW, s.w - cx));
        x = s.x + s.w - w;
        if (x < 0) {
          x = 0;
          w = s.x + s.w;
        }
      }
      if (dir.includes('s')) h = Math.min(maxH, Math.max(minH, s.h + cy));
      if (dir.includes('n')) {
        h = Math.min(maxH, Math.max(minH, s.h - cy));
        y = s.y + s.h - h;
        if (y < 0) {
          y = 0;
          h = s.y + s.h;
        }
      }
      next = tngGridResize(a.base, a.id, { x, y, w, h }, this.cols(), this.compact());
    }
    if (!tngGridEqual(next, this.draft() ?? [])) this.draft.set(next);
  }

  protected onPointerUp(e: PointerEvent): void {
    const a = this.active();
    if (!a || a.via !== 'pointer' || e.pointerId !== a.pointerId) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      /* not captured */
    }
    this.finish(true);
  }

  protected onPointerCancel(e: PointerEvent): void {
    const a = this.active();
    if (!a || e.pointerId !== a.pointerId) return;
    this.finish(false);
  }

  // ---------------------------------------------------------------- keyboard

  protected onFocusOut(e: FocusEvent, it: TngDashboardItem): void {
    const a = this.active();
    if (!a || a.via !== 'keyboard' || a.id !== it.id) return;
    const next = e.relatedTarget as Node | null;
    if (next && (e.currentTarget as HTMLElement).contains(next)) return;
    this.finish(false);
  }

  protected onKey(e: KeyboardEvent, it: TngDashboardItem): void {
    const a = this.active();
    if (a?.via === 'pointer') {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.finish(false);
      }
      return;
    }
    if (e.target !== e.currentTarget || !this.canEdit() || it.locked) return;
    const key = e.key;
    if (!a) {
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
        const base = this.base();
        const start = base.find((i) => i.id === it.id) ?? it;
        this.active.set({ id: it.id, mode: 'move', via: 'keyboard', start, base, px: 0, py: 0, dx: 0, dy: 0, cellW: 1, cellH: 1, rtl: false, pointerId: -1 });
        this.draft.set(base);
        this.say(this.t().moveStart, start);
      }
      return;
    }
    if (a.id !== it.id) return;
    if (key === 'Enter' || key === ' ') {
      e.preventDefault();
      this.finish(true);
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      this.finish(false);
      return;
    }
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const step: Record<string, [number, number]> = { ArrowLeft: [rtl ? 1 : -1, 0], ArrowRight: [rtl ? -1 : 1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = step[key];
    if (!d) return;
    e.preventDefault();
    const cur = this.view();
    const me = cur.find((i) => i.id === it.id)!;
    let next = e.shiftKey
      ? tngGridResize(cur, it.id, { w: me.w + d[0], h: me.h + d[1] }, this.cols(), this.compact())
      : tngGridMove(cur, it.id, me.x + d[0], me.y + d[1], this.cols(), this.compact());
    if (!e.shiftKey && d[1] !== 0 && this.compact() && this.sameRect(next, cur, it.id)) {
      // With compaction a single row step is undone at once, so reach for the next place that holds: past the neighbour.
      const reach = tngGridRows(cur) + me.h;
      for (let k = 2; k <= reach && this.sameRect(next, cur, it.id); k++) next = tngGridMove(cur, it.id, me.x, me.y + d[1] * k, this.cols(), this.compact());
    }
    const after = next.find((i) => i.id === it.id)!;
    if (tngGridEqual(next, cur) || this.sameRect(next, cur, it.id)) {
      this.say(this.t().blocked, me);
      return;
    }
    this.draft.set(next);
    this.say(e.shiftKey ? this.t().resized : this.t().moved, after);
  }

  // ---------------------------------------------------------------- internals

  private finish(apply: boolean): void {
    const a = this.active();
    const draft = this.draft();
    this.active.set(null);
    this.draft.set(null);
    if (!a) return;
    const result = draft && apply ? draft : a.base;
    const final = result.find((i) => i.id === a.id);
    if (apply && draft && !tngGridEqual(draft, a.base)) this.commit(draft);
    if (a.via === 'keyboard' && final) this.say(apply ? this.t().dropped : this.t().cancelled, apply ? final : a.start);
  }

  /** Whether the widget has the same rectangle in both layouts. */
  private sameRect(a: TngDashboardItem[], b: TngDashboardItem[], id: string | number): boolean {
    const p = a.find((i) => i.id === id);
    const q = b.find((i) => i.id === id);
    return !!p && !!q && p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h;
  }

  private cancelInteraction(): void {
    this.active.set(null);
    this.draft.set(null);
  }

  private commit(next: TngDashboardItem[]): void {
    this.layout.set(next);
    const key = this.storageKey();
    if (key && this.browser) {
      try {
        localStorage.setItem(key, tngGridSerialize(next));
      } catch {
        /* storage full or blocked */
      }
    }
  }

  private say(template: string, it: TngDashboardItem): void {
    const text = this.fmt(template, it);
    this.announcement.update((prev) => (prev === text ? text + String.fromCharCode(0xa0) : text));
  }
}
