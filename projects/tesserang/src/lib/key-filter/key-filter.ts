import { booleanAttribute, Directive, ElementRef, inject, input, numberAttribute } from '@angular/core';

export type TngKeyFilterPreset = 'int' | 'digits' | 'num' | 'alpha' | 'alphanum' | 'hex';

/** Each pattern is tested against one character at a time. */
const PRESETS: Record<TngKeyFilterPreset, RegExp> = {
  int: /[0-9-]/,
  digits: /[0-9]/,
  num: /[0-9.\-]/,
  alpha: /[A-Za-z_]/,
  alphanum: /[A-Za-z0-9_]/,
  hex: /[0-9A-Fa-f]/,
};

/**
 * Blocks characters that do not match a pattern, both when typing and when pasting or dropping text (pasted text
 * keeps only its allowed characters). The pattern is tested per character. This is a typing aid, not validation:
 * keep a validator on the form control.
 *
 *     <input tngInputText tngKeyFilter="int" />
 *     <input tngInputText [tngKeyFilter]="/[a-z]/" />
 *     <input tngInputText tngKeyFilter="digits" [tngKeyFilterMax]="9" tngKeyFilterSanitize />
 *
 * `digits` allows 0-9 only (`int` also allows a minus sign). `tngKeyFilterMax` caps the length, also for paste and drop.
 * `tngKeyFilterSanitize` cleans the value on every `input` event too, so autofill, voice input and scripts that write
 * dashes or spaces into the field are reduced to the allowed characters.
 *
 * @example
 * ```html
 * <input tngInputText tngKeyFilter="int" />
 * ```
 */
@Directive({
  selector: 'input[tngKeyFilter], textarea[tngKeyFilter]',
  host: {
    '(beforeinput)': 'onBeforeInput($any($event))',
    '(paste)': 'onPaste($any($event))',
    '(drop)': 'onDrop($any($event))',
    '(input)': 'onInput()',
  },
})
export class TngKeyFilter {
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement;

  /** Preset name or regular expression of the characters allowed in the field. */
  readonly tngKeyFilter = input.required<TngKeyFilterPreset | RegExp | ''>();

  /** Longest value the field may hold, counted in characters. Applies to typing, paste, drop and sanitising. Empty or 0 means no cap. */
  readonly tngKeyFilterMax = input<number | null, unknown>(null, { transform: (v) => (v == null || v === '' ? null : numberAttribute(v, 0) || null) });
  /** Also cleans the value on every `input` event (autofill, IME, programmatic writes that fire `input`), not only on typing, paste and drop. */
  readonly tngKeyFilterSanitize = input(false, { transform: booleanAttribute });

  private busy = false;

  private pattern(): RegExp | null {
    const f = this.tngKeyFilter();
    if (f instanceof RegExp) return new RegExp(f.source, f.flags.replace(/[gy]/g, ''));
    return f ? PRESETS[f] : null;
  }

  private clean(text: string): string {
    const re = this.pattern();
    return re ? Array.from(text).filter((c) => re.test(c)).join('') : text;
  }

  /** Characters of `text` that are allowed and still fit under the cap, given the part of the value that the insert replaces. */
  private fit(text: string): string {
    const cleaned = this.clean(text);
    const max = this.tngKeyFilterMax();
    if (!max) return cleaned;
    const el = this.el;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const room = Math.max(0, max - (el.value.length - (end - start)));
    return Array.from(cleaned).slice(0, room).join('');
  }

  protected onBeforeInput(e: InputEvent): void {
    if (!e.data || !e.inputType.startsWith('insert') || e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') return;
    const fitted = this.fit(e.data);
    if (fitted === e.data) return;
    e.preventDefault();
    // Typing into a full field adds nothing; a multi-character insert (autocomplete, IME) keeps what fits.
    if (e.data.length > 1) this.insert(fitted);
  }

  protected onInput(): void {
    if (!this.tngKeyFilterSanitize() || this.busy) return;
    const el = this.el;
    const max = this.tngKeyFilterMax();
    let next = this.clean(el.value);
    if (max) next = Array.from(next).slice(0, max).join('');
    if (next === el.value) return;
    const caret = el.selectionStart ?? el.value.length;
    const removedBefore = this.clean(el.value.slice(0, caret)).length;
    el.value = next;
    const pos = Math.min(removedBefore, next.length);
    el.setSelectionRange(pos, pos);
    this.busy = true;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    this.busy = false;
  }

  protected onPaste(e: ClipboardEvent): void {
    const text = e.clipboardData?.getData('text/plain');
    if (text === undefined) return;
    e.preventDefault();
    this.insert(this.fit(text));
  }

  protected onDrop(e: DragEvent): void {
    const text = e.dataTransfer?.getData('text/plain');
    if (!text) return;
    e.preventDefault();
    this.insert(this.fit(text));
  }

  private insert(text: string): void {
    if (!text) return;
    const el = this.el;
    const start = el.selectionStart ?? el.value.length;
    el.setRangeText(text, start, el.selectionEnd ?? start, 'end');
    // Let ngModel and reactive forms see the change.
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
