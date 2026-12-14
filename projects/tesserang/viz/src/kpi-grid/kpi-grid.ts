import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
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
import { nearestRect, TngI18n, tngText } from 'tesserang';
import { TngSparkline } from 'tesserang';
import { tngObserveSize } from '../viz/viz-utils';
import {
  TNG_KPI_MESSAGES,
  tngKpiColumns,
  tngKpiDelta,
  TngKpiDelta,
  tngKpiFill,
  tngKpiFormat,
  TngKpiItem,
  TngKpiMessages,
  tngKpiMove,
  tngKpiNormalizeOrder,
  tngKpiStep,
  tngKpiUniqueIds,
} from './kpi-grid-logic';

export * from './kpi-grid-logic';

/** Template context of the `#card` slot of {@link TngKpiGrid}. */
export interface TngKpiCardContext {
  /** The KPI item to draw. */
  $implicit: TngKpiItem;
  /** Position of the item in the `items` array (0 based). */
  index: number;
}

/** Details of the `reordered` event of {@link TngKpiGrid}. */
export interface TngKpiReorder {
  /** Id of the card that moved. */
  id: string;
  /** Its item. */
  item: TngKpiItem;
  /** Index before the move. */
  from: number;
  /** Index after the move. */
  to: number;
  /** The new order of all card ids. */
  order: string[];
}

/** Texts of {@link TngKpiGrid}; pass any of them in `texts` to translate. */
export interface TngKpiTexts {
  /** Word for a rising change (screen readers). */
  up: string;
  /** Word for a falling change (screen readers). */
  down: string;
  /** Word for an unchanged value (screen readers). */
  flat: string;
  /** Word for a good change (screen readers). */
  good: string;
  /** Word for a bad change (screen readers). */
  bad: string;
  /** Text read for a card that is loading. */
  loading: string;
  /** Label of the retry button of a card in error. */
  retry: string;
  /** Text shown when there are no cards. */
  empty: string;
  /** Keyboard help read for every card. */
  instructions: string;
  /** Role description read for a card. */
  cardRole: string;
}

const DEFAULT_TEXTS: TngKpiTexts = {
  up: 'up',
  down: 'down',
  flat: 'unchanged',
  good: 'good',
  bad: 'bad',
  loading: 'Loading',
  retry: 'Retry',
  empty: 'No indicators to show',
  instructions: 'Press Space to pick this card up, then use the arrow keys to move it and Space to drop it. Escape cancels.',
  cardRole: 'sortable indicator card',
};

interface KpiCard {
  id: string;
  n: number;
  item: TngKpiItem;
  valueText: string;
  delta: TngKpiDelta | null;
  spark: (number | null)[];
  stroke: string | null;
}

interface KpiActive {
  id: string;
  from: number;
  target: number;
  mode: 'pointer' | 'keyboard';
}

interface KpiPending {
  id: string;
  pointerId: number;
  x: number;
  y: number;
  offX: number;
  offY: number;
  w: number;
  h: number;
}

const NO_DRAG = 'button, a[href], input, select, textarea, [contenteditable="true"], [data-tng-no-drag]';
const NAV_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
const THRESHOLD = 4;
let uid = 0;

/**
 * A responsive grid of KPI cards (title, value, change with good/bad colouring, trend chart, link, loading and error
 * states) that the user can reorder: drag a card with a mouse or pen, or the grip with a finger, or use the keyboard:
 * Space picks a card up, the arrow keys move it, Space drops it and Escape cancels. The order is a two-way model of ids.
 *
 * @example
 * ```html
 * <tng-kpi-grid [items]="kpis" [(order)]="savedOrder" [minCardWidth]="170" [compact]="true" />
 * ```
 */
@Component({
  selector: 'tng-kpi-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, TngSparkline],
  styleUrl: './kpi-grid.scss',
  host: {
    class: 'tng-kpi-grid',
    '[class.tng-kpi-grid--sorting]': 'active() !== null',
    '[style.--tng-kpi-min.px]': 'minCardWidth()',
    '[style.--tng-kpi-gap.px]': 'gap()',
  },
  template: `
    <ng-template #body let-c>
      <div class="tng-kpi__body">
        @if (cardTemplate(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl; context: { $implicit: c.item, index: c.n }" />
        } @else {
          <p class="tng-kpi__title" [id]="id + '-t-' + c.n">
            @if (c.item.link) {
              <a class="tng-kpi__link" [href]="c.item.link">{{ c.item.title }}</a>
            } @else {
              {{ c.item.title }}
            }
          </p>
          @if (c.item.error) {
            <p class="tng-kpi__error">
              <span>{{ c.item.error }}</span>
              <button type="button" class="tng-kpi__retry" (click)="retry.emit(c.item)">{{ t().retry }}</button>
            </p>
          } @else if (c.item.loading) {
            <div class="tng-kpi__skel" aria-hidden="true"><i></i><i></i><i></i></div>
            <span class="tng-kpi__sr">{{ t().loading }}</span>
          } @else {
            <p class="tng-kpi__value">
              <strong>{{ c.valueText }}</strong>
              @if (c.item.unit) {
                <span class="tng-kpi__unit">{{ c.item.unit }}</span>
              }
            </p>
            @if (c.delta; as d) {
              <p class="tng-kpi__delta" [class.is-good]="d.tone === 'good'" [class.is-bad]="d.tone === 'bad'">
                <span class="tng-kpi__delta-chip" aria-hidden="true">
                  <svg viewBox="0 0 12 12" width="11" height="11" focusable="false">
                    @switch (d.direction) {
                      @case ('up') {
                        <path d="M6 10V2.5M2.5 6L6 2.5L9.5 6" />
                      }
                      @case ('down') {
                        <path d="M6 2v7.5M2.5 6L6 9.5L9.5 6" />
                      }
                      @default {
                        <path d="M2.5 6h7" />
                      }
                    }
                  </svg>
                  {{ d.text }}
                </span>
                @if (c.item.deltaLabel) {
                  <span class="tng-kpi__delta-label" aria-hidden="true">{{ c.item.deltaLabel }}</span>
                }
                <span class="tng-kpi__sr">{{ deltaSpeech(c, d) }}</span>
              </p>
            }
            @if (c.item.note) {
              <p class="tng-kpi__note">{{ c.item.note }}</p>
            }
            @if (c.spark.length > 1) {
              <div class="tng-kpi__spark" aria-hidden="true">
                <tng-sparkline [data]="c.spark" type="area" [height]="34" [stroke]="c.stroke" [fill]="c.stroke" [tooltip]="false" />
              </div>
            }
          }
        }
      </div>
    </ng-template>

    <ul class="tng-kpi-grid__grid" role="list" #grid [attr.aria-label]="ariaLabelText()" [attr.data-cols]="cols() ? '' : null" [style.--tng-kpi-cols]="cols() || null">
      @for (c of cards(); track c.id) {
        <li class="tng-kpi-grid__slot" [attr.data-kpi-id]="c.id" [style.order]="orderOf(c.id)" [class.is-dragging]="active()?.id === c.id">
          <div
            class="tng-kpi"
            role="group"
            [attr.data-kpi-card]="c.id"
            [class.is-grabbed]="active()?.id === c.id"
            [class.is-reorderable]="canReorder()"
            [class.is-toned]="!!c.item.tone && c.item.tone !== 'default'"
            [class.is-success]="c.item.tone === 'success'"
            [class.is-warning]="c.item.tone === 'warning'"
            [class.is-danger]="c.item.tone === 'danger'"
            [class.is-info]="c.item.tone === 'info'"
            [class.is-accented]="!!c.item.accent"
            [style.--tng-kpi-accent]="c.item.accent || null"
            [attr.tabindex]="canReorder() ? (c.id === rovingId() ? 0 : -1) : null"
            [attr.aria-roledescription]="canReorder() ? t().cardRole : null"
            [attr.aria-labelledby]="cardTemplate() ? null : id + '-t-' + c.n"
            [attr.aria-describedby]="canReorder() ? id + '-help' : null"
            [attr.aria-busy]="c.item.loading ? 'true' : null"
            (pointerdown)="onPointerDown($event, c.id)"
            (keydown)="onKey($event, c.id)"
            (focus)="focusId.set(c.id)"
            (click)="onClick($event)"
            (dragstart)="$event.preventDefault()"
          >
            <ng-container *ngTemplateOutlet="body; context: { $implicit: c }" />
            @if (canReorder()) {
              <span class="tng-kpi__grip" data-tng-handle aria-hidden="true">
                <svg viewBox="0 0 12 12" width="12" height="12" focusable="false">
                  <circle cx="4" cy="3" r="1" /><circle cx="8" cy="3" r="1" /><circle cx="4" cy="6" r="1" /><circle cx="8" cy="6" r="1" /><circle cx="4" cy="9" r="1" /><circle cx="8" cy="9" r="1" />
                </svg>
              </span>
            }
          </div>
        </li>
      } @empty {
        @if (loading()) {
          @for (s of skeletons(); track s) {
            <li class="tng-kpi-grid__slot">
              <div class="tng-kpi" aria-busy="true">
                <div class="tng-kpi__body">
                  <div class="tng-kpi__skel" aria-hidden="true"><i></i><i></i><i></i></div>
                  <span class="tng-kpi__sr">{{ t().loading }}</span>
                </div>
              </div>
            </li>
          }
        }
      }
      <ng-content />
    </ul>
    @if (cards().length === 0 && !loading()) {
      <p class="tng-kpi-grid__empty">{{ t().empty }}</p>
    }

    @if (ghost(); as g) {
      <div class="tng-kpi-grid__ghost" aria-hidden="true" [style.width.px]="g.w" [style.height.px]="g.h" [style.transform]="'translate(' + g.x + 'px,' + g.y + 'px) rotate(1deg)'">
        <div class="tng-kpi is-grabbed">
          <ng-container *ngTemplateOutlet="body; context: { $implicit: g.card }" />
        </div>
      </div>
    }
    <span class="tng-kpi__sr" [id]="id + '-help'">{{ t().instructions }}</span>
    <div class="tng-kpi__sr" role="status" aria-live="assertive" aria-atomic="true">{{ announcement() }}</div>
  `,
})
export class TngKpiGrid {
  /** The KPI cards to show. */
  readonly items = input<readonly TngKpiItem[]>([]);
  /** Order of the cards as a list of card ids; two-way. Unknown ids are ignored and missing ones are appended. */
  readonly order = model<string[]>([]);
  /** Lets the user reorder cards by drag or keyboard. */
  readonly reorderable = input(true, { transform: booleanAttribute });
  /** Smallest width of a card in pixels; the column count follows from it. */
  readonly minCardWidth = input(140, { transform: numberAttribute });
  /** Fixed number of columns; 0 means automatic from the width. */
  readonly columns = input(0, { transform: numberAttribute });
  /** Space between cards in pixels. */
  readonly gap = input(12, { transform: numberAttribute });
  /** Writes values in short form (1.2K, 3.4M). */
  readonly compact = input(false, { transform: booleanAttribute });
  /** BCP 47 locale for number formatting; empty uses the browser's. */
  readonly locale = input('');
  /** Shows skeleton cards while there are no items yet. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Number of skeleton cards shown while loading without items. */
  readonly skeletonCount = input(4, { transform: numberAttribute });
  /** Accessible name of the grid. */
  readonly ariaLabel = input('Key performance indicators');
  /** Replaces any of the visible or spoken texts (for translation). */
  readonly texts = input<Partial<TngKpiTexts>>({});
  /** Replaces any of the sentences of the live region; `{title}`, `{position}` and `{total}` are filled in. */
  readonly messages = input<Partial<TngKpiMessages>>({});
  /** Template of a card body; context: `$implicit` (the item) and `index`. */
  readonly cardTemplate = contentChild<TemplateRef<TngKpiCardContext>>('card');
  /** Emits after a card was moved to a new position. */
  readonly reordered = output<TngKpiReorder>();
  /** Emits the item when the retry button of a card in error is pressed. */
  readonly retry = output<TngKpiItem>();

  protected readonly id = `tng-kpi-grid-${++uid}`;
  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngKpiTexts>(() => {
    const user = this.texts();
    const out = { ...DEFAULT_TEXTS } as Record<string, string>;
    for (const k of Object.keys(DEFAULT_TEXTS) as (keyof TngKpiTexts)[]) {
      out[k] = tngText(this.i18n, 'tng.kpiGrid.texts.' + k, user[k], DEFAULT_TEXTS[k]);
    }
    return out as unknown as TngKpiTexts;
  });
  protected readonly ariaLabelText = computed(() => tngText(this.i18n, 'tng.kpiGrid.ariaLabel', this.ariaLabel(), 'Key performance indicators'));
  protected readonly active = signal<KpiActive | null>(null);
  protected readonly ghost = signal<{ x: number; y: number; w: number; h: number; card: KpiCard } | null>(null);
  protected readonly focusId = signal<string | null>(null);
  protected readonly announcement = signal('');
  private readonly width = signal(0);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly gridEl = viewChild<ElementRef<HTMLElement>>('grid');
  private pending: KpiPending | null = null;
  private offX = 0;
  private offY = 0;
  private suppressClick = false;

  /** Items without null or non-object entries. */
  private readonly cleanItems = computed(() => (Array.isArray(this.items()) ? this.items() : []).filter((it) => !!it && typeof it === 'object'));
  private readonly ids = computed(() => tngKpiUniqueIds(this.cleanItems().map((it, i) => it.id ?? (it.title || String(i)))));
  private readonly committed = computed(() => tngKpiNormalizeOrder(this.ids(), this.order()));

  /** Column count in use (explicit or measured); 0 until the width is known. */
  protected readonly cols = computed(() => {
    const c = Math.trunc(this.columns());
    if (c > 0) return c;
    const w = this.width();
    return w > 0 ? tngKpiColumns(w, this.minCardWidth(), this.gap()) : 0;
  });

  /** Cards in committed order. */
  protected readonly cards = computed<KpiCard[]>(() => {
    const items = this.cleanItems();
    const byId = new Map<string, number>();
    this.ids().forEach((id, n) => byId.set(id, n));
    const locale = this.locale() || undefined;
    const compact = this.compact();
    return this.committed().map((id) => {
      const n = byId.get(id) as number;
      const item = items[n];
      const delta = tngKpiDelta(item.delta, item.goodWhen ?? 'up', item.deltaUnit ?? '%', locale);
      const spark = (Array.isArray(item.spark) ? item.spark : []).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));
      const stroke = delta?.tone === 'good' ? 'var(--tng-success)' : delta?.tone === 'bad' ? 'var(--tng-danger)' : null;
      return {
        id,
        n,
        item,
        valueText: tngKpiFormat(item.value, { locale, compact, style: item.format, currency: item.currency, minimumFractionDigits: item.fractionDigits, maximumFractionDigits: item.fractionDigits }),
        delta,
        spark,
        stroke,
      };
    });
  });

  protected readonly skeletons = computed(() => Array.from({ length: Math.max(0, Math.min(24, Math.trunc(this.skeletonCount()))) }, (_, i) => i));
  protected readonly canReorder = computed(() => this.reorderable() && this.cards().length > 1);
  protected readonly rovingId = computed(() => {
    const f = this.focusId();
    const cards = this.cards();
    return f && cards.some((c) => c.id === f) ? f : (cards[0]?.id ?? null);
  });

  private readonly preview = computed(() => {
    const a = this.active();
    if (!a) return null;
    const map = new Map<string, number>();
    tngKpiMove(this.committed(), a.id, a.target).forEach((id, i) => map.set(id, i));
    return map;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.removeDocListeners());
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => this.width.set(w)));
  }

  /** CSS order of a slot while a card is being moved (null when idle, so the DOM order applies). */
  protected orderOf(id: string): number | null {
    const p = this.preview();
    return p ? (p.get(id) ?? null) : null;
  }

  /** Text for screen readers describing a change. */
  protected deltaSpeech(c: KpiCard, d: TngKpiDelta): string {
    const t = this.t();
    const word = d.direction === 'up' ? t.up : d.direction === 'down' ? t.down : t.flat;
    const mag = d.direction === 'flat' ? '' : d.text.replace(/^[+−-]/, '');
    const tone = d.tone === 'good' ? `, ${t.good}` : d.tone === 'bad' ? `, ${t.bad}` : '';
    return `${word} ${mag} ${c.item.deltaLabel ?? ''}`.replace(/\s+/g, ' ').trim() + tone;
  }

  private say(kind: keyof TngKpiMessages, id: string, position: number): void {
    const tpl = tngText(this.i18n, 'tng.kpiGrid.messages.' + kind, this.messages()[kind], TNG_KPI_MESSAGES[kind]);
    const card = this.cards().find((c) => c.id === id);
    this.announcement.set(tngKpiFill(tpl, { title: card?.item.title ?? '', position: position + 1, total: this.cards().length }));
  }

  // ---- pointer ----

  protected onClick(e: Event): void {
    if (this.suppressClick) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  protected onPointerDown(e: PointerEvent, id: string): void {
    if (!this.canReorder() || this.active() || this.pending || e.button !== 0 || e.isPrimary === false) return;
    const target = e.target as HTMLElement;
    const viaGrip = !!target.closest?.('[data-tng-handle]');
    if (!viaGrip) {
      if (e.pointerType === 'touch') return;
      if (target.closest?.(NO_DRAG)) return;
    }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.pending = { id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, offX: e.clientX - r.left, offY: e.clientY - r.top, w: r.width, h: r.height };
    this.suppressClick = false;
    this.doc.addEventListener('pointermove', this.onMove);
    this.doc.addEventListener('pointerup', this.onUp);
    this.doc.addEventListener('pointercancel', this.onCancel);
    if (viaGrip) e.preventDefault();
  }

  private readonly onMove = (e: PointerEvent): void => {
    const p = this.pending;
    if (!p || e.pointerId !== p.pointerId) return;
    if (!this.active()) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < THRESHOLD) return;
      const idx = this.committed().indexOf(p.id);
      const card = this.cards()[idx];
      if (!card) return this.endPointer();
      this.offX = p.offX;
      this.offY = p.offY;
      this.suppressClick = true;
      this.active.set({ id: p.id, from: idx, target: idx, mode: 'pointer' });
      this.ghost.set({ x: e.clientX - this.offX, y: e.clientY - this.offY, w: p.w, h: p.h, card });
      this.say('pickedUp', p.id, idx);
    }
    const g = this.ghost();
    if (g) this.ghost.set({ ...g, x: e.clientX - this.offX, y: e.clientY - this.offY });
    const a = this.active();
    if (!a) return;
    const to = this.slotAt(e.clientX, e.clientY);
    if (to >= 0 && to !== a.target) {
      this.active.set({ ...a, target: to });
      this.say('moved', a.id, to);
    }
  };

  private readonly onUp = (e: PointerEvent): void => {
    if (!this.pending || e.pointerId !== this.pending.pointerId) return;
    const a = this.active();
    this.endPointer();
    if (a) this.finish(a, true, false);
    if (this.suppressClick) setTimeout(() => (this.suppressClick = false), 0);
  };

  private readonly onCancel = (e: PointerEvent): void => {
    if (!this.pending || e.pointerId !== this.pending.pointerId) return;
    const a = this.active();
    this.endPointer();
    if (a) this.finish(a, false, false);
    this.suppressClick = false;
  };

  private endPointer(): void {
    this.pending = null;
    this.ghost.set(null);
    this.removeDocListeners();
  }

  private removeDocListeners(): void {
    this.doc.removeEventListener('pointermove', this.onMove);
    this.doc.removeEventListener('pointerup', this.onUp);
    this.doc.removeEventListener('pointercancel', this.onCancel);
  }

  /** Index of the slot nearest to a point, using the current visual positions of the slots. */
  private slotAt(x: number, y: number): number {
    const grid = this.gridEl()?.nativeElement;
    const p = this.preview();
    if (!grid || !p) return -1;
    const rects: { left: number; right: number; top: number; bottom: number }[] = [];
    grid.querySelectorAll<HTMLElement>('[data-kpi-id]').forEach((li) => {
      const pos = p.get(li.getAttribute('data-kpi-id') as string);
      if (pos !== undefined) rects[pos] = li.getBoundingClientRect();
    });
    return nearestRect(rects, x, y);
  }

  // ---- keyboard ----

  protected onKey(e: KeyboardEvent, id: string): void {
    if (e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
    const a = this.active();
    const cards = this.cards();
    const cols = this.cols() || 1;
    if (a && a.mode === 'keyboard' && a.id === id) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.finish(a, true, true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.finish(a, false, true);
      } else if (e.key === 'Tab') {
        this.finish(a, false, false);
      } else if (NAV_KEYS.includes(e.key)) {
        e.preventDefault();
        const to = tngKpiStep(a.target, e.key, cols, cards.length);
        if (to !== null) {
          this.active.set({ ...a, target: to });
          this.say('moved', id, to);
        }
      }
      return;
    }
    if (a) return;
    const idx = cards.findIndex((c) => c.id === id);
    if (e.key === ' ' && this.canReorder()) {
      e.preventDefault();
      this.active.set({ id, from: idx, target: idx, mode: 'keyboard' });
      this.say('pickedUp', id, idx);
    } else if (NAV_KEYS.includes(e.key)) {
      e.preventDefault();
      const to = tngKpiStep(idx, e.key, cols, cards.length);
      if (to !== null) this.focusCard(cards[to].id);
    }
  }

  /** Drops (commit) or cancels the active move. */
  private finish(a: KpiActive, commit: boolean, refocus: boolean): void {
    this.active.set(null);
    const cards = this.cards();
    if (commit && a.target !== a.from) {
      const next = tngKpiMove(this.committed(), a.id, a.target);
      this.order.set(next);
      this.reordered.emit({ id: a.id, item: cards[a.from].item, from: a.from, to: a.target, order: next });
      this.say('dropped', a.id, a.target);
    } else if (commit) {
      this.say('dropped', a.id, a.from);
    } else {
      this.say('cancelled', a.id, a.from);
    }
    if (refocus || (commit && a.mode === 'keyboard')) {
      this.focusId.set(a.id);
      afterNextRender(() => this.focusCard(a.id), { injector: this.injector });
    }
  }

  private focusCard(id: string): void {
    const grid = this.gridEl()?.nativeElement;
    if (!grid) return;
    for (const el of Array.from(grid.querySelectorAll<HTMLElement>('[data-kpi-card]'))) {
      if (el.getAttribute('data-kpi-card') === id) {
        this.focusId.set(id);
        el.focus();
        return;
      }
    }
  }
}
