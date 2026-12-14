import { NgTemplateOutlet } from '@angular/common';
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
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngLiveAnnouncer } from '../live-announcer/live-announcer';
import { tngUid } from '../overlay/overlay';
import {
  TNG_SORTABLE_MESSAGES,
  tngAutoScrollStep,
  tngMoveItem,
  tngSortableIndex,
  tngSortableKeys,
  tngSortableLabel,
  TngSortableItemContext,
  TngSortableMessages,
  TngSortableReorder,
} from './sortable-logic';

export * from './sortable-logic';

interface Entry<T> {
  key: string;
  item: T;
}

interface ViewEntry<T> extends Entry<T> {
  index: number;
  active: boolean;
  disabled: boolean;
  ctx: TngSortableItemContext<T>;
}

interface Active<T> {
  key: string;
  item: T;
  fromIndex: number;
  index: number;
  mode: 'pointer' | 'keyboard';
}

interface Pending {
  pointerId: number;
  pointerType: string;
  key: string;
  startX: number;
  startY: number;
  offX: number;
  offY: number;
  w: number;
  h: number;
  timer: ReturnType<typeof setTimeout> | null;
}

const NO_DRAG = 'button, a[href], input, select, textarea, [contenteditable="true"], [data-tng-no-drag]';

/**
 * A list you reorder by dragging with a mouse, finger or pen, or with the keyboard. Bind `[(items)]`; the list updates your array on drop
 * and emits `reordered` with the from and to indexes. Keyboard: focus an item, Space or Enter picks it up, the arrow keys move it, Space or
 * Enter drops it, Escape cancels; every step is spoken through `TngLiveAnnouncer`. Touch: with a drag handle the handle drags at once, without
 * one press and hold an item so a quick swipe still scrolls. The list scrolls by itself when you hold an item near an edge.
 *
 * @example
 * ```html
 * <tng-sortable-list [(items)]="tasks" [itemKey]="byId" [handle]="true" (reordered)="save($event)">
 *   <ng-template #item let-task>{{ task.title }}</ng-template>
 * </tng-sortable-list>
 * ```
 */
@Component({
  selector: 'tng-sortable-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  styleUrl: './sortable-list.scss',
  host: {
    class: 'tng-sortable',
    '[class.tng-sortable--horizontal]': 'direction() === "horizontal"',
    '[class.tng-sortable--dragging]': 'active()?.mode === "pointer"',
    '[class.tng-sortable--disabled]': 'disabled()',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerCancel($event)',
    '(lostpointercapture)': 'onPointerCancel($event)',
    '(touchmove)': 'onTouchMove($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <ul #list class="tng-sortable__list" role="list" [attr.aria-label]="ariaLabelText()">
      @for (v of view(); track v.key) {
        <li
          class="tng-sortable__item"
          data-tng-item
          [class.tng-sortable__item--placeholder]="v.active && active()?.mode === 'pointer'"
          [class.tng-sortable__item--grabbed]="v.active && active()?.mode === 'keyboard'"
          [class.tng-sortable__item--locked]="v.disabled"
          [attr.data-tng-active]="v.active ? '' : null"
          (dragstart)="$event.preventDefault()"
        >
          @if (handle()) {
            <div class="tng-sortable__row">
              <button
                type="button"
                class="tng-sortable__handle"
                data-tng-focus
                [attr.data-tng-key]="v.key"
                [disabled]="disabled()"
                [attr.aria-disabled]="v.disabled || null"
                [attr.tabindex]="v.key === roving() ? 0 : -1"
                [attr.aria-label]="handleLabelText() + ': ' + label()(v.item)"
                [attr.aria-roledescription]="roleDescriptionText()"
                [attr.aria-describedby]="id + '-help'"
                [attr.aria-pressed]="v.active && active()?.mode === 'keyboard' ? 'true' : null"
                (pointerdown)="onPointerDown($event, v)"
                (keydown)="onKey($event, v)"
                (focus)="focused.set(v.key)"
              >
                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <circle cx="5.5" cy="3.5" r="1.3" /><circle cx="10.5" cy="3.5" r="1.3" />
                  <circle cx="5.5" cy="8" r="1.3" /><circle cx="10.5" cy="8" r="1.3" />
                  <circle cx="5.5" cy="12.5" r="1.3" /><circle cx="10.5" cy="12.5" r="1.3" />
                </svg>
              </button>
              <div class="tng-sortable__body">
                <ng-container *ngTemplateOutlet="body; context: { $implicit: v }" />
              </div>
            </div>
          } @else {
            <div
              class="tng-sortable__row tng-sortable__row--target"
              role="group"
              data-tng-focus
              [attr.data-tng-key]="v.key"
              [attr.tabindex]="disabled() ? null : v.key === roving() ? 0 : -1"
              [attr.aria-roledescription]="disabled() || v.disabled ? null : roleDescriptionText()"
              [attr.aria-labelledby]="id + '-b-' + v.index"
              [attr.aria-describedby]="disabled() || v.disabled ? null : id + '-help'"
              [attr.aria-disabled]="disabled() || v.disabled || null"
              (pointerdown)="onPointerDown($event, v)"
              (keydown)="onKey($event, v)"
              (focus)="focused.set(v.key)"
            >
              <div class="tng-sortable__body" [id]="id + '-b-' + v.index">
                <ng-container *ngTemplateOutlet="body; context: { $implicit: v }" />
              </div>
            </div>
          }
        </li>
      }
    </ul>
    @if (ghost(); as g) {
      <div class="tng-sortable__ghost" aria-hidden="true" [style.width.px]="g.w" [style.height.px]="g.h" [style.transform]="'translate(' + g.x + 'px,' + g.y + 'px)'">
        <div class="tng-sortable__row tng-sortable__row--ghost">
          @if (handle()) {
            <span class="tng-sortable__handle">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><circle cx="5.5" cy="3.5" r="1.3" /><circle cx="10.5" cy="3.5" r="1.3" /><circle cx="5.5" cy="8" r="1.3" /><circle cx="10.5" cy="8" r="1.3" /><circle cx="5.5" cy="12.5" r="1.3" /><circle cx="10.5" cy="12.5" r="1.3" /></svg>
            </span>
          }
          <div class="tng-sortable__body">
            <ng-container *ngTemplateOutlet="body; context: { $implicit: g.entry }" />
          </div>
        </div>
      </div>
    }
    <span class="tng-sortable__sr" [id]="id + '-help'">{{ instructionsText() }}</span>

    <ng-template #body let-v>
      @if (itemTemplate(); as tpl) {
        <ng-container *ngTemplateOutlet="tpl; context: v.ctx" />
      } @else {
        <span class="tng-sortable__text">{{ label()(v.item) }}</span>
      }
    </ng-template>
  `,
})
export class TngSortableList<T = any> {
  /** The items in order. Updated when one is dropped at a new position, so it works with two-way binding. */
  readonly items = model<T[]>([]);
  /** Returns a stable unique key for an item; defaults to its `id` property or the item itself. Repeated keys are made unique automatically. */
  readonly itemKey = input<(item: T, index: number) => string | number>((item: any) => item?.id ?? item);
  /** Returns the text spoken for an item; defaults to its `title`, `name` or `label`, or the item as text. */
  readonly itemLabel = input<(item: T) => string>(tngSortableLabel);
  /** `vertical` (default) or `horizontal`. A horizontal list is one scrolling row. */
  readonly direction = input<'vertical' | 'horizontal'>('vertical');
  /** Shows a drag handle on every item and starts a drag only from it; without it the whole item drags. */
  readonly handle = input(false, { transform: booleanAttribute });
  /** Turns reordering off. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Returns true for an item that cannot be picked up. Other items can still move past it. */
  readonly itemDisabled = input<(item: T) => boolean>(() => false);
  /** Announces moves through the live announcer. */
  readonly announce = input(true, { transform: booleanAttribute });
  /** Milliseconds a touch must be held on an item (without a handle) before it is picked up. */
  readonly longPress = input(240, { transform: numberAttribute });
  /** Accessible name of the list. */
  readonly ariaLabel = input('Sortable list');
  /** Role description read for an item or handle. */
  readonly roleDescription = input('sortable item');
  /** Accessible name of the drag handle, followed by the item label. */
  readonly handleLabel = input('Drag to reorder');
  /** Keyboard instructions read for every item. */
  readonly instructions = input('Press Space or Enter to pick up this item, then use the arrow keys to move it and Space or Enter to drop it. Escape cancels.');
  /** Replaces any of the spoken texts (for translation). */
  readonly messages = input<Partial<TngSortableMessages>>({});
  /** Template of an item; context: `$implicit` (item), `index`, `count`, `dragging`, `first`, `last`. */
  readonly itemTemplate = contentChild<TemplateRef<TngSortableItemContext<T>>>('item');

  /** Emits after an item was dropped at a new position, with the item and its from and to indexes. */
  readonly reordered = output<TngSortableReorder<T>>();

  protected readonly id = tngUid('tng-sortable');
  protected readonly active = signal<Active<T> | null>(null);
  protected readonly ghost = signal<{ x: number; y: number; w: number; h: number; entry: ViewEntry<T> } | null>(null);
  protected readonly focused = signal<string | null>(null);
  protected readonly label = computed(() => this.itemLabel());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly announcer = inject(TngLiveAnnouncer);
  private readonly i18n = inject(TngI18n);
  protected readonly ariaLabelText = computed(() => tngText(this.i18n, 'tng.sortableList.ariaLabel', this.ariaLabel(), 'Sortable list'));
  protected readonly roleDescriptionText = computed(() => tngText(this.i18n, 'tng.sortableList.roleDescription', this.roleDescription(), 'sortable item'));
  protected readonly handleLabelText = computed(() => tngText(this.i18n, 'tng.sortableList.handleLabel', this.handleLabel(), 'Drag to reorder'));
  protected readonly instructionsText = computed(() =>
    tngText(
      this.i18n,
      'tng.sortableList.instructions',
      this.instructions(),
      'Press Space or Enter to pick up this item, then use the arrow keys to move it and Space or Enter to drop it. Escape cancels.',
    ),
  );
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private pending: Pending | null = null;
  private pointerId = -1;
  private offX = 0;
  private offY = 0;
  private px = 0;
  private py = 0;
  private raf = 0;
  private dirty = false;
  private scroller: HTMLElement | null = null;

  /** Items with their unique keys. */
  private readonly entries = computed<Entry<T>[]>(() => {
    const items = this.items() ?? [];
    const keys = tngSortableKeys(items, this.itemKey());
    return items.map((item, i) => ({ key: keys[i], item }));
  });

  private readonly keyIndex = computed(() => {
    const m = new Map<string, number>();
    this.entries().forEach((e, i) => m.set(e.key, i));
    return m;
  });

  /** The list with the move in progress applied. */
  protected readonly view = computed<ViewEntry<T>[]>(() => {
    const entries = this.entries();
    const a = this.active();
    const list = a ? tngMoveItem(entries, a.fromIndex, a.index) : entries;
    const n = list.length;
    const locked = this.itemDisabled();
    return list.map((e, i) => {
      const active = !!a && a.key === e.key;
      return {
        ...e,
        index: i,
        active,
        disabled: locked(e.item),
        ctx: { $implicit: e.item, index: i, count: n, dragging: active, first: i === 0, last: i === n - 1 },
      };
    });
  });

  /** Item that takes part in the tab order (roving tabindex). */
  protected readonly roving = computed(() => {
    const k = this.focused();
    if (k != null && this.keyIndex().has(k)) return k;
    return this.entries()[0]?.key ?? null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.cancelPending();
      if (this.raf) cancelAnimationFrame(this.raf);
      this.releaseCapture();
    });
    // a move in progress ends when the item disappears from the list
    effect(() => {
      const a = this.active();
      const has = a ? this.keyIndex().has(a.key) : true;
      if (a && !has) untracked(() => this.abort());
    });
  }

  /**
   * Moves the item at `from` to `to` without dragging (for "move up" buttons). Updates `items`, emits `reordered` and announces it.
   * Returns false when nothing changed.
   */
  moveItem(from: number, to: number): boolean {
    const items = this.items() ?? [];
    if (!Number.isInteger(from) || from < 0 || from >= items.length) return false;
    const target = Math.max(0, Math.min(items.length - 1, Math.trunc(to)));
    if (target === from) return false;
    const next = tngMoveItem(items, from, target);
    this.items.set(next);
    this.reordered.emit({ item: items[from], from, to: target, items: next });
    this.say('dropped', items[from], target, next.length, true);
    return true;
  }

  // ---- pointer ----------------------------------------------------------------------------------------------

  protected onPointerDown(e: PointerEvent, v: ViewEntry<T>): void {
    if (this.disabled() || v.disabled || this.active() || this.pending || !e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const current = e.currentTarget as HTMLElement;
    const inner = (e.target as HTMLElement).closest(NO_DRAG);
    if (inner && inner !== current && current.contains(inner)) return;
    const li = current.closest<HTMLElement>('[data-tng-item]') ?? current;
    const r = li.getBoundingClientRect();
    this.pending = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      key: v.key,
      startX: e.clientX,
      startY: e.clientY,
      offX: e.clientX - r.left,
      offY: e.clientY - r.top,
      w: r.width,
      h: r.height,
      timer: null,
    };
    this.px = e.clientX;
    this.py = e.clientY;
    if (e.pointerType === 'touch' && !this.handle()) {
      this.pending.timer = setTimeout(() => this.startPointerDrag(), Math.max(0, this.longPress()));
    }
  }

  protected onPointerMove(e: PointerEvent): void {
    const p = this.pending;
    if (p && e.pointerId === p.pointerId) {
      this.px = e.clientX;
      this.py = e.clientY;
      const dist = Math.hypot(e.clientX - p.startX, e.clientY - p.startY);
      if (p.pointerType === 'touch' && !this.handle()) {
        if (dist > 10) this.cancelPending();
      } else if (dist >= 4) {
        this.startPointerDrag();
      }
      return;
    }
    const a = this.active();
    if (!a || a.mode !== 'pointer' || e.pointerId !== this.pointerId) return;
    this.px = e.clientX;
    this.py = e.clientY;
    this.dirty = true;
    const g = this.ghost();
    if (g) this.ghost.set({ ...g, x: this.px - this.offX, y: this.py - this.offY });
  }

  protected onPointerUp(e: PointerEvent): void {
    if (this.pending && e.pointerId === this.pending.pointerId) {
      this.cancelPending();
      return;
    }
    const a = this.active();
    if (a?.mode === 'pointer' && e.pointerId === this.pointerId) this.finish(true);
  }

  protected onPointerCancel(e: PointerEvent): void {
    if (this.pending && e.pointerId === this.pending.pointerId) this.cancelPending();
    const a = this.active();
    if (a?.mode === 'pointer' && e.pointerId === this.pointerId) this.finish(false);
  }

  protected onTouchMove(e: TouchEvent): void {
    if (this.active()?.mode === 'pointer' && e.cancelable) e.preventDefault();
  }

  protected onFocusOut(e: FocusEvent): void {
    const a = this.active();
    const to = e.relatedTarget as Node | null;
    if (a?.mode === 'keyboard' && to && !this.host.nativeElement.contains(to)) this.finish(false);
  }

  private cancelPending(): void {
    if (this.pending?.timer) clearTimeout(this.pending.timer);
    this.pending = null;
  }

  private startPointerDrag(): void {
    const p = this.pending;
    this.cancelPending();
    if (!p || this.active()) return;
    const at = this.keyIndex().get(p.key);
    if (at === undefined) return;
    const entry = this.view()[at];
    this.pointerId = p.pointerId;
    this.offX = p.offX;
    this.offY = p.offY;
    this.active.set({ key: p.key, item: entry.item, fromIndex: at, index: at, mode: 'pointer' });
    this.ghost.set({ x: this.px - p.offX, y: this.py - p.offY, w: p.w, h: p.h, entry: { ...entry, active: true, ctx: { ...entry.ctx, dragging: true } } });
    this.focused.set(p.key);
    this.scroller = this.findScroller();
    try {
      this.host.nativeElement.setPointerCapture?.(p.pointerId);
    } catch {
      /* the pointer may already be gone */
    }
    this.loop();
  }

  private releaseCapture(): void {
    if (this.pointerId < 0) return;
    try {
      const el = this.host.nativeElement;
      if (el.hasPointerCapture?.(this.pointerId)) el.releasePointerCapture(this.pointerId);
    } catch {
      /* already released */
    }
    this.pointerId = -1;
  }

  private horizontal(): boolean {
    return this.direction() === 'horizontal';
  }

  private isRtl(): boolean {
    return typeof getComputedStyle === 'function' && getComputedStyle(this.host.nativeElement).direction === 'rtl';
  }

  /** Index the dragged item gets for the pointer position, found by a binary search over the other items' centres. */
  private locate(): number {
    const ul = this.list()?.nativeElement;
    const a = this.active();
    if (!ul || !a) return -1;
    const els = ul.children;
    const ph = ul.querySelector(':scope > [data-tng-active]');
    const at = ph ? Array.prototype.indexOf.call(els, ph) : -1;
    if (at < 0) return -1;
    const horizontal = this.horizontal();
    const pos = horizontal ? this.px : this.py;
    return tngSortableIndex(
      els.length - 1,
      (i) => {
        const r = els[i < at ? i : i + 1].getBoundingClientRect();
        return horizontal ? r.left + r.width / 2 : r.top + r.height / 2;
      },
      pos,
      horizontal && this.isRtl(),
    );
  }

  private updateTarget(): void {
    const a = this.active();
    if (!a || a.mode !== 'pointer') return;
    const index = this.locate();
    if (index >= 0 && index !== a.index) this.active.set({ ...a, index });
  }

  /** The nearest ancestor (or the list itself) that scrolls along the drag axis. */
  private findScroller(): HTMLElement | null {
    const horizontal = this.horizontal();
    let el: HTMLElement | null = this.list()?.nativeElement ?? null;
    while (el && el !== document.body && el !== document.documentElement) {
      const cs = getComputedStyle(el);
      const o = horizontal ? cs.overflowX : cs.overflowY;
      const scrolls = horizontal ? el.scrollWidth > el.clientWidth : el.scrollHeight > el.clientHeight;
      if ((o === 'auto' || o === 'scroll') && scrolls) return el;
      el = el.parentElement;
    }
    return null;
  }

  private loop(): void {
    if (typeof requestAnimationFrame !== 'function') return;
    const tick = () => {
      this.raf = 0;
      const a = this.active();
      if (!a || a.mode !== 'pointer') return;
      const scrolled = this.autoScroll();
      if (scrolled || this.dirty) {
        this.dirty = false;
        this.updateTarget();
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** Scrolls the list, its scrolling ancestor and the page while the pointer rests near an edge. */
  private autoScroll(): boolean {
    const horizontal = this.horizontal();
    const pos = horizontal ? this.px : this.py;
    let moved = false;
    const s = this.scroller;
    if (s) {
      const r = s.getBoundingClientRect();
      const start = horizontal ? r.left : r.top;
      const end = horizontal ? r.right : r.bottom;
      const cur = horizontal ? s.scrollLeft : s.scrollTop;
      const max = (horizontal ? s.scrollWidth - s.clientWidth : s.scrollHeight - s.clientHeight) - 1;
      let delta = 0;
      if (pos < start + 56 && cur > 0) delta = -tngAutoScrollStep(pos - start);
      else if (pos > end - 56 && cur < max) delta = tngAutoScrollStep(end - pos);
      if (delta) {
        if (horizontal) s.scrollLeft += delta;
        else s.scrollTop += delta;
        moved = true;
      }
    }
    if (typeof window !== 'undefined') {
      const size = horizontal ? window.innerWidth : window.innerHeight;
      const cur = horizontal ? window.scrollX : window.scrollY;
      const total = horizontal ? document.documentElement.scrollWidth : document.documentElement.scrollHeight;
      let delta = 0;
      if (pos < 56 && cur > 0) delta = -tngAutoScrollStep(pos);
      else if (pos > size - 56 && cur + size < total - 1) delta = tngAutoScrollStep(size - pos);
      if (delta) {
        window.scrollBy(horizontal ? delta : 0, horizontal ? 0 : delta);
        moved = true;
      }
    }
    return moved;
  }

  // ---- finishing a move -------------------------------------------------------------------------------------

  private msg(): TngSortableMessages {
    const user = this.messages();
    const make = (kind: keyof TngSortableMessages, english: string): TngSortableMessages[keyof TngSortableMessages] =>
      user[kind] ??
      ((label: string, position: number, total: number) =>
        this.i18n.tr('tng.sortableList.messages.' + kind, english, { label, position, total }));
    return {
      pickedUp: make('pickedUp', 'Picked up {label}, position {position} of {total}. Use the arrow keys to move it, Space to drop, Escape to cancel.'),
      moved: make('moved', '{label}, position {position} of {total}'),
      dropped: make('dropped', 'Dropped {label}, position {position} of {total}'),
      cancelled: make('cancelled', 'Move cancelled. {label} is back at position {position} of {total}'),
    };
  }

  private say(kind: keyof TngSortableMessages, item: T, index: number, total: number, replace = false): void {
    if (!this.announce()) return;
    this.announcer.assertive(this.msg()[kind](this.label()(item), index + 1, total), { replace });
  }

  private abort(): void {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    this.cancelPending();
    this.active.set(null);
    this.ghost.set(null);
    this.releaseCapture();
  }

  private finish(commit: boolean): void {
    const a = this.active();
    if (!a) return;
    this.abort();
    const items = this.items() ?? [];
    if (commit) {
      if (a.fromIndex !== a.index) {
        const next = tngMoveItem(items, a.fromIndex, a.index);
        this.items.set(next);
        this.reordered.emit({ item: a.item, from: a.fromIndex, to: a.index, items: next });
        this.say('dropped', a.item, a.index, next.length, true);
      } else {
        this.say('dropped', a.item, a.index, items.length, true);
      }
    } else {
      this.say('cancelled', a.item, a.fromIndex, items.length, true);
    }
    if (a.mode === 'keyboard') this.focusKey(a.key);
  }

  // ---- keyboard ---------------------------------------------------------------------------------------------

  protected onKey(e: KeyboardEvent, v: ViewEntry<T>): void {
    if (this.disabled() || e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
    const horizontal = this.horizontal();
    const rtl = horizontal && this.isRtl();
    const prevKey = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    const nextKey = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const a = this.active();
    if (!a) {
      switch (e.key) {
        case ' ':
        case 'Enter':
          e.preventDefault();
          if (!v.disabled) this.grab(v);
          break;
        case prevKey:
          e.preventDefault();
          this.focusAt(v.index - 1);
          break;
        case nextKey:
          e.preventDefault();
          this.focusAt(v.index + 1);
          break;
        case 'Home':
          e.preventDefault();
          this.focusAt(0);
          break;
        case 'End':
          e.preventDefault();
          this.focusAt(this.entries().length - 1);
          break;
      }
      return;
    }
    if (a.mode !== 'keyboard' || a.key !== v.key) return;
    switch (e.key) {
      case prevKey:
        e.preventDefault();
        this.step(a, a.index - 1);
        break;
      case nextKey:
        e.preventDefault();
        this.step(a, a.index + 1);
        break;
      case 'Home':
        e.preventDefault();
        this.step(a, 0);
        break;
      case 'End':
        e.preventDefault();
        this.step(a, this.entries().length - 1);
        break;
      case ' ':
      case 'Enter':
        e.preventDefault();
        this.finish(true);
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        this.finish(false);
        break;
      case 'Tab':
        this.finish(false);
        break;
    }
  }

  private grab(v: ViewEntry<T>): void {
    const at = this.keyIndex().get(v.key);
    if (at === undefined) return;
    this.active.set({ key: v.key, item: v.item, fromIndex: at, index: at, mode: 'keyboard' });
    this.focused.set(v.key);
    this.say('pickedUp', v.item, at, this.entries().length, true);
  }

  private step(a: Active<T>, to: number): void {
    const index = Math.max(0, Math.min(this.entries().length - 1, to));
    if (index === a.index) return;
    this.active.set({ ...a, index });
    this.say('moved', a.item, index, this.entries().length, true);
    this.focusKey(a.key);
  }

  private focusAt(i: number): void {
    const e = this.entries()[i];
    if (e) this.focusKey(e.key);
  }

  private focusKey(key: string): void {
    this.focused.set(key);
    afterNextRender(
      () => {
        const el = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-tng-focus]')).find((n) => n.dataset['tngKey'] === key);
        el?.focus();
      },
      { injector: this.injector },
    );
  }
}
