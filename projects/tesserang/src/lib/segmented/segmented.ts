import { ChangeDetectionStrategy, Component, input, model, ViewEncapsulation } from '@angular/core';

export interface TngSegmentOption<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

/** A segmented control: pick one of a few options (also known as a select button). */
@Component({
  selector: 'tng-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-segmented', role: 'radiogroup', '[attr.aria-label]': 'label()' },
  template: `
    @for (o of options(); track o.value) {
      <button type="button" role="radio" [class.is-on]="o.value === value()" [attr.aria-checked]="o.value === value()" [disabled]="o.disabled" (click)="value.set(o.value)">
        {{ o.label }}
      </button>
    }
  `,
  styles: `
    .tng-segmented { display: inline-flex; padding: 2px; border-radius: calc(var(--tng-radius) + 2px); background: var(--tng-surface-raised); border: 1px solid var(--tng-border); }
    .tng-segmented button {
      height: 2rem; padding: 0 0.9rem; border: 0; border-radius: var(--tng-radius);
      background: transparent; color: var(--tng-text-muted); font: inherit; font-weight: 600; cursor: pointer;
    }
    .tng-segmented button.is-on { background: var(--tng-surface); color: var(--tng-text); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18); }
    .tng-segmented button:disabled { opacity: 0.45; cursor: not-allowed; }
    .tng-segmented button:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
  `,
})
export class TngSegmented<T = string> {
  readonly options = input.required<TngSegmentOption<T>[]>();
  readonly value = model<T | undefined>(undefined);
  readonly label = input('');
}
