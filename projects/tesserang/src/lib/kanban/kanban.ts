import { NgTemplateOutlet } from '@angular/common';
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
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  DEFAULT_KANBAN_MESSAGES,
  defaultCardLabel,
  findCard,
  indexFromCenters,
  nearestRect,
  relocate,
  TngKanbanCardContext,
  TngKanbanColumn,
  TngKanbanHeaderContext,
  TngKanbanMessages,
  TngKanbanMove,
} from './kanban-logic';
import { TngI18n, TngTextPipe } from '../i18n/i18n';

export * from './kanban-logic';

/** @internal */
export interface TngKanbanActive {
  key: string;
  card: any;
  fromCol: string;
  fromIndex: number;
  /** Column the card would land in. */
  col: string;
  /** Index it would get in that column (counted without the card itself). */
  index: number;
  mode: 'pointer' | 'keyboard';
  height: number;
}

/** @internal */
export interface TngKanbanItem {
  kind: 'card' | 'ph';
  key: string;
  card?: any;
  index: number;
  dragging?: boolean;
  grabbed?: boolean;
}

interface Pending {
  pointerId: number;
  pointerType: string;
  key: string;
  col: string;
  startX: number;
  startY: number;
  offX: number;
  offY: number;
  w: number;
  h: number;
  timer: ReturnType<typeof setTimeout> | null;
}

const NO_DRAG = 'button, a[href], input, select, textarea, [contenteditable="true"], [data-tng-no-drag]';
let uid = 0;

/**
 * A kanban board: columns of cards you move with the pointer (mouse, touch, pen) or the keyboard.
 * Keyboard: Tab to a card, Space or Enter picks it up, Left and Right change column, Up and Down reorder,
 * Space or Enter drops, Escape cancels. Without a picked-up card the arrow keys move focus between cards.
 * Touch: press and hold a card briefly to pick it up; a quick swipe scrolls the board.
 *
 * @example
 * ```html
 * <tng-kanban [(columns)]="limited" [cardId]="byId" [showAdd]="true"
 *   emptyText="Drop a card here" addLabel="New task" (cardAdd)="add($event.id)">
 *   <ng-template #card let-task>{{ task.title }}</ng-template>
 * </tng-kanban>
 * ```
 */
@Component({
  selector: 'tng-kanban',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, TngTextPipe],
  host: {
    class: 'tng-kanban',
    '[class.tng-kanban--dragging]': 'active()?.mode === "pointer"',
    '[class.tng-kanban--disabled]': 'disabled()',
    '[class.tng-kanban--scroll]': "narrowLayout() === 'scroll'",
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerCancel($event)',
    '(lostpointercapture)': 'onPointerCancel($event)',
    '(touchmove)': 'onTouchMove($event)',
  },
  template: `
    <div #board class="tng-kanban__board" role="group" [attr.aria-label]="ariaLabel() | tngText: 'tng.kanban.ariaLabel' : 'Kanban board'">
      @for (col of view(); track col.key) {
        <div
          class="tng-kanban__col"
          role="group"
          [attr.aria-labelledby]="id + '-t-' + col.key"
          [attr.data-tng-col]="col.key"
          [class.tng-kanban__col--target]="col.target"
          [class.tng-kanban__col--over]="col.over"
          [class.tng-kanban__col--disabled]="col.locked"
          [class.tng-kanban__col--collapsed]="col.collapsed"
          [class.tng-kanban__col--blocked]="col.blocked"
          [attr.aria-disabled]="col.locked || null"
          [style.--tng-kanban-accent]="col.column.color || null"
        >
          <div class="tng-kanban__head">
            @if (columnHeaderTemplate(); as tpl) {
              <div class="tng-kanban__head-custom" [id]="id + '-t-' + col.key">
                <ng-container *ngTemplateOutlet="tpl; context: { $implicit: col.column, count: col.count }" />
              </div>
            } @else {
              <h3 class="tng-kanban__title" [id]="id + '-t-' + col.key">{{ col.column.title }}</h3>
            }
            @if (!columnHeaderTemplate()) {
              <span class="tng-kanban__count" [class.tng-kanban__count--over]="col.over" [class.tng-kanban__count--full]="col.full">
                {{ col.count }}@if (col.column.limit != null) {<span> / {{ col.column.limit }}</span>}
              </span>
            }
            @if (col.column.collapsible) {
              <button
                type="button"
                class="tng-kanban__toggle"
                [attr.aria-expanded]="!col.collapsed"
                [attr.aria-controls]="id + '-l-' + col.key"
                (click)="toggleColumn(col.column)"
              >
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
                <span class="tng-kanban__sr">
                  @if (col.collapsed) {
                    {{ expandLabel() | tngText: 'tng.kanban.expandLabel' : 'Expand column' }}
                  } @else {
                    {{ collapseLabel() | tngText: 'tng.kanban.collapseLabel' : 'Collapse column' }}
                  }
                  ({{ col.column.title }})
                </span>
              </button>
            }
          </div>
          @if (col.over) {
            <p class="tng-kanban__warn" role="note">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 1.8l6.6 11.6H1.4L8 1.8zM8 6.2v3.4M8 11.2v.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
              {{ limitWarning() | tngText: 'tng.kanban.limitWarning' : 'Over the work-in-progress limit' }}
            </p>
          }
          <ul class="tng-kanban__list" role="list" [attr.aria-labelledby]="id + '-t-' + col.key" [id]="id + '-l-' + col.key" [hidden]="col.collapsed" data-tng-list>
            @for (it of col.items; track it.key) {
              @if (it.kind === 'ph') {
                <li class="tng-kanban__ph" aria-hidden="true" data-tng-ph [style.height.px]="phHeight()"></li>
              } @else {
                <li class="tng-kanban__item" [class.tng-kanban__item--dragging]="it.dragging" data-tng-item [attr.data-tng-dragging]="it.dragging ? '' : null">
                  <div
                    class="tng-kanban__card"
                    role="group"
                    [class.tng-kanban__card--grabbed]="it.grabbed"
                    [attr.data-tng-key]="it.key"
                    [attr.tabindex]="disabled() || col.locked ? null : it.key === roving() ? 0 : -1"
                    [attr.aria-roledescription]="disabled() ? null : (cardRoleDescription() | tngText: 'tng.kanban.cardRoleDescription' : 'draggable card')"
                    [attr.aria-labelledby]="id + '-c-' + it.key"
                    [attr.aria-describedby]="disabled() ? null : id + '-help'"
                    [attr.aria-disabled]="disabled() || null"
                    (pointerdown)="onPointerDown($event, it.key, col.key)"
                    (keydown)="onKey($event, it.key, col.key)"
                    (focus)="activeKey.set(it.key)"
                    (dragstart)="$event.preventDefault()"
                  >
                    <div class="tng-kanban__body" [id]="id + '-c-' + it.key">
                      @if (cardTemplate(); as tpl) {
                        <ng-container *ngTemplateOutlet="tpl; context: { $implicit: it.card, column: col.column, index: it.index }" />
                      } @else {
                        <span class="tng-kanban__text">{{ label()(it.card) }}</span>
                      }
                    </div>
                  </div>
                </li>
              }
            }
          </ul>
          @if (col.items.length === 0 && !col.collapsed) {
            <p class="tng-kanban__empty">{{ emptyText() | tngText: 'tng.kanban.emptyText' : 'No cards' }}</p>
          }
          @if (showAdd() && !disabled() && !col.locked && !col.collapsed) {
            <button type="button" class="tng-kanban__add" (click)="cardAdd.emit(col.column)">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
              <span>{{ addLabel() | tngText: 'tng.kanban.addLabel' : 'Add card' }}</span>
              <span class="tng-kanban__sr"> ({{ col.column.title }})</span>
            </button>
          }
        </div>
      }
    </div>
    @if (ghost(); as g) {
      <div class="tng-kanban__ghost" aria-hidden="true" [style.width.px]="g.w" [style.transform]="'translate(' + g.x + 'px,' + g.y + 'px) rotate(1.5deg)'">
        <div class="tng-kanban__card">
          <div class="tng-kanban__body">
            @if (cardTemplate(); as tpl) {
              <ng-container *ngTemplateOutlet="tpl; context: { $implicit: g.card, column: g.column, index: g.index }" />
            } @else {
              <span class="tng-kanban__text">{{ label()(g.card) }}</span>
            }
          </div>
        </div>
      </div>
    }
    <span class="tng-kanban__sr" [id]="id + '-help'">{{ instructions() | tngText: 'tng.kanban.instructions' : 'Press Space or Enter to pick up this card, then use the arrow keys to move it and Space or Enter to drop it. Escape cancels.' }}</span>
    <div class="tng-kanban__sr" role="status" aria-live="assertive" aria-atomic="true">{{ announcement() }}</div>
  `,
  styleUrl: './kanban.scss',
})
export class TngKanban<T = any> {
  /** The board: columns with their cards. Updated when a card is moved, so it works with two-way binding. */
  readonly columns = model<TngKanbanColumn<T>[]>([]);
  /** Returns a stable unique id for a card; defaults to its `id` property or the card itself. */
  readonly cardId = input<(card: T) => string | number>((c: any) => c?.id ?? c);
  /** Returns the text used to announce a card; defaults to its `title`, `name` or `label`. */
  readonly cardLabel = input<(card: T) => string>(defaultCardLabel);
  /** Disables moving cards when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows an add-card button at the bottom of every column. */
  readonly showAdd = input(false, { transform: booleanAttribute });
  /** Text of the add-card button. */
  readonly addLabel = input('Add card');
  /** Text shown in a column without cards. */
  readonly emptyText = input('No cards');
  /** Text of the warning shown when a column holds more cards than its limit. */
  readonly limitWarning = input('Over the work-in-progress limit');
  /** Accessible name of the board. */
  readonly ariaLabel = input('Kanban board');
  /** Role description announced for a card by screen readers. */
  readonly cardRoleDescription = input('draggable card');
  /** Keyboard instructions read for every card. */
  readonly instructions = input('Press Space or Enter to pick up this card, then use the arrow keys to move it and Space or Enter to drop it. Escape cancels.');
  /** Replaces any of the texts spoken by the live region (for translation). */
  readonly messages = input<Partial<TngKanbanMessages>>({});
  /**
   * What the board does when it is narrower than 40rem (a phone): `'stack'` (default) puts the columns one under the other, `'scroll'` keeps
   * them side by side and scrolls the board sideways. Set the width of a column with `--tng-kanban-column-width`.
   */
  readonly narrowLayout = input<'stack' | 'scroll'>('stack');
  /** Decides whether a card may go from one column to another (default `null`: any column); a column it refuses cannot be dropped on. */
  readonly canDrop = input<((card: T, from: TngKanbanColumn<T>, to: TngKanbanColumn<T>) => boolean) | null>(null);
  /**
   * Called while a card is dragged inside its own column: return false to keep it in place (the placeholder does not move and a drop there is
   * not a move). `canDrop` is only asked about other columns. Use it for columns whose order is fixed, because `beforeMove` is asked only at the drop.
   */
  readonly canReorder = input<((card: T, column: TngKanbanColumn<T>) => boolean) | null>(null);
  /** Asks before a move is applied (default `null`); return or resolve `false` to keep the card where it was. `cardMoved` fires only after `true`. */
  readonly beforeMove = input<((move: TngKanbanMove<T>) => boolean | Promise<boolean>) | null>(null);
  /** What Enter does on a card that is not picked up: `pickup` (default) or `open`, which emits `cardOpened` and leaves picking up to Space. */
  readonly enterAction = input<'pickup' | 'open'>('pickup');
  /** Text of the button that collapses a column. */
  readonly collapseLabel = input('Collapse column');
  /** Text of the button that expands a collapsed column. */
  readonly expandLabel = input('Expand column');
  /** Milliseconds a touch must be held before a card is picked up. */
  readonly longPress = input(240, { transform: numberAttribute });
  /** Template of a card; context: `$implicit` (card), `column`, `index`. */
  readonly cardTemplate = contentChild<TemplateRef<TngKanbanCardContext<T>>>('card');
  /** Optional template of a column header; context: `$implicit` (column), `count`. */
  readonly columnHeaderTemplate = contentChild<TemplateRef<TngKanbanHeaderContext<T>>>('columnHeader');
  /** Emits after a card was dropped in another column or position. */
  readonly cardMoved = output<TngKanbanMove<T>>();
  /** Emits the column when its add-card button is pressed. */
  readonly cardAdd = output<TngKanbanColumn<T>>();
  /** Emits the card when Enter is pressed on it and `enterAction` is `open`. */
  readonly cardOpened = output<T>();
  /** Emits the column and its new state when the user collapses or expands it. */
  readonly columnToggle = output<{ column: TngKanbanColumn<T>; collapsed: boolean }>();

  protected readonly id = `tng-kanban-${++uid}`;
  protected readonly active = signal<TngKanbanActive | null>(null);
  protected readonly ghost = signal<{ x: number; y: number; w: number; card: any; column: TngKanbanColumn<T>; index: number } | null>(null);
  protected readonly activeKey = signal<string | null>(null);
  protected readonly announcement = signal('');
  private readonly collapsedState = signal<Record<string, boolean>>({});
  protected readonly phHeight = computed(() => this.active()?.height ?? 40);
  protected readonly label = computed(() => this.cardLabel());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly i18n = inject(TngI18n);
  private readonly board = viewChild<ElementRef<HTMLElement>>('board');
  private pending: Pending | null = null;
  private pointerId = -1;
  private offX = 0;
  private offY = 0;
  private px = 0;
  private py = 0;
  private raf = 0;
  private toggle = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.cancelPending();
      if (this.raf) cancelAnimationFrame(this.raf);
      this.releaseCapture();
    });
  }

  /** The columns with the preview of the move in progress applied. */
  protected readonly view = computed(() => {
    const a = this.active();
    const idOf = this.cardId();
    return (this.columns() ?? []).map((column) => {
      const key = String(column.id);
      const cards = column.cards ?? [];
      const target = !!a && a.col === key;
      const items: TngKanbanItem[] = [];
      let n = 0;
      let placed = false;
      const place = () => {
        if (!a || placed) return;
        placed = true;
        items.push(
          a.mode === 'keyboard'
            ? { kind: 'card', key: a.key, card: a.card, index: a.index, grabbed: true }
            : { kind: 'ph', key: '__ph__', index: a.index },
        );
      };
      for (const card of cards) {
        const k = String(idOf(card));
        const mine = !!a && a.key === k;
        if (mine && a!.mode === 'keyboard') continue;
        if (!mine && target && n === a!.index) place();
        items.push({ kind: 'card', key: k, card, index: mine ? a!.fromIndex : n, dragging: mine });
        if (!mine) n++;
      }
      if (target) place();
      const limit = column.limit;
      return {
        key,
        column,
        locked: !!column.disabled,
        collapsed: this.isCollapsed(column),
        blocked: !!a && !this.allowed(a, key),
        items,
        target,
        count: cards.length,
        over: limit != null && cards.length > limit,
        full: limit != null && cards.length === limit,
      };
    });
  });

  /** Card that takes part in the tab order (roving tabindex). */
  protected readonly roving = computed(() => {
    const idOf = this.cardId();
    const cols = this.columns() ?? [];
    const k = this.activeKey();
    if (k != null && findCard(cols, idOf, k)) return k;
    for (const c of cols) if (c.cards?.length) return String(idOf(c.cards[0]));
    return null;
  });

  private isCollapsed(column: TngKanbanColumn<T>): boolean {
    return !!column.collapsible && (this.collapsedState()[String(column.id)] ?? !!column.collapsed);
  }

  protected toggleColumn(column: TngKanbanColumn<T>): void {
    const collapsed = !this.isCollapsed(column);
    this.collapsedState.update((s) => ({ ...s, [String(column.id)]: collapsed }));
    this.columnToggle.emit({ column, collapsed });
  }

  /** Whether the card being moved may land in the column: not locked, not collapsed and accepted by `canDrop`. */
  private allowed(a: TngKanbanActive, colKey: string): boolean {
    if (colKey === a.fromCol) {
      const own = this.columnOf(colKey);
      return !own || this.canReorder()?.(a.card, own) !== false;
    }
    const to = this.columnOf(colKey);
    const from = this.columnOf(a.fromCol);
    if (!to || !from || to.disabled || this.isCollapsed(to)) return false;
    return this.canDrop()?.(a.card, from, to) !== false;
  }

  // ---- pointer ----------------------------------------------------------------------------------------------

  protected onPointerDown(e: PointerEvent, key: string, col: string): void {
    if (this.disabled() || this.active() || this.pending || !e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest(NO_DRAG)) return;
    if (this.columnOf(col)?.disabled) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.pending = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      key,
      col,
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
    if (e.pointerType === 'touch') {
      this.pending.timer = setTimeout(() => this.startPointerDrag(), Math.max(0, this.longPress()));
    }
  }

  protected onPointerMove(e: PointerEvent): void {
    const p = this.pending;
    if (p && e.pointerId === p.pointerId) {
      this.px = e.clientX;
      this.py = e.clientY;
      const dist = Math.hypot(e.clientX - p.startX, e.clientY - p.startY);
      if (p.pointerType === 'touch') {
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
    this.moveGhost();
    this.updateTarget();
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

  private cancelPending(): void {
    if (this.pending?.timer) clearTimeout(this.pending.timer);
    this.pending = null;
  }

  private startPointerDrag(): void {
    const p = this.pending;
    this.cancelPending();
    if (!p || this.active()) return;
    const cols = this.columns();
    const at = findCard(cols, this.cardId(), p.key);
    if (!at) return;
    const column = cols[at.col];
    const card = column.cards[at.index];
    this.pointerId = p.pointerId;
    this.offX = p.offX;
    this.offY = p.offY;
    this.active.set({ key: p.key, card, fromCol: p.col, fromIndex: at.index, col: p.col, index: at.index, mode: 'pointer', height: p.h });
    this.ghost.set({ x: this.px - p.offX, y: this.py - p.offY, w: p.w, card, column, index: at.index });
    this.activeKey.set(p.key);
    try {
      this.host.nativeElement.setPointerCapture?.(p.pointerId);
    } catch {
      /* the pointer may already be gone */
    }
    this.loop();
  }

  private moveGhost(): void {
    const g = this.ghost();
    if (g) this.ghost.set({ ...g, x: this.px - this.offX, y: this.py - this.offY });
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

  private locate(x: number, y: number): { col: string; index: number } | null {
    const cols = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-tng-col]'));
    const i = nearestRect(cols.map((c) => c.getBoundingClientRect()), x, y);
    if (i < 0) return null;
    const items = cols[i].querySelectorAll<HTMLElement>('[data-tng-item]:not([data-tng-dragging])');
    const centers = Array.from(items, (el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    return { col: cols[i].dataset['tngCol']!, index: indexFromCenters(centers, y) };
  }

  private updateTarget(): void {
    const a = this.active();
    if (!a || a.mode !== 'pointer') return;
    const hit = this.locate(this.px, this.py);
    if (hit && this.allowed(a, hit.col) && (hit.col !== a.col || hit.index !== a.index)) this.active.set({ ...a, ...hit });
  }

  /** Scrolls the board, the column or the page while the pointer rests near an edge. */
  private loop(): void {
    if (typeof requestAnimationFrame !== 'function') return;
    const tick = () => {
      this.raf = 0;
      const a = this.active();
      if (!a || a.mode !== 'pointer') return;
      if (this.autoScroll(a)) this.updateTarget();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private autoScroll(a: TngKanbanActive): boolean {
    const edge = 56;
    const speed = (d: number) => Math.max(2, Math.ceil(18 * Math.min(1, (edge - Math.max(0, d)) / edge)));
    let moved = false;
    const board = this.board()?.nativeElement;
    if (board && board.scrollWidth > board.clientWidth) {
      const r = board.getBoundingClientRect();
      if (this.px < r.left + edge && board.scrollLeft > 0) {
        board.scrollLeft -= speed(this.px - r.left);
        moved = true;
      } else if (this.px > r.right - edge && board.scrollLeft < board.scrollWidth - board.clientWidth - 1) {
        board.scrollLeft += speed(r.right - this.px);
        moved = true;
      }
    }
    const list = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-tng-col]'))
      .find((c) => c.dataset['tngCol'] === a.col)
      ?.querySelector<HTMLElement>('[data-tng-list]');
    if (list && list.scrollHeight > list.clientHeight) {
      const r = list.getBoundingClientRect();
      if (this.py < r.top + edge && list.scrollTop > 0) {
        list.scrollTop -= speed(this.py - r.top);
        moved = true;
      } else if (this.py > r.bottom - edge && list.scrollTop < list.scrollHeight - list.clientHeight - 1) {
        list.scrollTop += speed(r.bottom - this.py);
        moved = true;
      }
    }
    if (typeof window !== 'undefined') {
      const vh = window.innerHeight;
      if (this.py < edge && window.scrollY > 0) {
        window.scrollBy(0, -speed(this.py));
        moved = true;
      } else if (this.py > vh - edge && window.scrollY + vh < document.documentElement.scrollHeight - 1) {
        window.scrollBy(0, speed(vh - this.py));
        moved = true;
      }
    }
    return moved;
  }

  // ---- finishing a move -------------------------------------------------------------------------------------

  private msg(): TngKanbanMessages {
    const u = this.messages();
    const tr = this.i18n;
    return {
      ...DEFAULT_KANBAN_MESSAGES,
      pickedUp: (t, c, p, n) =>
        tr.tr('tng.kanban.messages.pickedUp', 'Picked up {title}, position {position} of {total} in {column}. Use the arrow keys to move it, Space to drop, Escape to cancel.', { title: t, column: c, position: p, total: n }),
      moved: (t, c, p, n) => tr.tr('tng.kanban.messages.moved', 'Moved {title} to {column}, position {position} of {total}', { title: t, column: c, position: p, total: n }),
      dropped: (t, c, p, n) => tr.tr('tng.kanban.messages.dropped', 'Dropped {title} in {column}, position {position} of {total}', { title: t, column: c, position: p, total: n }),
      cancelled: (t, c, p, n) =>
        tr.tr('tng.kanban.messages.cancelled', 'Move cancelled. {title} is back in {column}, position {position} of {total}', { title: t, column: c, position: p, total: n }),
      overLimit: (c, l) => tr.tr('tng.kanban.messages.overLimit', '{column} is over its limit of {limit}', { column: c, limit: l }),
      ...u,
    };
  }

  private say(text: string): void {
    this.toggle = !this.toggle;
    this.announcement.set(text + (this.toggle ? ' ' : ''));
  }

  private columnOf(key: string): TngKanbanColumn<T> | undefined {
    return this.columns().find((c) => String(c.id) === key);
  }

  private finish(commit: boolean): void {
    const a = this.active();
    if (!a) return;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    this.active.set(null);
    this.ghost.set(null);
    this.releaseCapture();
    const m = this.msg();
    const title = this.cardLabel()(a.card);
    if (commit) {
      const r = relocate(this.columns(), this.cardId(), a.key, a.col, a.index);
      const guard = this.beforeMove();
      if (r.move && guard) {
        this.guarded(a, r.move, guard);
      } else {
        if (r.move) {
          this.columns.set(r.columns);
          this.cardMoved.emit(r.move);
        }
        this.announceDrop(a, title);
      }
    } else {
      const col = this.columnOf(a.fromCol);
      if (col) this.say(m.cancelled(title, col.title, a.fromIndex + 1, col.cards.length));
    }
    if (a.mode === 'keyboard') this.focusKey(a.key);
  }

  private announceDrop(a: TngKanbanActive, title: string): void {
    const m = this.msg();
    const at = findCard(this.columns(), this.cardId(), a.key);
    const col = at ? this.columns()[at.col] : undefined;
    if (col && at) {
      let text = m.dropped(title, col.title, at.index + 1, col.cards.length);
      if (col.limit != null && col.cards.length > col.limit) text += `. ${m.overLimit(col.title, col.limit)}`;
      this.say(text);
    }
  }

  /** Applies a move only when the async guard says yes; the card stays in place while it waits. */
  private guarded(a: TngKanbanActive, move: TngKanbanMove<T>, guard: (move: TngKanbanMove<T>) => boolean | Promise<boolean>): void {
    const title = this.cardLabel()(a.card);
    const done = (ok: boolean) => {
      if (ok) {
        const r = relocate(this.columns(), this.cardId(), a.key, a.col, a.index);
        if (r.move) {
          this.columns.set(r.columns);
          this.cardMoved.emit(r.move);
        }
        this.announceDrop(a, title);
      } else {
        const col = this.columnOf(a.fromCol);
        if (col) this.say(this.msg().cancelled(title, col.title, a.fromIndex + 1, col.cards.length));
      }
    };
    let result: boolean | Promise<boolean>;
    try {
      result = guard(move);
    } catch {
      result = false;
    }
    if (typeof result === 'boolean') done(result);
    else Promise.resolve(result).then((ok) => done(ok === true), () => done(false));
  }

  // ---- keyboard ---------------------------------------------------------------------------------------------

  protected onKey(e: KeyboardEvent, key: string, colKey: string): void {
    if (this.disabled() || e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
    const a = this.active();
    if (!a) {
      switch (e.key) {
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (e.key === 'Enter' && this.enterAction() === 'open') {
            const at = findCard(this.columns(), this.cardId(), key);
            if (at) this.cardOpened.emit(this.columns()[at.col].cards[at.index]);
          } else {
            this.grab(key, colKey);
          }
          break;
        case 'ArrowUp':
        case 'ArrowDown':
        case 'ArrowLeft':
        case 'ArrowRight':
          e.preventDefault();
          this.focusNeighbour(key, e.key);
          break;
      }
      return;
    }
    if (a.mode !== 'keyboard' || a.key !== key) return;
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        e.preventDefault();
        this.stepColumn(a, e.key === 'ArrowRight' ? 1 : -1, this.isRtl());
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        e.preventDefault();
        this.stepIndex(a, e.key === 'ArrowDown' ? 1 : -1);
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

  private isRtl(): boolean {
    return typeof getComputedStyle === 'function' && getComputedStyle(this.host.nativeElement).direction === 'rtl';
  }

  private grab(key: string, colKey: string): void {
    const cols = this.columns();
    const at = findCard(cols, this.cardId(), key);
    if (!at || cols[at.col].disabled) return;
    const column = cols[at.col];
    const card = column.cards[at.index];
    this.active.set({ key, card, fromCol: colKey, fromIndex: at.index, col: colKey, index: at.index, mode: 'keyboard', height: 0 });
    this.activeKey.set(key);
    this.say(this.msg().pickedUp(this.cardLabel()(card), column.title, at.index + 1, column.cards.length));
  }

  private othersIn(column: TngKanbanColumn<T>, key: string): number {
    const idOf = this.cardId();
    return column.cards.filter((c) => String(idOf(c)) !== key).length;
  }

  private stepColumn(a: TngKanbanActive, dir: number, rtl: boolean): void {
    const cols = this.columns();
    const from = cols.findIndex((c) => String(c.id) === a.col);
    const step = rtl ? -dir : dir;
    let to = from + step;
    while (to >= 0 && to < cols.length && !this.allowed(a, String(cols[to].id))) to += step;
    if (to < 0 || to >= cols.length) return;
    const dest = cols[to];
    this.preview({ ...a, col: String(dest.id), index: Math.min(a.index, this.othersIn(dest, a.key)) });
  }

  private stepIndex(a: TngKanbanActive, dir: number): void {
    const column = this.columnOf(a.col);
    if (!column) return;
    const index = Math.max(0, Math.min(this.othersIn(column, a.key), a.index + dir));
    if (index !== a.index) this.preview({ ...a, index });
  }

  private preview(next: TngKanbanActive): void {
    this.active.set(next);
    const column = this.columnOf(next.col)!;
    this.say(this.msg().moved(this.cardLabel()(next.card), column.title, next.index + 1, this.othersIn(column, next.key) + 1));
    this.focusKey(next.key);
  }

  private focusNeighbour(key: string, arrow: string): void {
    const cols = this.columns();
    const idOf = this.cardId();
    const at = findCard(cols, idOf, key);
    if (!at) return;
    if (arrow === 'ArrowUp' || arrow === 'ArrowDown') {
      const next = cols[at.col].cards[at.index + (arrow === 'ArrowDown' ? 1 : -1)];
      if (next !== undefined) this.focusKey(String(idOf(next)));
      return;
    }
    const step = (arrow === 'ArrowRight') !== this.isRtl() ? 1 : -1;
    for (let c = at.col + step; c >= 0 && c < cols.length; c += step) {
      const cards = cols[c].cards;
      if (cards.length) {
        this.focusKey(String(idOf(cards[Math.min(at.index, cards.length - 1)])));
        return;
      }
    }
  }

  private focusKey(key: string): void {
    this.activeKey.set(key);
    afterNextRender(
      () => {
        const el = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-tng-key]')).find((n) => n.dataset['tngKey'] === key);
        el?.focus();
      },
      { injector: this.injector },
    );
  }
}
