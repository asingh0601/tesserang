import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import {
  tngCronDescribe,
  tngCronFieldNames,
  tngCronNext,
  tngCronParse,
  tngCronValidTimeZone,
  TngCronFieldName,
  TngCronTexts,
  TNG_CRON_PRESETS,
} from './cron-logic';

export * from './cron-logic';

/** Texts of the cron builder. Pass a partial object to `texts` to translate or reword. */
export interface TngCronBuilderTexts {
  preset: string;
  custom: string;
  expression: string;
  timeZone: string;
  summary: string;
  nextRuns: string;
  noRuns: string;
  invalid: string;
  badTimeZone: string;
  second: string;
  minute: string;
  hour: string;
  dayOfMonth: string;
  month: string;
  dayOfWeek: string;
  hintSecond: string;
  hintMinute: string;
  hintHour: string;
  hintDayOfMonth: string;
  hintMonth: string;
  hintDayOfWeek: string;
}

/** English defaults of {@link TngCronBuilderTexts}. */
export const TNG_CRON_BUILDER_TEXTS: TngCronBuilderTexts = {
  preset: 'Preset',
  custom: 'Custom',
  expression: 'Cron expression',
  timeZone: 'Time zone',
  summary: 'In words',
  nextRuns: 'Next runs',
  noRuns: 'No upcoming runs',
  invalid: 'Not a valid expression',
  badTimeZone: 'Unknown time zone',
  second: 'Second',
  minute: 'Minute',
  hour: 'Hour',
  dayOfMonth: 'Day of month',
  month: 'Month',
  dayOfWeek: 'Day of week',
  hintSecond: '0-59',
  hintMinute: '0-59',
  hintHour: '0-23',
  hintDayOfMonth: '1-31',
  hintMonth: '1-12 or JAN-DEC',
  hintDayOfWeek: '0-6 or SUN-SAT',
};

const DEFAULT_ZONES = ['UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'];

let uid = 0;

/**
 * Builds a cron expression by field or from a preset, explains it in words and lists the next run times in a time zone.
 * The value is the expression string (5 fields, or 6 with `seconds`).
 *
 * @example
 * ```html
 * <tng-cron-builder [(value)]="schedule" timeZone="Europe/Berlin" [count]="5" />
 * ```
 */
@Component({
  selector: 'tng-cron-builder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './cron-builder.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngCronBuilder), multi: true }],
  host: { class: 'tng-cron', '[class.tng-disabled]': 'isDisabled()' },
  template: `
    <div class="tng-cron__top">
      <label class="tng-cron__label" [for]="id + '-preset'">{{ t().preset }}</label>
      <select class="tng-cron__select tng-cron__preset" [id]="id + '-preset'" [disabled]="isDisabled()" (change)="applyPreset($any($event.target).value)">
        <option value="" [selected]="currentPreset() === ''">{{ t().custom }}</option>
        @for (p of presetList(); track p.value) {
          <option [value]="p.value" [selected]="currentPreset() === p.value">{{ p.label }}</option>
        }
      </select>
    </div>

    <div class="tng-cron__fields" role="group" [attr.aria-label]="t().expression">
      @for (f of names(); track f; let i = $index) {
        <div class="tng-cron__field">
          <label class="tng-cron__label" [for]="id + '-' + f">{{ label(f) }}</label>
          <input
            class="tng-cron__input"
            [id]="id + '-' + f"
            [attr.data-field]="f"
            [value]="fieldText(i)"
            [disabled]="isDisabled()"
            [attr.aria-invalid]="fieldInvalid(f) ? true : null"
            [attr.aria-describedby]="id + '-' + f + '-hint'"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            (input)="setField(i, $any($event.target).value)"
            (blur)="touch()"
          />
          <span class="tng-cron__hint" [id]="id + '-' + f + '-hint'">{{ hint(f) }}</span>
        </div>
      }
    </div>

    <div class="tng-cron__raw">
      <label class="tng-cron__label" [for]="id + '-raw'">{{ t().expression }}</label>
      <input
        class="tng-cron__input tng-cron__input--raw"
        [id]="id + '-raw'"
        [value]="value()"
        [disabled]="isDisabled()"
        [attr.aria-invalid]="error() ? true : null"
        [attr.aria-describedby]="error() ? id + '-error' : null"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        (input)="setRaw($any($event.target).value)"
        (blur)="touch()"
      />
    </div>

    <div class="tng-cron__result" aria-live="polite">
      @if (error(); as e) {
        <p class="tng-cron__error" role="alert" [id]="id + '-error'">{{ e }}</p>
      } @else {
        <p class="tng-cron__summary"><span class="tng-cron__tag">{{ t().summary }}</span> {{ description() }}</p>
      }
    </div>

    @if (showTimeZone()) {
      <div class="tng-cron__top">
        <label class="tng-cron__label" [for]="id + '-tz'">{{ t().timeZone }}</label>
        <select class="tng-cron__select" [id]="id + '-tz'" [disabled]="isDisabled()" (change)="timeZone.set($any($event.target).value)">
          @for (z of zones(); track z) {
            <option [value]="z" [selected]="z === timeZone()">{{ z }}</option>
          }
        </select>
      </div>
    }
    @if (!zoneOk()) {
      <p class="tng-cron__error" role="alert">{{ t().badTimeZone }}: {{ timeZone() }}</p>
    }

    @if (showRuns()) {
      <section class="tng-cron__runs" [attr.aria-label]="t().nextRuns">
        <h4 class="tng-cron__runs-title">{{ t().nextRuns }}</h4>
        @if (runs().length) {
          <ol class="tng-cron__list">
            @for (r of runs(); track r.iso) {
              <li class="tng-cron__run"><time [attr.datetime]="r.iso">{{ r.text }}</time></li>
            }
          </ol>
        } @else {
          <p class="tng-cron__none">{{ t().noRuns }}</p>
        }
      </section>
    }
  `,
})
export class TngCronBuilder implements ControlValueAccessor {
  protected readonly id = `tng-cron-${++uid}`;

  /** The cron expression. Two-way. */
  readonly value = model('0 9 * * 1-5');
  /** Uses 6 fields with a leading seconds field. */
  readonly seconds = input(false, { transform: booleanAttribute });
  /** IANA time zone the next run times are computed in. Two-way. */
  readonly timeZone = model('UTC');
  /** Zone names offered in the time zone list. */
  readonly timeZones = input<string[]>(DEFAULT_ZONES);
  /** Shows the time zone list. */
  readonly showTimeZone = input(true, { transform: booleanAttribute });
  /** How many upcoming run times to list. */
  readonly count = input(5, { transform: numberAttribute });
  /** Shows the list of upcoming run times. */
  readonly showRuns = input(true, { transform: booleanAttribute });
  /** Presets offered in the preset list (5-field expressions; a seconds field of 0 is added in 6-field mode). */
  readonly presets = input<{ label: string; value: string }[]>(TNG_CRON_PRESETS);
  /** Moment the next runs are counted from; defaults to the current time. */
  readonly from = input<Date>();
  /** Locale used to format the run times. */
  readonly locale = input<string>();
  /** Disables the control. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Overrides texts of the builder (labels, hints, messages). */
  readonly texts = input<Partial<TngCronBuilderTexts>>({});
  /** Overrides the wording of the plain-language description (for translation). */
  readonly descriptionTexts = input<Partial<TngCronTexts>>({});

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngCronBuilderTexts>(() => {
    const user = this.texts();
    const out = { ...TNG_CRON_BUILDER_TEXTS } as Record<string, string>;
    for (const k of Object.keys(TNG_CRON_BUILDER_TEXTS) as (keyof TngCronBuilderTexts)[]) {
      out[k] = tngText(this.i18n, 'tng.cronBuilder.texts.' + k, user[k], TNG_CRON_BUILDER_TEXTS[k]);
    }
    return out as unknown as TngCronBuilderTexts;
  });
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private readonly drafts = signal<Record<number, string>>({});
  private lastEmitted: string | null = null;
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly names = computed(() => tngCronFieldNames(this.seconds()));
  /** The bound value as a string: a null, undefined or non-string binding reads as empty instead of throwing. */
  private readonly text = computed(() => (typeof this.value() === 'string' ? this.value() : ''));
  private readonly parsed = computed(() => tngCronParse(this.text(), this.seconds()));
  protected readonly error = computed(() => {
    const p = this.parsed();
    return p.ok ? '' : p.error;
  });
  protected readonly description = computed(() => tngCronDescribe(this.text(), this.descriptionTexts(), this.seconds()) ?? '');
  protected readonly presetList = computed(() => this.presets());
  protected readonly currentPreset = computed(() => {
    const norm = this.text().trim().replace(/\s+/g, ' ');
    const found = this.presets().find((p) => this.presetValue(p.value) === norm);
    return found ? found.value : '';
  });
  protected readonly zones = computed(() => {
    const z = this.timeZones().filter((x) => tngCronValidTimeZone(x));
    const cur = this.timeZone();
    return z.includes(cur) || !tngCronValidTimeZone(cur) ? z : [cur, ...z];
  });
  protected readonly zoneOk = computed(() => tngCronValidTimeZone(this.timeZone()));
  protected readonly runs = computed(() => {
    if (!this.parsed().ok || !this.zoneOk()) return [];
    const tz = this.timeZone();
    const fmt = new Intl.DateTimeFormat(this.locale() || undefined, {
      timeZone: tz,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: this.seconds() ? '2-digit' : undefined,
      timeZoneName: 'short',
    });
    return tngCronNext(this.text(), this.count(), { from: this.from(), timeZone: tz, seconds: this.seconds() }).map((d) => ({ iso: d.toISOString(), text: fmt.format(d) }));
  });

  constructor() {
    effect(() => {
      const v = this.text();
      untracked(() => {
        if (v !== this.lastEmitted) this.drafts.set({});
      });
    });
  }

  protected label(f: TngCronFieldName): string {
    return this.t()[f];
  }

  protected hint(f: TngCronFieldName): string {
    const t = this.t();
    return { second: t.hintSecond, minute: t.hintMinute, hour: t.hintHour, dayOfMonth: t.hintDayOfMonth, month: t.hintMonth, dayOfWeek: t.hintDayOfWeek }[f];
  }

  protected fieldInvalid(f: TngCronFieldName): boolean {
    const p = this.parsed();
    return !p.ok && p.field === f;
  }

  private tokens(): string[] {
    const v = this.text().trim();
    return v === '' ? [] : v.split(/\s+/);
  }

  protected fieldText(i: number): string {
    const d = this.drafts()[i];
    if (d !== undefined) return d;
    return this.tokens()[i] ?? '';
  }

  private presetValue(v: string): string {
    return this.seconds() ? '0 ' + v : v;
  }

  private commit(next: string): void {
    this.lastEmitted = next;
    this.value.set(next);
    this.onChange(next);
  }

  protected setField(i: number, text: string): void {
    const clean = text.replace(/\s+/g, '');
    const drafts = { ...this.drafts(), [i]: clean };
    this.drafts.set(drafts);
    const n = this.names().length;
    const tokens = this.tokens();
    while (tokens.length < n) tokens.push('*');
    tokens.length = n;
    for (let k = 0; k < n; k++) {
      const draft = drafts[k];
      if (draft !== undefined) tokens[k] = draft === '' ? '*' : draft;
    }
    this.commit(tokens.join(' '));
  }

  protected setRaw(text: string): void {
    this.drafts.set({});
    this.commit(text);
  }

  protected applyPreset(v: string): void {
    if (!v) return;
    this.drafts.set({});
    this.commit(this.presetValue(v));
  }

  protected touch(): void {
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' ? v : '');
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
