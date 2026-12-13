import { Directive, ElementRef, inject, input } from '@angular/core';

export type TngKeyFilterPreset = 'int' | 'num' | 'alpha' | 'alphanum' | 'hex';

/** Each pattern is tested against one character at a time. */
const PRESETS: Record<TngKeyFilterPreset, RegExp> = {
  int: /[0-9-]/,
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
  },
})
export class TngKeyFilter {
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement;

  /** Preset name or regular expression of the characters allowed in the field. */
  readonly tngKeyFilter = input.required<TngKeyFilterPreset | RegExp | ''>();

  private pattern(): RegExp | null {
    const f = this.tngKeyFilter();
    if (f instanceof RegExp) return new RegExp(f.source, f.flags.replace(/[gy]/g, ''));
    return f ? PRESETS[f] : null;
  }

  private clean(text: string): string {
    const re = this.pattern();
    return re ? Array.from(text).filter((c) => re.test(c)).join('') : text;
  }

  protected onBeforeInput(e: InputEvent): void {
    if (!e.data || !e.inputType.startsWith('insert') || e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') return;
    if (this.clean(e.data) !== e.data) e.preventDefault();
  }

  protected onPaste(e: ClipboardEvent): void {
    const text = e.clipboardData?.getData('text/plain');
    if (text === undefined) return;
    e.preventDefault();
    this.insert(this.clean(text));
  }

  protected onDrop(e: DragEvent): void {
    const text = e.dataTransfer?.getData('text/plain');
    if (!text) return;
    e.preventDefault();
    this.insert(this.clean(text));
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
