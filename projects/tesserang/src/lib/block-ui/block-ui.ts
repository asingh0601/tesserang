import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  input,
  numberAttribute,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TngTextPipe } from '../i18n/i18n';

/**
 * Blocks a region while something loads: the content becomes inert (no pointer, no keyboard, hidden from
 * assistive tech) under a translucent cover with a spinner and an optional message. With `fullScreen` the
 * cover is fixed over the whole viewport instead (the page itself is not made inert).
 *
 * `delay` holds the cover back so a fast load never flashes it, and `minDuration` keeps it up long enough to be seen once shown.
 *
 *     <tng-block-ui [blocked]="loading" message="Saving..."> ...form... </tng-block-ui>
 *
 * @example
 * ```html
 * <tng-block-ui [blocked]="saving()" message="Saving..." [delay]="150" [minDuration]="300">
 *   ...form...
 * </tng-block-ui>
 * ```
 */
@Component({
  selector: 'tng-block-ui',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './block-ui.scss',
  host: {
    class: 'tng-block-ui',
    '[class.tng-block-ui--blocked]': 'covered()',
    '[attr.aria-busy]': 'blocked() || null',
  },
  template: `
    <div class="tng-block-ui__content" [attr.inert]="covered() && !fullScreen() ? '' : null"><ng-content /></div>
    @if (covered()) {
      <div class="tng-block-ui__cover" [class.tng-block-ui__cover--full]="fullScreen()" role="status">
        @if (spinner()) {
          <span class="tng-block-ui__spinner" aria-hidden="true"></span>
        }
        @if (message()) {
          <span class="tng-block-ui__message">{{ message() }}</span>
        } @else {
          <span class="tng-block-ui__sr">{{ label() | tngText: 'tng.blockUi.label' : 'Loading' }}</span>
        }
      </div>
    }
  `,
})
export class TngBlockUi {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  /** Covers the content with a blocking overlay while true. */
  readonly blocked = input(false, { transform: booleanAttribute });
  /** Text under the spinner. */
  readonly message = input('');
  /** Announced to screen readers when there is no visible message. */
  readonly label = input('Loading');
  /** Shows a spinner on the overlay. */
  readonly spinner = input(true, { transform: booleanAttribute });
  /** Blocks the whole page instead of the host element. */
  readonly fullScreen = input(false, { transform: booleanAttribute });
  /** Milliseconds `blocked` must stay true before the cover appears, so quick loads do not flash it. Default 0 (immediately). */
  readonly delay = input(0, { transform: numberAttribute });
  /** Milliseconds the cover stays once it has appeared, even if `blocked` turns false sooner. Default 0. */
  readonly minDuration = input(0, { transform: numberAttribute });

  private readonly shown = signal(false);
  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private shownAt = 0;

  /** Whether the cover is drawn: `blocked` itself when no timing is set, otherwise after the delay and for the minimum time. */
  protected readonly covered = computed(() => (this.delay() <= 0 && this.minDuration() <= 0 ? this.blocked() : this.shown()));

  constructor() {
    effect(() => {
      const blocked = this.blocked();
      const delay = this.delay();
      const min = this.minDuration();
      if (delay <= 0 && min <= 0) return;
      untracked(() => (blocked ? this.request(delay) : this.release(min)));
    });
    inject(DestroyRef).onDestroy(() => this.clear());
  }

  private request(delay: number): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = null;
    if (this.shown() || this.showTimer || !this.browser) return;
    if (delay <= 0) return this.reveal();
    this.showTimer = setTimeout(() => {
      this.showTimer = null;
      this.reveal();
    }, delay);
  }

  private reveal(): void {
    this.shownAt = Date.now();
    this.shown.set(true);
  }

  private release(min: number): void {
    if (this.showTimer) clearTimeout(this.showTimer);
    this.showTimer = null;
    if (!this.shown()) return;
    const left = min - (Date.now() - this.shownAt);
    if (left <= 0) return this.shown.set(false);
    if (this.hideTimer) return;
    this.hideTimer = setTimeout(() => {
      this.hideTimer = null;
      this.shown.set(false);
    }, left);
  }

  private clear(): void {
    if (this.showTimer) clearTimeout(this.showTimer);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.showTimer = this.hideTimer = null;
  }
}

/**
 * A page-wide loading overlay you drive from code. Call `show()` when a request starts and `hide()` when it ends: a counter keeps the overlay up
 * until every overlapping request has finished, `showDelay` keeps it from flashing for fast requests and `minVisible` keeps it up long enough to be seen.
 * Put `<tng-busy-host />` once in the root component to draw it.
 *
 * @example
 * ```ts
 * const busy = inject(TngBusy);
 * busy.show();
 * try { await save(); } finally { busy.hide(); }
 * // or: await busy.run(save());
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngBusy {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  /** Milliseconds a busy state must last before the overlay shows. Default 150. */
  readonly showDelay = signal(150);
  /** Milliseconds the overlay stays once shown. Default 300. */
  readonly minVisible = signal(300);
  /** Optional text under the spinner while busy. */
  readonly message = signal('');

  private readonly count = signal(0);
  private readonly shown = signal(false);
  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private shownAt = 0;

  /** True while at least one `show()` has no matching `hide()`, regardless of the delay. */
  readonly busy = computed(() => this.count() > 0);
  /** True while the overlay is actually drawn (after `showDelay`, for at least `minVisible`). */
  readonly visible = this.shown.asReadonly();

  /** Starts a busy period. Every `show()` needs one `hide()`. */
  show(): void {
    const first = this.count() === 0;
    this.count.update((n) => n + 1);
    if (!first || !this.browser) return;
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = null;
    if (this.shown()) return;
    const delay = this.showDelay();
    if (delay <= 0) return this.reveal();
    this.showTimer = setTimeout(() => {
      this.showTimer = null;
      this.reveal();
    }, delay);
  }

  /** Ends one busy period. The overlay goes when the last one ends (after `minVisible` if it was already showing). */
  hide(): void {
    if (this.count() === 0) return;
    this.count.update((n) => n - 1);
    if (this.count() > 0) return;
    this.release();
  }

  /** Ends every busy period at once and hides the overlay (for example after a navigation). */
  reset(): void {
    this.count.set(0);
    this.release();
  }

  /** Runs a promise inside a busy period and returns its result. */
  async run<T>(work: Promise<T> | (() => Promise<T>)): Promise<T> {
    this.show();
    try {
      return await (typeof work === 'function' ? work() : work);
    } finally {
      this.hide();
    }
  }

  private reveal(): void {
    this.shownAt = Date.now();
    this.shown.set(true);
  }

  private release(): void {
    if (this.showTimer) clearTimeout(this.showTimer);
    this.showTimer = null;
    if (!this.shown()) return;
    const left = this.minVisible() - (Date.now() - this.shownAt);
    if (left <= 0) return this.shown.set(false);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      this.hideTimer = null;
      this.shown.set(false);
    }, left);
  }
}

/**
 * Draws the `TngBusy` overlay. Place it once, near the root of the app; nothing shows without it.
 *
 * @example
 * ```html
 * <tng-busy-host label="Loading" />
 * ```
 */
@Component({
  selector: 'tng-busy-host',
  imports: [TngBlockUi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-busy-host' },
  template: `<tng-block-ui [blocked]="busy.visible()" [fullScreen]="true" [message]="busy.message()" [label]="label()" [spinner]="spinner()" />`,
})
export class TngBusyHost {
  protected readonly busy = inject(TngBusy);
  /** Announced to screen readers while the overlay shows and no message is set. */
  readonly label = input('Loading');
  /** Shows a spinner on the overlay. */
  readonly spinner = input(true, { transform: booleanAttribute });
  /** Overrides `TngBusy.showDelay` (milliseconds) when set. */
  readonly showDelay = input<number | null>(null);
  /** Overrides `TngBusy.minVisible` (milliseconds) when set. */
  readonly minVisible = input<number | null>(null);

  constructor() {
    effect(() => {
      const d = this.showDelay();
      const m = this.minVisible();
      untracked(() => {
        if (d !== null) this.busy.showDelay.set(d);
        if (m !== null) this.busy.minVisible.set(m);
      });
    });
  }
}
