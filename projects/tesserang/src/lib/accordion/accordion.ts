import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { tngUid } from '../overlay/overlay';

export type TngAccordionKey = string | number;

/**
 * Stacked panels that expand and collapse. `value` holds the open panel keys (an array, also in single mode).
 *
 *     <tng-accordion [(value)]="open"><tng-accordion-panel value="a" header="First">...</tng-accordion-panel></tng-accordion>
 *
 * @example
 * ```html
 * <tng-accordion [multiple]="true" [value]="['x']">
 *   <tng-accordion-panel value="x" header="First">...</tng-accordion-panel>
 *   <tng-accordion-panel value="y" header="Second">...</tng-accordion-panel>
 * </tng-accordion>
 * ```
 */
@Component({
  selector: 'tng-accordion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './accordion.scss',
  host: { class: 'tng-accordion' },
  template: '<ng-content />',
})
export class TngAccordion {
  /** Keys of the open panels. */
  readonly value = model<TngAccordionKey[]>([]);
  /** Allow several panels open at once. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Emits the panel key and its new open state when a panel is toggled. */
  readonly toggled = output<{ value: TngAccordionKey; open: boolean }>();

  isOpen(key: TngAccordionKey): boolean {
    return this.value().includes(key);
  }

  toggle(key: TngAccordionKey): void {
    const cur = this.value();
    const open = !cur.includes(key);
    if (open) this.value.set(this.multiple() ? [...cur, key] : [key]);
    else this.value.set(cur.filter((k) => k !== key));
    this.toggled.emit({ value: key, open });
  }
}

/**
 * One panel of a {@link TngAccordion}.
 *
 * @example
 * ```html
 * <tng-accordion-panel value="2" header="Is it themeable?">...</tng-accordion-panel>
 * ```
 */
@Component({
  selector: 'tng-accordion-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-accordion-panel',
    '[class.tng-accordion-panel--open]': 'open()',
    '[class.tng-disabled]': 'disabled()',
  },
  template: `
    <h3 class="tng-accordion-panel__title">
      <button
        type="button"
        class="tng-accordion-panel__header"
        [attr.id]="uid + '-h'"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="uid + '-b'"
        [disabled]="disabled()"
        (click)="accordion.toggle(value())"
      >
        <span class="tng-accordion-panel__text">{{ header() }}<ng-content select="[tngAccordionHeader]" /></span>
        <svg class="tng-accordion-panel__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
    </h3>
    <div class="tng-accordion-panel__body" role="region" [attr.id]="uid + '-b'" [attr.aria-labelledby]="uid + '-h'">
      <div class="tng-accordion-panel__clip">
        <div class="tng-accordion-panel__content"><ng-content /></div>
      </div>
    </div>
  `,
})
export class TngAccordionPanel {
  protected readonly accordion = inject(TngAccordion);
  protected readonly uid = tngUid('tng-acc');

  /** Key that identifies the panel. */
  readonly value = input.required<TngAccordionKey>();
  /** Text shown in the panel header. */
  readonly header = input('');
  /** Prevents the panel from being toggled. */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly open = computed(() => this.accordion.isOpen(this.value()));
}
