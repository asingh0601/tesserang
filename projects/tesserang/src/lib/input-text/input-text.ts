import { afterNextRender, booleanAttribute, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

export type TngControlSize = 'small' | 'large' | null | undefined;

/**
 * Text box styling for a native input: `<input tngInputText />`.
 * Keeps the `tng-filled` class in step with the value so floating labels can use it.
 */
@Directive({
  selector: 'input[tngInputText]',
  host: {
    class: 'tng-inputtext',
    '[class.tng-inputtext--sm]': 'tngSize() === "small"',
    '[class.tng-inputtext--lg]': 'tngSize() === "large"',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-invalid]': 'invalid()',
    '(input)': 'refresh()',
    '(change)': 'refresh()',
  },
})
export class TngInputText {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  readonly tngSize = input<TngControlSize>();
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });

  private filled = false;

  constructor() {
    const sub = this.ngControl?.control?.valueChanges?.subscribe(() => this.refresh());
    inject(DestroyRef).onDestroy(() => sub?.unsubscribe());
    afterNextRender(() => {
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
