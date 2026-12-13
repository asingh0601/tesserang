import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  PLATFORM_ID,
  input,
  ViewEncapsulation,
} from '@angular/core';

let nextId = 0;

const CONTROL = 'input:not([type=hidden]), textarea, select, [role=combobox], [role=spinbutton], [role=textbox], [role=slider]';
const NATIVE = /^(input|textarea|select)$/i;

/**
 * A label that always sits small inside the top of the field box, with the control text below it
 * ("in field top alignment"). Wrap one control; the label is wired to it with `for`/`id`, or with
 * `aria-labelledby` when the control is a custom element such as `tng-select`.
 * The label comes from the `label` input or from a projected `<label>`.
 *
 *     <tng-ifta-label label="Email"><input tngInputText fluid /></tng-ifta-label>
 *
 * @example
 * ```html
 * <tng-ifta-label label="Email address">
 *   <input tngInputText type="email" fluid [(ngModel)]="email" placeholder="name@example.com" />
 * </tng-ifta-label>
 * ```
 */
@Component({
  selector: 'tng-ifta-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './ifta-label.scss',
  host: {
    class: 'tng-ifta-label',
    '(focusin)': 'wire()',
  },
  template: `
    @if (label()) {
      <label class="tng-ifta-label__text">{{ label() }}</label>
    }
    <ng-content />
  `,
})
export class TngIftaLabel {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly uid = `tng-ifta-${nextId++}`;

  /** Text of the label (or project your own `<label>` element instead). */
  readonly label = input<string>('');
  /** Id of the control to label, when it is not the first control inside. */
  readonly for = input<string>();

  constructor() {
    afterNextRender(() => this.wire());
    effect(() => {
      this.label();
      this.for();
      queueMicrotask(() => this.wire());
    });
  }

  /** Points the label at the control: `for` plus an id for native controls, `aria-labelledby` for custom ones. */
  protected wire(): void {
    if (!this.browser) return;
    const label = this.host.querySelector<HTMLLabelElement>(':scope > label');
    if (!label) return;
    const wanted = this.for();
    const control = wanted
      ? this.host.querySelector<HTMLElement>(`[id="${CSS.escape(wanted)}"]`)
      : this.host.querySelector<HTMLElement>(CONTROL);
    if (!control) return;
    if (!label.id) label.id = `${this.uid}-label`;
    if (!control.id) control.id = `${this.uid}-control`;
    label.htmlFor = control.id;
    if (!NATIVE.test(control.tagName)) {
      // a custom control (tng-select, tng-datepicker) is named through aria-labelledby, which wins over its aria-label
      const current = control.getAttribute('aria-labelledby');
      if (!current?.split(' ').includes(label.id)) {
        control.setAttribute('aria-labelledby', current ? `${current} ${label.id}` : label.id);
      }
    }
  }
}
