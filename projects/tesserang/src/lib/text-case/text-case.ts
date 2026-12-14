import { Directive, ElementRef, inject, input } from '@angular/core';

/** Letter case rule applied by `tngTextCase`. */
export type TngTextCaseMode = 'title' | 'upper' | 'lower' | 'sentence';
/** When `tngTextCase` rewrites the value: on every keystroke or when the field loses focus. */
export type TngTextCaseTrigger = 'blur' | 'input';

/**
 * Applies a letter case rule to the text of an input or textarea and tells the form about the new value. Pure
 * function behind the directive, exported so a page can reuse it for a stored value.
 *
 * - `title`: first letter of every word upper case (words are split at spaces, hyphens, apostrophes and periods). A word
 *   that is all lower case or all upper case is normalised; a word that already mixes cases (McDonald, iPhone) is left alone.
 * - `upper`, `lower`: the whole text.
 * - `sentence`: first letter of the text and of each sentence upper case, the rest lower case.
 */
export function tngApplyTextCase(text: string, mode: TngTextCaseMode): string {
  switch (mode) {
    case 'upper':
      return text.toLocaleUpperCase();
    case 'lower':
      return text.toLocaleLowerCase();
    case 'sentence': {
      const lower = text.toLocaleLowerCase();
      return lower.replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_m, lead: string, ch: string) => lead + ch.toLocaleUpperCase());
    }
    default:
      return text.replace(/[\p{L}\p{M}]+/gu, (word, offset: number) => {
        const mixed = word !== word.toLocaleLowerCase() && word !== word.toLocaleUpperCase();
        if (mixed) return word;
        // A lone "s" after an apostrophe is a possessive (John's), not a new word.
        const prev = text[offset - 1];
        const before = text[offset - 2];
        if ((prev === "'" || prev === '’') && word.length === 1 && before && /\p{L}/u.test(before) && word.toLocaleLowerCase() === 's') {
          return word.toLocaleLowerCase();
        }
        return word.charAt(0).toLocaleUpperCase() + word.slice(1).toLocaleLowerCase();
      });
  }
}

/**
 * Rewrites the text of an input or textarea to a letter case: names in title case, codes in upper case. Use
 * `tngTextCaseOn="input"` to rewrite while typing (the caret stays where it was) or the default `blur` to rewrite when
 * the user leaves the field. The new value reaches `ngModel`, reactive forms and Signal Forms through an `input` event.
 *
 * @example
 * ```html
 * <input tngInputText tngTextCase="title" [(ngModel)]="name" />
 * <input tngInputText tngTextCase="upper" tngTextCaseOn="input" [(ngModel)]="code" autocapitalize="characters" />
 * ```
 */
@Directive({
  selector: 'input[tngTextCase], textarea[tngTextCase]',
  host: {
    '(input)': 'onInput()',
    '(blur)': 'onBlur()',
  },
})
export class TngTextCase {
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement;
  private busy = false;

  /** Rule to apply: `title`, `upper`, `lower` or `sentence`. */
  readonly tngTextCase = input.required<TngTextCaseMode | ''>();
  /** When to rewrite the text: `blur` (default, when the field loses focus) or `input` (on every keystroke). */
  readonly tngTextCaseOn = input<TngTextCaseTrigger>('blur');

  protected onInput(): void {
    if (this.tngTextCaseOn() === 'input' && !this.busy) this.apply(true);
  }

  protected onBlur(): void {
    if (this.tngTextCaseOn() === 'blur') this.apply(false);
  }

  private apply(keepCaret: boolean): void {
    const mode = this.tngTextCase();
    const el = this.el;
    if (!mode) return;
    const next = tngApplyTextCase(el.value, mode);
    if (next === el.value) return;
    const caret = el.selectionStart;
    el.value = next;
    if (keepCaret && caret !== null) el.setSelectionRange(Math.min(caret, next.length), Math.min(caret, next.length));
    this.busy = true;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    this.busy = false;
  }
}
