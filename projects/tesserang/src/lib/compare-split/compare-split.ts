import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';

/** Which side of a {@link TngCompareSplit} is collapsed: the first pane, the second pane, or none. */
export type TngCompareCollapsed = 'start' | 'end' | null;

/**
 * Cleans a divider position: anything that is not a finite number becomes 50, then the value is kept between
 * `minSize` and `100 - minSize` (the minimum itself is limited to 0 to 49).
 *
 * @example
 * ```ts
 * tngCompareClampPosition(3, 10); // 10
 * tngCompareClampPosition(NaN, 10); // 50
 * ```
 */
export function tngCompareClampPosition(position: unknown, minSize = 10): number {
  const min = Math.min(49, Math.max(0, Number.isFinite(minSize) ? minSize : 10));
  const p = typeof position === 'number' && Number.isFinite(position) ? position : 50;
  return Math.min(100 - min, Math.max(min, p));
}

let uid = 0;

/**
 * Two panes of arbitrary content (text diffs, tables, images, code) with a draggable divider between them, made for
 * comparing things. Project the panes with the attributes `tngCompareStart` and `tngCompareEnd`. Bind
 * `[(position)]` (percent of the first pane), drag the divider, or focus it and use the arrow keys, Home and End.
 * Double click (or Enter) collapses the smaller side and restores it. Choose `orientation`, keep the position with
 * `storageKey`, and let the panes stack on narrow containers with `stackBelow`.
 *
 *     <tng-compare-split style="height: 240px"><div tngCompareStart>Before</div><div tngCompareEnd>After</div></tng-compare-split>
 *
 * @example
 * ```html
 * <tng-compare-split [(position)]="pos" startLabel="Original" endLabel="Edited" [stackBelow]="520" style="height: 320px">
 *   <pre tngCompareStart>old text</pre>
 *   <pre tngCompareEnd>new text</pre>
 * </tng-compare-split>
 * ```
 */
@Component({
  selector: 'tng-compare-split',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngTextPipe],
  styleUrl: './compare-split.scss',
  host: {
    '[class]': '"tng-cmp tng-cmp--" + effectiveOrientation() + (stacked() ? " tng-cmp--stacked" : "") + (dragging() ? " tng-cmp--dragging" : "")',
    '[style.grid-template-columns]': 'columnsTemplate()',
    '[style.grid-template-rows]': 'rowsTemplate()',
  },
  template: `
    <div class="tng-cmp__pane tng-cmp__pane--start" role="region" [id]="id + '-a'" [attr.aria-label]="startLabel() | tngText: 'tng.compareSplit.startLabel' : 'First pane'" [attr.aria-hidden]="collapsed() === 'start' ? 'true' : null" [attr.inert]="collapsed() === 'start' ? '' : null">
      <ng-content select="[tngCompareStart]" />
    </div>
    <div
      class="tng-cmp__divider"
      role="separator"
      tabindex="0"
      [attr.aria-orientation]="effectiveOrientation() === 'horizontal' ? 'vertical' : 'horizontal'"
      [attr.aria-label]="separatorLabel() | tngText: 'tng.compareSplit.separatorLabel' : 'Resize panes'"
      [attr.aria-valuenow]="valueNow()"
      [attr.aria-valuemin]="collapsed() ? 0 : minLimit()"
      [attr.aria-valuemax]="collapsed() ? 100 : 100 - minLimit()"
      [attr.aria-valuetext]="valueText()"
      [attr.aria-controls]="id + '-a ' + id + '-b'"
      [class.tng-cmp__divider--active]="dragging()"
      (pointerdown)="onDown($event)"
      (pointermove)="onMove($event)"
      (pointerup)="onUp($event)"
      (pointercancel)="onUp($event)"
      (dblclick)="onDouble($event)"
      (keydown)="onKey($event)"
    >
      <span class="tng-cmp__grip" aria-hidden="true"></span>
    </div>
    <div class="tng-cmp__pane tng-cmp__pane--end" role="region" [id]="id + '-b'" [attr.aria-label]="endLabel() | tngText: 'tng.compareSplit.endLabel' : 'Second pane'" [attr.aria-hidden]="collapsed() === 'end' ? 'true' : null" [attr.inert]="collapsed() === 'end' ? '' : null">
      <ng-content select="[tngCompareEnd]" />
    </div>
  `,
})
export class TngCompareSplit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  /** Size of the first pane in percent of the container. */
  readonly position = model(50);
  /** Which side is collapsed: `'start'`, `'end'` or `null`. Two-way bindable. */
  readonly collapsed = model<TngCompareCollapsed>(null);
  /** Horizontal puts the panes side by side (left and right); vertical puts them on top of each other. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Smallest size of either pane in percent while dragging (0 to 49). */
  readonly minSize = input(10, { transform: numberAttribute });
  /** Percent moved per arrow key press. */
  readonly keyStep = input(2, { transform: numberAttribute });
  /** Allow collapsing a side with a double click or Enter on the divider. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /** Container width in px below which a horizontal split stacks vertically. 0 means never. */
  readonly stackBelow = input(0, { transform: numberAttribute });
  /** localStorage key to remember the position and collapsed side. Leave empty to not persist. */
  readonly storageKey = input('');
  /** Accessible name of the first pane. */
  readonly startLabel = input('First pane');
  /** Accessible name of the second pane. */
  readonly endLabel = input('Second pane');
  /** Accessible name of the divider. */
  readonly separatorLabel = input('Resize panes');
  /** Spoken value of the divider; `{start}` and `{end}` are the two sizes in percent. */
  readonly valueTextTemplate = input('{start}% and {end}%');
  /** Emits the position in percent after a drag or key press has finished. */
  readonly positionCommitted = output<number>();

  protected readonly id = `tng-cmp-${++uid}`;
  protected readonly dragging = signal(false);
  private readonly width = signal(0);
  private startPointer = 0;
  private startPosition = 50;
  private startCollapsed: TngCompareCollapsed = null;
  private extent = 1;
  private rtl = false;

  /** Whether the panes are currently stacked because the container is narrower than `stackBelow`. */
  readonly stacked = computed(() => this.stackBelow() > 0 && this.width() > 0 && this.width() < this.stackBelow());
  /** The orientation in use now (vertical while stacked). */
  readonly effectiveOrientation = computed<'horizontal' | 'vertical'>(() => (this.stacked() ? 'vertical' : this.orientation() === 'vertical' ? 'vertical' : 'horizontal'));

  protected readonly minLimit = computed(() => Math.min(49, Math.max(0, Number.isFinite(this.minSize()) ? this.minSize() : 10)));
  /** The first pane's size in percent as it is drawn: 0 or 100 while collapsed. */
  readonly effective = computed(() => {
    const c = this.collapsed();
    if (c === 'start') return 0;
    if (c === 'end') return 100;
    return tngCompareClampPosition(this.position(), this.minLimit());
  });
  protected readonly valueNow = computed(() => Math.round(this.effective()));
  private readonly i18n = inject(TngI18n);
  protected readonly valueText = computed(() =>
    tngText(this.i18n, 'tng.compareSplit.valueTextTemplate', this.valueTextTemplate(), '{start}% and {end}%', {
      start: Math.round(this.effective()),
      end: Math.round(100 - this.effective()),
    }),
  );
  private readonly track = computed(() => `minmax(0, ${this.effective()}fr) var(--tng-cmp-divider, 10px) minmax(0, ${100 - this.effective()}fr)`);
  protected readonly columnsTemplate = computed(() => (this.effectiveOrientation() === 'horizontal' ? this.track() : null));
  protected readonly rowsTemplate = computed(() => (this.effectiveOrientation() === 'vertical' ? this.track() : null));

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      this.width.set(el.clientWidth);
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => this.width.set(el.clientWidth));
        ro.observe(el);
        this.destroyRef.onDestroy(() => ro.disconnect());
      }
      this.load();
    });
  }

  /** Collapses the first or second pane, or restores both with `null`. */
  collapse(side: TngCompareCollapsed): void {
    this.collapsed.set(side);
    this.save();
    this.positionCommitted.emit(this.effective());
  }

  /** Sets the divider to a position in percent (kept within the minimum sizes) and restores a collapsed side. */
  setPosition(percent: number): void {
    this.collapsed.set(null);
    this.position.set(tngCompareClampPosition(percent, this.minLimit()));
    this.save();
    this.positionCommitted.emit(this.position());
  }

  // ----------------------------------------------------------------- pointer

  private axis(e: { clientX: number; clientY: number }): number {
    return this.effectiveOrientation() === 'horizontal' ? e.clientX : e.clientY;
  }

  protected onDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
    const rect = this.host.nativeElement.getBoundingClientRect();
    this.extent = (this.effectiveOrientation() === 'horizontal' ? rect.width : rect.height) || 1;
    this.rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    this.startPointer = this.axis(e);
    this.startPosition = this.effective();
    this.startCollapsed = this.collapsed();
    this.dragging.set(true);
  }

  protected onMove(e: PointerEvent): void {
    if (!this.dragging()) return;
    const sign = this.effectiveOrientation() === 'horizontal' && this.rtl ? -1 : 1;
    const delta = ((this.axis(e) - this.startPointer) / this.extent) * 100 * sign;
    if (Math.abs(delta) < 0.0001 && this.startCollapsed) return;
    if (this.collapsed()) this.collapsed.set(null);
    this.position.set(tngCompareClampPosition(this.startPosition + delta, this.minLimit()));
  }

  protected onUp(e: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      /* not captured */
    }
    this.save();
    this.positionCommitted.emit(this.effective());
  }

  protected onDouble(e: MouseEvent): void {
    e.preventDefault();
    this.toggleCollapse();
  }

  private toggleCollapse(): void {
    if (!this.collapsible()) return;
    if (this.collapsed()) this.collapse(null);
    else this.collapse(this.position() < 50 ? 'start' : 'end');
  }

  // ----------------------------------------------------------------- keyboard

  protected onKey(e: KeyboardEvent): void {
    const horizontal = this.effectiveOrientation() === 'horizontal';
    const rtl = horizontal && getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const step = (this.keyStep() > 0 ? this.keyStep() : 2) * (e.shiftKey ? 5 : 1);
    const cur = this.effective();
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowLeft':
        if (horizontal) next = cur + (rtl ? step : -step);
        break;
      case 'ArrowRight':
        if (horizontal) next = cur + (rtl ? -step : step);
        break;
      case 'ArrowUp':
        if (!horizontal) next = cur - step;
        break;
      case 'ArrowDown':
        if (!horizontal) next = cur + step;
        break;
      case 'Home':
        next = this.minLimit();
        break;
      case 'End':
        next = 100 - this.minLimit();
        break;
      case 'Enter':
        e.preventDefault();
        this.toggleCollapse();
        return;
      default:
        return;
    }
    if (next === null) return;
    e.preventDefault();
    this.setPosition(next);
  }

  // ----------------------------------------------------------------- persistence

  private save(): void {
    const key = this.storageKey();
    if (!key || !this.browser) return;
    try {
      localStorage.setItem(key, JSON.stringify({ p: this.position(), c: this.collapsed() }));
    } catch {
      /* storage full or blocked */
    }
  }

  private load(): void {
    const key = this.storageKey();
    if (!key) return;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const v = JSON.parse(raw) as { p?: unknown; c?: unknown } | null;
      if (v && typeof v.p === 'number' && Number.isFinite(v.p)) this.position.set(tngCompareClampPosition(v.p, this.minLimit()));
      if (v && this.collapsible() && (v.c === 'start' || v.c === 'end')) this.collapsed.set(v.c);
    } catch {
      /* broken or unavailable storage */
    }
  }
}
