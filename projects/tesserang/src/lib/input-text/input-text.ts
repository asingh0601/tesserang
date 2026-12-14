import { afterNextRender, booleanAttribute, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

export type TngControlSize = 'small' | 'large' | null | undefined;

/**
 * Text box styling for a native input or textarea: `<input tngInputText />`, `<textarea tngInputText></textarea>`.
 * The height follows `--tng-input-height` (default: the control height); set it to `auto` on a wrapper for tall designs.
 * Keeps the `tng-filled` class in step with the value so floating labels can use it.
 *
 * @example
 * ```html
 * <input tngInputText type="tel" autocomplete="tel" inputmode="tel" [(ngModel)]="phone" />
 * ```
 */
@Directive({
  selector: 'input[tngInputText], textarea[tngInputText]',
  host: {
    class: 'tng-inputtext',
    '[class.tng-textarea]': 'isTextarea',
    '[class.tng-inputtext--sm]': 'tngSize() === "small"',
    '[class.tng-inputtext--lg]': 'tngSize() === "large"',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-valid]': 'valid() && !invalid()',
    '(input)': 'refresh()',
    '(change)': 'refresh()',
  },
})
export class TngInputText {
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
  protected readonly isTextarea = this.el.nativeElement.tagName === 'TEXTAREA';
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Shows the success look (green border) when true. Like `invalid`, it only draws: bind it yourself. `invalid` wins when both are set. */
  readonly valid = input(false, { transform: booleanAttribute });

  private filled = false;

  constructor() {
    let sub: { unsubscribe(): void } | undefined;
    inject(DestroyRef).onDestroy(() => sub?.unsubscribe());
    afterNextRender(() => {
      // [formControl] only gets its control after construction, so subscribe once the view exists.
      sub = this.ngControl?.control?.valueChanges?.subscribe(() => this.refresh());
      this.refresh();
      // ngModel writes its value asynchronously, so look again once it has
      queueMicrotask(() => this.refresh());
      setTimeout(() => this.refresh(), 0);
    });
  }

  protected refresh(): void {
    const v = this.ngControl?.value ?? this.el.nativeElement.value;
    const filled = v !== null && v !== undefined && String(v).length > 0;
    if (filled !== this.filled) {
      this.filled = filled;
      this.el.nativeElement.classList.toggle('tng-filled', filled);
    }
  }
}
