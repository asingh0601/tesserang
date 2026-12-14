import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALUE_ACCESSOR, ValidationErrors, ValidatorFn } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngControlSize } from '../input-text/input-text';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

/** The kind of check that stopped a tag from being added. */
export type TngTagRejectReason = 'duplicate' | 'max' | 'maxLength' | 'invalid';

export interface TngTagRejection {
  /** The text that was refused. */
  text: string;
  /** Which rule refused it. */
  reason: TngTagRejectReason;
  /** The human readable message (translatable through the `messages` input). */
  message: string;
}

/** Texts used for refusals and errors; override any of them to translate. */
export interface TngTagMessages {
  duplicate: string;
  max: string;
  maxLength: string;
  invalid: string;
  invalidEmail: string;
}

const DEFAULT_MESSAGES: TngTagMessages = {
  duplicate: 'Already added',
  max: 'No more tags allowed',
  maxLength: 'Too long',
  invalid: 'Not a valid value',
  invalidEmail: 'Not a valid email address',
};

const EMAIL_LABEL = '[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]{0,61}[\\p{L}\\p{N}])?';
const EMAIL_ATOM = "[\\p{L}\\p{N}!#$%&'*+/=?^_`{|}~-]+";
const EMAIL_RE = new RegExp(`^${EMAIL_ATOM}(?:\\.${EMAIL_ATOM})*@(?:${EMAIL_LABEL}\\.)+[\\p{L}]{2,}$`, 'u');

/** True when the text looks like an email address (a syntax check only; it cannot tell whether the mailbox exists). */
export function tngIsEmail(text: string): boolean {
  return text.length <= 254 && EMAIL_RE.test(text);
}

/**
 * Splits typed or pasted text into tags. Splits on every separator character and always on line breaks and
 * tabs; trims each piece and drops empty ones. Does not remove duplicates (the component does that).
 */
export function tngSplitTags(text: string, separators: readonly string[] = [',']): string[] {
  let parts = [text];
  for (const s of separators) {
    if (!s) continue;
    parts = parts.flatMap((p) => p.split(s));
  }
  return parts
    .flatMap((p) => p.split(/[\r\n\t]+/))
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/** A reactive-forms validator: sets the error `tngTags` when the value holds a tag that is not an email address (or fails `check`). */
export function tngTagsValidator(options: { type?: 'text' | 'email'; check?: (tag: string) => string | null | undefined } = {}): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = control.value;
    if (!Array.isArray(v)) return null;
    const bad = v.filter((t) => typeof t === 'string' && ((options.type === 'email' && !tngIsEmail(t)) || (options.check?.(t) ?? null) !== null));
    return bad.length ? { tngTags: { invalid: bad } } : null;
  };
}

interface Entry {
  text: string;
  error: string | null;
  errId: string;
}

/**
 * Type values that turn into removable chips: Enter, Tab or a separator character creates a chip, pasted text is
 * split and de-duplicated, Backspace moves into the last chip and removes it. Values can be checked as email
 * addresses, against a pattern or with your own function; invalid chips are marked in the danger colour with
 * their reason announced to screen readers. The model is a `string[]`.
 *
 * @example
 * ```html
 * <tng-tag-input [ngModel]="tags" [allowDuplicates]="true" fluid />
 * ```
 */
@Component({
  selector: 'tng-tag-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../common/list.scss', './tag-input.scss'],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngTagInput), multi: true }],
  host: {
    class: 'tng-tag-input',
    '[class.tng-tag-input--sm]': 'tngSize() === "small"',
    '[class.tng-tag-input--lg]': 'tngSize() === "large"',
    '[class.tng-focus]': 'focused()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid() || hasBadTags()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-filled]': 'value().length > 0',
    '(click)': 'onHostClick($event)',
  },
  template: `
    <ul class="tng-tag-input__list" role="list" [attr.aria-label]="ariaLabel() || null">
      @for (c of entries(); track $index; let i = $index) {
        <li class="tng-tag-input__item" role="listitem">
          <span
            class="tng-tag-input__chip"
            [class.tng-tag-input__chip--bad]="c.error"
            tabindex="-1"
            [attr.aria-describedby]="c.error ? c.errId : null"
            [attr.aria-invalid]="c.error ? 'true' : null"
            [attr.title]="c.error || null"
            (keydown)="onChipKey($event, i)"
          >
            <span class="tng-tag-input__text">{{ c.text }}</span>
            @if (c.error) {
              <span class="tng-tag-input__sr" [id]="c.errId">{{ c.error }}</span>
            }
            @if (!isDisabled() && !readonly()) {
              <button type="button" class="tng-tag-input__remove" tabindex="-1" [attr.aria-label]="removeText() + ' ' + c.text" (click)="remove(i)">
                <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /></svg>
              </button>
            }
          </span>
        </li>
      }
      <li class="tng-tag-input__entry" role="presentation">
        <input
          #box
          type="text"
          class="tng-tag-input__input"
          autocomplete="off"
          [attr.role]="hasSuggestions() ? 'combobox' : null"
          [attr.aria-autocomplete]="hasSuggestions() ? 'list' : null"
          [attr.aria-expanded]="hasSuggestions() ? open() : null"
          [attr.aria-controls]="hasSuggestions() && open() ? listId : null"
          [attr.aria-activedescendant]="activeId()"
          [attr.id]="inputId() || null"
          [attr.placeholder]="value().length ? null : placeholder() || null"
          [attr.aria-label]="ariaLabel() || null"
          [attr.inputmode]="type() === 'email' ? 'email' : null"
          [disabled]="isDisabled()"
          [readOnly]="readonly() || atMax()"
          [value]="draft()"
          (input)="onInput($event)"
          (keydown)="onKey($event)"
          (paste)="onPaste($event)"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
        />
      </li>
    </ul>
    <span class="tng-tag-input__sr" role="status" aria-live="polite">{{ announcement() }}</span>

    <ng-template #panelTpl>
      <div class="tng-list-panel" (mousedown)="$event.preventDefault()">
        <ul class="tng-list-panel__list" role="listbox" [id]="listId" style="max-height: 14rem; overflow: auto">
          @for (s of filtered(); track s; let i = $index) {
            <li
              class="tng-list-panel__option"
              role="option"
              [id]="optId(i)"
              [class.tng-focus]="i === activeIdx()"
              [attr.aria-selected]="i === activeIdx()"
              (click)="pickSuggestion(s)"
              (mouseenter)="activeIdx.set(i)"
            >
              {{ s }}
            </li>
          }
        </ul>
      </div>
    </ng-template>
  `,
})
export class TngTagInput implements ControlValueAccessor, OnDestroy {
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);

  /** What the tags must be: any text, or an email address (built-in syntax check). */
  readonly type = input<'text' | 'email'>('text');
  /** A pattern each tag must match: a RegExp, a string used as a regular expression, or a list of them that must all match. */
  readonly pattern = input<RegExp | string | readonly (RegExp | string)[] | null | undefined>();
  /** Your own check: return an error message to mark the tag invalid, or null when it is fine. */
  readonly validate = input<((tag: string) => string | null | undefined) | null | undefined>();
  /** Maximum number of tags; entry stops when reached. */
  readonly max = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Maximum length of a single tag in characters; longer text is refused. */
  readonly maxLength = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Allows the same text to be added more than once. */
  readonly allowDuplicates = input(false, { transform: booleanAttribute });
  /** Characters that end a tag while typing and split pasted text (line breaks and tabs always do). Enter and Tab always add. */
  readonly separators = input<readonly string[]>([',', ';']);
  /** When true (default) a tag that fails the type, pattern or validate check is added and shown as invalid; when false it is refused. */
  readonly keepInvalid = input(true, { transform: booleanAttribute });
  /** Turns the text left in the box into a tag when focus leaves. */
  readonly addOnBlur = input(true, { transform: booleanAttribute });
  /** Optional list of values offered while typing. */
  readonly suggestions = input<readonly string[] | null | undefined>();
  /** Texts of the refusals and errors; set only the ones you want to translate. */
  readonly messages = input<Partial<TngTagMessages>>({});
  /** Hint text shown while there are no tags. */
  readonly placeholder = input<string | null | undefined>();
  /** Accessible text of each remove button (the tag text is appended). */
  readonly removeLabel = input('Remove');
  /** Announced to screen readers after a tag is added (the tag text is appended). */
  readonly addedLabel = input('Added');
  /** Announced to screen readers after a tag is removed (the tag text is appended). */
  readonly removedLabel = input('Removed');
  /** Shows the tags without letting the user add or remove them. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>();

  /** Emits the text of a tag after it was added. */
  readonly tagAdded = output<string>();
  /** Emits the text of a tag after it was removed. */
  readonly tagRemoved = output<string>();
  /** Emits when typed or pasted text was refused, with the reason. */
  readonly tagRejected = output<TngTagRejection>();

  protected readonly value = signal<string[]>([]);
  protected readonly draft = signal('');
  protected readonly focused = signal(false);
  protected readonly announcement = signal('');
  protected readonly open = signal(false);
  protected readonly activeIdx = signal(-1);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly atMax = computed(() => this.max() !== null && this.value().length >= this.max()!);
  protected readonly listId = tngUid('tng-tag-list');
  private readonly uid = tngUid('tng-tag');
  private readonly msgs = computed<TngTagMessages>(() => {
    const m = this.messages();
    const t = (f: keyof TngTagMessages) => tngText(this.i18n, `tng.tagInput.messages.${f}`, m[f], DEFAULT_MESSAGES[f]);
    return { duplicate: t('duplicate'), max: t('max'), maxLength: t('maxLength'), invalid: t('invalid'), invalidEmail: t('invalidEmail') };
  });
  protected readonly removeText = computed(() => tngText(this.i18n, 'tng.tagInput.removeLabel', this.removeLabel(), 'Remove'));
  private readonly addedText = computed(() => tngText(this.i18n, 'tng.tagInput.addedLabel', this.addedLabel(), 'Added'));
  private readonly removedText = computed(() => tngText(this.i18n, 'tng.tagInput.removedLabel', this.removedLabel(), 'Removed'));
  protected readonly hasSuggestions = computed(() => (this.suggestions()?.length ?? 0) > 0);

  protected readonly entries = computed<Entry[]>(() => this.value().map((t, i) => ({ text: t, error: this.formatError(t), errId: `${this.uid}-err-${i}` })));
  protected readonly hasBadTags = computed(() => this.entries().some((e) => e.error));
  protected readonly filtered = computed(() => {
    const q = this.draft().trim().toLowerCase();
    const have = new Set(this.value().map((v) => v.toLowerCase()));
    return (this.suggestions() ?? []).filter((s) => (!q || s.toLowerCase().includes(q)) && (this.allowDuplicates() || !have.has(s.toLowerCase()))).slice(0, 50);
  });
  protected readonly activeId = computed(() => (this.open() && this.activeIdx() >= 0 ? this.optId(this.activeIdx()) : null));

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(),
    onAutoClose: () => this.open.set(false),
  });

  private onModelChange: (v: unknown) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
  ngOnDestroy(): void {
    this.panel.close();
  }

  /** Moves focus to the text box. */
  focus(): void {
    this.box().nativeElement.focus();
  }

  /** Adds the text in the box (and any separators in it) as tags, as Enter does. Returns true when something was added. */
  commit(): boolean {
    return this.commitDraft();
  }

  protected optId(i: number): string {
    return `${this.uid}-opt-${i}`;
  }

  /** The message for a tag that fails the type, pattern or validate check, or null. */
  private formatError(t: string): string | null {
    if (this.type() === 'email' && !tngIsEmail(t)) return this.msgs().invalidEmail;
    const p = this.pattern();
    for (const item of p ? (Array.isArray(p) ? p : [p]) : []) {
      let re: RegExp;
      try {
        re = typeof item === 'string' ? new RegExp(item) : (item as RegExp);
        re.lastIndex = 0;
        if (!re.test(t)) return this.msgs().invalid;
      } catch {
        return this.msgs().invalid; // an unusable pattern marks the tag invalid instead of breaking the control
      }
    }
    const fn = this.validate();
    if (fn) {
      try {
        const m = fn(t);
        if (m) return m;
      } catch {
        return this.msgs().invalid; // a throwing validator must not break rendering
      }
    }
    return null;
  }

  private setValue(next: string[]): void {
    this.value.set(next);
    this.onModelChange(next);
  }

  private reject(text: string, reason: TngTagRejectReason, message: string): void {
    this.announcement.set(`${text}: ${message}`);
    this.tagRejected.emit({ text, reason, message });
  }

  /** Tries to add each text; returns how many were added. Refused text stays out. */
  private addMany(texts: string[]): number {
    const cur = [...this.value()];
    const added: string[] = [];
    const norm = (s: string) => (this.type() === 'email' ? s.toLowerCase() : s);
    const m = this.msgs();
    for (const raw of texts) {
      const t = raw.trim();
      if (!t) continue;
      if (this.max() !== null && cur.length >= this.max()!) {
        this.reject(t, 'max', m.max);
        break;
      }
      if (this.maxLength() !== null && t.length > this.maxLength()!) {
        this.reject(t, 'maxLength', m.maxLength);
        continue;
      }
      if (!this.allowDuplicates() && cur.some((c) => norm(c) === norm(t))) {
        this.reject(t, 'duplicate', m.duplicate);
        continue;
      }
      const err = this.formatError(t);
      if (err && !this.keepInvalid()) {
        this.reject(t, 'invalid', err);
        continue;
      }
      cur.push(t);
      added.push(t);
    }
    if (!added.length) return 0;
    this.setValue(cur);
    added.forEach((a) => this.tagAdded.emit(a));
    this.announcement.set(`${this.addedText()} ${added.join(', ')}`);
    return added.length;
  }

  /** Removes the tag at an index. */
  remove(i: number): void {
    if (this.isDisabled() || this.readonly()) return;
    const cur = this.value();
    if (i < 0 || i >= cur.length) return;
    const gone = cur[i];
    this.setValue(cur.filter((_, j) => j !== i));
    this.tagRemoved.emit(gone);
    this.announcement.set(`${this.removedText()} ${gone}`);
    queueMicrotask(() => this.focus());
  }

  private commitDraft(): boolean {
    const text = this.draft();
    if (!text.trim()) {
      this.draft.set('');
      return false;
    }
    const pieces = tngSplitTags(text, this.separators());
    const n = this.addMany(pieces.length ? pieces : [text.trim()]);
    // a single refused piece stays in the box so it can be corrected
    if (n > 0 || pieces.length > 1) {
      this.draft.set('');
      this.box().nativeElement.value = '';
    }
    this.hide();
    return n > 0;
  }

  protected onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    const seps = this.separators();
    if (el.value.length && seps.some((s) => s && el.value.includes(s))) {
      // a typed separator (or one that arrived through a mobile keyboard) ends the tag
      const endsWithSep = seps.includes(el.value[el.value.length - 1]);
      const pieces = tngSplitTags(el.value, seps);
      const keep = endsWithSep ? '' : (pieces.pop() ?? '');
      if (pieces.length) this.addMany(pieces);
      this.draft.set(keep);
      el.value = keep;
    } else this.draft.set(el.value);
    this.activeIdx.set(-1);
    this.syncPanel();
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const box = this.box().nativeElement;
    switch (e.key) {
      case 'Enter':
        if (this.open() && this.activeIdx() >= 0 && this.filtered()[this.activeIdx()] !== undefined) {
          e.preventDefault();
          this.pickSuggestion(this.filtered()[this.activeIdx()]);
        } else if (this.draft().trim()) {
          e.preventDefault();
          this.commitDraft();
        }
        break;
      case 'Tab':
        if (this.draft().trim()) {
          if (this.open() && this.activeIdx() >= 0 && this.filtered()[this.activeIdx()] !== undefined) {
            e.preventDefault();
            this.pickSuggestion(this.filtered()[this.activeIdx()]);
          } else if (this.commitDraft()) e.preventDefault();
        }
        this.hide();
        break;
      case 'Backspace':
      case 'ArrowLeft':
        if (!this.draft() && this.value().length && box.selectionStart === 0 && box.selectionEnd === 0) {
          e.preventDefault();
          this.focusChip(this.value().length - 1);
        }
        break;
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!this.hasSuggestions()) break;
        e.preventDefault();
        if (!this.open()) this.syncPanel(true);
        const n = this.filtered().length;
        if (n) {
          const cur = this.activeIdx();
          this.activeIdx.set(e.key === 'ArrowDown' ? (cur + 1) % n : cur <= 0 ? n - 1 : cur - 1);
        }
        break;
      }
      case 'Escape':
        if (this.open()) {
          e.preventDefault();
          this.hide();
        }
        break;
    }
  }

  protected onChipKey(e: KeyboardEvent, i: number): void {
    const n = this.value().length;
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        this.focusChip(Math.max(0, i - 1));
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (i >= n - 1) this.focus();
        else this.focusChip(i + 1);
        break;
      case 'Home':
        e.preventDefault();
        this.focusChip(0);
        break;
      case 'End':
        e.preventDefault();
        this.focus();
        break;
      case 'Backspace':
      case 'Delete': {
        if (this.isDisabled() || this.readonly()) return;
        e.preventDefault();
        const next = e.key === 'Backspace' ? i - 1 : i;
        this.remove(i);
        queueMicrotask(() => (next >= 0 && next < this.value().length ? this.focusChip(next) : this.focus()));
        break;
      }
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) this.focus();
    }
  }

  private focusChip(i: number): void {
    this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-tag-input__chip')[i]?.focus();
  }

  protected onPaste(e: ClipboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const text = e.clipboardData?.getData('text') ?? '';
    if (!/[\r\n\t]/.test(text) && !this.separators().some((s) => s && text.includes(s))) return; // a single piece pastes as usual
    e.preventDefault();
    this.addMany(tngSplitTags(text, this.separators()));
  }

  protected onHostClick(e: MouseEvent): void {
    const t = e.target as HTMLElement;
    if (t === this.host.nativeElement || t.classList.contains('tng-tag-input__list')) this.focus();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
    if (this.addOnBlur() && this.draft().trim() && !this.isDisabled() && !this.readonly()) this.commitDraft();
  }

  protected pickSuggestion(s: string): void {
    this.addMany([s]);
    this.draft.set('');
    this.box().nativeElement.value = '';
    this.hide();
    this.focus();
  }

  private syncPanel(force = false): void {
    if (!this.hasSuggestions()) return;
    const show = (force || this.draft().trim().length > 0) && this.filtered().length > 0 && !this.atMax();
    if (show && !this.open()) {
      this.open.set(true);
      this.panel.open();
    } else if (!show && this.open()) this.hide();
    else if (show) queueMicrotask(() => this.panel.position());
  }

  protected hide(): void {
    if (!this.open()) return;
    this.panel.close();
    this.open.set(false);
    this.activeIdx.set(-1);
  }
}
