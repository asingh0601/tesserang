import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from 'tesserang';
import {
  TNG_SMS_MULTI_GSM,
  TNG_SMS_MULTI_UCS2,
  TNG_SMS_SINGLE_GSM,
  TNG_SMS_SINGLE_UCS2,
  TngSmsAnalysis,
  TngSmsMergeField,
  tngSmsAnalyze,
  tngSmsFindLinks,
  tngSmsMergeRange,
  tngSmsRemoveNonGsm,
  tngSmsReplaceSmartChars,
  tngSmsSanitizePaste,
  tngSmsShortenLinks,
  tngSmsSplit,
  tngSmsTokenKey,
  tngSmsTokenPattern,
} from './sms-analyze';

/** Switches the user can flip in the composer; bind with `[(options)]`. */
export interface TngSmsOptions {
  /** Append the opt-out text to the message (only when `optOutText` is set). */
  appendOptOut: boolean;
  /** Count URLs at `shortLinkLength` characters (only when `shortLinkLength` is set). */
  shortenLinks: boolean;
  /** Show every segment as its own bubble in the preview. */
  splitBubbles: boolean;
  /** Show the template text with tokens instead of the sample values. */
  rawPreview: boolean;
}

/** Every user-visible text of the composer; pass a partial object to translate. */
export interface TngSmsTexts {
  insertField: string;
  insertFieldTitle: string;
  encodingGsm: string;
  encodingUcs2: string;
  /** Placeholders: `{used}`, `{max}`, `{segments}`. */
  counter: string;
  /** Placeholder: `{n}`. */
  segmentOne: string;
  /** Placeholder: `{n}`. */
  segmentMany: string;
  /** Placeholder: `{n}`. */
  remaining: string;
  /** Placeholders: `{min}`, `{expected}`, `{max}`. */
  range: string;
  /** Placeholders: `{n}`, `{max}`. */
  overLimit: string;
  /** Shown above the list of characters that force Unicode. */
  nonGsm: string;
  replaceSmart: string;
  removeNonGsm: string;
  /** Placeholder: `{tokens}`. */
  unknownTokens: string;
  optOutToggle: string;
  shortenToggle: string;
  linkNote: string;
  /** Placeholder: `{n}`. */
  linkShortened: string;
  capsWarning: string;
  punctuationWarning: string;
  /** Placeholder: `{words}`. */
  spamWarning: string;
  /** Placeholder: `{n}`. */
  pasteNotice: string;
  previewTitle: string;
  previewEmpty: string;
  showRaw: string;
  showPreview: string;
  splitBubbles: string;
  /** Placeholders: `{i}`, `{n}`. */
  bubblePart: string;
  costLabel: string;
  costNote: string;
  /** Placeholders: `{segments}`, `{encoding}`, `{remaining}`. */
  announce: string;
}

const DEFAULT_TEXTS: TngSmsTexts = {
  insertField: 'Insert field',
  insertFieldTitle: 'Insert a merge field at the cursor',
  encodingGsm: 'GSM-7',
  encodingUcs2: 'Unicode (UCS-2)',
  counter: '{used} / {max} characters, {segments}',
  segmentOne: '{n} segment',
  segmentMany: '{n} segments',
  remaining: '{n} left in this segment',
  range: 'Segments with merged values: min {min}, expected {expected}, max {max}',
  overLimit: 'This message needs {n} segments; the limit is {max}.',
  nonGsm: 'These characters switch the message to Unicode, which cuts each segment to 70 (67 when joined) characters:',
  replaceSmart: 'Replace smart quotes and dashes with plain ones',
  removeNonGsm: 'Remove non-GSM characters',
  unknownTokens: 'Unknown merge field: {tokens}',
  optOutToggle: 'Append the opt-out text',
  shortenToggle: 'Count links as shortened',
  linkNote: 'URLs are counted at their full length unless you shorten them.',
  linkShortened: 'Links are counted as {n} characters each (modelled short link).',
  capsWarning: 'Much of this message is in capital letters.',
  punctuationWarning: 'This message has long runs of punctuation such as !!! or ???.',
  spamWarning: 'Words you may want to avoid: {words}',
  pasteNotice: '{n} hidden or control characters were removed from the pasted text.',
  previewTitle: 'Preview',
  previewEmpty: 'Your message appears here.',
  showRaw: 'Show raw',
  showPreview: 'Show preview',
  splitBubbles: 'Show segment boundaries',
  bubblePart: 'Part {i} of {n}',
  costLabel: 'Estimated cost',
  costNote: 'Estimate only. The final price depends on your provider and the actual merged values.',
  announce: '{segments}, {encoding}, {remaining}',
};

const DEFAULT_OPTIONS: TngSmsOptions = { appendOptOut: true, shortenLinks: true, splitBubbles: false, rawPreview: false };

interface MirrorPart {
  text: string;
  kind: 'text' | 'known' | 'unknown';
}

function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

function sameAnalysis(a: TngSmsAnalysis, b: TngSmsAnalysis): boolean {
  return (
    a.encoding === b.encoding &&
    a.units === b.units &&
    a.segments === b.segments &&
    a.perSegment === b.perSegment &&
    a.remaining === b.remaining &&
    a.length === b.length &&
    a.nonGsmChars.join('') === b.nonGsmChars.join('')
  );
}

let nextId = 0;

/**
 * A text message composer with GSM-7 / UCS-2 detection, segment counting, merge fields, compliance hints and a bubble preview.
 * It never sends anything and makes no network calls. The form value is the template text.
 *
 * @example
 * ```html
 * <tng-sms-builder
 *   label="Message"
 *   placeholder="Type your message"
 *   [(ngModel)]="text"
 *   (analysisChange)="info.set($event)" />
 * ```
 */
@Component({
  selector: 'tng-sms-builder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './sms-builder.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngSmsBuilder), multi: true }],
  host: {
    '[class.tng-sms]': 'true',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'isInvalid()',
    '[style.--tng-sms-rows]': 'maxRows()',
    '(document:click)': 'onDocClick($event)',
  },
  template: `
    @if (label()) {
      <label class="tng-sms__label" [attr.for]="id()">{{ label() }}</label>
    }

    @if (mergeFields().length) {
      <div class="tng-sms__toolbar">
        <div class="tng-sms__menu-wrap">
          <button
            type="button"
            class="tng-sms__btn"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen()"
            [attr.aria-controls]="menuOpen() ? id() + '-menu' : null"
            [title]="t().insertFieldTitle"
            [disabled]="isDisabled() || readonly()"
            (click)="toggleMenu()"
            (keydown)="onMenuButtonKey($event)"
            #menuButton
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
            {{ t().insertField }}
          </button>
          @if (menuOpen()) {
            <div class="tng-sms__menu" role="menu" [id]="id() + '-menu'" [attr.aria-label]="t().insertField" (keydown)="onMenuKey($event)">
              @for (f of mergeFields(); track f.token) {
                <button type="button" role="menuitem" tabindex="-1" class="tng-sms__menu-item" (click)="insertToken(f)">
                  <span class="tng-sms__menu-label">{{ f.label }}</span>
                  <code class="tng-sms__menu-token">{{ f.token }}</code>
                </button>
              }
            </div>
          }
        </div>
      </div>
    }

    <div class="tng-sms__field" [class.is-focus]="focused()">
      <div class="tng-sms__mirror" aria-hidden="true" #mirror>@for (p of mirrorParts(); track $index) {@if (p.kind === 'text') {<span>{{ p.text }}</span>} @else {<mark [class]="'tng-sms__chip tng-sms__chip--' + p.kind">{{ p.text }}</mark>}}<span>&#8203;</span></div>
      <textarea
        class="tng-sms__textarea"
        [id]="id()"
        [rows]="rows()"
        [attr.placeholder]="placeholder() || null"
        [attr.aria-label]="label() ? null : ariaLabel() || null"
        [attr.aria-invalid]="isInvalid() ? 'true' : null"
        [attr.aria-describedby]="id() + '-meta' + (overLimit() ? ' ' + id() + '-err' : '')"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [value]="value()"
        (input)="onInput($event)"
        (paste)="onPaste($event)"
        (scroll)="syncScroll()"
        (focus)="focused.set(true)"
        (blur)="onBlur()"
        #area
      ></textarea>
    </div>

    <div class="tng-sms__meta" [id]="id() + '-meta'">
      <span class="tng-sms__count" [class.is-over]="overLimit()">{{ counterText() }}</span>
      <span class="tng-sms__encoding" [class.is-ucs]="analysis().encoding === 'UCS-2'">{{ encodingLabel() }}</span>
      @if (analysis().length) {
        <span class="tng-sms__remaining">{{ remainingText() }}</span>
      }
    </div>

    @if (hasTokens()) {
      <p class="tng-sms__range">{{ rangeText() }}</p>
    }

    @if (overLimit()) {
      <p class="tng-sms__msg tng-sms__msg--error" role="alert" [id]="id() + '-err'">{{ overLimitText() }}</p>
    }

    @if (notice()) {
      <p class="tng-sms__msg tng-sms__msg--info" role="status">{{ notice() }}</p>
    }

    @if (analysis().encoding === 'UCS-2') {
      <div class="tng-sms__msg tng-sms__msg--warn">
        <p>{{ t().nonGsm }}</p>
        <p class="tng-sms__chars">
          @for (c of shownNonGsm(); track c) {
            <span class="tng-sms__char"><span class="tng-sms__char-glyph">{{ glyph(c) }}</span><code>{{ codePoint(c) }}</code></span>
          }
          @if (extraNonGsm() > 0) {
            <span class="tng-sms__char">+{{ extraNonGsm() }}</span>
          }
        </p>
        @if (canReplaceSmart() || canRemoveNonGsm()) {
          <p class="tng-sms__fixes">
            @if (canReplaceSmart()) {
              <button type="button" class="tng-sms__btn" [disabled]="isDisabled() || readonly()" (click)="replaceSmart()">{{ t().replaceSmart }}</button>
            }
            @if (canRemoveNonGsm()) {
              <button type="button" class="tng-sms__btn" [disabled]="isDisabled() || readonly()" (click)="removeNonGsm()">{{ t().removeNonGsm }}</button>
            }
          </p>
        }
      </div>
    }

    @if (unknownTokens().length) {
      <p class="tng-sms__msg tng-sms__msg--warn">{{ unknownText() }}</p>
    }

    @for (w of warnings(); track w) {
      <p class="tng-sms__msg tng-sms__msg--warn">{{ w }}</p>
    }

    @if (hasLinks()) {
      <p class="tng-sms__msg tng-sms__msg--info">{{ linkText() }}</p>
    }

    @if (showToggles()) {
      <div class="tng-sms__toggles">
        @if (optOutText()) {
          <label class="tng-sms__toggle">
            <input type="checkbox" [checked]="opt().appendOptOut" [disabled]="isDisabled()" (change)="setOption('appendOptOut', $any($event.target).checked)" />
            <span>{{ t().optOutToggle }}: {{ optOutText() }}</span>
          </label>
        }
        @if (shortLinkLength() > 0 && hasLinks()) {
          <label class="tng-sms__toggle">
            <input type="checkbox" [checked]="opt().shortenLinks" [disabled]="isDisabled()" (change)="setOption('shortenLinks', $any($event.target).checked)" />
            <span>{{ t().shortenToggle }}</span>
          </label>
        }
      </div>
    }

    @if (showPreview()) {
      <section class="tng-sms__preview" [attr.aria-label]="t().previewTitle">
        <header class="tng-sms__preview-head">
          <h4 class="tng-sms__preview-title">{{ t().previewTitle }}</h4>
          <div class="tng-sms__preview-tools">
            <label class="tng-sms__toggle">
              <input type="checkbox" [checked]="opt().splitBubbles" (change)="setOption('splitBubbles', $any($event.target).checked)" />
              <span>{{ t().splitBubbles }}</span>
            </label>
            <button type="button" class="tng-sms__btn" [attr.aria-pressed]="opt().rawPreview" (click)="setOption('rawPreview', !opt().rawPreview)">
              {{ opt().rawPreview ? t().showPreview : t().showRaw }}
            </button>
          </div>
        </header>
        <div class="tng-sms__phone">
          @if (bubbles().length === 0) {
            <p class="tng-sms__bubble-empty">{{ t().previewEmpty }}</p>
          } @else if (opt().splitBubbles) {
            @for (b of bubbles(); track $index) {
              <div class="tng-sms__bubble-wrap">
                <div class="tng-sms__bubble">{{ b }}</div>
                <span class="tng-sms__bubble-meta">{{ partLabel($index) }}</span>
              </div>
            }
          } @else {
            <div class="tng-sms__bubble-wrap">
              <div class="tng-sms__bubble">{{ previewText() }}</div>
            </div>
          }
        </div>
      </section>
    }

    @if (costText()) {
      <p class="tng-sms__cost">
        <span class="tng-sms__cost-label">{{ t().costLabel }}</span>
        <strong class="tng-sms__cost-value">{{ costText() }}</strong>
        <span class="tng-sms__cost-note">{{ t().costNote }}</span>
      </p>
    }

    <div class="tng-sms__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
  `,
})
export class TngSmsBuilder implements ControlValueAccessor {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly uid = `tng-sms-${++nextId}`;

  /** Label shown above the text area. */
  readonly label = input('');
  /** Placeholder text of the empty text area. */
  readonly placeholder = input('');
  /** Accessible name used when there is no visible label. */
  readonly ariaLabel = input('');
  /** The id set on the text area, so an external label can point at it. */
  readonly inputId = input('');
  /** Visible rows of the text area before it grows. */
  readonly rows = input(3, { transform: numberAttribute });
  /** Most rows the text area grows to before it scrolls. */
  readonly maxRows = input(12, { transform: numberAttribute });
  /** Disables the control. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Makes the text readable and selectable but not editable. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Most segments the message may use; more shows an error. */
  readonly maxSegments = input(10, { transform: numberAttribute });
  /** Hard limit on the number of characters of the template text (0 for none); longer text is cut. */
  readonly maxLength = input(0, { transform: numberAttribute });
  /** Merge fields offered in the insert menu and highlighted in the text. */
  readonly mergeFields = input<TngSmsMergeField[]>([]);
  /** Text appended to the message when the opt-out toggle is on, for example "Reply STOP to opt out". */
  readonly optOutText = input('');
  /** Text put in front of the message and counted with it, for example "Acme: ". */
  readonly senderPrefix = input('');
  /** Counts every URL as this many characters, modelling a link shortener (0 counts the full URL). */
  readonly shortLinkLength = input(0, { transform: numberAttribute });
  /** Warns when more than this share (0 to 1) of the letters is upper case; 0 turns the check off. */
  readonly capsRatio = input(0, { transform: numberAttribute });
  /** Warns when ! or ? repeats this many times in a row; 0 turns the check off. */
  readonly punctuationRunLimit = input(0, { transform: numberAttribute });
  /** Words to warn about (matched whole, ignoring case). */
  readonly spamWords = input<string[]>([]);
  /** Price of one segment; with it set the composer shows an estimated total. */
  readonly pricePerSegment = input<number | null>(null);
  /** ISO 4217 currency code used for the estimate. */
  readonly currency = input('USD');
  /** Number of recipients the estimate is multiplied by. */
  readonly recipients = input(1, { transform: numberAttribute });
  /** Locale of the estimate, defaulting to the browser's. */
  readonly locale = input<string | undefined>(undefined);
  /** Shows the phone-style preview. */
  readonly showPreview = input(true, { transform: booleanAttribute });
  /** Overrides any of the visible texts; keys are in `TngSmsTexts`. */
  readonly texts = input<Partial<TngSmsTexts>>({});
  /** The switches the user can flip (opt-out, link shortening, segment bubbles, raw preview); supports two-way binding. */
  readonly options = model<Partial<TngSmsOptions>>({});

  /** Emits the analysis of the final message (prefix, sample merge values and opt-out text) whenever it changes. */
  readonly analysisChange = output<TngSmsAnalysis>();

  protected readonly value = signal('');
  protected readonly focused = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly notice = signal('');
  protected readonly announcement = signal('');
  private readonly cvaDisabled = signal(false);

  private readonly area = viewChild<ElementRef<HTMLTextAreaElement>>('area');
  private readonly mirror = viewChild<ElementRef<HTMLElement>>('mirror');
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly id = computed(() => this.inputId() || this.uid);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngSmsTexts>(() => {
    const user = this.texts() as Record<string, string | undefined>;
    const out: Record<string, string> = {};
    for (const [k, en] of Object.entries(DEFAULT_TEXTS)) out[k] = tngText(this.i18n, 'tng.smsBuilder.texts.' + k, user[k], en);
    return { ...DEFAULT_TEXTS, ...this.texts(), ...out } as TngSmsTexts;
  });
  protected readonly opt = computed<TngSmsOptions>(() => ({ ...DEFAULT_OPTIONS, ...this.options() }));

  private readonly range = computed(() => tngSmsMergeRange(this.value(), this.mergeFields()));
  protected readonly unknownTokens = computed(() => this.range().unknown);
  protected readonly hasTokens = computed(() => this.mergeFields().length > 0 && tngSmsTokenPattern().test(this.value()));
  protected readonly hasLinks = computed(() => tngSmsFindLinks(this.range().expected).length > 0);

  /** Builds the final text for one scenario of merge values. */
  private compose(body: string): string {
    let text = body;
    if (this.shortLinkLength() > 0 && this.opt().shortenLinks) text = tngSmsShortenLinks(text, this.shortLinkLength());
    text = this.senderPrefix() + text;
    if (this.optOutText() && this.opt().appendOptOut) text += (text ? '\n' : '') + this.optOutText();
    return text;
  }

  protected readonly analysis = computed(() => tngSmsAnalyze(this.compose(this.range().expected)), { equal: sameAnalysis });
  protected readonly minAnalysis = computed(() => tngSmsAnalyze(this.compose(this.range().min)), { equal: sameAnalysis });
  protected readonly maxAnalysis = computed(() => tngSmsAnalyze(this.compose(this.range().max)), { equal: sameAnalysis });

  protected readonly overLimit = computed(
    () => this.maxSegments() > 0 && Math.max(this.analysis().segments, this.maxAnalysis().segments) > this.maxSegments(),
  );
  protected readonly isInvalid = computed(() => this.invalid() || this.overLimit());

  protected readonly mirrorParts = computed<MirrorPart[]>(() => {
    const text = this.value();
    const keys = new Set(this.mergeFields().map((f) => tngSmsTokenKey(f.token)));
    const parts: MirrorPart[] = [];
    let last = 0;
    for (const m of text.matchAll(tngSmsTokenPattern())) {
      const at = m.index ?? 0;
      if (at > last) parts.push({ text: text.slice(last, at), kind: 'text' });
      parts.push({ text: m[0], kind: keys.has(m[1]) ? 'known' : 'unknown' });
      last = at + m[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), kind: 'text' });
    return parts;
  });

  protected readonly encodingLabel = computed(() => (this.analysis().encoding === 'GSM-7' ? this.t().encodingGsm : this.t().encodingUcs2));
  private readonly maxUnits = computed(() => {
    const gsm = this.analysis().encoding === 'GSM-7';
    const n = Math.max(1, this.maxSegments());
    return n === 1 ? (gsm ? TNG_SMS_SINGLE_GSM : TNG_SMS_SINGLE_UCS2) : n * (gsm ? TNG_SMS_MULTI_GSM : TNG_SMS_MULTI_UCS2);
  });

  private segmentWord(n: number): string {
    return fmt(n === 1 ? this.t().segmentOne : this.t().segmentMany, { n });
  }
  protected readonly counterText = computed(() =>
    fmt(this.t().counter, { used: this.analysis().units, max: this.maxUnits(), segments: this.segmentWord(this.analysis().segments) }),
  );
  protected readonly remainingText = computed(() => fmt(this.t().remaining, { n: this.analysis().remaining }));
  protected readonly rangeText = computed(() =>
    fmt(this.t().range, { min: this.minAnalysis().segments, expected: this.analysis().segments, max: this.maxAnalysis().segments }),
  );
  protected readonly overLimitText = computed(() =>
    fmt(this.t().overLimit, { n: Math.max(this.analysis().segments, this.maxAnalysis().segments), max: this.maxSegments() }),
  );
  protected readonly unknownText = computed(() => fmt(this.t().unknownTokens, { tokens: this.unknownTokens().join(', ') }));

  protected readonly shownNonGsm = computed(() => this.analysis().nonGsmChars.slice(0, 12));
  protected readonly extraNonGsm = computed(() => Math.max(0, this.analysis().nonGsmChars.length - 12));
  protected readonly canReplaceSmart = computed(() => tngSmsReplaceSmartChars(this.value()) !== this.value());
  protected readonly canRemoveNonGsm = computed(() => tngSmsRemoveNonGsm(this.value()) !== this.value());

  protected readonly warnings = computed(() => {
    const out: string[] = [];
    const text = this.range().expected;
    const caps = this.capsRatio();
    if (caps > 0) {
      const letters = Array.from(text).filter((c) => /\p{L}/u.test(c));
      const upper = letters.filter((c) => c === c.toUpperCase() && c !== c.toLowerCase());
      if (letters.length >= 8 && upper.length / letters.length > caps) out.push(this.t().capsWarning);
    }
    const run = this.punctuationRunLimit();
    if (run > 0 && new RegExp(`[!?]{${Math.max(2, run)},}`).test(text)) out.push(this.t().punctuationWarning);
    const words = this.spamWords().filter((w) => w.trim());
    if (words.length) {
      const lower = text.toLowerCase();
      const hits = words.filter((w) => {
        const esc = w.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}($|[^\\p{L}\\p{N}])`, 'u').test(lower);
      });
      if (hits.length) out.push(fmt(this.t().spamWarning, { words: hits.join(', ') }));
    }
    return out;
  });

  protected readonly linkText = computed(() =>
    this.shortLinkLength() > 0 && this.opt().shortenLinks ? fmt(this.t().linkShortened, { n: this.shortLinkLength() }) : this.t().linkNote,
  );
  protected readonly showToggles = computed(() => !!this.optOutText() || (this.shortLinkLength() > 0 && this.hasLinks()));

  /** Text shown in the preview: sample values substituted, or the raw template. */
  protected readonly previewText = computed(() => this.compose(this.opt().rawPreview ? this.value() : this.range().expected));
  protected readonly bubbles = computed(() => tngSmsSplit(this.previewText()));

  protected readonly costText = computed(() => {
    const price = this.pricePerSegment();
    if (price == null || !(price >= 0)) return '';
    const n = Math.max(0, this.recipients());
    const lo = this.minAnalysis().segments * n * price;
    const mid = this.analysis().segments * n * price;
    const hi = this.maxAnalysis().segments * n * price;
    const money = (v: number) => {
      try {
        return new Intl.NumberFormat(this.locale(), { style: 'currency', currency: this.currency(), minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(v);
      } catch {
        return `${v.toFixed(2)} ${this.currency()}`;
      }
    };
    return lo !== hi ? `${money(mid)} (${money(lo)} - ${money(hi)})` : money(mid);
  });

  constructor() {
    // Emit analysis changes.
    effect(() => {
      const a = this.analysis();
      untracked(() => this.analysisChange.emit(a));
    });

    // Auto grow and keep the highlight mirror in step.
    afterRenderEffect(() => {
      this.value();
      this.maxRows();
      this.grow();
    });

    // Throttled live announcement of segment changes.
    let lastKey: string | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    this.destroyRef.onDestroy(() => timer && clearTimeout(timer));
    effect(() => {
      const a = this.analysis();
      const key = `${a.segments}|${a.encoding}`;
      const text = fmt(this.t().announce, {
        segments: this.segmentWord(a.segments),
        encoding: this.encodingLabel(),
        remaining: this.remainingText(),
      });
      if (!isPlatformBrowser(this.platformId)) return;
      if (lastKey === null) {
        lastKey = key;
        return;
      }
      if (key === lastKey) return;
      lastKey = key;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => this.announcement.set(text), 700);
    });
  }

  // ----- ControlValueAccessor -----
  writeValue(v: string | null): void {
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

  // ----- Editing -----
  /** Moves focus to the text area. */
  focus(): void {
    this.area()?.nativeElement.focus();
  }

  /** Inserts text at the cursor (or replaces the selection) as if the user had typed it. */
  insertText(text: string): void {
    const ta = this.area()?.nativeElement;
    if (!ta || this.isDisabled() || this.readonly()) return;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? start;
    ta.setRangeText(text, start, end, 'end');
    this.commit(ta);
  }

  private commit(ta: HTMLTextAreaElement): void {
    let v = ta.value;
    const limit = this.maxLength();
    if (limit > 0) {
      const chars = Array.from(v);
      if (chars.length > limit) {
        const caret = ta.selectionStart;
        v = chars.slice(0, limit).join('');
        ta.value = v;
        const at = Math.min(caret, v.length);
        ta.setSelectionRange(at, at);
      }
    }
    this.value.set(v);
    this.onChange(v);
  }

  protected onInput(e: Event): void {
    this.notice.set('');
    this.commit(e.target as HTMLTextAreaElement);
  }

  protected onPaste(e: ClipboardEvent): void {
    if (this.readonly() || this.isDisabled()) return;
    const raw = e.clipboardData?.getData('text/plain');
    if (raw == null) return;
    e.preventDefault();
    const { text, removed } = tngSmsSanitizePaste(raw);
    this.insertText(text);
    this.notice.set(removed > 0 ? fmt(this.t().pasteNotice, { n: removed }) : '');
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }

  protected setOption<K extends keyof TngSmsOptions>(key: K, v: TngSmsOptions[K]): void {
    this.options.set({ ...this.options(), [key]: v });
  }

  protected replaceSmart(): void {
    this.setValue(tngSmsReplaceSmartChars(this.value()));
  }
  protected removeNonGsm(): void {
    this.setValue(tngSmsRemoveNonGsm(this.value()));
  }
  private setValue(v: string): void {
    this.value.set(v);
    this.onChange(v);
    this.notice.set('');
  }

  // ----- Display helpers -----
  protected glyph(c: string): string {
    const cp = c.codePointAt(0) ?? 0;
    return cp < 32 || (cp >= 0x7f && cp < 0xa0) ? '·' : c;
  }
  protected codePoint(c: string): string {
    return 'U+' + (c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
  }
  protected partLabel(i: number): string {
    return fmt(this.t().bubblePart, { i: i + 1, n: this.bubbles().length });
  }

  protected syncScroll(): void {
    const ta = this.area()?.nativeElement;
    const m = this.mirror()?.nativeElement;
    if (ta && m) m.scrollTop = ta.scrollTop;
  }

  private grow(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const ta = this.area()?.nativeElement;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight}px`;
    this.syncScroll();
  }

  // ----- Insert menu -----
  protected toggleMenu(): void {
    if (this.menuOpen()) this.closeMenu(false);
    else {
      this.menuOpen.set(true);
      afterNextRender(() => this.menuItems()[0]?.focus(), { injector: this.injector });
    }
  }

  private closeMenu(returnFocus: boolean): void {
    this.menuOpen.set(false);
    if (returnFocus) this.menuButton()?.nativeElement.focus();
  }

  private menuItems(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-sms__menu-item'));
  }

  protected onMenuButtonKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' && !this.menuOpen()) {
      e.preventDefault();
      this.toggleMenu();
    }
  }

  protected onMenuKey(e: KeyboardEvent): void {
    const items = this.menuItems();
    const i = items.indexOf(this.host.nativeElement.ownerDocument.activeElement as HTMLElement);
    const go = (n: number) => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
        go(i + 1);
        break;
      case 'ArrowUp':
        go(i - 1);
        break;
      case 'Home':
        go(0);
        break;
      case 'End':
        go(items.length - 1);
        break;
      case 'Escape':
        e.preventDefault();
        this.closeMenu(true);
        break;
      case 'Tab':
        this.closeMenu(false);
        break;
    }
  }

  protected insertToken(f: TngSmsMergeField): void {
    this.menuOpen.set(false);
    this.focus();
    this.insertText(f.token);
  }

  protected onDocClick(e: Event): void {
    if (this.menuOpen() && !this.host.nativeElement.querySelector('.tng-sms__menu-wrap')?.contains(e.target as Node)) this.menuOpen.set(false);
  }
}
