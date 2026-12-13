import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  input,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { TngOverlayPanel } from '../overlay/overlay';
import { TngIcon } from '../shell/icon';
import { tngSafeUrl } from './safe-url';

export interface TngMenuItem {
  label?: string;
  /** A `tng-icon` name (built in or an icon font class). */
  icon?: string;
  disabled?: boolean;
  /** Draws a divider instead of an item. */
  separator?: boolean;
  /** `false` hides the item. */
  visible?: boolean;
  /** Destructive styling. */
  danger?: boolean;
  command?: (event: TngMenuCommandEvent) => void;
  /** Sub menu. */
  items?: TngMenuItem[];
  /** Renders a link instead of a button. */
  url?: string;
  target?: string;
}

export interface TngMenuCommandEvent {
  originalEvent: Event;
  item: TngMenuItem;
}

/**
 * A list of actions. Inline by default; with `popup` it floats next to a button
 * (`menu.toggle($event)`) or at the pointer (`menu.showAt(x, y)` / `(contextmenu)="menu.onContextMenu($event)"`).
 * Arrow keys move, Right and Left open and close sub menus, Home and End jump, typing a letter finds an item.
 *
 * @example
 * ```html
 * <tng-menu #menu [popup]="true" [items]="items" (itemSelected)="onPick($event)" />
 * ```
 */
@Component({
  selector: 'tng-menu',
  imports: [NgTemplateOutlet, TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './menu.scss',
  host: {
    '[class]': '"tng-menu-host" + (popup() ? " tng-menu-host--popup" : "")',
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (!popup()) {
      <div class="tng-menu">
        <ng-container *ngTemplateOutlet="list; context: { $implicit: items(), depth: 0 }" />
      </div>
    }
    <ng-template #popupTpl>
      <div class="tng-menu tng-menu--popup">
        <ng-container *ngTemplateOutlet="list; context: { $implicit: items(), depth: 0 }" />
      </div>
    </ng-template>

    <ng-template #list let-entries let-depth="depth">
      <ul class="tng-menu__list" role="menu" [attr.aria-label]="depth === 0 ? ariaLabel() || null : null">
        @for (it of entries; track $index) {
          @if (it.visible !== false) {
            @if (it.separator) {
              <li class="tng-menu__sep" role="separator"></li>
            } @else {
              <li class="tng-menu__li" role="none" (mouseenter)="hover($event, it, depth)">
                @if (safeUrl(it.url) && !it.items && !it.disabled) {
                  <a
                    class="tng-menu__item"
                    role="menuitem"
                    tabindex="-1"
                    [attr.href]="safeUrl(it.url)"
                    [attr.target]="it.target || null"
                    [attr.rel]="it.target === '_blank' ? 'noopener noreferrer' : null"
                    [class.tng-menu__item--danger]="it.danger"
                    (click)="activate($event, it)"
                    (keydown)="onKey($event, it, depth)"
                  >
                    <ng-container *ngTemplateOutlet="content; context: { $implicit: it }" />
                  </a>
                } @else {
                  <button
                    type="button"
                    class="tng-menu__item"
                    role="menuitem"
                    [tabindex]="isEntry(it) ? 0 : -1"
                    [disabled]="it.disabled"
                    [class.tng-menu__item--danger]="it.danger"
                    [class.tng-menu__item--open]="isOpen(it, depth)"
                    [attr.aria-haspopup]="it.items ? 'menu' : null"
                    [attr.aria-expanded]="it.items ? isOpen(it, depth) : null"
                    (click)="activate($event, it, depth)"
                    (keydown)="onKey($event, it, depth)"
                  >
                    <ng-container *ngTemplateOutlet="content; context: { $implicit: it }" />
                  </button>
                }
                @if (it.items && isOpen(it, depth)) {
                  <div class="tng-menu__sub" [class.tng-menu__sub--flip]="flip()">
                    <div class="tng-menu tng-menu--sub">
                      <ng-container *ngTemplateOutlet="list; context: { $implicit: it.items, depth: depth + 1 }" />
                    </div>
                  </div>
                }
              </li>
            }
          }
        }
      </ul>
    </ng-template>

    <ng-template #content let-it>
      <span class="tng-menu__icon">
        @if (it.icon) {
          <tng-icon [name]="it.icon" />
        }
      </span>
      <span class="tng-menu__label">{{ it.label }}</span>
      @if (it.items) {
        <svg class="tng-menu__chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      }
    </ng-template>
  `,
})
export class TngMenu implements OnDestroy {
  private readonly vcr = inject(ViewContainerRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly popupTpl = viewChild<TemplateRef<unknown>>('popupTpl');

  /** Menu entries to show, including separators and nested items. */
  readonly items = input<TngMenuItem[]>([]);
  /** Float next to a trigger instead of rendering inline. */
  readonly popup = input(false, { transform: booleanAttribute });
  /** Accessible name of the menu. */
  readonly ariaLabel = input<string>();
  /** Where the popup menu opens relative to its trigger, for example bottom-start (default) or top-end. */
  readonly placement = input<'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left'>('bottom-start');

  /** An item without a sub menu was chosen. */
  readonly itemSelected = output<TngMenuItem>();
  /** Emits when the popup menu opens. */
  readonly shown = output<void>();
  /** Emits when the popup menu closes. */
  readonly hidden = output<void>();

  protected readonly openItems = signal<TngMenuItem[]>([]);
  protected readonly flip = signal(false);
  readonly isOpenPopup = signal(false);

  private readonly entry = computed(() => this.items().find((i) => !i.separator && !i.disabled && i.visible !== false));
  private panel: TngOverlayPanel | null = null;
  private anchor: HTMLElement | null = null;
  private ownAnchor: HTMLElement | null = null;
  private opener: HTMLElement | null = null;
  private typed = '';
  private typedAt = 0;

  protected safeUrl(u?: string): string | null {
    return tngSafeUrl(u);
  }

  /** True when `it` is the open branch at this depth (by position in the open path, so a cyclic model cannot recurse forever). */
  protected isOpen(it: TngMenuItem, depth: number): boolean {
    return this.openItems()[depth] === it;
  }
  /** The first item is the tab stop of an inline menu. */
  protected isEntry(it: TngMenuItem): boolean {
    return !this.popup() && it === this.entry();
  }

  // ---- popup ----

  toggle(target: Event | HTMLElement): void {
    if (this.isOpenPopup()) this.hide();
    else this.show(target);
  }

  show(target: Event | HTMLElement): void {
    const el = target instanceof Event ? ((target.currentTarget ?? target.target) as HTMLElement) : target;
    this.openAt(el);
  }

  /** Opens at viewport coordinates, like a context menu. */
  showAt(x: number, y: number): void {
    const a = this.doc.createElement('div');
    a.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:1px;height:1px;pointer-events:none;`;
    this.doc.body.appendChild(a);
    this.ownAnchor = a;
    this.openAt(a, 'bottom-start');
  }

  /** `(contextmenu)="menu.onContextMenu($event)"` */
  onContextMenu(e: MouseEvent): void {
    e.preventDefault();
    if (this.isOpenPopup()) this.hide();
    this.showAt(e.clientX, e.clientY);
  }

  hide(): void {
    if (!this.panel) return;
    this.panel.close();
    this.afterClose();
  }

  private openAt(el: HTMLElement, placement?: 'bottom-start'): void {
    if (this.isOpenPopup()) this.hide();
    this.anchor = el;
    this.opener = this.doc.activeElement as HTMLElement | null;
    this.panel = new TngOverlayPanel(this.vcr, () => this.anchor!, {
      template: () => this.popupTpl(),
      onOutside: () => this.hide(),
      onAutoClose: () => this.afterClose(),
      placement: () => placement ?? this.placement(),
      matchWidth: false,
      offset: 4,
      zIndex: 1400,
    });
    this.panel.open();
    this.isOpenPopup.set(true);
    if (el !== this.ownAnchor) {
      el.setAttribute('aria-haspopup', 'menu');
      el.setAttribute('aria-expanded', 'true');
    }
    this.shown.emit();
    afterNextRender(() => this.focusFirst(this.panel?.element ?? null), { injector: this.injector });
  }

  private afterClose(): void {
    if (!this.isOpenPopup()) return;
    this.isOpenPopup.set(false);
    this.panel = null;
    this.openItems.set([]);
    this.ownAnchor?.remove();
    this.ownAnchor = null;
    this.anchor?.removeAttribute('aria-expanded');
    this.anchor = null;
    const o = this.opener;
    this.opener = null;
    const a = this.doc.activeElement;
    if (o && (!a || a === this.doc.body) && this.doc.contains(o)) o.focus();
    this.hidden.emit();
  }

  protected onEscape(): void {
    if (this.isOpenPopup()) this.hide();
  }

  ngOnDestroy(): void {
    this.anchor?.removeAttribute('aria-expanded');
    this.panel?.close();
    this.ownAnchor?.remove();
  }

  // ---- interaction ----

  protected hover(e: Event, it: TngMenuItem, depth: number): void {
    if (it.disabled) return;
    const next = it.items ? [...this.openItems().slice(0, depth), it] : this.openItems().slice(0, depth);
    if (next.length === this.openItems().length && next.every((x, i) => x === this.openItems()[i])) return;
    if (it.items) this.setFlip(e.currentTarget as HTMLElement);
    this.openItems.set(next);
  }

  protected activate(e: Event, it: TngMenuItem, depth = 0): void {
    if (it.disabled) {
      e.preventDefault();
      return;
    }
    if (it.items) {
      this.setFlip(e.currentTarget as HTMLElement);
      this.openItems.set([...this.openItems().slice(0, depth), it]);
      this.focusSoon(e.currentTarget as HTMLElement);
      return;
    }
    it.command?.({ originalEvent: e, item: it });
    this.itemSelected.emit(it);
    this.openItems.set([]);
    if (this.popup()) this.hide();
  }

  private setFlip(from: HTMLElement): void {
    const r = from.getBoundingClientRect();
    const w = this.doc.defaultView?.innerWidth ?? 0;
    this.flip.set(r.right + 240 > w && r.left > 240);
  }

  protected onKey(e: KeyboardEvent, it: TngMenuItem, depth: number): void {
    const el = e.currentTarget as HTMLElement;
    const siblings = this.siblings(el);
    const i = siblings.indexOf(el);
    const go = (n: number) => {
      e.preventDefault();
      siblings[(n + siblings.length) % siblings.length]?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
        return go(i + 1);
      case 'ArrowUp':
        return go(i - 1);
      case 'Home':
        return go(0);
      case 'End':
        return go(siblings.length - 1);
      case 'ArrowRight':
        if (it.items && !it.disabled) {
          e.preventDefault();
          this.setFlip(el);
          this.openItems.set([...this.openItems().slice(0, depth), it]);
          this.focusSoon(el);
        }
        return;
      case 'ArrowLeft':
      case 'Escape':
        if (depth > 0) {
          e.preventDefault();
          e.stopPropagation();
          this.openItems.set(this.openItems().slice(0, depth - 1));
          el.closest('.tng-menu__sub')?.parentElement?.querySelector<HTMLElement>(':scope > [role=menuitem]')?.focus();
        }
        return;
      case 'Tab':
        if (this.popup()) this.hide();
        return;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') {
          const now = Date.now();
          this.typed = now - this.typedAt > 700 ? e.key : this.typed + e.key;
          this.typedAt = now;
          const q = this.typed.toLowerCase();
          const start = this.typed.length === 1 ? i + 1 : i;
          for (let k = 0; k < siblings.length; k++) {
            const cand = siblings[(start + k) % siblings.length];
            if (cand.textContent?.trim().toLowerCase().startsWith(q)) {
              cand.focus();
              break;
            }
          }
        }
    }
  }

  private siblings(el: HTMLElement): HTMLElement[] {
    const ul = el.closest('ul');
    return ul ? Array.from(ul.querySelectorAll<HTMLElement>(':scope > li > [role=menuitem]:not([disabled])')) : [];
  }

  private focusSoon(from: HTMLElement): void {
    afterNextRender(
      () => this.focusFirst(from.parentElement?.querySelector<HTMLElement>(':scope > .tng-menu__sub') ?? null),
      { injector: this.injector },
    );
  }

  private focusFirst(root: HTMLElement | null): void {
    root?.querySelector<HTMLElement>('[role=menuitem]:not([disabled])')?.focus();
  }
}
