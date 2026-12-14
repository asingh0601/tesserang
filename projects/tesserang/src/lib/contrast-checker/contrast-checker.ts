import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output, untracked, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngInputText } from '../input-text/input-text';
import { tngUid } from '../overlay/overlay';
import {
  TNG_CONTRAST_AA,
  TNG_CONTRAST_AAA,
  TNG_CONTRAST_LARGE,
  TngContrastLevels,
  TngContrastSuggestion,
  tngColorToHex,
  tngContrastLevels,
  tngFormatContrast,
  tngParseColor,
  tngContrastRatio,
  tngSuggestPassing,
} from './contrast-utils';

export * from './contrast-utils';

/** Every text of the contrast checker, so an app can translate it. Pass a partial object to `labels`. */
export interface TngContrastLabels {
  /** Label of the text colour field. */
  foreground: string;
  /** Label of the background colour field. */
  background: string;
  /** Label of the backdrop field (what transparent colours are laid on). */
  backdrop: string;
  /** Hint under the backdrop field. */
  backdropHint: string;
  /** Message under a field whose text is not a colour. */
  invalid: string;
  /** Accessible name of the native colour picker next to a field; `{field}` is the field label. */
  pick: string;
  /** Accessible name of the swap button. */
  swap: string;
  /** Heading of the preview. */
  preview: string;
  /** Sample sentence in normal size. */
  sampleNormal: string;
  /** Sample sentence in large size. */
  sampleLarge: string;
  /** Caption of the user interface sample. */
  sampleUi: string;
  /** Label above the ratio. */
  ratio: string;
  /** Heading of the results table. */
  results: string;
  /** Row heading: normal text. */
  normalText: string;
  /** Row heading: large text. */
  largeText: string;
  /** Row heading: user interface components and graphics. */
  uiComponents: string;
  /** Note under the table about what counts as large text. */
  largeNote: string;
  /** Word shown for a level that is reached. */
  pass: string;
  /** Word shown for a level that is not reached. */
  fail: string;
  /** Shown instead of a result for AAA of user interface components, which WCAG does not define. */
  notDefined: string;
  /** Summary when the ratio reaches AAA for normal text. */
  verdictAaa: string;
  /** Summary when the ratio reaches AA for normal text. */
  verdictAa: string;
  /** Summary when the ratio only suits large text and graphics. */
  verdictLarge: string;
  /** Summary when the ratio is below every level. */
  verdictFail: string;
  /** Summary while a colour cannot be read. */
  verdictInvalid: string;
  /** Heading of the suggestions; `{target}` is the ratio to reach. */
  suggestions: string;
  /** Text of the suggestion button; `{color}` is the colour and `{field}` the field it replaces. */
  useSuggestion: string;
  /** Shown when no lightness change can reach the target. */
  noSuggestion: string;
  /** Shown when every level already passes. */
  allPass: string;
  /** Note shown when a colour is transparent; `{backdrop}` is the backdrop colour. */
  alphaNote: string;
}

const DEFAULT_LABELS: TngContrastLabels = {
  foreground: 'Text colour',
  background: 'Background colour',
  backdrop: 'Backdrop colour',
  backdropHint: 'Transparent colours are laid on this colour before they are compared.',
  invalid: 'Not a colour. Try #1a2b3c, rgb(26 43 60), hsl(210 40% 17%) or navy.',
  pick: 'Pick {field}',
  swap: 'Swap text and background colours',
  preview: 'Preview',
  sampleNormal: 'Normal text: the quick brown fox jumps over the lazy dog.',
  sampleLarge: 'Large text',
  sampleUi: 'Button outline',
  ratio: 'Contrast ratio',
  results: 'WCAG 2.x results',
  normalText: 'Normal text',
  largeText: 'Large text',
  uiComponents: 'User interface components and graphics',
  largeNote: 'Large text is 18 pt (24 px) and up, or 14 pt (18.66 px) and up in bold.',
  pass: 'Pass',
  fail: 'Fail',
  notDefined: 'Not defined',
  verdictAaa: 'Excellent: passes AAA for normal text.',
  verdictAa: 'Good: passes AA for normal text.',
  verdictLarge: 'Only large text and graphics pass.',
  verdictFail: 'Fails every WCAG level.',
  verdictInvalid: 'Enter two valid colours to see the ratio.',
  suggestions: 'Closest colours that reach {target}:1',
  useSuggestion: 'Use {color} as {field}',
  noSuggestion: 'No change of lightness reaches that ratio with these colours.',
  allPass: 'This pair already reaches the chosen level.',
  alphaNote: 'A colour is transparent, so it is compared as it looks on {backdrop}.',
};

/** What the checker emits when the pair changes. */
export interface TngContrastResult {
  /** The text colour as typed. */
  foreground: string;
  /** The background colour as typed. */
  background: string;
  /** The contrast ratio, or NaN while a colour cannot be read. */
  ratio: number;
  /** Which WCAG levels it reaches. */
  levels: TngContrastLevels;
}

/** Which level the suggestions aim for. */
export type TngContrastTarget = 'aa' | 'aaa' | 'aa-large' | 'ui';

const TARGETS: Record<TngContrastTarget, number> = { aa: TNG_CONTRAST_AA, aaa: TNG_CONTRAST_AAA, 'aa-large': TNG_CONTRAST_LARGE, ui: TNG_CONTRAST_LARGE };

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m);

/**
 * Checks the WCAG 2.x contrast of a text and background colour: ratio, AA and AAA results for normal text, large text and user interface
 * components, a live preview, and the closest colours that would pass. Colours are read as hex, rgb(), hsl() or CSS names; a transparent
 * colour is laid on a backdrop first.
 *
 * @example
 * ```html
 * <tng-contrast-checker [(foreground)]="text" [(background)]="page" suggestLevel="aa" (changed)="log($event)" />
 * ```
 */
@Component({
  selector: 'tng-contrast-checker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngInputText, NgTemplateOutlet],
  styleUrl: './contrast-checker.scss',
  host: { class: 'tng-contrast' },
  template: `
    <div class="tng-contrast__inputs">
      <div class="tng-contrast__field">
        <label class="tng-contrast__label" [for]="id + '-fg'">{{ t().foreground }}</label>
        <div class="tng-contrast__row">
          <input
            type="color"
            class="tng-contrast__picker"
            [value]="pickerValue(foreground())"
            [attr.aria-label]="fill(t().pick, { field: t().foreground })"
            (input)="foreground.set($any($event.target).value)"
          />
          <input
            tngInputText
            fluid
            [id]="id + '-fg'"
            type="text"
            autocomplete="off"
            spellcheck="false"
            [value]="foreground()"
            [invalid]="!fgColor()"
            [attr.aria-invalid]="!fgColor()"
            [attr.aria-describedby]="fgColor() ? null : id + '-fg-err'"
            (input)="foreground.set($any($event.target).value)"
          />
        </div>
        @if (!fgColor()) {
          <p class="tng-contrast__error" [id]="id + '-fg-err'">{{ t().invalid }}</p>
        }
      </div>

      <button type="button" class="tng-contrast__swap" [attr.aria-label]="t().swap" [title]="t().swap" (click)="swap()">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
        </svg>
      </button>

      <div class="tng-contrast__field">
        <label class="tng-contrast__label" [for]="id + '-bg'">{{ t().background }}</label>
        <div class="tng-contrast__row">
          <input
            type="color"
            class="tng-contrast__picker"
            [value]="pickerValue(background())"
            [attr.aria-label]="fill(t().pick, { field: t().background })"
            (input)="background.set($any($event.target).value)"
          />
          <input
            tngInputText
            fluid
            [id]="id + '-bg'"
            type="text"
            autocomplete="off"
            spellcheck="false"
            [value]="background()"
            [invalid]="!bgColor()"
            [attr.aria-invalid]="!bgColor()"
            [attr.aria-describedby]="bgColor() ? null : id + '-bg-err'"
            (input)="background.set($any($event.target).value)"
          />
        </div>
        @if (!bgColor()) {
          <p class="tng-contrast__error" [id]="id + '-bg-err'">{{ t().invalid }}</p>
        }
      </div>
    </div>

    @if (translucent() || showBackdrop()) {
      <div class="tng-contrast__field tng-contrast__field--backdrop">
        <label class="tng-contrast__label" [for]="id + '-bd'">{{ t().backdrop }}</label>
        <div class="tng-contrast__row">
          <input
            type="color"
            class="tng-contrast__picker"
            [value]="pickerValue(backdrop())"
            [attr.aria-label]="fill(t().pick, { field: t().backdrop })"
            (input)="backdrop.set($any($event.target).value)"
          />
          <input
            tngInputText
            fluid
            [id]="id + '-bd'"
            type="text"
            autocomplete="off"
            spellcheck="false"
            [value]="backdrop()"
            [invalid]="!backdropColor()"
            [attr.aria-invalid]="!backdropColor()"
            [attr.aria-describedby]="id + '-bd-hint' + (backdropColor() ? '' : ' ' + id + '-bd-err')"
            (input)="backdrop.set($any($event.target).value)"
          />
        </div>
        <p class="tng-contrast__hint" [id]="id + '-bd-hint'">{{ t().backdropHint }}</p>
        @if (!backdropColor()) {
          <p class="tng-contrast__error" [id]="id + '-bd-err'">{{ t().invalid }}</p>
        }
      </div>
    }

    <div class="tng-contrast__body">
      <section class="tng-contrast__preview-wrap" [attr.aria-labelledby]="id + '-pv'">
        <h3 class="tng-contrast__heading" [id]="id + '-pv'">{{ t().preview }}</h3>
        <div class="tng-contrast__backdrop" [style.background-color]="backdropCss()">
          <div class="tng-contrast__preview" [style.background-color]="bgCss()" [style.color]="fgCss()">
            <p class="tng-contrast__sample">{{ t().sampleNormal }}</p>
            <p class="tng-contrast__sample tng-contrast__sample--large">{{ t().sampleLarge }}</p>
            <span class="tng-contrast__ui" [style.border-color]="fgCss()">{{ t().sampleUi }}</span>
          </div>
        </div>
        @if (translucent()) {
          <p class="tng-contrast__hint">{{ fill(t().alphaNote, { backdrop: backdropCss() }) }}</p>
        }
      </section>

      <section class="tng-contrast__results" [attr.aria-labelledby]="id + '-rs'">
        <h3 class="tng-contrast__heading" [id]="id + '-rs'">{{ t().results }}</h3>
        <div class="tng-contrast__score" role="status" aria-live="polite" aria-atomic="true">
          <span class="tng-contrast__ratio-label">{{ t().ratio }}</span>
          <strong class="tng-contrast__ratio" [class.tng-contrast__ratio--bad]="!ready()">{{ ready() ? ratioText() + ':1' : '-' }}</strong>
          <span class="tng-contrast__verdict">{{ verdict() }}</span>
        </div>
        <table class="tng-contrast__table">
          <thead>
            <tr>
              <th scope="col"><span class="tng-contrast__sr">{{ t().results }}</span></th>
              <th scope="col">AA</th>
              <th scope="col">AAA</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{{ t().normalText }} <small>4.5:1 / 7:1</small></th>
              <td [class]="cell(levels().aaNormal)"><ng-container *ngTemplateOutlet="badge; context: { ok: levels().aaNormal }" /></td>
              <td [class]="cell(levels().aaaNormal)"><ng-container *ngTemplateOutlet="badge; context: { ok: levels().aaaNormal }" /></td>
            </tr>
            <tr>
              <th scope="row">{{ t().largeText }} <small>3:1 / 4.5:1</small></th>
              <td [class]="cell(levels().aaLarge)"><ng-container *ngTemplateOutlet="badge; context: { ok: levels().aaLarge }" /></td>
              <td [class]="cell(levels().aaaLarge)"><ng-container *ngTemplateOutlet="badge; context: { ok: levels().aaaLarge }" /></td>
            </tr>
            <tr>
              <th scope="row">{{ t().uiComponents }} <small>3:1</small></th>
              <td [class]="cell(levels().ui)"><ng-container *ngTemplateOutlet="badge; context: { ok: levels().ui }" /></td>
              <td class="tng-contrast__cell tng-contrast__cell--na">{{ t().notDefined }}</td>
            </tr>
          </tbody>
        </table>
        <p class="tng-contrast__hint">{{ t().largeNote }}</p>
      </section>
    </div>

    @if (ready()) {
      <section class="tng-contrast__suggest" [attr.aria-labelledby]="id + '-sg'">
        <h3 class="tng-contrast__heading" [id]="id + '-sg'">{{ fill(t().suggestions, { target: targetText() }) }}</h3>
        @if (passesTarget()) {
          <p class="tng-contrast__hint">{{ t().allPass }}</p>
        } @else if (suggestions().length === 0) {
          <p class="tng-contrast__hint">{{ t().noSuggestion }}</p>
        } @else {
          <ul class="tng-contrast__list">
            @for (s of suggestions(); track s.changed + s.color) {
              <li>
                <button
                  type="button"
                  class="tng-contrast__suggestion"
                  [attr.aria-label]="fill(t().useSuggestion, { color: s.color, field: s.changed === 'foreground' ? t().foreground : t().background }) + ', ' + format(s.ratio) + ':1'"
                  (click)="apply(s)"
                >
                  <span
                    class="tng-contrast__chip"
                    aria-hidden="true"
                    [style.color]="s.changed === 'foreground' ? s.color : fgCss()"
                    [style.background-color]="s.changed === 'background' ? s.color : bgCss()"
                    >Aa</span
                  >
                  <span class="tng-contrast__suggestion-text">
                    <span>{{ s.changed === 'foreground' ? t().foreground : t().background }}</span>
                    <code>{{ s.color }}</code>
                  </span>
                  <span class="tng-contrast__suggestion-ratio">{{ format(s.ratio) }}:1</span>
                </button>
              </li>
            }
          </ul>
        }
      </section>
    }

    <ng-template #badge let-ok="ok">
      @if (!ready()) {
        <span class="tng-contrast__badge">-</span>
      } @else if (ok) {
        <span class="tng-contrast__badge tng-contrast__badge--pass">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
          {{ t().pass }}
        </span>
      } @else {
        <span class="tng-contrast__badge tng-contrast__badge--fail">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          {{ t().fail }}
        </span>
      }
    </ng-template>
  `,
})
export class TngContrastChecker {
  protected readonly id = tngUid('tng-contrast');
  protected readonly fill = fill;

  /** The text colour (any CSS colour text). Two-way bindable. */
  readonly foreground = model('#1f2937');
  /** The background colour. Two-way bindable. */
  readonly background = model('#ffffff');
  /** The colour that transparent colours are laid on. Two-way bindable. */
  readonly backdrop = model('#ffffff');
  /** Shows the backdrop field even when no colour is transparent. */
  readonly showBackdrop = input(false);
  /** Which level the suggestions aim for: `aa` (4.5), `aaa` (7), `aa-large` (3) or `ui` (3). */
  readonly suggestLevel = input<TngContrastTarget>('aa');
  /** Most suggestions listed. */
  readonly maxSuggestions = input(4);
  /** Texts of the checker (for translation); give only the ones you change. */
  readonly labels = input<Partial<TngContrastLabels>>({});

  /** Emits whenever the pair changes, with the ratio and the levels it reaches. */
  readonly changed = output<TngContrastResult>();

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngContrastLabels>(() => {
    const user = this.labels();
    const out = { ...DEFAULT_LABELS } as Record<string, string>;
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngContrastLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.contrastChecker.labels.' + k, user[k], DEFAULT_LABELS[k]);
    }
    return out as unknown as TngContrastLabels;
  });
  protected readonly fgColor = computed(() => tngParseColor(this.foreground()));
  protected readonly bgColor = computed(() => tngParseColor(this.background()));
  protected readonly backdropColor = computed(() => tngParseColor(this.backdrop()));
  protected readonly ready = computed(() => !!this.fgColor() && !!this.bgColor());
  protected readonly translucent = computed(() => (this.fgColor()?.a ?? 1) < 1 || (this.bgColor()?.a ?? 1) < 1);

  /** The contrast ratio, NaN when a colour cannot be read. */
  protected readonly ratio = computed(() => (this.ready() ? tngContrastRatio(this.foreground(), this.background(), this.backdrop()) : NaN));
  protected readonly levels = computed(() => tngContrastLevels(this.ratio()));
  protected readonly ratioText = computed(() => tngFormatContrast(this.ratio()));
  protected readonly target = computed(() => TARGETS[this.suggestLevel()] ?? TNG_CONTRAST_AA);
  protected readonly targetText = computed(() => String(this.target()));
  protected readonly passesTarget = computed(() => this.ratio() >= this.target());
  protected readonly suggestions = computed<TngContrastSuggestion[]>(() => {
    if (!this.ready() || this.passesTarget()) return [];
    return tngSuggestPassing(this.foreground(), this.background(), { target: this.target(), adjust: 'both', backdrop: this.backdrop() }).slice(
      0,
      Math.max(0, this.maxSuggestions()),
    );
  });
  protected readonly fgCss = computed(() => this.css(this.fgColor()));
  protected readonly bgCss = computed(() => this.css(this.bgColor()));
  protected readonly backdropCss = computed(() => this.css(this.backdropColor() ?? { r: 255, g: 255, b: 255, a: 1 }));
  protected readonly verdict = computed(() => {
    const t = this.t();
    if (!this.ready()) return t.verdictInvalid;
    const l = this.levels();
    return l.aaaNormal ? t.verdictAaa : l.aaNormal ? t.verdictAa : l.aaLarge ? t.verdictLarge : t.verdictFail;
  });

  private first = true;

  constructor() {
    effect(() => {
      const result: TngContrastResult = { foreground: this.foreground(), background: this.background(), ratio: this.ratio(), levels: this.levels() };
      untracked(() => {
        if (this.first) this.first = false;
        else this.changed.emit(result);
      });
    });
  }

  /** Swaps the text and background colours. */
  swap(): void {
    const f = this.foreground();
    this.foreground.set(this.background());
    this.background.set(f);
  }

  protected apply(s: TngContrastSuggestion): void {
    if (s.changed === 'foreground') this.foreground.set(s.color);
    else this.background.set(s.color);
  }

  protected format(ratio: number): string {
    return tngFormatContrast(ratio);
  }

  protected cell(ok: boolean): string {
    return 'tng-contrast__cell' + (!this.ready() ? '' : ok ? ' tng-contrast__cell--pass' : ' tng-contrast__cell--fail');
  }

  protected pickerValue(text: string): string {
    const c = tngParseColor(text);
    return c ? tngColorToHex({ ...c, a: 1 }) : '#000000';
  }

  private css(c: { r: number; g: number; b: number; a: number } | null): string {
    return c ? tngColorToHex(c) : 'transparent';
  }
}
