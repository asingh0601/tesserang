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
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngTextPipe } from '../i18n/i18n';
import { TngControlSize } from '../input-text/input-text';

export interface TngInputOtpChange {
  originalEvent: Event;
  value: string;
}

/**
 * A one time code field: one box per character, with paste, arrow key and backspace handling.
 *
 * @example
 * ```html
 * <tng-input-otp [(ngModel)]="otp" [length]="6" [integerOnly]="true" />
 * ```
 */
@Component({
  selector: 'tng-input-otp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngTextPipe],
  styleUrl: './input-otp.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngInputOtp), multi: true }],
  host: {
    class: 'tng-input-otp',
    role: 'group',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
  },
  template: `
    @for (c of slots(); track $index) {
      <input
        class="tng-inputtext tng-input-otp__box"
        [class.tng-inputtext--sm]="tngSize() === 'small'"
        [class.tng-inputtext--lg]="tngSize() === 'large'"
        [class.tng-invalid]="invalid()"
        type="text"
        [attr.inputmode]="integerOnly() ? 'numeric' : 'text'"
        [attr.autocomplete]="$index === 0 ? 'one-time-code' : 'off'"
        [attr.aria-label]="(boxLabel() | tngText: 'tng.inputOtp.boxLabel' : 'Code') + ' ' + ($index + 1) + ' / ' + length()"
        [value]="c"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        (input)="onInputEvent($event, $index)"
        (keydown)="onKeydown($event, $index)"
        (paste)="onPaste($event, $index)"
        (focus)="onFocusEvent($event)"
        (blur)="onBlurEvent($event)"
        (click)="select($event)"
      />
    }
  `,
})
export class TngInputOtp implements ControlValueAccessor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Number of characters in the code. */
  readonly length = input(4, { transform: numberAttribute });
  /** Accepts digits only. */
  readonly integerOnly = input(false, { transform: booleanAttribute });
  /** Makes the control read-only: the value shows but cannot be changed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Accessible name prefix for each box ("Code 1 / 6"). */
  readonly boxLabel = input('Code');

  /** Emits the event and the current code when the user edits it. */
  readonly changed = output<TngInputOtpChange>();
  /** Emits the focus event when a cell gets focus. */
  readonly focused = output<Event>();
  /** Emits the blur event when a cell loses focus. */
  readonly blurred = output<Event>();

  private readonly chars = signal<string[]>([]);
  private readonly cvaDisabled = signal(false);
  private cvaChange: (v: string) => void = () => undefined;
  private cvaTouched: () => void = () => undefined;

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly slots = computed(() =>
    Array.from({ length: Math.min(64, Math.max(1, Math.floor(this.length()) || 1)) }, (_, i) => this.chars()[i] ?? ''),
  );

  writeValue(v: unknown): void {
    this.chars.set(this.clean(v === null || v === undefined ? '' : String(v)).split(''));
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

  protected onInputEvent(e: Event, i: number): void {
    const el = e.target as HTMLInputElement;
    const raw = el.value;
    let v = this.clean(raw);
    const prev = this.slots()[i];
    if (prev && v.length > 1) v = v.replace(prev, ''); // typed into a filled box: keep only the new text
    if (!v) {
      if (raw === '') this.put(i, '', e);
      else el.value = prev;
      return;
    }
    this.fill(i, v, e);
  }

  protected onKeydown(e: KeyboardEvent, i: number): void {
    const el = e.target as HTMLInputElement;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case 'Backspace':
        if (!this.slots()[i] && i > 0) {
          e.preventDefault();
          this.put(i - 1, '', e);
          this.focusAt(i - 1);
        }
        return;
      case 'ArrowLeft':
        e.preventDefault();
        this.focusAt(i - 1);
        return;
      case 'ArrowRight':
        e.preventDefault();
        this.focusAt(i + 1);
        return;
      case 'Home':
        e.preventDefault();
        this.focusAt(0);
        return;
      case 'End':
        e.preventDefault();
        this.focusAt(this.slots().length - 1);
        return;
    }
    if (e.key.length === 1) {
      e.preventDefault();
      if (this.readonly()) return;
      if (this.clean(e.key) === '') return;
      this.put(i, e.key, e);
      el.value = e.key;
      this.focusAt(i + 1);
    }
  }

  protected onPaste(e: ClipboardEvent, i: number): void {
    e.preventDefault();
    if (this.readonly()) return;
    const text = this.clean(e.clipboardData?.getData('text') ?? '');
    if (text) this.fill(text.length >= this.slots().length ? 0 : i, text, e);
  }

  protected select(e: Event): void {
    (e.target as HTMLInputElement).select();
  }

  protected onFocusEvent(e: Event): void {
    (e.target as HTMLInputElement).select();
    this.focused.emit(e);
  }

  protected onBlurEvent(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (to && this.host.nativeElement.contains(to)) return; // moving between boxes is not leaving the field
    this.cvaTouched();
    this.blurred.emit(e);
  }

  private clean(s: string): string {
    const t = s.replace(/\s/g, '');
    return this.integerOnly() ? t.replace(/\D/g, '') : t;
  }

  private put(i: number, ch: string, e: Event): void {
    const next = [...this.slots()];
    next[i] = ch.slice(0, 1);
    this.commit(next, e);
  }

  private fill(from: number, text: string, e: Event): void {
    const next = [...this.slots()];
    let k = from;
    for (const ch of text) {
      if (k >= next.length) break;
      next[k++] = ch;
    }
    this.commit(next, e);
    this.focusAt(Math.min(k, next.length - 1));
  }

  private commit(next: string[], e: Event): void {
    const before = this.slots().join('');
    this.chars.set(next);
    const joined = next.join('');
    if (joined === before) return;
    this.cvaChange(joined);
    this.changed.emit({ originalEvent: e, value: joined });
  }

  private focusAt(i: number): void {
    const els = this.host.nativeElement.querySelectorAll<HTMLInputElement>('input');
    els[Math.max(0, Math.min(i, els.length - 1))]?.focus();
  }
}
