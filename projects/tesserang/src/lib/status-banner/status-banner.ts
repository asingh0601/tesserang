import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';

/** How serious the message is; it sets the colour, the icon and the ARIA role. */
export type TngStatusSeverity = 'info' | 'success' | 'warning' | 'danger' | 'maintenance';

const ICONS: Record<TngStatusSeverity, string> = {
  info: 'M3 12a9 9 0 1018 0 9 9 0 10-18 0M12 11v5M12 8h.01',
  success: 'M3 12a9 9 0 1018 0 9 9 0 10-18 0M8 12.5l3 3 5-6',
  warning: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  danger: 'M3 12a9 9 0 1018 0 9 9 0 10-18 0M12 7.5v5.5M12 16.5h.01',
  maintenance: 'M3 12a9 9 0 1018 0 9 9 0 10-18 0M12 7v5l3 2',
};

/**
 * A site-wide banner for status messages such as an outage or planned maintenance. Project the message as content,
 * and an optional action (a link or button) with the `tngAction` attribute. Danger and warning use `role="alert"`,
 * the others `role="status"`.
 *
 * `dismissible` plus a stable `id` and `version` remembers the dismissal in localStorage; a new `version` shows the
 * banner again. `until` adds a live countdown whose text comes from `countdownText`.
 *
 * @example
 * ```html
 * <tng-status-banner severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
 * ```
 */
@Component({
  selector: 'tng-status-banner',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './status-banner.scss',
  host: { class: 'tng-status-banner-host' },
  template: `
    @if (shown()) {
      <div
        class="tng-status"
        [class]="'tng-status tng-status--' + severity()"
        [class.tng-status--sticky]="sticky() && !inline()"
        [class.tng-status--inline]="inline()"
        [attr.role]="role()"
      >
        <svg class="tng-status__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path [attr.d]="icon()" />
        </svg>
        <div class="tng-status__body">
          @if (title()) {
            <strong class="tng-status__title">{{ title() }}</strong>
          }
          <span class="tng-status__msg"><ng-content /></span>
          @if (countdown(); as text) {
            <span class="tng-status__count" role="timer" aria-live="off">{{ text }}</span>
          }
        </div>
        <div class="tng-status__action"><ng-content select="[tngAction]" /></div>
        @if (dismissible()) {
          <button type="button" class="tng-status__close" [attr.aria-label]="dismissLabel() | tngText: 'tng.statusBanner.dismissLabel' : 'Dismiss'" (click)="dismiss()">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        }
      </div>
    }
  `,
})
export class TngStatusBanner {
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly i18n = inject(TngI18n);

  /** Colour, icon and role: info, success, warning, danger or maintenance. */
  readonly severity = input<TngStatusSeverity>('info');
  /** Bold lead-in text before the message. */
  readonly title = input('');
  /** Shows a close button and remembers the dismissal. */
  readonly dismissible = input(false, { transform: booleanAttribute });
  /** localStorage key that holds the dismissed banners. */
  readonly storageKey = input('tng-status-banner');
  /** Identifies this banner in storage; use a different id for each announcement. */
  readonly id = input('default');
  /** Raise it to show a dismissed banner again, for example when the message changes. */
  readonly version = input<string | number>(1);
  /** Stay at the top of the viewport while the page scrolls. */
  readonly sticky = input(false, { transform: booleanAttribute });
  /** Draw as a bordered card in the page flow (for demos and previews); overrides `sticky`. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Date to count down to: a Date, a timestamp in ms or an ISO string. */
  readonly until = input<Date | string | number | null>(null);
  /** Text of the countdown; `{time}` is replaced by the remaining time, for example `Starts in {time}`. */
  readonly countdownText = input('Starts in {time}');
  /** Text shown once the countdown has reached zero; nothing when empty. */
  readonly endedText = input('');
  /** Language for the numbers and units of the countdown. The browser language when empty. */
  readonly locale = input('');
  /** Accessible label of the close button. */
  readonly dismissLabel = input('Dismiss');

  /** Emits when the visitor dismisses the banner. */
  readonly dismissed = output<void>();

  private readonly hidden = signal(false);
  private readonly now = signal<number | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected readonly role = computed(() => (this.severity() === 'danger' || this.severity() === 'warning' ? 'alert' : 'status'));
  protected readonly icon = computed(() => ICONS[this.severity()] ?? ICONS.info);
  protected readonly shown = computed(() => !this.hidden());
  protected readonly countdown = computed(() => {
    const target = this.target();
    const now = this.now();
    if (target === null || now === null) return '';
    const left = target - now;
    if (left <= 0) return this.endedText();
    return tngText(this.i18n, 'tng.statusBanner.countdownText', this.countdownText(), 'Starts in {time}', { time: this.format(left) });
  });

  private readonly target = computed(() => {
    const u = this.until();
    if (u === null || u === undefined || u === '') return null;
    const t = u instanceof Date ? u.getTime() : typeof u === 'number' ? u : new Date(u).getTime();
    return Number.isNaN(t) ? null : t;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTimer());
    effect(() => {
      const key = this.storageKey();
      const id = this.id();
      const version = this.version();
      if (!this.browser) return;
      untracked(() => this.hidden.set(this.dismissible() && this.readDismissed(key)[id] === String(version)));
    });
    effect(() => {
      const target = this.target();
      this.stopTimer();
      if (!this.browser || target === null) {
        this.now.set(null);
        return;
      }
      untracked(() => this.tick(target));
    });
  }

  /** Hides the banner and, when `dismissible`, remembers it for this id and version. */
  dismiss(): void {
    const el = this.host.nativeElement;
    const hadFocus = el.contains(this.doc.activeElement);
    if (this.dismissible()) this.writeDismissed(this.storageKey(), this.id(), String(this.version()));
    this.hidden.set(true);
    this.dismissed.emit();
    if (hadFocus) {
      // The close button is about to disappear: keep the keyboard position at the banner instead of losing it to the page start.
      el.setAttribute('tabindex', '-1');
      el.style.outline = 'none';
      el.focus({ preventScroll: true });
      el.addEventListener(
        'blur',
        () => {
          el.removeAttribute('tabindex');
          el.style.outline = '';
        },
        { once: true },
      );
    }
  }

  private tick(target: number): void {
    const now = Date.now();
    this.now.set(now);
    const left = target - now;
    if (left <= 0) return;
    // Seconds are shown below one hour, so tick every second then; otherwise a slower tick is enough.
    const step = left < 3_600_000 ? 1000 : 15_000;
    this.timer = setTimeout(() => this.tick(target), Math.min(step, left));
  }

  private stopTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private format(ms: number): string {
    const total = Math.floor(ms / 1000);
    const parts: [string, number][] = [
      ['day', Math.floor(total / 86400)],
      ['hour', Math.floor((total % 86400) / 3600)],
      ['minute', Math.floor((total % 3600) / 60)],
      ['second', total % 60],
    ];
    const first = parts.findIndex(([, n]) => n > 0);
    const from = first < 0 ? 3 : first;
    let used = parts.slice(from, from + 3);
    // From one day on the seconds are noise.
    if (parts[0][1] > 0) used = used.filter(([u]) => u !== 'second');
    let nf: (unit: string, n: number) => string;
    try {
      const loc = this.locale() || undefined;
      nf = (unit, n) => new Intl.NumberFormat(loc, { style: 'unit', unit, unitDisplay: 'narrow' }).format(n);
    } catch {
      nf = (unit, n) => `${n}${unit[0]}`;
    }
    return used.map(([u, n]) => nf(u, n)).join(' ');
  }

  private readDismissed(key: string): Record<string, string> {
    try {
      const raw = this.doc.defaultView?.localStorage.getItem(key);
      const v = raw ? (JSON.parse(raw) as unknown) : null;
      return v && typeof v === 'object' ? (v as Record<string, string>) : {};
    } catch {
      return {};
    }
  }

  private writeDismissed(key: string, id: string, version: string): void {
    try {
      const all = this.readDismissed(key);
      all[id] = version;
      this.doc.defaultView?.localStorage.setItem(key, JSON.stringify(all));
    } catch {
      // Storage blocked: dismissed for this visit only.
    }
  }
}
