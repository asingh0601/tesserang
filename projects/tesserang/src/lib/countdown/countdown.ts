import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import {
  COUNTDOWN_UNITS,
  CountdownLabels,
  CountdownParts,
  CountdownUnit,
  formatRemaining,
  parseTarget,
  pluralLabel,
  splitRemaining,
  unitsInFormat,
} from './countdown-math';
import { TngI18n, tngText } from '../i18n/i18n';

/** Payload of the `tick` output. */
export interface TngCountdownTick {
  /** Remaining milliseconds (negative once past the target with `countUp`), rounded to whole seconds. */
  remainingMs: number;
  /** The split parts as displayed. */
  parts: CountdownParts;
}

const optNumber = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : Number(v));

/**
 * A countdown to a date (`target`) or a timer (`duration` in seconds). It always computes the time left from the
 * clock, so it never drifts, and it skips render work while the tab is hidden. Shown as segment boxes, inline text
 * or a progress ring. Methods: `start`, `pause`, `resume`, `reset`, `restart`.
 *
 * @example
 * ```html
 * <tng-countdown [target]="launch" ariaLabel="Time until launch" />
 * ```
 */
@Component({
  selector: 'tng-countdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './countdown.scss',
  imports: [NgTemplateOutlet],
  host: {
    class: 'tng-countdown',
    role: 'timer',
    'aria-live': 'off',
    '[class.tng-countdown--segments]': "mode() === 'segments'",
    '[class.tng-countdown--inline]': "mode() === 'inline'",
    '[class.tng-countdown--circle]': "mode() === 'circle'",
    '[class.tng-countdown--finished]': 'isFinished()',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
  template: `
    @if (isFinished() && !countUp() && (finishedTpl() || finishedText())) {
      <span class="tng-countdown__finished">
        @if (finishedTpl(); as tpl) {
          <ng-container [ngTemplateOutlet]="tpl" />
        } @else {
          {{ finishedText() }}
        }
      </span>
    } @else {
      @switch (mode()) {
        @case ('segments') {
          <div class="tng-countdown__segments">
            @for (s of segments(); track s.unit) {
              <div class="tng-countdown__seg" [attr.data-unit]="s.unit">
                <span class="tng-countdown__num">{{ s.text }}</span>
                @if (showLabels()) {
                  <span class="tng-countdown__label">{{ s.label }}</span>
                }
              </div>
            }
          </div>
        }
        @case ('circle') {
          <div class="tng-countdown__ring" [style.width.px]="size()" [style.height.px]="size()">
            <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
              <circle class="tng-countdown__track" cx="50" cy="50" r="45" [attr.stroke-width]="strokeWidth()" />
              <circle
                class="tng-countdown__bar"
                cx="50"
                cy="50"
                r="45"
                [attr.stroke-width]="strokeWidth()"
                [attr.stroke-dasharray]="circumference"
                [attr.stroke-dashoffset]="dashOffset()"
                transform="rotate(-90 50 50)"
              />
            </svg>
            <span class="tng-countdown__ringtext">{{ text() }}</span>
          </div>
        }
        @default {
          <span class="tng-countdown__text">{{ text() }}</span>
        }
      }
    }
    <span class="tng-countdown__sr" aria-live="polite" aria-atomic="true">{{ announcement() }}</span>
  `,
})
export class TngCountdown {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);

  /** The moment to count down to: a Date, an ISO string or epoch milliseconds. */
  readonly target = input<Date | string | number | null>(null);
  /** Length of a timer in seconds, used when no `target` is set. */
  readonly duration = input<number | null, unknown>(null, { transform: optNumber });
  /** Layout: segment boxes, inline text or a progress ring. */
  readonly mode = input<'segments' | 'inline' | 'circle'>('segments');
  /** Text pattern for inline and circle modes, with tokens `{d} {dd} {h} {hh} {m} {mm} {s} {ss}`. Empty picks one by the time left. */
  readonly format = input('');
  /** Units shown as boxes in segments mode (the largest one absorbs the rest). */
  readonly units = input<CountdownUnit[]>(COUNTDOWN_UNITS);
  /** Unit labels by plural category, e.g. `{ days: { one: 'jour', other: 'jours' } }`. */
  readonly labels = input<Partial<CountdownLabels> | null>(null);
  /** Locale for plural rules, such as `fr`. */
  readonly locale = input<string | undefined>(undefined);
  /** Shows the unit labels under the numbers in segments mode. */
  readonly showLabels = input(true, { transform: booleanAttribute });
  /** Starts ticking as soon as the component is created. */
  readonly autoStart = input(true, { transform: booleanAttribute });
  /** After the target keeps counting up (elapsed time) instead of stopping at zero. */
  readonly countUp = input(false, { transform: booleanAttribute });
  /** Text shown when the countdown finishes (empty keeps showing zeros). */
  readonly finishedText = input('');
  /** Spoken to assistive technology when the countdown finishes. */
  readonly finishedAnnouncement = input('Countdown finished');
  /** Spoken every minute during the last ten minutes; `{time}` is replaced by the time left. */
  readonly remainingLabel = input('{time} remaining');
  /** Accessible name of the timer. */
  readonly ariaLabel = input<string>('');
  /** Seconds between `tick` events (1 or more). */
  readonly tickInterval = input(1, { transform: numberAttribute });
  /** Total seconds the ring represents (defaults to the duration, or the time left when it started). */
  readonly total = input<number | null, unknown>(null, { transform: optNumber });
  /** Diameter of the ring in pixels. */
  readonly size = input(140, { transform: numberAttribute });
  /** Thickness of the ring in viewBox units (out of 100). */
  readonly strokeWidth = input(8, { transform: numberAttribute });
  /** Use local calendar days (true) or fixed 24-hour days; only matters across daylight-saving changes. */
  readonly calendarDays = input(true, { transform: booleanAttribute });

  /** Fires about once per `tickInterval` seconds with the time left. */
  readonly tick = output<TngCountdownTick>();
  /** Fires once when the time reaches zero (also when the target is already past). */
  readonly finished = output<void>();

  /** Template shown instead of `finishedText` once finished: `<ng-template #finished>`. */
  readonly finishedTpl = contentChild<TemplateRef<unknown>>('finished');

  protected readonly circumference = 2 * Math.PI * 45;

  private endAt = 0;
  private pausedMs = 0;
  private readonly state = signal<'idle' | 'running' | 'paused' | 'done'>('idle');
  private readonly remaining = signal(0);
  private readonly refMs = signal(0);
  private readonly totalMs = signal(0);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private finishedSent = false;
  private lastTickSecond = Number.NaN;
  private lastAnnounced = -1;
  protected readonly announcement = signal('');

  private readonly kind = computed<'target' | 'duration' | 'none'>(() => {
    if (parseTarget(this.target()) !== null) return 'target';
    const d = this.duration();
    return d !== null && Number.isFinite(d) ? 'duration' : 'none';
  });

  protected readonly isFinished = computed(() => this.remaining() <= 0 && this.kind() !== 'none' && (this.state() !== 'idle' || this.kind() === 'target'));

  private readonly autoUnits = computed<CountdownUnit[]>(() => (Math.abs(this.remaining()) >= 86_400_000 ? COUNTDOWN_UNITS : ['hours', 'minutes', 'seconds']));
  private readonly activeUnits = computed<CountdownUnit[]>(() => {
    if (this.mode() === 'segments') return this.units();
    const f = this.format();
    return f ? unitsInFormat(f) : this.autoUnits();
  });

  protected readonly parts = computed<CountdownParts>(() => {
    const rem = this.remaining();
    if (rem <= 0 && !this.countUp()) return { days: 0, hours: 0, minutes: 0, seconds: 0, negative: false, totalMs: 0 };
    const ref = this.refMs();
    return splitRemaining(ref, ref + rem, this.activeUnits(), this.calendarDays() && this.kind() === 'target');
  });

  protected readonly text = computed(() => {
    const f = this.format() || (this.autoUnits().length === 4 ? '{d}d {hh}:{mm}:{ss}' : '{hh}:{mm}:{ss}');
    const t = formatRemaining(this.parts(), f);
    return this.parts().negative ? '+' + t : t;
  });

  protected readonly segments = computed(() => {
    const p = this.parts();
    return this.units().map((u) => ({
      unit: u,
      text: u === 'days' ? String(p[u]) : String(p[u]).padStart(2, '0'),
      label: pluralLabel(u, p[u], this.labels(), this.locale()),
    }));
  });

  protected readonly dashOffset = computed(() => {
    const tot = this.totalMs();
    const frac = tot > 0 ? Math.min(1, Math.max(0, this.remaining() / tot)) : 0;
    return this.circumference * (1 - frac);
  });

  constructor() {
    effect(() => {
      this.target();
      this.duration();
      this.autoStart();
      untracked(() => this.init(false));
    });
    if (this.browser) {
      const onVis = () => this.refresh();
      this.doc.addEventListener('visibilitychange', onVis);
      inject(DestroyRef).onDestroy(() => {
        this.doc.removeEventListener('visibilitychange', onVis);
        this.clear();
      });
    }
  }

  /** Starts a timer that is idle (a `duration` timer, or when `autoStart` is off). */
  start(): void {
    if (this.state() === 'running') return;
    if (this.state() === 'done') this.init(true);
    this.begin(this.startRaw());
  }

  /** Stops the clock and holds the displayed time. */
  pause(): void {
    if (this.state() !== 'running') return;
    this.pausedMs = this.endAt - Date.now();
    this.clear();
    this.state.set('paused');
    this.refresh();
  }

  /** Continues after `pause`. */
  resume(): void {
    if (this.state() === 'paused') this.begin(this.pausedMs);
  }

  /** Back to the starting time, stopped. */
  reset(): void {
    this.init(true);
  }

  /** Reset and start again. */
  restart(): void {
    this.init(true);
    this.begin(this.startRaw());
  }

  private startRaw(): number {
    if (this.kind() === 'target') return (parseTarget(this.target()) as number) - Date.now();
    if (this.kind() === 'duration') return (this.duration() as number) * 1000;
    return 0;
  }

  private init(forceIdle: boolean): void {
    this.clear();
    this.finishedSent = false;
    this.lastTickSecond = Number.NaN;
    this.lastAnnounced = -1;
    this.announcement.set('');
    this.state.set('idle');
    const raw = this.startRaw();
    this.totalMs.set(this.total() !== null ? (this.total() as number) * 1000 : Math.max(0, raw));
    this.show(raw, Date.now());
    if (this.autoStart() && !forceIdle && this.kind() !== 'none' && this.browser) this.begin(raw);
  }

  private begin(raw: number): void {
    this.endAt = Date.now() + raw;
    this.state.set('running');
    this.refresh();
  }

  private clear(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private show(raw: number, now: number): void {
    const rounded = raw > 0 ? Math.ceil(raw / 1000) * 1000 : -Math.floor(-raw / 1000) * 1000;
    this.refMs.set(now);
    this.remaining.set(rounded);
    if (this.state() === 'idle') return;
    this.announce(rounded);
    this.emitTick(rounded, now);
  }

  /** Reads the clock and updates the display (skipped while the tab is hidden, except for the finish). */
  private refresh(): void {
    this.clear();
    if (this.state() === 'idle' || this.state() === 'done') {
      if (this.state() === 'done') this.show(0, Date.now());
      return;
    }
    const now = Date.now();
    const running = this.state() === 'running';
    const raw = running ? this.endAt - now : this.pausedMs;
    if (running && raw <= 0 && !this.finishedSent) {
      this.finishedSent = true;
      this.announcement.set(tngText(this.i18n, 'tng.countdown.finishedAnnouncement', this.finishedAnnouncement(), 'Countdown finished'));
      this.finished.emit();
    }
    const hidden = this.browser && this.doc.hidden;
    if (running && raw <= 0 && !this.countUp()) {
      this.state.set('done');
      this.show(0, now);
      return;
    }
    if (!hidden) this.show(raw, now);
    if (running) this.schedule(raw, hidden);
  }

  private schedule(raw: number, hidden: boolean): void {
    if (!this.browser) return;
    let delay: number;
    if (hidden) {
      if (raw <= 0 || this.finishedSent) return;
      delay = raw + 5;
    } else if (raw > 0) {
      const frac = raw % 1000;
      delay = (frac === 0 ? 1000 : frac) + 4;
    } else {
      delay = 1000 - ((-raw) % 1000) + 4;
    }
    // setTimeout turns a delay above 2^31-1 ms into 1 ms, which would spin a hidden tab counting down to a date weeks away
    this.timer = setTimeout(() => this.refresh(), Math.min(2_000_000_000, Math.max(20, delay)));
  }

  private emitTick(rounded: number, now: number): void {
    const sec = Math.round(rounded / 1000);
    if (sec === this.lastTickSecond) return;
    const gap = Math.max(1, this.tickInterval());
    if (!Number.isNaN(this.lastTickSecond) && Math.abs(sec) % gap !== 0) return;
    this.lastTickSecond = sec;
    const parts = splitRemaining(now, now + rounded, this.activeUnits(), this.calendarDays() && this.kind() === 'target');
    this.tick.emit({ remainingMs: rounded, parts });
  }

  private announce(rounded: number): void {
    const sec = rounded / 1000;
    if (sec <= 0 || sec > 600 || sec % 60 !== 0 || this.lastAnnounced === sec) return;
    this.lastAnnounced = sec;
    const n = sec / 60;
    const time = `${n} ${pluralLabel('minutes', n, this.labels(), this.locale())}`;
    this.announcement.set(tngText(this.i18n, 'tng.countdown.remainingLabel', this.remainingLabel(), '{time} remaining', { time }));
  }
}
