import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TngButton, TngButtonSize, TngButtonVariant } from '../button/button';
import { TngIcon } from '../shell/icon';
import { TngMenu, TngMenuItem } from '../menu/menu';
import { TngI18n, tngText, TngTextPipe } from '../i18n/i18n';

/**
 * A primary action button joined to a trigger that opens a menu of related actions.
 * The menu is a {@link TngMenu}, so items, separators, icons, links and sub menus work the same way.
 * The trigger opens the menu with Click, Enter, Space or ArrowDown, Escape closes it and focus returns to the trigger.
 *
 *     <tng-split-button label="Save" [items]="items" (clicked)="save()" />
 *
 * @example
 * ```html
 * <tng-split-button label="Save" icon="check" [items]="saveItems" (clicked)="log('Saved')" />
 * ```
 */
@Component({
  selector: 'tng-split-button',
  imports: [TngButton, TngIcon, TngMenu, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './split-button.scss',
  host: {
    class: 'tng-split-button',
    role: 'group',
    '[class.tng-split-button--open]': 'open()',
    '[class.tng-split-button--disabled]': 'disabled()',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
  template: `
    <button
      type="button"
      tng-button
      class="tng-split-button__main"
      [variant]="variant()"
      [size]="size()"
      [loading]="loading()"
      [disabled]="disabled()"
      (click)="onMain($event)"
    >
      @if (icon()) {
        <tng-icon [name]="icon()!" />
      }
      <ng-content>{{ label() }}</ng-content>
    </button>
    <button
      #trigger
      type="button"
      tng-button
      class="tng-split-button__trigger"
      [variant]="variant()"
      [size]="size()"
      [disabled]="disabled() || loading()"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-label]="menuLabel() | tngText: 'tng.splitButton.menuLabel' : 'More actions'"
      (click)="toggle()"
      (keydown)="onTriggerKey($event)"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </button>
    <tng-menu
      popup
      [items]="items()"
      [placement]="placement()"
      [ariaLabel]="menuText()"
      (shown)="onShown()"
      (hidden)="onHidden()"
      (itemSelected)="itemSelected.emit($event)"
    />
  `,
})
export class TngSplitButton {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  private readonly menu = viewChild.required(TngMenu);
  private readonly trigger = viewChild.required('trigger', { read: ElementRef<HTMLButtonElement> });

  /** Text of the primary button (used when no content is projected). */
  readonly label = input<string>('');
  /** Name of a `tng-icon` shown before the label. */
  readonly icon = input<string>();
  /** Menu entries: the same model as `tng-menu` (separators, icons, commands, links, sub menus). */
  readonly items = input<TngMenuItem[]>([]);
  /** Visual style, shared with `tng-button`: solid, outline, text or danger. */
  readonly variant = input<TngButtonVariant>('solid');
  /** Size, shared with `tng-button`: sm, md or lg. */
  readonly size = input<TngButtonSize>('md');
  /** Disables the primary button and the menu trigger. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a spinner on the primary button and blocks it while true. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Where the menu opens relative to the trigger. */
  readonly placement = input<'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left'>('bottom-end');
  /** Accessible name of the menu trigger and of the menu. */
  readonly menuLabel = input<string>('More actions');
  /** Accessible name of the whole button group (optional). */
  readonly ariaLabel = input<string>();

  /** The primary button was clicked. */
  readonly clicked = output<MouseEvent>();
  /** A menu item without a sub menu was chosen. */
  readonly itemSelected = output<TngMenuItem>();
  /** The menu opened. */
  readonly shown = output<void>();
  /** The menu closed. */
  readonly hidden = output<void>();

  /** True while the menu is open. */
  readonly open = signal(false);

  protected readonly menuText = computed(() => tngText(this.i18n, 'tng.splitButton.menuLabel', this.menuLabel(), 'More actions'));
  private readonly hasItems = computed(() => this.items().some((i) => !i.separator && i.visible !== false));

  protected onMain(e: MouseEvent): void {
    if (this.disabled() || this.loading()) return;
    this.clicked.emit(e);
  }

  protected toggle(): void {
    if (this.open()) this.hide();
    else this.show();
  }

  protected onTriggerKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.show();
    } else if (e.key === 'Escape' && this.open()) {
      e.preventDefault();
      this.hide();
    }
  }

  /** Opens the menu. */
  show(): void {
    if (this.disabled() || this.open() || !this.hasItems()) return;
    this.menu().show(this.trigger().nativeElement);
  }

  /** Closes the menu and returns focus to the trigger. */
  hide(): void {
    this.menu().hide();
  }

  protected onShown(): void {
    this.open.set(true);
    this.shown.emit();
  }

  protected onHidden(): void {
    if (!this.open()) return;
    this.open.set(false);
    const a = this.doc.activeElement;
    if (!a || a === this.doc.body) this.trigger().nativeElement.focus();
    this.hidden.emit();
  }
}
