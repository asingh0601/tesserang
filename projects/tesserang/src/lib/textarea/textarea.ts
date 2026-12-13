import { afterNextRender, booleanAttribute, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { TngControlSize } from '../input-text/input-text';

/**
 * `<textarea tngTextarea>`. With `autoResize` it grows with its text.
 *
 * @example
 * ```html
 * <textarea tngTextarea fluid rows="3" [(ngModel)]="notes"></textarea>
 * ```
 */
@Directive({
  selector: 'textarea[tngTextarea]',
  host: {
    class: 'tng-inputtext tng-textarea',
    '[class.tng-inputtext--sm]': 'tngSize() === "small"',
    '[class.tng-inputtext--lg]': 'tngSize() === "large"',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-invalid]': 'invalid()',
    '(input)': 'refresh()',
    '(change)': 'refresh()',
  },
})
export class TngTextarea {
  private readonly el = inject<ElementRef<HTMLTextAreaElement>>(ElementRef);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  /** Grows the textarea height to fit its content. */
  readonly autoResize = input(false, { transform: booleanAttribute });
  /** Size of the control: small, medium (default) or large. */
  readonly tngSize = input<TngControlSize>();
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });

  constructor() {
    let sub: { unsubscribe(): void } | undefined;
    inject(DestroyRef).onDestroy(() => sub?.unsubscribe());
    afterNextRender(() => {
      // [formControl] only gets its control after construction, so subscribe once the view exists.
      sub = this.ngControl?.control?.valueChanges?.subscribe(() => this.refresh());
      this.refresh();
      setTimeout(() => this.refresh(), 0);
    });
  }

  protected refresh(): void {
    const t = this.el.nativeElement;
    const v = this.ngControl?.value ?? t.value;
    t.classList.toggle('tng-filled', v !== null && v !== undefined && String(v).length > 0);
    if (this.autoResize()) {
      t.style.overflow = 'hidden';
      t.style.height = 'auto';
      t.style.height = `${t.scrollHeight}px`;
    }
  }
}
