import { afterNextRender, booleanAttribute, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { TngControlSize } from '../input-text/input-text';

/** `<textarea tngTextarea>`. With `autoResize` it grows with its text. */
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

  readonly autoResize = input(false, { transform: booleanAttribute });
  readonly tngSize = input<TngControlSize>();
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });

  constructor() {
    const sub = this.ngControl?.control?.valueChanges?.subscribe(() => this.refresh());
    inject(DestroyRef).onDestroy(() => sub?.unsubscribe());
    afterNextRender(() => {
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
