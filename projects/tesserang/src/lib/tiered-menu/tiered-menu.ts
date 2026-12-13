import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngMenu, TngMenuItem } from '../menu/menu';

/**
 * A menu whose sub menus cascade to the side as tiers. Inline or, with `popup`, floating next to a
 * trigger (`menu.toggle($event)`). Built on the same list as {@link TngMenu}, so the keyboard model is
 * the same: arrows move, Right opens a tier, Left or Escape closes it.
 *
 *     <tng-tiered-menu #tm [popup]="true" [items]="items" /> <button (click)="tm.toggle($event)">Open</button>
 *
 * @example
 * ```html
 * <tng-tiered-menu #tm [popup]="true" [items]="items" />
 * ```
 */
@Component({
  selector: 'tng-tiered-menu',
  imports: [TngMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-tiered-menu' },
  styles: `
    .tng-tiered-menu {
      display: block;
    }
  `,
  template: `
    <tng-menu
      #menu
      [items]="items()"
      [popup]="popup()"
      [ariaLabel]="ariaLabel()"
      [placement]="placement()"
      (itemSelected)="itemSelected.emit($event)"
      (shown)="shown.emit()"
      (hidden)="hidden.emit()"
    />
  `,
})
export class TngTieredMenu {
  private readonly menu = viewChild.required(TngMenu);

  /** Menu items; an item with children opens a nested submenu. */
  readonly items = input<TngMenuItem[]>([]);
  /** Float next to a trigger instead of rendering inline. */
  readonly popup = input(false, { transform: booleanAttribute });
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();
  /** Where a popup menu opens relative to its trigger. */
  readonly placement = input<'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left'>('bottom-start');

  /** Emits the item the user selects. */
  readonly itemSelected = output<TngMenuItem>();
  /** Emits when the popup menu opens. */
  readonly shown = output<void>();
  /** Emits when the popup menu closes. */
  readonly hidden = output<void>();

  toggle(target: Event | HTMLElement): void {
    this.menu().toggle(target);
  }
  show(target: Event | HTMLElement): void {
    this.menu().show(target);
  }
  showAt(x: number, y: number): void {
    this.menu().showAt(x, y);
  }
  hide(): void {
    this.menu().hide();
  }
}
