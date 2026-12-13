import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { tngFocusables, tngLockScroll, tngModalIsTop, tngModalPop, tngModalPush, tngReducedMotion, tngTrapTab, tngUnlockScroll } from '../dialog/modal-utils';
import { tngEscapeClaimed, tngUid } from '../overlay/overlay';

/** Why a bottom sheet closed itself: Escape, a click on the backdrop, a drag or flick down, or the handle. */
export type TngSheetDismissReason = 'escape' | 'backdrop' | 'drag' | 'handle';

/**
 * Cleans the snap points of a bottom sheet: keeps finite numbers, limits them to 5 to 100 (percent of the viewport
 * height), sorts them ascending and removes duplicates. An empty or invalid list becomes `[100]`.
 *
 * @example
 * ```ts
 * tngSheetSnaps([60, 25, 25, 180, 'x']); // [25, 60, 100]
 * ```
 */
export function tngSheetSnaps(points: unknown): number[] {
  const list = Array.isArray(points) ? points : [];
  const clean = list.filter((p): p is number => typeof p === 'number' && Number.isFinite(p)).map((p) => Math.min(100, Math.max(5, p)));
  const unique = [...new Set(clean)].sort((a, b) => a - b);
  return unique.length ? unique : [100];
}

/**
 * Picks where a released sheet settles. `visible` is the visible height in px, `velocity` the vertical speed in px per
 * millisecond (positive means moving down), `snapsPx` the snap heights in px in ascending order. The sheet is projected
 * ahead by its momentum and the nearest snap wins; with `dismissible` a fully closed sheet is also a target. Returns the
 * snap index, or -1 for closed.
 *
 * @example
 * ```ts
 * tngSheetSettle(300, 0, [200, 500], true); // 0, the nearest
 * tngSheetSettle(300, 1.5, [200, 500], true); // -1, flicked down hard
 * ```
 */
export function tngSheetSettle(visible: number, velocity: number, snapsPx: readonly number[], dismissible: boolean): number {
  if (!snapsPx.length) return -1;
  const v = Number.isFinite(velocity) ? velocity : 0;
  const here = Number.isFinite(visible) ? visible : 0;
  const projected = here - v * 180;
  let best = -1;
  let bestDistance = dismissible ? Math.abs(projected) : Infinity;
  for (let i = 0; i < snapsPx.length; i++) {
    const d = Math.abs(projected - snapsPx[i]);
    if (d <= bestDistance) {
      best = i;
      bestDistance = d;
    }
  }
  return best === -1 && !dismissible ? 0 : best;
}

interface Drag {
  startY: number;
  startIndex: number;
  startPx: number;
  vh: number;
  snapsPx: number[];
  samples: { t: number; y: number }[];
  moved: boolean;
}

/**
 * A sheet that slides up from the bottom of the screen and rests at snap points (for example 25%, 60% and 100% of the
 * viewport height). Drag or flick the handle, or drag the content when it is scrolled to the top; modal by default with
 * a backdrop, focus trap, focus return, Escape and scroll lock, or non-modal as a bottom panel for desktop. Bind
 * `[(open)]` and `[(snapIndex)]`. The handle is a button: Up and Down change the snap, Down on the lowest snap closes.
 *
 *     <tng-bottom-sheet [(open)]="open" [snapPoints]="[30, 60, 100]">Content</tng-bottom-sheet>
 *
 * @example
 * ```html
 * <button (click)="open.set(true)">Filters</button>
 * <tng-bottom-sheet [(open)]="open" [(snapIndex)]="snap" [snapPoints]="[25, 60, 100]" ariaLabel="Filters">
 *   <div tngSheetHeader><h2>Filters</h2></div>
 *   ...the content...
 * </tng-bottom-sheet>
 * ```
 */
@Component({
  selector: 'tng-bottom-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './bottom-sheet.scss',
  host: {
    class: 'tng-sheet-host',
    '(document:keydown.escape)': 'onEscape($event)',
  },
  template: `
    <div
      #layer
      class="tng-sheet-layer"
      [class.tng-sheet-layer--open]="shown()"
      [class.tng-sheet-layer--modal]="modal()"
      [class.tng-sheet-layer--dragging]="dragging()"
      [attr.inert]="rendered() ? null : ''"
      [style.--tng-sheet-max]="maxSnap()"
      [style.--tng-sheet-snap]="currentSnap()"
      [style.--tng-sheet-drag.px]="dragPx()"
      [style.--tng-sheet-width]="maxWidth() || null"
    >
      @if (modal()) {
        <div class="tng-sheet__backdrop" [class.tng-sheet__backdrop--dim]="backdrop()" aria-hidden="true" (click)="onBackdrop()"></div>
      }
      <div
        #sheet
        class="tng-sheet"
        role="dialog"
        tabindex="-1"
        [attr.aria-modal]="modal() ? 'true' : null"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-hidden]="rendered() ? null : 'true'"
        (keydown)="onKeydown($event)"
      >
        <div
          class="tng-sheet__top"
          (pointerdown)="onDown($event)"
          (pointermove)="onMove($event)"
          (pointerup)="onUp($event)"
          (pointercancel)="onUp($event)"
        >
          @if (showHandle()) {
            <button
              #handle
              type="button"
              class="tng-sheet__handle"
              [attr.aria-label]="handleLabel()"
              [attr.aria-describedby]="hintId"
              (click)="onHandleClick($event)"
              (keydown)="onHandleKey($event)"
            >
              <span class="tng-sheet__pill" aria-hidden="true"></span>
            </button>
          }
          <ng-content select="[tngSheetHeader]" />
        </div>
        <div #body class="tng-sheet__body">
          <ng-content />
        </div>
      </div>
    </div>
    <span class="tng-sheet__sr" [id]="hintId">{{ handleHint() }}</span>
    <span class="tng-sheet__sr" role="status" aria-live="polite">{{ announcement() }}</span>
  `,
})
export class TngBottomSheet implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Whether the sheet is open. */
  readonly open = model(false);
  /** Index of the snap point the sheet rests at (in the sorted list). */
  readonly snapIndex = model(0);
  /** Snap heights in percent of the viewport height. Unsorted, duplicate or out-of-range values are cleaned. */
  readonly snapPoints = input<number[]>([30, 60, 100]);
  /** Modal sheets dim the page, trap focus, lock page scroll and close on Escape or a backdrop click. Off makes a bottom panel. */
  readonly modal = input(true, { transform: booleanAttribute });
  /** Show the dimming backdrop (modal only). Without it a transparent layer still blocks the page. */
  readonly backdrop = input(true, { transform: booleanAttribute });
  /** Allow closing by Escape, backdrop click, dragging down and Down on the lowest snap. Off keeps the sheet at its lowest snap. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Show the drag handle button at the top. */
  readonly showHandle = input(true, { transform: booleanAttribute });
  /** CSS width limit, for example `40rem`, to use the sheet as a centred bottom panel on wide screens. */
  readonly maxWidth = input('');
  /** Accessible name of the sheet. */
  readonly ariaLabel = input('Bottom sheet');
  /** Accessible name of the handle button. */
  readonly handleLabel = input('Resize sheet');
  /** Description read with the handle. */
  readonly handleHint = input('Press Up or Down to change the height. Down on the lowest height closes the sheet.');
  /** Spoken after a snap change; `{percent}`, `{index}` and `{count}` are replaced. */
  readonly snapText = input('Sheet height {percent} percent, step {index} of {count}');
  /** Spoken when the sheet closes. */
  readonly closedText = input('Sheet closed');
  /** Emits why the sheet closed itself (not when the app sets `open` to false). */
  readonly dismissed = output<TngSheetDismissReason>();

  protected readonly hintId = tngUid('tng-sheet-hint');
  protected readonly announcement = signal('');
  protected readonly rendered = signal(false);
  protected readonly shown = signal(false);
  protected readonly dragging = signal(false);
  protected readonly dragPx = signal(0);

  private readonly layerRef = viewChild<ElementRef<HTMLElement>>('layer');
  private readonly sheetRef = viewChild<ElementRef<HTMLElement>>('sheet');
  private readonly bodyRef = viewChild<ElementRef<HTMLElement>>('body');
  private readonly handleRef = viewChild<ElementRef<HTMLElement>>('handle');

  private locked = false;
  private pushed = false;
  private opener: HTMLElement | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private frame: number | null = null;
  private drag: Drag | null = null;
  private suppressClick = false;
  private touchCleanup: (() => void) | null = null;
  private portaled: HTMLElement | null = null;
  private announced = false;

  /** The cleaned, sorted snap points in percent. */
  readonly snaps = computed(() => tngSheetSnaps(this.snapPoints()));
  protected readonly maxSnap = computed(() => this.snaps()[this.snaps().length - 1]);
  /** The snap index in use, kept inside the list. */
  readonly index = computed(() => {
    const i = Math.round(this.snapIndex());
    return Number.isFinite(i) ? Math.min(this.snaps().length - 1, Math.max(0, i)) : 0;
  });
  protected readonly currentSnap = computed(() => this.snaps()[this.index()]);

  constructor() {
    effect(() => {
      const o = this.open();
      untracked(() => (o ? this.onOpen() : this.onClose()));
    });
    afterNextRender(() => {
      const layer = this.layerRef()?.nativeElement;
      if (layer) {
        this.doc.body.appendChild(layer);
        this.portaled = layer;
      }
      this.bindBodyTouch();
    });
  }

  ngOnDestroy(): void {
    this.clearTimers();
    this.touchCleanup?.();
    this.releaseModal();
    this.portaled?.remove();
    this.portaled = null;
  }

  // ----------------------------------------------------------------- open and close

  private onOpen(): void {
    if (!this.browser) {
      this.rendered.set(true);
      this.shown.set(true);
      return;
    }
    this.clearTimers();
    this.opener = this.doc.activeElement as HTMLElement | null;
    this.rendered.set(true);
    if (this.modal() && !this.locked) {
      this.locked = true;
      tngLockScroll(this.doc);
    }
    if (this.modal() && !this.pushed) {
      this.pushed = true;
      tngModalPush(this);
    }
    this.announced = false;
    // Wait a frame so the closed position is painted first and the slide-in can run.
    this.frame = requestAnimationFrame(() => {
      this.frame = requestAnimationFrame(() => {
        this.frame = null;
        if (!this.open()) return;
        this.shown.set(true);
        if (this.modal()) this.focusInside();
      });
    });
  }

  private onClose(): void {
    if (!this.browser) {
      this.rendered.set(false);
      this.shown.set(false);
      return;
    }
    const wasRendered = this.rendered();
    this.clearTimers();
    this.cancelDrag();
    this.shown.set(false);
    this.releaseModal();
    if (!wasRendered) return;
    this.say(this.closedText());
    const wait = tngReducedMotion(this.doc) ? 0 : 280;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.open()) this.rendered.set(false);
    }, wait);
    const o = this.opener;
    this.opener = null;
    const active = this.doc.activeElement;
    const inside = !!active && !!this.layerRef()?.nativeElement.contains(active);
    if (o && this.doc.contains(o) && (this.modal() || inside || active === this.doc.body)) o.focus();
  }

  private releaseModal(): void {
    if (this.locked) {
      this.locked = false;
      tngUnlockScroll(this.doc);
    }
    if (this.pushed) {
      this.pushed = false;
      tngModalPop(this);
    }
  }

  private clearTimers(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  private focusInside(): void {
    const body = this.bodyRef()?.nativeElement;
    const sheet = this.sheetRef()?.nativeElement;
    if (!sheet) return;
    const auto = sheet.querySelector<HTMLElement>('[autofocus]');
    const inBody = body ? tngFocusables(body)[0] : undefined;
    (auto ?? inBody ?? this.handleRef()?.nativeElement ?? sheet).focus({ preventScroll: true });
  }

  private dismiss(reason: TngSheetDismissReason): void {
    if (!this.dismissible()) return;
    this.open.set(false);
    this.dismissed.emit(reason);
  }

  protected onEscape(e: Event): void {
    if (!this.open() || !this.dismissible() || tngEscapeClaimed(e)) return;
    if (this.modal()) {
      if (tngModalIsTop(this)) this.dismiss('escape');
    } else if (this.sheetRef()?.nativeElement.contains(e.target as Node)) {
      this.dismiss('escape');
    }
  }

  protected onBackdrop(): void {
    this.dismiss('backdrop');
  }

  protected onKeydown(e: KeyboardEvent): void {
    const sheet = this.sheetRef()?.nativeElement;
    if (sheet && this.modal()) tngTrapTab(e, sheet);
  }

  // ----------------------------------------------------------------- snap changes

  private setIndex(i: number): void {
    const clamped = Math.min(this.snaps().length - 1, Math.max(0, i));
    if (clamped !== this.snapIndex()) this.snapIndex.set(clamped);
    this.say(this.snapText().replace('{percent}', String(this.snaps()[clamped])).replace('{index}', String(clamped + 1)).replace('{count}', String(this.snaps().length)));
  }

  private say(text: string): void {
    this.announcement.update((prev) => (prev === text ? text + String.fromCharCode(0xa0) : text));
  }

  protected onHandleClick(e: MouseEvent): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      e.preventDefault();
      return;
    }
    const last = this.snaps().length - 1;
    this.setIndex(this.index() >= last ? 0 : this.index() + 1);
  }

  protected onHandleKey(e: KeyboardEvent): void {
    const last = this.snaps().length - 1;
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        this.setIndex(this.index() + 1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (this.index() > 0) this.setIndex(this.index() - 1);
        else if (this.dismissible()) this.dismiss('handle');
        else this.say(this.snapText().replace('{percent}', String(this.snaps()[0])).replace('{index}', '1').replace('{count}', String(last + 1)));
        break;
      case 'Home':
        e.preventDefault();
        this.setIndex(0);
        break;
      case 'End':
        e.preventDefault();
        this.setIndex(last);
        break;
    }
  }

  // ----------------------------------------------------------------- dragging

  private beginDrag(y: number): void {
    const vh = this.doc.defaultView?.innerHeight || 800;
    const snapsPx = this.snaps().map((s) => (s / 100) * vh);
    this.drag = { startY: y, startIndex: this.index(), startPx: snapsPx[this.index()], vh, snapsPx, samples: [{ t: performance.now(), y }], moved: false };
    this.dragging.set(true);
    this.dragPx.set(0);
  }

  private moveDrag(y: number): void {
    const d = this.drag;
    if (!d) return;
    const dy = y - d.startY;
    if (Math.abs(dy) > 4) d.moved = true;
    d.samples.push({ t: performance.now(), y });
    if (d.samples.length > 12) d.samples.shift();
    const top = d.snapsPx[d.snapsPx.length - 1];
    const floor = this.dismissible() ? 0 : d.snapsPx[0];
    let visible = d.startPx - dy;
    if (visible > top) visible = top + (visible - top) * 0.15;
    if (visible < floor) visible = floor - (floor - visible) * 0.15;
    visible = Math.max(0, visible);
    this.dragPx.set(d.startPx - visible);
  }

  private endDrag(apply: boolean): void {
    const d = this.drag;
    this.drag = null;
    this.dragging.set(false);
    if (!d) return;
    const now = performance.now();
    const last = d.samples[d.samples.length - 1];
    const ref = d.samples.find((s) => now - s.t <= 120) ?? last;
    const dt = last.t - ref.t;
    const fresh = now - last.t < 100;
    const velocity = fresh && dt > 8 ? (last.y - ref.y) / dt : 0;
    const visible = d.startPx - this.dragPx();
    this.dragPx.set(0);
    if (!apply || !d.moved) return;
    const target = tngSheetSettle(visible, velocity, d.snapsPx, this.dismissible());
    if (target === -1) this.dismiss('drag');
    else this.setIndex(target);
  }

  private cancelDrag(): void {
    if (this.drag) this.endDrag(false);
  }

  protected onDown(e: PointerEvent): void {
    if (e.button !== 0 || this.drag || !this.open()) return;
    const t = e.target as HTMLElement;
    if (t.closest('a,input,select,textarea,[data-tng-no-drag]')) return;
    this.capture(e);
    this.beginDrag(e.clientY);
  }

  private capture(e: PointerEvent): void {
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
  }

  protected onMove(e: PointerEvent): void {
    if (this.drag) this.moveDrag(e.clientY);
  }

  protected onUp(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      /* not captured */
    }
    if (d.moved) {
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false), 0);
    }
    this.endDrag(e.type === 'pointerup');
  }

  /** Content drags: only when the content is at its top (so scrolling is never stolen), and with touch only. */
  private bindBodyTouch(): void {
    const body = this.bodyRef()?.nativeElement;
    if (!body) return;
    let y0 = 0;
    let owns = false;
    let armed = false;
    const start = (ev: TouchEvent) => {
      armed = ev.touches.length === 1 && !this.drag && this.open();
      owns = false;
      y0 = ev.touches[0]?.clientY ?? 0;
    };
    const move = (ev: TouchEvent) => {
      if (!armed || ev.touches.length !== 1) return;
      const y = ev.touches[0].clientY;
      if (!owns) {
        const dy = y - y0;
        const atTop = body.scrollTop <= 0;
        const canGrow = this.index() < this.snaps().length - 1;
        const canShrink = this.index() > 0 || this.dismissible();
        if (atTop && ((dy > 6 && canShrink) || (dy < -6 && canGrow)) && ev.cancelable) {
          owns = true;
          this.beginDrag(y0);
        } else {
          if (Math.abs(dy) > 6 && !atTop) armed = false;
          return;
        }
      }
      ev.preventDefault();
      this.moveDrag(y);
    };
    const end = (ev: TouchEvent) => {
      if (owns) {
        if (ev.cancelable) ev.preventDefault();
        this.endDrag(ev.type === 'touchend');
      }
      owns = false;
      armed = false;
    };
    body.addEventListener('touchstart', start, { passive: true });
    body.addEventListener('touchmove', move, { passive: false });
    body.addEventListener('touchend', end);
    body.addEventListener('touchcancel', end);
    this.touchCleanup = () => {
      body.removeEventListener('touchstart', start);
      body.removeEventListener('touchmove', move);
      body.removeEventListener('touchend', end);
      body.removeEventListener('touchcancel', end);
    };
  }
}
