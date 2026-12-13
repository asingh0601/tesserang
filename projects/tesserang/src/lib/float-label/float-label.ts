import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/**
 * Wraps one control and its `<label>`. The label floats up when the control has focus or a value; the
 * control must carry `tng-filled` when it has a value (`tngInputText`, `tngTextarea` and the form components do),
 * or have a non empty `placeholder=" "`.
 *
 *     <tng-float-label><input tngInputText id="a" /><label for="a">Name</label></tng-float-label>
 *
 * @example
 * ```html
 * <tng-float-label variant="in">...</tng-float-label>
 * ```
 */
@Component({
  selector: 'tng-float-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './float-label.scss',
  host: {
    class: 'tng-float-label',
    '[class.tng-float-label--over]': 'variant() === "over"',
    '[class.tng-float-label--in]': 'variant() === "in"',
    '[class.tng-float-label--on]': 'variant() === "on"',
  },
  template: '<ng-content />',
})
export class TngFloatLabel {
  /** over: label sits above the border line; in: label stays inside the box; on: label sits on the top border. */
  readonly variant = input<'over' | 'in' | 'on'>('over');
}
