import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * Joins inputs, buttons and addons into one bar with shared borders:
 *
 *     <tng-input-group><tng-input-group-addon>$</tng-input-group-addon><input tngInputText /></tng-input-group>
 *
 * @example
 * ```html
 * <tng-input-group />
 * ```
 */
@Component({
  selector: 'tng-input-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './input-group.scss',
  host: { class: 'tng-input-group' },
  template: '<ng-content />',
})
export class TngInputGroup {}

/**
 * A static piece of text or an icon at the edge of a {@link TngInputGroup}.
 *
 * @example
 * ```html
 * <tng-input-group-addon>https://</tng-input-group-addon>
 * ```
 */
@Component({
  selector: 'tng-input-group-addon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-input-group-addon' },
  template: '<ng-content />',
})
export class TngInputGroupAddon {}
