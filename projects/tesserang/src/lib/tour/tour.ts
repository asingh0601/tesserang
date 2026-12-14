import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';
import { tngEscapeClaimed, tngUid } from '../overlay/overlay';
import { tngReducedMotion, tngTrapTab } from '../dialog/modal-utils';

/** Where the card sits relative to its target; `auto` picks the side with room. */
export type TngTourPlacement = 'top' | 'bottom' | 'left' | 'right' | 'auto';

/** What the card shows as progress: the step dots, the `Step n of m` text, both or nothing. */
export type TngTourProgress = 'both' | 'dots' | 'text' | 'none';

/** What to do with a step whose target element is not on the page. */
export type TngTourMissingTarget = 'center' | 'skip';

/** One step of a tour. */
export interface TngTourStep {
  /** CSS selector or element to highlight. Without a target the card is centred. */
  target?: string | HTMLElement;
  /** Heading of the card. */
  title: string;
  /** Body text of the card (plain text). */
  content: string;
  /** Preferred side of the card; flips when there is no room. Default `auto`. */
  placement?: TngTourPlacement;
  /** Blocks clicks on the highlighted element while this step is shown. */
  disableInteraction?: boolean;
  /** Text of the forward button on this step, replacing the default Next or Done. */
  nextLabel?: string;
  /** Name of a `tng-icon` drawn in a badge above the title, mostly for welcome and closing cards without a target (for example `lucide:party-popper`). */
  icon?: string;
  /** Decides when the tour is opened whether the step is part of it (for example a role check). A step that returns false is left out, and the progress counts only the steps that remain. */
  when?: () => boolean;
}

/** A rectangle in viewport pixels. */
export interface TngTourRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The computed position of the card. */
export interface TngTourPlacementResult {
  /** The side actually used; `center` when no side has room or there is no target. */
  placement: 'top' | 'bottom' | 'left' | 'right' | 'center';
  /** Card left edge in viewport pixels. */
  left: number;
  /** Card top edge in viewport pixels. */
  top: number;
  /** Offset of the arrow along the card edge facing the target, in pixels. */
  arrow: number;
}

const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Chooses the side and coordinates of the card for a target. Pure so it can be tested without a DOM.
 * A wanted side is used when it fits and flipped to the opposite one otherwise; `auto` tries bottom, top,
 * right, left. The card stays `margin` pixels inside the viewport; with no room anywhere it is centred.
 */
export function tngTourPlace(
  target: TngTourRect | null,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  wanted: TngTourPlacement = 'auto',
  gap = 14,
  margin = 8,
): TngTourPlacementResult {
  const center = (): TngTourPlacementResult => ({
    placement: 'center',
    left: Math.max(margin, (viewport.width - card.width) / 2),
    top: Math.max(margin, (viewport.height - card.height) / 2),
    arrow: 0,
  });
  if (!target) return center();

  const space = {
    top: target.top - margin,
    bottom: viewport.height - (target.top + target.height) - margin,
    left: target.left - margin,
    right: viewport.width - (target.left + target.width) - margin,
  };
  const fits = (side: 'top' | 'bottom' | 'left' | 'right') =>
    side === 'top' || side === 'bottom' ? space[side] >= card.height + gap : space[side] >= card.width + gap;

  const order: ('top' | 'bottom' | 'left' | 'right')[] =
    wanted === 'auto'
      ? ['bottom', 'top', 'right', 'left']
      : [wanted, OPPOSITE[wanted], ...(wanted === 'top' || wanted === 'bottom' ? (['right', 'left'] as const) : (['bottom', 'top'] as const))];
  const side = order.find(fits);
  if (!side) return center();

  const cx = target.left + target.width / 2;
  const cy = target.top + target.height / 2;
  const maxLeft = Math.max(margin, viewport.width - card.width - margin);
  const maxTop = Math.max(margin, viewport.height - card.height - margin);
  let left: number;
  let top: number;
  let arrow: number;
  if (side === 'top' || side === 'bottom') {
    left = clamp(cx - card.width / 2, margin, maxLeft);
    top = side === 'bottom' ? target.top + target.height + gap : target.top - gap - card.height;
    arrow = clamp(cx - left, 18, Math.max(18, card.width - 18));
  } else {
    top = clamp(cy - card.height / 2, margin, maxTop);
    left = side === 'right' ? target.left + target.width + gap : target.left - gap - card.width;
    arrow = clamp(cy - top, 18, Math.max(18, card.height - 18));
  }
  return { placement: side, left, top, arrow };
}

/** SVG path of the dimmed page: the whole viewport with a rounded hole over the target (even-odd fill). */
export function tngTourCutoutPath(width: number, height: number, hole: TngTourRect | null, radius = 8): string {
  const full = `M0 0H${width}V${height}H0Z`;
  if (!hole) return full;
  const r = Math.max(0, Math.min(radius, hole.width / 2, hole.height / 2));
  const { left: x, top: y, width: w, height: h } = hole;
  return (
    `${full}M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}

/**
 * A product tour. Bind `[(open)]` and optionally `[(step)]`; pass `steps`. The page is dimmed with a spotlight around the
 * target of the current step and a card with an arrow explains it. Escape or Skip closes, arrow keys move between steps,
 * focus moves to the card and returns to the opener afterwards.
 *
 * @example
 * ```html
 * <tng-tour [steps]="steps" [(open)]="open" [(step)]="step"
 *   (finished)="onFinished()" (skipped)="onSkipped($event)" />
 * ```
 */
@Component({
  selector: 'tng-tour',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './tour.scss',
  imports: [TngIcon],
  host: { class: 'tng-tour-host', '(document:keydown)': 'onDocKey($event)' },
  template: `
    @if (open() && current(); as s) {
      <div #root class="tng-tour" [class.tng-tour--ready]="!!pos()">
        <svg class="tng-tour__mask" aria-hidden="true" [attr.viewBox]="'0 0 ' + vp().width + ' ' + vp().height" preserveAspectRatio="none">
          <path class="tng-tour__dim" fill-rule="evenodd" [attr.d]="maskPath()" (click)="onMask()" />
        </svg>
        @if (spot(); as r) {
          <div
            class="tng-tour__ring"
            [class.tng-tour__ring--block]="s.disableInteraction"
            [style.left.px]="r.left"
            [style.top.px]="r.top"
            [style.width.px]="r.width"
            [style.height.px]="r.height"
          ></div>
        }
        <div
          #card
          class="tng-tour__card"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          [attr.aria-labelledby]="titleId"
          [attr.aria-describedby]="bodyId"
          [attr.data-placement]="sheet() ? 'sheet-' + sheet() : (pos()?.placement ?? 'center')"
          [style.left.px]="sheet() ? null : pos()?.left"
          [style.top.px]="sheet() ? null : pos()?.top"
          [style.--tng-tour-arrow]="(pos()?.arrow ?? 0) + 'px'"
          (keydown)="onCardKey($event)"
        >
          @if (!sheet() && pos() && pos()!.placement !== 'center') {
            <span class="tng-tour__arrow" aria-hidden="true"></span>
          }
          @if (s.icon) {
            <span class="tng-tour__icon" aria-hidden="true"><tng-icon [name]="s.icon" size="1.4rem" /></span>
          }
          @if (progress() === 'both' || progress() === 'text') {
            <div class="tng-tour__progress">{{ stepText() }}</div>
          }
          <div class="tng-tour__title" [id]="titleId">{{ s.title }}</div>
          <div class="tng-tour__content" [id]="bodyId">{{ s.content }}</div>
          <div class="tng-tour__foot">
            @if (progress() === 'both' || progress() === 'dots') {
              <ol class="tng-tour__dots" aria-hidden="true">
                @for (d of dots(); track d) {
                  <li [class.tng-tour__dot--on]="d === idx()"></li>
                }
              </ol>
            }
            <div class="tng-tour__actions">
              @if (!isLast()) {
                <button type="button" class="tng-tour__btn tng-tour__btn--text" (click)="skip()">{{ skipText() }}</button>
              }
              @if (!isFirst()) {
                <button type="button" class="tng-tour__btn" (click)="back()">{{ backText() }}</button>
              }
              <button type="button" class="tng-tour__btn tng-tour__btn--primary" (click)="next()">
                {{ s.nextLabel ?? (isLast() ? doneText() : nextText()) }}
              </button>
            </div>
          </div>
        </div>
        <div class="tng-tour__sr" role="status" aria-live="polite">{{ announcement() }}</div>
      </div>
    }
  `,
})
export class TngTour implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The steps of the tour, in order. */
  readonly steps = input<TngTourStep[]>([]);
  /** The steps as an array: null or undefined entries and steps whose `when` returns false are left out. */
  private readonly base = computed<TngTourStep[]>(() => (Array.isArray(this.steps()) ? this.steps().filter((s) => !!s && (!s.when || s.when())) : []));
  /** The steps that really run: with `missingTarget="skip"` the ones whose target is not visible when the tour opens are dropped, so progress counts only shown steps. */
  private readonly available = signal<TngTourStep[] | null>(null);
  private readonly list = computed<TngTourStep[]>(() => this.available() ?? this.base());
  /** Whether the tour is showing. Two-way bindable. */
  readonly open = model(false);
  /** Index of the current step, starting at 0 and reset to 0 when the tour closes. Two-way bindable; `(stepChange)` emits the new index whenever it moves. */
  readonly step = model(0);
  /** Text of the forward button. */
  readonly nextLabel = input('Next');
  /** Text of the back button. */
  readonly backLabel = input('Back');
  /** Text of the button that closes the tour early. */
  readonly skipLabel = input('Skip');
  /** Text of the forward button on the last step. */
  readonly doneLabel = input('Done');
  /** Progress text; `{n}` is the current step and `{total}` the number of steps. */
  readonly stepLabel = input('Step {n} of {total}');
  /** Space in pixels between the target and the edge of the spotlight. */
  readonly spotlightPadding = input(6, { transform: numberAttribute });
  /** Closes the tour when the dimmed page is clicked. */
  readonly closeOnMaskClick = input(false, { transform: booleanAttribute });
  /** Scrolls the target into view when a step is shown. */
  readonly scrollIntoView = input(true, { transform: booleanAttribute });
  /** What to do when a step's target is not found: show the card in the centre or go on to the next step. */
  readonly missingTarget = input<TngTourMissingTarget>('center');
  /**
   * Milliseconds to wait for targets that are not on the page yet when the tour opens (a menu still rendering, a route that just loaded). The tour checks every
   * 100 ms and starts as soon as every target is visible, or when the time is up, and then applies `missingTarget` to what is still missing. 0 (default) does not wait.
   */
  readonly waitForTarget = input(0, { transform: numberAttribute });
  /** Emits the steps whose target was missing when the tour started (after any `waitForTarget`), so the app can log or explain them. */
  readonly targetsMissing = output<TngTourStep[]>();

  /** Which progress indicators the card shows: `both` (default), `dots`, `text` or `none`. */
  readonly progress = input<TngTourProgress>('both');
  /** Viewport width in pixels below which the card becomes a sheet pinned to the top or bottom edge (the side away from the target). 0 turns it off. */
  readonly sheetBelow = input(640, { transform: numberAttribute });
  /** localStorage key to remember that the tour was finished or skipped. Read it with `TngTour.hasSeen(key)` to decide whether to start the tour automatically; `TngTour.reset(key)` forgets it. */
  readonly storageKey = input('');

  /** Whether the tour stored under `key` was finished or skipped on this device. */
  static hasSeen(key: string): boolean {
    try {
      return !!key && typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  }

  /** Remembers the tour stored under `key` as seen. */
  static markSeen(key: string): void {
    try {
      if (key && typeof localStorage !== 'undefined') localStorage.setItem(key, '1');
    } catch {
      // storage blocked
    }
  }

  /** Forgets that the tour under `key` was seen, so `hasSeen` is false again. */
  static reset(key: string): void {
    try {
      if (key && typeof localStorage !== 'undefined') localStorage.removeItem(key);
    } catch {
      // storage blocked
    }
  }

  /** Emits when the last step's forward button is pressed. */
  readonly finished = output<void>();
  /** Emits the index of the step that was showing when the tour was skipped, closed with Escape or by a mask click. */
  readonly skipped = output<number>();

  protected readonly titleId = tngUid('tng-tour-title');
  protected readonly bodyId = tngUid('tng-tour-body');
  protected readonly pos = signal<TngTourPlacementResult | null>(null);
  protected readonly spot = signal<TngTourRect | null>(null);
  protected readonly vp = signal({ width: 0, height: 0 });
  /** `top` or `bottom` while the card is drawn as a phone sheet, otherwise null. */
  protected readonly sheet = signal<'top' | 'bottom' | null>(null);

  private readonly root = viewChild<ElementRef<HTMLElement>>('root');
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');

  /** The step index kept inside the list. */
  protected readonly idx = computed(() => Math.max(0, Math.min(this.step(), this.list().length - 1)));
  protected readonly current = computed(() => this.list()[this.idx()] ?? null);
  protected readonly isFirst = computed(() => this.idx() === 0);
  protected readonly isLast = computed(() => this.idx() >= this.list().length - 1);
  protected readonly dots = computed(() => Array.from({ length: this.list().length }, (_, i) => i));
  private readonly i18n = inject(TngI18n);
  protected readonly nextText = computed(() => tngText(this.i18n, 'tng.tour.nextLabel', this.nextLabel(), 'Next'));
  protected readonly backText = computed(() => tngText(this.i18n, 'tng.tour.backLabel', this.backLabel(), 'Back'));
  protected readonly skipText = computed(() => tngText(this.i18n, 'tng.tour.skipLabel', this.skipLabel(), 'Skip'));
  protected readonly doneText = computed(() => tngText(this.i18n, 'tng.tour.doneLabel', this.doneLabel(), 'Done'));
  protected readonly stepText = computed(() =>
    tngText(this.i18n, 'tng.tour.stepLabel', this.stepLabel(), 'Step {n} of {total}')
      .replace('{n}', String(this.idx() + 1))
      .replace('{total}', String(this.list().length)),
  );
  protected readonly announcement = computed(() => {
    const s = this.current();
    return this.open() && s ? `${this.stepText()}: ${s.title}. ${s.content}` : '';
  });
  protected readonly maskPath = computed(() => {
    const v = this.vp();
    return tngTourCutoutPath(v.width, v.height, this.spot());
  });

  private shown = false;
  private opener: HTMLElement | null = null;
  private target: HTMLElement | null = null;
  private frame = 0;
  private ro: ResizeObserver | null = null;
  private cleanup: (() => void)[] = [];

  constructor() {
    effect(() => {
      const open = this.open();
      this.idx();
      this.list();
      untracked(() => (open ? this.onShow() : this.onHide()));
    });
  }

  ngOnDestroy(): void {
    this.stopWaiting();
    this.detach();
    this.root()?.nativeElement.remove();
  }

  /** Moves to the next step, or finishes the tour on the last one. */
  next(): void {
    if (this.isLast()) this.finish();
    else this.go(1);
  }

  /** Moves to the previous step. */
  back(): void {
    this.go(-1);
  }

  /** Closes the tour and emits `skipped`. */
  skip(): void {
    if (!this.open()) return;
    this.skipped.emit(this.idx());
    this.remember();
    this.open.set(false);
  }

  /** Closes the tour and emits `finished`. */
  finish(): void {
    if (!this.open()) return;
    this.finished.emit();
    this.remember();
    this.open.set(false);
  }

  private remember(): void {
    const key = this.storageKey();
    if (key) TngTour.markSeen(key);
  }

  protected onMask(): void {
    if (this.closeOnMaskClick()) this.skip();
  }

  private go(dir: 1 | -1): void {
    const n = this.list().length;
    let i = this.idx() + dir;
    while (i >= 0 && i < n && this.isSkippable(i)) i += dir;
    if (i >= n) {
      this.finish();
      return;
    }
    if (i < 0) return;
    this.step.set(i);
  }

  private isSkippable(i: number): boolean {
    const s = this.list()[i];
    return this.missingTarget() === 'skip' && !!s?.target && !this.resolve(s);
  }

  private resolve(s: TngTourStep | null): HTMLElement | null {
    if (!s?.target || !this.browser) return null;
    const shown = (e: Element | null): e is HTMLElement => e instanceof HTMLElement && e.isConnected && e.getClientRects().length > 0 && this.visible(e);
    if (typeof s.target !== 'string') return shown(s.target) ? s.target : null;
    try {
      // The first match that is really visible: a selector may also match a hidden copy (an off-canvas menu, a desktop-only item).
      for (const el of Array.from(this.doc.querySelectorAll(s.target))) if (shown(el)) return el;
    } catch {
      // invalid selector
    }
    return null;
  }

  private visible(el: HTMLElement): boolean {
    const win = this.doc.defaultView;
    if (!win) return true;
    return win.getComputedStyle(el).visibility !== 'hidden';
  }

  private waited = false;
  private waitTimer: ReturnType<typeof setInterval> | null = null;

  private stopWaiting(): void {
    if (this.waitTimer !== null) clearInterval(this.waitTimer);
    this.waitTimer = null;
  }

  private onShow(): void {
    if (!this.browser || !this.current()) return;
    const limit = this.waitForTarget();
    if (!this.shown && !this.waited && limit > 0) {
      const pending = () => this.base().filter((st) => !!st.target && !this.resolve(st));
      if (pending().length) {
        // Wait for late targets; the overlay is not drawn yet, so nothing flickers.
        this.waited = true;
        const until = Date.now() + limit;
        this.stopWaiting();
        this.waitTimer = setInterval(() => {
          if (!this.open()) return this.stopWaiting();
          if (!pending().length || Date.now() >= until) {
            this.stopWaiting();
            this.onShow();
          }
        }, 100);
        return;
      }
    }
    if (!this.shown) {
      this.shown = true;
      const a = this.doc.activeElement;
      this.opener = a instanceof HTMLElement && a !== this.doc.body ? a : null;
      const gone = this.base().filter((st) => !!st.target && !this.resolve(st));
      if (gone.length) this.targetsMissing.emit(gone);
      if (this.missingTarget() === 'skip') {
        const kept = this.base().filter((st) => !st.target || !!this.resolve(st));
        this.available.set(kept);
        if (!kept.length) {
          queueMicrotask(() => this.finish());
          return;
        }
      }
    }
    // A step whose target is missing is skipped before anything is drawn.
    const i = this.idx();
    if (this.isSkippable(i)) {
      let j = i + 1;
      while (j < this.list().length && this.isSkippable(j)) j++;
      if (j >= this.list().length) {
        queueMicrotask(() => this.finish());
        return;
      }
      this.step.set(j);
      return;
    }
    afterNextRender(() => this.reveal(), { injector: this.injector });
  }

  private onHide(): void {
    this.stopWaiting();
    this.waited = false;
    if (!this.shown) return;
    this.shown = false;
    this.detach();
    this.pos.set(null);
    this.spot.set(null);
    this.sheet.set(null);
    this.available.set(null);
    this.target = null;
    // The next time the tour opens it starts from the beginning.
    if (this.step() !== 0) this.step.set(0);
    const opener = this.opener;
    this.opener = null;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }

  private reveal(): void {
    if (!this.open()) return;
    const root = this.root()?.nativeElement;
    const card = this.card()?.nativeElement;
    if (!root || !card) return;
    // Under <body> the overlay cannot be trapped below another stacking context of the page.
    if (root.parentElement !== this.doc.body) this.doc.body.appendChild(root);

    this.target = this.resolve(this.current());
    if (this.target && this.scrollIntoView()) {
      this.target.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: tngReducedMotion(this.doc) ? 'auto' : 'smooth' });
    }
    this.layout();
    this.attach();
    if (!card.contains(this.doc.activeElement)) card.focus({ preventScroll: true });
  }

  private layout(): void {
    const card = this.card()?.nativeElement;
    const win = this.doc.defaultView;
    if (!card || !win) return;
    const width = this.doc.documentElement.clientWidth || win.innerWidth;
    const height = this.doc.documentElement.clientHeight || win.innerHeight;
    this.vp.set({ width, height });
    const t = this.target?.isConnected ? this.target : null;
    let spot: TngTourRect | null = null;
    if (t) {
      const r = t.getBoundingClientRect();
      const p = this.spotlightPadding();
      spot = { left: r.left - p, top: r.top - p, width: r.width + 2 * p, height: r.height + 2 * p };
    }
    this.spot.set(spot);
    const below = this.sheetBelow();
    if (below > 0 && width < below) {
      // Phone: a sheet on the edge away from the target, so the spotlight stays visible.
      this.sheet.set(spot && spot.top + spot.height / 2 > height / 2 ? 'top' : 'bottom');
      this.pos.set({ placement: 'center', left: 0, top: 0, arrow: 0 });
      return;
    }
    this.sheet.set(null);
    this.pos.set(
      tngTourPlace(spot, { width: card.offsetWidth, height: card.offsetHeight }, { width, height }, this.current()?.placement ?? 'auto'),
    );
  }

  private schedule(): void {
    const win = this.doc.defaultView;
    if (!win || this.frame) return;
    this.frame = win.requestAnimationFrame(() => {
      this.frame = 0;
      this.layout();
    });
  }

  private attach(): void {
    if (!this.cleanup.length) {
      const win = this.doc.defaultView;
      if (!win) return;
      const on = () => this.schedule();
      win.addEventListener('resize', on);
      win.addEventListener('scroll', on, { capture: true, passive: true });
      this.cleanup.push(
        () => win.removeEventListener('resize', on),
        () => win.removeEventListener('scroll', on, { capture: true }),
        () => {
          if (this.frame) win.cancelAnimationFrame(this.frame);
          this.frame = 0;
        },
      );
      if (typeof win.ResizeObserver !== 'undefined') {
        const ro = new win.ResizeObserver(() => this.schedule());
        this.ro = ro;
        this.cleanup.push(() => ro.disconnect());
      }
    }
    if (this.ro) {
      this.ro.disconnect();
      const card = this.card()?.nativeElement;
      if (card) this.ro.observe(card);
      if (this.target) this.ro.observe(this.target);
    }
  }

  private detach(): void {
    this.cleanup.forEach((f) => f());
    this.cleanup = [];
    this.ro = null;
  }

  protected onDocKey(e: KeyboardEvent): void {
    if (!this.open() || e.defaultPrevented) return;
    if (e.key === 'Escape') {
      if (tngEscapeClaimed(e)) return;
      e.preventDefault();
      this.skip();
      return;
    }
    const card = this.card()?.nativeElement;
    const t = e.target as Node | null;
    // Arrow keys belong to the page unless focus is in the card (or nowhere in particular).
    if (!card || !t || !(card.contains(t) || t === this.doc.body || t === this.doc.documentElement)) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      this.next();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.back();
    }
  }

  protected onCardKey(e: KeyboardEvent): void {
    const card = this.card()?.nativeElement;
    if (card) tngTrapTab(e, card);
  }
}
