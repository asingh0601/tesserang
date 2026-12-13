import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, model, ViewEncapsulation } from '@angular/core';

export interface TngSegmentOption<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

/**
 * A segmented control: pick one of a few options (also known as a select button).
 *
 * @example
 * ```html
 * <tng-segmented [options]="views" [(value)]="view" label="View" />
 * ```
 */
@Component({
  selector: 'tng-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-segmented', role: 'radiogroup', '[attr.aria-label]': 'label()' },
  template: `
    @for (o of options(); track o.value) {
      <button type="button" role="radio" [class.is-on]="o.value === value()" [attr.aria-checked]="o.value === value()" [attr.tabindex]="tabStop() === $index ? 0 : -1" [disabled]="o.disabled" (click)="value.set(o.value)" (keydown)="onKey($event, $index)">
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
  /** Segments to show, each with a value, label and optional icon. */
  readonly options = input.required<TngSegmentOption<T>[]>();
  /** Two-way value of the selected segment. */
  readonly value = model<T | undefined>(undefined);
  /** Accessible name of the segmented control. */
  readonly label = input('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Index of the segment that sits in the tab order: the selected one, else the first enabled one. */
  protected readonly tabStop = computed(() => {
    const opts = this.options();
    const sel = opts.findIndex((o) => o.value === this.value() && !o.disabled);
    return sel >= 0 ? sel : opts.findIndex((o) => !o.disabled);
  });

  /** Arrow keys, Home and End move to the next enabled segment and select it, like a radio group. */
  protected onKey(e: KeyboardEvent, index: number): void {
    const opts = this.options();
    let dir = 0;
    let target = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') dir = 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') dir = -1;
    else if (e.key === 'Home') {
      target = opts.findIndex((o) => !o.disabled);
    } else if (e.key === 'End') {
      target = opts.map((o) => !o.disabled).lastIndexOf(true);
    } else return;
    if (dir) {
      for (let i = 1; i <= opts.length; i++) {
        const j = (index + dir * i + opts.length * i) % opts.length;
        if (!opts[j].disabled) {
          target = j;
          break;
        }
      }
    }
    e.preventDefault();
    if (target < 0) return;
    this.value.set(opts[target].value);
    this.host.nativeElement.querySelectorAll<HTMLButtonElement>('button')[target]?.focus();
  }
}
