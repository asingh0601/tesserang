import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  output,
  signal,
  viewChild,
  inject,
  model,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngControlSize } from '../input-text/input-text';
import { TngI18n, tngText } from '../i18n/i18n';

interface Cell {
  ch: string;
  test: RegExp | null;
}

const TESTS: Record<string, RegExp> = { '9': /^[0-9]$/, a: /^[A-Za-z]$/, '*': /^[A-Za-z0-9]$/ };

/**
 * A mask is a string of slots (`9` digit, `a` letter, `*` letter or digit) and literals, for example
 * `(999) 999-9999`. The component keeps only the typed characters and renders them into the slots, so typing,
 * backspace, delete, cut and paste are all "edit the typed text, render again, put the caret back".
 *
 * @example
 * ```html
 * <tng-input-mask [(ngModel)]="phone" mask="(999) 999-9999" placeholder="(555) 123-4567" />
 * ```
 */
@Component({
  selector: 'tng-input-mask',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './input-mask.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngInputMask), multi: true }],
  host: {
    class: 'tng-input-mask',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-filled]': 'raw().length > 0',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-input-mask--secret]': 'secret()',
  },
  template: `
    <input
      #inp
      [attr.type]="secret() && !revealed() ? 'password' : 'text'"
      class="tng-inputtext tng-input-mask__input"
      [class.tng-inputtext--sm]="tngSize() === 'small'"
      [class.tng-inputtext--lg]="tngSize() === 'large'"
      [class.tng-invalid]="invalid()"
      autocomplete="off"
      [attr.inputmode]="numericOnly() ? 'numeric' : 'text'"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [value]="display()"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      (beforeinput)="onBeforeInput($any($event))"
      (input)="onInputEvent($event)"
      (keydown)="onKeydown($event)"
      (click)="onClick()"
      (focus)="onFocusEvent($event)"
      (blur)="onBlurEvent($event)"
    />
    @if (secret()) {
      <button
        type="button"
        class="tng-input-mask__toggle"
        [disabled]="isDisabled()"
        [attr.aria-label]="revealed() ? hideText() : showText()"
        [attr.aria-pressed]="revealed()"
        (mousedown)="$event.preventDefault()"
        (click)="revealed.set(!revealed())"
      >
        @if (revealed()) {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c5 0 8.5 4.2 9.5 6-.5 1-1.6 2.5-3.2 3.8M6.7 7.7C4.6 9 3.3 10.8 2.5 12c1 1.8 4.5 6 9.5 6 1.5 0 2.8-.4 4-.9M9.9 9.9a3 3 0 004.2 4.2" /></svg>
        } @else {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6zM9 12a3 3 0 106 0 3 3 0 10-6 0" /></svg>
        }
      </button>
    }
  `,
})
export class TngInputMask implements ControlValueAccessor {
  /** Mask pattern, for example "(999) 999-9999". */
  readonly mask = input<string>('');
  /** Character shown in place of an unfilled mask slot. */
  readonly slotChar = input('_');
  /** Clears a partly typed value on blur. */
  readonly autoClear = input(true, { transform: booleanAttribute });
  /** Model holds only the typed characters, without the mask literals. */
  readonly unmask = input(false, { transform: booleanAttribute });
  /**
   * Shows the typed characters as dots (a password field) with a show / hide button, for values such as a social
   * security number. The mask format is kept while revealed. Style hook: `tng-input-mask--secret`.
   */
  readonly secret = input(false, { transform: booleanAttribute });
  /** Two-way: true while a secret field is showing its characters. Set it to reveal or hide the value from code. */
  readonly revealed = model(false);
  /** Accessible name of the reveal button while the value is hidden. */
  readonly showLabel = input('Show value');
  /** Accessible name of the reveal button while the value is shown. */
  readonly hideLabel = input('Hide value');
  /** Placeholder text shown while the control is empty. */
  readonly placeholder = input<string>();
  /** Id set on the inner input element, so an external label can point to it. */
  readonly inputId = input<string>();
  /** Name set on the inner input element. */
  readonly name = input<string>();
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Makes the control read-only: the value shows but cannot be changed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Emits the focus event when the input gets focus. */
  readonly focused = output<Event>();
  /** Emits the blur event when the input loses focus. */
  readonly blurred = output<Event>();
  /** Every slot is filled. */
  readonly completed = output<void>();
  /** Emits the change event when the user commits a new value. */
  readonly changed = output<Event>();

  private readonly i18n = inject(TngI18n);
  protected readonly showText = computed(() => tngText(this.i18n, 'tng.inputMask.showLabel', this.showLabel(), 'Show value'));
  protected readonly hideText = computed(() => tngText(this.i18n, 'tng.inputMask.hideLabel', this.hideLabel(), 'Hide value'));
  protected readonly raw = signal('');
  protected readonly hasFocus = signal(false);
  private readonly cvaDisabled = signal(false);
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('inp');
  private cvaChange: (v: string) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;
  private handled = false;

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  private readonly cells = computed<Cell[]>(() => [...this.mask()].map((ch) => ({ ch, test: TESTS[ch] ?? null })));
  private readonly slotIdx = computed(() => this.cells().flatMap((c, i) => (c.test ? [i] : [])));
  protected readonly numericOnly = computed(
    () => this.slotIdx().length > 0 && this.cells().every((c) => !c.test || c.ch === '9'),
  );
  protected readonly display = computed(() => {
    const r = this.raw();
    if (!r && !this.hasFocus()) return '';
    return this.render(r);
  });

  writeValue(v: unknown): void {
    this.raw.set(this.extract(v === null || v === undefined ? '' : String(v)));
  }
  registerOnChange(fn: (v: string) => void): void {
    this.cvaChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.cvaTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  focus(): void {
    this.inputRef()?.nativeElement.focus();
  }

  protected onBeforeInput(e: InputEvent): void {
    if (this.readonly()) {
      e.preventDefault();
      return;
    }
    const el = e.target as HTMLInputElement;
    const t = e.inputType;
    const raw = this.raw();
    const sStart = el.selectionStart ?? 0;
    const sEnd = el.selectionEnd ?? sStart;
    const a = this.rawIndexAt(sStart);
    const b = this.rawIndexAt(sEnd);
    let next = raw;
    let cursor = a;

    if (t === 'insertText' || t === 'insertFromPaste' || t === 'insertFromDrop' || t === 'insertReplacementText') {
      const text = e.data ?? e.dataTransfer?.getData('text') ?? '';
      next = raw.slice(0, a) + raw.slice(b);
      for (const ch of text) {
        const cand = next.slice(0, cursor) + ch + next.slice(cursor);
        if (this.fits(cand)) {
          next = cand;
          cursor++;
        }
      }
    } else if (t === 'deleteContentBackward' || t === 'deleteWordBackward' || t === 'deleteSoftLineBackward') {
      if (a !== b) next = raw.slice(0, a) + raw.slice(b);
      else if (a > 0) {
        next = raw.slice(0, a - 1) + raw.slice(a);
        cursor = a - 1;
      }
    } else if (t === 'deleteContentForward' || t === 'deleteWordForward' || t === 'deleteSoftLineForward') {
      next = raw.slice(0, a) + raw.slice(a !== b ? b : a + 1);
    } else if (t.startsWith('delete')) {
      next = raw.slice(0, a) + raw.slice(b);
    } else if (t.startsWith('history')) {
      e.preventDefault();
      return;
    } else return;

    e.preventDefault();
    this.handled = true;
    if (!this.fits(next)) next = raw;
    this.apply(next, cursor, e);
    this.handled = false;
  }

  /** Autofill, IME and anything beforeinput could not intercept: rebuild from what the box now holds. */
  protected onInputEvent(e: Event): void {
    if (this.handled) return;
    const el = e.target as HTMLInputElement;
    const next = this.extract(el.value);
    this.apply(next, next.length, e);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      const el = this.inputRef()?.nativeElement;
      if (el) el.value = this.render(this.raw());
    }
  }

  protected onClick(): void {
    const el = this.inputRef()?.nativeElement;
    if (!el || el.selectionStart !== el.selectionEnd) return;
    const end = this.caretPos(this.raw().length);
    if ((el.selectionStart ?? 0) > end) el.setSelectionRange(end, end);
  }

  protected onFocusEvent(e: Event): void {
    this.hasFocus.set(true);
    const el = e.target as HTMLInputElement;
    el.value = this.render(this.raw());
    // Browsers place the caret after the focus event; set it on the next tick.
    setTimeout(() => {
      if (this.hasFocus() && el.selectionStart === el.selectionEnd) {
        const p = this.caretPos(this.raw().length);
        el.setSelectionRange(p, p);
      }
    });
    this.focused.emit(e);
  }

  protected onBlurEvent(e: Event): void {
    this.hasFocus.set(false);
    const n = this.slotIdx().length;
    if (this.autoClear() && this.raw().length > 0 && this.raw().length < n) {
      this.raw.set('');
      this.cvaChange(this.model());
    }
    (e.target as HTMLInputElement).value = this.display();
    this.cvaTouched();
    this.blurred.emit(e);
  }

  private apply(next: string, cursor: number, e: Event): void {
    const before = this.raw();
    this.raw.set(next);
    const el = this.inputRef()?.nativeElement;
    if (el) {
      el.value = this.render(next);
      const p = this.caretPos(cursor);
      el.setSelectionRange(p, p);
    }
    if (next !== before) {
      this.cvaChange(this.model());
      if (next.length === this.slotIdx().length) this.completed.emit();
    }
    this.changed.emit(e);
  }

  private model(): string {
    const r = this.raw();
    if (!r) return '';
    return this.unmask() ? r : this.render(r);
  }

  private render(raw: string): string {
    const slot = this.slotChar().slice(0, 1) || '_';
    let k = 0;
    let out = '';
    for (const c of this.cells()) out += c.test ? (k < raw.length ? raw[k++] : slot) : c.ch;
    return out;
  }

  /** Characters of `text` that fit the next free slot, in order; literals, the slot char and junk are skipped. */
  private extract(text: string): string {
    const cells = this.cells();
    const slots = this.slotIdx();
    // A value that is already a fully rendered mask (literals in place): read only the slot positions, so a literal
    // digit such as the "1" in "+1 999" is not taken for typed input.
    if (text.length === cells.length && slots.length && cells.every((c, i) => c.test || c.ch === text[i])) {
      let picked = '';
      for (const i of slots) {
        if (cells[i].test?.test(text[i])) picked += text[i];
        else break;
      }
      return picked;
    }
    let out = '';
    for (const ch of text) {
      if (out.length >= slots.length) break;
      if (cells[slots[out.length]].test?.test(ch)) out += ch;
    }
    return out;
  }

  private fits(raw: string): boolean {
    const slots = this.slotIdx();
    if (raw.length > slots.length) return false;
    const cells = this.cells();
    for (let k = 0; k < raw.length; k++) if (!cells[slots[k]].test?.test(raw[k])) return false;
    return true;
  }

  private rawIndexAt(pos: number): number {
    return Math.min(this.slotIdx().filter((i) => i < pos).length, this.raw().length);
  }

  private caretPos(k: number): number {
    const slots = this.slotIdx();
    return k < slots.length ? slots[k] : this.cells().length;
  }
}
