import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/**
 * A line between content. Put text or an icon inside to label it.
 *
 * @example
 * ```html
 * <tng-divider align="start" type="dashed">Start</tng-divider>
 * ```
 */
@Component({
  selector: 'tng-divider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './divider.scss',
  host: {
    class: 'tng-divider',
    role: 'separator',
    '[class.tng-divider--vertical]': 'layout() === "vertical"',
    '[class.tng-divider--dashed]': 'type() === "dashed"',
    '[class.tng-divider--dotted]': 'type() === "dotted"',
    '[class.tng-divider--start]': 'align() === "start"',
    '[class.tng-divider--end]': 'align() === "end"',
    '[attr.aria-orientation]': 'layout()',
  },
  template: '<span class="tng-divider__content"><ng-content /></span>',
})
export class TngDivider {
  /** Direction of the line: horizontal (default) or vertical. */
  readonly layout = input<'horizontal' | 'vertical'>('horizontal');
  /** Line style: solid (default), dashed or dotted. */
  readonly type = input<'solid' | 'dashed' | 'dotted'>('solid');
  /** Where the content sits along the line. */
  readonly align = input<'start' | 'center' | 'end'>('center');
}
