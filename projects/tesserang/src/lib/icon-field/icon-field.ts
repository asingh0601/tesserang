import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

/**
 * Puts an icon inside a text box:
 *
 *     <tng-icon-field><tng-input-icon name="search" /><input tngInputText /></tng-icon-field>
 *
 * @example
 * ```html
 * <tng-icon-field>
 *   <tng-input-icon name="search" />
 *   <input tngInputText placeholder="Search" />
 * </tng-icon-field>
 * ```
 */
@Component({
  selector: 'tng-icon-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './icon-field.scss',
  host: { class: 'tng-icon-field' },
  template: '<ng-content />',
})
export class TngIconField {}

/**
 * The icon of a {@link TngIconField}. Use `name` for a built in icon, or project your own content.
 *
 * @example
 * ```html
 * <tng-input-icon name="user" position="end" />
 * ```
 */
@Component({
  selector: 'tng-input-icon',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-input-icon',
    '[class.tng-input-icon--end]': 'position() === "end"',
    '[class.tng-input-icon--start]': 'position() === "start"',
  },
  template: `
    @if (name(); as n) {
      <tng-icon [name]="n" />
    }
    <ng-content />
  `,
})
export class TngInputIcon {
  /** A tng-icon name (or an icon font class). */
  readonly name = input<string>();
  /** Side of the field where the icon sits: start (default) or end. */
  readonly position = input<'start' | 'end'>('start');
}
