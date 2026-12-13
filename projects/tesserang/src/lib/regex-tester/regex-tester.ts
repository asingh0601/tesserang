import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  tngRegexBuild,
  tngRegexExecute,
  tngRegexNormalizeFlags,
  tngRegexSegments,
  TngRegexJob,
  TngRegexMatch,
  TNG_REGEX_FLAGS,
} from './regex-logic';

export * from './regex-logic';

/** Texts of the regex tester. Pass a partial object to `texts` to translate or reword. Placeholders: `{n}`, `{ms}`. */
export interface TngRegexTesterTexts {
  pattern: string;
  patternPlaceholder: string;
  flags: string;
  sample: string;
  samplePlaceholder: string;
  replacement: string;
  replacementPlaceholder: string;
  replaced: string;
  matches: string;
  noMatches: string;
  oneMatch: string;
  manyMatches: string;
  limited: string;
  running: string;
  timedOut: string;
  groups: string;
  empty: string;
  unmatchedGroup: string;
  match: string;
  position: string;
  noGroups: string;
  moreMatches: string;
}

/** English defaults of {@link TngRegexTesterTexts}. */
export const TNG_REGEX_TESTER_TEXTS: TngRegexTesterTexts = {
  pattern: 'Regular expression',
  patternPlaceholder: 'for example (\\d{4})-(?<month>\\d{2})',
  flags: 'Flags',
  sample: 'Sample text',
  samplePlaceholder: 'Paste the text to test against',
  replacement: 'Replace with',
  replacementPlaceholder: 'for example $<month>/$1',
  replaced: 'Result of the replacement',
  matches: 'Matches',
  noMatches: 'No matches',
  oneMatch: '1 match',
  manyMatches: '{n} matches',
  limited: 'Showing the first {n} matches only',
  running: 'Running…',
  timedOut: 'Stopped after {ms} ms. This pattern may backtrack catastrophically; simplify it (avoid nested quantifiers such as (a+)+).',
  groups: 'Groups',
  empty: '(empty)',
  unmatchedGroup: 'did not participate',
  match: 'Match',
  position: 'Position',
  noGroups: 'no groups',
  moreMatches: 'and {n} more',
};

const fmt = (t: string, p: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(p[k] ?? ''));
let uid = 0;

/** What the tester reports after every run. */
export interface TngRegexReport {
  /** `ok` when the pattern ran, otherwise the reason. */
  status: 'ok' | 'invalid' | 'timeout' | 'error';
  matches: number;
  message: string;
}

/**
 * Tries a regular expression on sample text: highlights the matches, lists groups and named groups with their positions and previews a replacement.
 * Matching runs in a Worker with a time budget, so a catastrophic pattern is stopped instead of freezing the page.
 *
 * @example
 * ```html
 * <tng-regex-tester [(pattern)]="pattern" [(flags)]="flags" [(text)]="sample" />
 * ```
 */
/** A bound value as a string: null, undefined or a non-string reads as empty instead of throwing. */
const asText = (v: unknown): string => (typeof v === 'string' ? v : '');

@Component({
  selector: 'tng-regex-tester',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './regex-tester.scss',
  host: { class: 'tng-rx' },
  template: `
    <div class="tng-rx__row">
      <label class="tng-rx__label" [for]="id + '-pattern'">{{ t().pattern }}</label>
      <div class="tng-rx__pattern" [class.tng-rx__pattern--bad]="!!buildError()">
        <span class="tng-rx__slash" aria-hidden="true">/</span>
        <input
          class="tng-rx__input"
          [id]="id + '-pattern'"
          [value]="pattern()"
          [placeholder]="t().patternPlaceholder"
          [attr.aria-invalid]="buildError() ? true : null"
          [attr.aria-describedby]="buildError() ? id + '-error' : null"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          (input)="pattern.set($any($event.target).value)"
        />
        <span class="tng-rx__slash" aria-hidden="true">/</span>
        <span class="tng-rx__flagtext" aria-hidden="true">{{ flags() }}</span>
      </div>
      @if (buildError(); as e) {
        <p class="tng-rx__error" role="alert" [id]="id + '-error'">{{ e }}</p>
      }
    </div>

    <div class="tng-rx__row">
      <span class="tng-rx__label" [id]="id + '-flags'">{{ t().flags }}</span>
      <div class="tng-rx__flags" role="group" [attr.aria-labelledby]="id + '-flags'">
        @for (f of flagList; track f.flag) {
          <button type="button" class="tng-rx__flag" [attr.aria-pressed]="hasFlag(f.flag)" [title]="f.label" [attr.aria-label]="f.flag + ': ' + f.label" (click)="toggleFlag(f.flag)">{{ f.flag }}</button>
        }
      </div>
    </div>

    <div class="tng-rx__row">
      <label class="tng-rx__label" [for]="id + '-text'">{{ t().sample }}</label>
      <div class="tng-rx__box" [style.--tng-rx-rows]="rows()">
        <pre class="tng-rx__overlay" aria-hidden="true">@for (s of segments(); track $index) {@if (s.match >= 0) {<mark class="tng-rx__mark tng-rx__mark--{{ s.match % 2 }}">{{ s.text }}</mark>} @else {<span>{{ s.text }}</span>}}&#8203;</pre>
        <textarea
          class="tng-rx__text"
          [id]="id + '-text'"
          [value]="text()"
          [placeholder]="t().samplePlaceholder"
          [attr.maxlength]="maxLength()"
          spellcheck="false"
          autocomplete="off"
          (input)="text.set($any($event.target).value)"
        ></textarea>
      </div>
    </div>

    <p class="tng-rx__status" role="status" aria-live="polite" [class.tng-rx__status--bad]="status() === 'timeout' || status() === 'error'">{{ statusText() }}</p>

    @if (showReplace()) {
      <div class="tng-rx__row">
        <label class="tng-rx__label" [for]="id + '-rep'">{{ t().replacement }}</label>
        <input class="tng-rx__input tng-rx__input--box" [id]="id + '-rep'" [value]="replacement()" [placeholder]="t().replacementPlaceholder" autocomplete="off" spellcheck="false" (input)="replacement.set($any($event.target).value)" />
        @if (replaced() !== null) {
          <div class="tng-rx__label">{{ t().replaced }}</div>
          <pre class="tng-rx__replaced">{{ replaced() }}</pre>
        }
      </div>
    }

    @if (matches().length) {
      <div class="tng-rx__row">
        <h4 class="tng-rx__heading">{{ t().matches }}</h4>
        <ol class="tng-rx__matches">
          @for (m of listed(); track $index) {
            <li class="tng-rx__item">
              <div class="tng-rx__item-head">
                <span class="tng-rx__badge tng-rx__badge--{{ $index % 2 }}">{{ $index + 1 }}</span>
                <code class="tng-rx__item-text">{{ m.text === '' ? t().empty : m.text }}</code>
                <span class="tng-rx__pos">{{ m.index }}&ndash;{{ m.end }}</span>
              </div>
              @if (m.groups.length) {
                <dl class="tng-rx__groups" [attr.aria-label]="t().groups">
                  @for (g of m.groups; track g.index) {
                    <dt>{{ g.name ? g.name + ' (' + g.index + ')' : g.index }}</dt>
                    <dd>
                      @if (g.text === undefined) {
                        <em>{{ t().unmatchedGroup }}</em>
                      } @else {
                        <code>{{ g.text === '' ? t().empty : g.text }}</code>
                        @if (g.start >= 0) { <span class="tng-rx__pos">{{ g.start }}&ndash;{{ g.end }}</span> }
                      }
                    </dd>
                  }
                </dl>
              }
            </li>
          }
        </ol>
        @if (matches().length > listed().length) {
          <p class="tng-rx__more">{{ moreText() }}</p>
        }
      </div>
    }
  `,
})
export class TngRegexTester {
  protected readonly id = `tng-rx-${++uid}`;
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly flagList = TNG_REGEX_FLAGS;

  /** The pattern, without the slashes. Two-way. */
  readonly pattern = model('');
  /** The flags, for example `gi`. Two-way. */
  readonly flags = model('g');
  /** The sample text the pattern runs on. Two-way. */
  readonly text = model('');
  /** The replacement string (supports `$1`, `$<name>`, `$&`). Two-way. */
  readonly replacement = model('');
  /** Shows the replacement field and the replaced text. */
  readonly showReplace = input(true, { transform: booleanAttribute });
  /** Time budget in milliseconds for one run; the Worker is terminated when it is spent. */
  readonly timeoutMs = input(1000, { transform: numberAttribute });
  /** Most matches collected per run. */
  readonly maxMatches = input(1000, { transform: numberAttribute });
  /** Most characters accepted in the sample text. */
  readonly maxLength = input(100000, { transform: numberAttribute });
  /** Most matches listed under the sample text. */
  readonly maxListed = input(100, { transform: numberAttribute });
  /** Visible lines of the sample text box. */
  readonly rows = input(6, { transform: numberAttribute });
  /** Wait in milliseconds after typing before a run starts. */
  readonly debounce = input(150, { transform: numberAttribute });
  /** Overrides texts of the tester. */
  readonly texts = input<Partial<TngRegexTesterTexts>>({});

  /** Emits after every run with the status and the number of matches. */
  readonly ran = output<TngRegexReport>();

  protected readonly t = computed<TngRegexTesterTexts>(() => ({ ...TNG_REGEX_TESTER_TEXTS, ...this.texts() }));
  protected readonly matches = signal<TngRegexMatch[]>([]);
  protected readonly replaced = signal<string | null>(null);
  protected readonly status = signal<'idle' | 'running' | 'ok' | 'invalid' | 'timeout' | 'error'>('idle');
  private readonly runError = signal('');
  private readonly truncated = signal(false);
  private readonly resultText = signal<string | null>(null);

  protected readonly build = computed(() => (asText(this.pattern()) === '' ? null : tngRegexBuild(asText(this.pattern()), asText(this.flags()))));
  protected readonly buildError = computed(() => {
    const b = this.build();
    return b && !b.ok ? b.error : '';
  });
  protected readonly listed = computed(() => this.matches().slice(0, Math.max(1, this.maxListed())));
  protected readonly segments = computed(() => {
    const text = asText(this.text());
    if (this.resultText() !== text) return [{ text, match: -1 }];
    return tngRegexSegments(text, this.matches());
  });
  protected readonly statusText = computed(() => {
    const t = this.t();
    switch (this.status()) {
      case 'running':
        return t.running;
      case 'timeout':
        return fmt(t.timedOut, { ms: this.timeoutMs() });
      case 'error':
        return this.runError();
      case 'ok': {
        const n = this.matches().length;
        const base = n === 0 ? t.noMatches : n === 1 ? t.oneMatch : fmt(t.manyMatches, { n });
        return this.truncated() ? `${base}. ${fmt(t.limited, { n: this.maxMatches() })}` : base;
      }
      default:
        return '';
    }
  });
  protected readonly moreText = computed(() => fmt(this.t().moreMatches, { n: this.matches().length - this.listed().length }));

  private job: TngRegexJob | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => this.stop());
    effect(() => {
      const b = this.build();
      const text = asText(this.text());
      const flags = asText(this.flags());
      const pattern = asText(this.pattern());
      const replacement = this.showReplace() ? asText(this.replacement()) : null;
      const max = this.maxMatches();
      const budget = this.timeoutMs();
      const wait = this.debounce();
      untracked(() => this.schedule(b !== null && b.ok, pattern, flags, text, replacement, max, budget, wait));
    });
  }

  private stop(): void {
    clearTimeout(this.timer);
    this.job?.cancel();
    this.job = null;
  }

  private schedule(valid: boolean, pattern: string, flags: string, text: string, replacement: string | null, max: number, budget: number, wait: number): void {
    this.stop();
    if (!valid) {
      this.matches.set([]);
      this.replaced.set(null);
      this.resultText.set(null);
      this.truncated.set(false);
      this.status.set(pattern === '' ? 'idle' : 'invalid');
      return;
    }
    if (!this.browser) return;
    this.status.set('running');
    this.timer = setTimeout(() => {
      const job = tngRegexExecute({ pattern, flags, text, max: Math.max(1, max), replacement }, budget);
      this.job = job;
      job.promise.then((res) => {
        if (this.job !== job) return;
        this.job = null;
        if (res.ok) {
          this.matches.set(res.matches);
          this.replaced.set(res.replaced);
          this.truncated.set(res.truncated);
          this.resultText.set(text);
          this.status.set('ok');
          this.ran.emit({ status: 'ok', matches: res.matches.length, message: '' });
        } else {
          this.matches.set([]);
          this.replaced.set(null);
          this.resultText.set(null);
          this.truncated.set(false);
          const timedOut = 'timedOut' in res && res.timedOut;
          this.runError.set(res.error);
          this.status.set(timedOut ? 'timeout' : 'error');
          this.ran.emit({ status: timedOut ? 'timeout' : 'error', matches: 0, message: res.error });
        }
      });
    }, Math.max(0, wait));
  }

  protected hasFlag(f: string): boolean {
    return asText(this.flags()).includes(f);
  }

  protected toggleFlag(f: string): void {
    let cur = asText(this.flags());
    if (cur.includes(f)) cur = cur.replace(f, '');
    else {
      cur += f;
      if (f === 'u') cur = cur.replace('v', '');
      if (f === 'v') cur = cur.replace('u', '');
    }
    this.flags.set(tngRegexNormalizeFlags(cur));
  }
}
