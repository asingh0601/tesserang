import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TngAvatar, TngI18n, tngText } from 'tesserang';
import { tngSafeHref as tngSafeUrl } from 'tesserang';
import { TngPopover, TngPopoverPlacement } from 'tesserang';
import { TngIcon } from 'tesserang';

/** The signed in person shown in the profile menu. */
export interface TngProfileUser {
  /** Display name. */
  name: string;
  /** E-mail address or handle shown under the name. */
  email?: string;
  /** Picture URL; the initials of the name show when it is missing or fails to load. */
  avatar?: string | null;
}

/** An entry of the profile menu. */
export interface TngProfileMenuItem {
  /** Stable id, passed to `itemSelected`. */
  id: string;
  /** Text of the item. */
  label: string;
  /** A `tng-icon` name. */
  icon?: string;
  /** A count or short text shown on the right (for example unread messages). */
  badge?: number | string;
  /** Destructive styling. */
  danger?: boolean;
  /** Greys the item out and skips it with the keyboard. */
  disabled?: boolean;
  /** Renders a link. Only http, https, mailto, tel and relative URLs are used. */
  href?: string;
  /** Router link: the entry navigates inside the app without a reload (`itemSelected` still fires). Wins over `href`. */
  link?: string;
}
/** A line between groups of items. */
export interface TngProfileMenuSeparator {
  separator: true;
}
/** A heading that starts a labelled group of items. */
export interface TngProfileMenuSection {
  section: string;
}
export type TngProfileMenuEntry = TngProfileMenuItem | TngProfileMenuSeparator | TngProfileMenuSection;

type Block =
  | { kind: 'separator' }
  | { kind: 'group'; heading: string | null; items: TngProfileMenuItem[] };

const DEFAULT_ITEMS: TngProfileMenuItem[] = [
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'settings', label: 'Settings', icon: 'sliders' },
];

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/**
 * An avatar button that opens an account menu: the person's name and e-mail, your items, slots for a theme switch
 * and a language picker, and sign out. Arrow keys move between items, Escape closes and gives focus back to the button.
 *
 * @example
 * ```html
 * <tng-profile-menu [user]="user" [items]="items" [notifications]="3"
 *   (itemSelected)="go($event.id)" (signOut)="auth.signOut()">
 *   <label tngThemeSwitch>Dark theme <input type="checkbox" (change)="toggleTheme()" /></label>
 *   <label tngLanguage>Language <select (change)="setLang($event)">...</select></label>
 * </tng-profile-menu>
 * ```
 */
@Component({
  selector: 'tng-profile-menu',
  imports: [NgTemplateOutlet, TngAvatar, TngPopover, TngIcon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './profile-menu.scss',
  host: { class: 'tng-profile' },
  template: `
    <button
      #trigger
      type="button"
      class="tng-profile__trigger"
      aria-haspopup="menu"
      [attr.aria-label]="triggerName()"
      (click)="pop.toggle($event)"
      (keydown)="onTriggerKey($event)"
    >
      @if (triggerTpl(); as t) {
        <ng-container *ngTemplateOutlet="t; context: { $implicit: u(), user: u(), open: isOpen() }" />
      } @else {
        <tng-avatar [label]="u().name" [image]="u().avatar ?? null" size="md" />
      }
      @if (notifications() > 0) {
        <span class="tng-profile__badge" aria-hidden="true">{{ badgeText() }}</span>
      }
    </button>

    <tng-popover #pop [placement]="placement()" [ariaLabel]="txt().menuLabel" (shown)="onShown()" (hidden)="onHidden()">
      <div class="tng-profile__panel" (keydown)="onPanelKey($event)">
        @if (headerTpl(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl; context: { $implicit: u(), user: u() }" />
        } @else {
          <div class="tng-profile__header">
            <tng-avatar [label]="u().name" [image]="u().avatar ?? null" size="lg" />
            <div class="tng-profile__who">
              <div class="tng-profile__name">{{ u().name }}</div>
              @if (u().email) {
                <div class="tng-profile__email">{{ u().email }}</div>
              }
            </div>
          </div>
        }
        <div class="tng-profile__card"><ng-content select="[tngProfileCard]" /></div>

        <div class="tng-profile__list" role="menu" [attr.aria-label]="txt().menuLabel">
          @for (b of blocks(); track $index) {
            @if (b.kind === 'separator') {
              <div class="tng-profile__sep" role="separator"></div>
            } @else {
              <div role="group" [attr.aria-label]="b.heading">
                @if (b.heading) {
                  <div class="tng-profile__section" aria-hidden="true">{{ b.heading }}</div>
                }
                @for (it of b.items; track $index) {
                  @if (it.link && !it.disabled) {
                    <a
                      class="tng-profile__item"
                      role="menuitem"
                      tabindex="-1"
                      [routerLink]="it.link"
                      [class.tng-profile__item--danger]="it.danger"
                      (click)="choose(it)"
                    >
                      <ng-container *ngTemplateOutlet="row; context: { $implicit: it }" />
                    </a>
                  } @else if (safe(it.href) && !it.disabled) {
                    <a
                      class="tng-profile__item"
                      role="menuitem"
                      tabindex="-1"
                      [attr.href]="safe(it.href)"
                      [class.tng-profile__item--danger]="it.danger"
                      (click)="choose(it)"
                    >
                      <ng-container *ngTemplateOutlet="row; context: { $implicit: it }" />
                    </a>
                  } @else {
                    <button
                      type="button"
                      class="tng-profile__item"
                      role="menuitem"
                      tabindex="-1"
                      [disabled]="it.disabled"
                      [class.tng-profile__item--danger]="it.danger"
                      (click)="choose(it)"
                    >
                      <ng-container *ngTemplateOutlet="row; context: { $implicit: it }" />
                    </button>
                  }
                }
              </div>
            }
          }
        </div>

        <div class="tng-profile__extras">
          <div class="tng-profile__slot"><ng-content select="[tngThemeSwitch]" /></div>
          <div class="tng-profile__slot"><ng-content select="[tngLanguage]" /></div>
        </div>

        <div class="tng-profile__footer"><ng-content select="[tngProfileFooter]" /></div>

        @if (showSignOut()) {
          <div class="tng-profile__foot" role="menu" [attr.aria-label]="txt().signOutLabel">
            <button type="button" class="tng-profile__item tng-profile__item--danger" role="menuitem" tabindex="-1" (click)="doSignOut()">
              <span class="tng-profile__icon">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" /></svg>
              </span>
              <span class="tng-profile__label">{{ txt().signOutLabel }}</span>
            </button>
          </div>
        }
      </div>
    </tng-popover>

    <ng-template #row let-it>
      <span class="tng-profile__icon">
        @if (it.icon) {
          <tng-icon [name]="it.icon" />
        }
      </span>
      <span class="tng-profile__label">{{ it.label }}</span>
      @if (it.badge !== undefined && it.badge !== null && it.badge !== '') {
        <span class="tng-profile__count">{{ it.badge }}</span>
      }
    </ng-template>
  `,
})
export class TngProfileMenu {
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly pop = viewChild.required(TngPopover);
  private readonly doc = inject(DOCUMENT);
  private typed = '';
  private typedAt = 0;

  /**
   * `#header` template replaces the default name and e-mail block (context `$implicit`/`user`: the person). To keep that block and add to it, project content
   * with the attribute `tngProfileCard` (shown under it, for a role, plan or balance) and `tngProfileFooter` (shown above sign out).
   */
  protected readonly headerTpl = contentChild<TemplateRef<{ $implicit: TngProfileUser; user: TngProfileUser }>>('header');
  /** `#trigger` template replaces the avatar inside the button (context `$implicit`/`user`, `open`). The button, its menu role and keyboard handling stay. */
  protected readonly triggerTpl = contentChild<TemplateRef<{ $implicit: TngProfileUser; user: TngProfileUser; open: boolean }>>('trigger');
  /** True while the menu is open. */
  readonly isOpen = signal(false);
  /** Emits true when the menu opens and false when it closes. */
  readonly openChange = output<boolean>();
  /** The signed in person. */
  readonly user = input<TngProfileUser>({ name: '' });
  /** Menu entries: items, `{ separator: true }` lines and `{ section: 'Title' }` group headings. Sign out is separate. */
  readonly items = input<TngProfileMenuEntry[]>(DEFAULT_ITEMS);
  /** Unread notifications; a badge shows on the avatar when above zero. */
  readonly notifications = input(0);
  /** Shows the sign out item at the end of the menu. */
  readonly showSignOut = input(true, { transform: booleanAttribute });
  /** Where the menu opens relative to the avatar. */
  readonly placement = input<TngPopoverPlacement>('bottom-end');
  /** Text of the sign out item. */
  readonly signOutLabel = input('Sign out');
  /** Accessible name of the menu and, with the user name, of the avatar button. */
  readonly menuLabel = input('Account menu');
  /** Text added to the button name when there are notifications; `{n}` is the count. */
  readonly notificationsLabel = input('{n} unread notifications');

  /** Emits the chosen item. The menu closes and focus returns to the avatar button. */
  readonly itemSelected = output<TngProfileMenuItem>();
  /** Emits when the user chooses sign out. The app ends the session. */
  readonly signOut = output<void>();

  private readonly i18n = inject(TngI18n);

  /** The texts shown, each from its input or the translation layer. */
  protected readonly txt = computed(() => {
    const i = this.i18n;
    return {
      signOutLabel: tngText(i, 'tng.profileMenu.signOutLabel', this.signOutLabel(), 'Sign out'),
      menuLabel: tngText(i, 'tng.profileMenu.menuLabel', this.menuLabel(), 'Account menu'),
      notificationsLabel: tngText(i, 'tng.profileMenu.notificationsLabel', this.notificationsLabel(), '{n} unread notifications'),
    };
  });
  protected readonly u = computed<TngProfileUser>(() => this.user() ?? { name: '' });
  protected readonly badgeText = computed(() => (this.notifications() > 99 ? '99+' : String(this.notifications())));
  protected readonly triggerName = computed(() => {
    const parts = [this.u().name, this.txt().menuLabel].filter(Boolean);
    if (this.notifications() > 0) parts.push(this.txt().notificationsLabel.replace('{n}', String(this.notifications())));
    return parts.join(', ');
  });
  protected readonly blocks = computed<Block[]>(() => {
    const out: Block[] = [];
    let cur: Extract<Block, { kind: 'group' }> | null = null;
    const given = this.items();
    const list =
      given === DEFAULT_ITEMS
        ? [
            { ...DEFAULT_ITEMS[0], label: this.i18n.tr('tng.profileMenu.items.profile', 'Profile') },
            { ...DEFAULT_ITEMS[1], label: this.i18n.tr('tng.profileMenu.items.settings', 'Settings') },
          ]
        : given;
    for (const e of list ?? []) {
      if (!e || typeof e !== 'object') continue;
      if ('separator' in e) {
        cur = null;
        if (out.length && out[out.length - 1].kind !== 'separator') out.push({ kind: 'separator' });
      } else if ('section' in e) {
        cur = { kind: 'group', heading: e.section, items: [] };
        out.push(cur);
      } else {
        if (!cur) {
          cur = { kind: 'group', heading: null, items: [] };
          out.push(cur);
        }
        cur.items.push(e);
      }
    }
    while (out.length && out[out.length - 1].kind === 'separator') out.pop();
    return out;
  });

  protected safe(u?: string): string | null {
    return u ? tngSafeUrl(u) : null;
  }

  /** Opens the menu and moves focus to its first item. */
  open(): void {
    this.pop().show(this.trigger().nativeElement);
  }

  /** Closes the menu and returns focus to the avatar button. */
  close(): void {
    this.pop().hide();
    this.trigger().nativeElement.focus();
  }

  protected choose(it: TngProfileMenuItem): void {
    if (it.disabled) return;
    this.itemSelected.emit(it);
    this.close();
  }

  protected doSignOut(): void {
    this.signOut.emit();
    this.close();
  }

  protected onTriggerKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.open();
    }
  }

  /** However it closed (Escape, outside press, item), focus goes back to the button unless it already moved somewhere useful. */
  protected onHidden(): void {
    this.isOpen.set(false);
    this.openChange.emit(false);
    const a = this.doc.activeElement;
    if (!a || a === this.doc.body) this.trigger().nativeElement.focus();
  }

  protected onShown(): void {
    this.isOpen.set(true);
    this.openChange.emit(true);
    afterNextRender(() => this.items$()[0]?.focus(), { injector: this.injector });
  }

  /** Enabled menu items currently in the open panel, in reading order. */
  private items$(): HTMLElement[] {
    const root = this.doc.querySelector('.tng-profile__panel');
    return root ? Array.from(root.querySelectorAll<HTMLElement>('[role=menuitem]:not([disabled])')) : [];
  }

  protected onPanelKey(e: KeyboardEvent): void {
    const items = this.items$();
    const i = items.indexOf(e.target as HTMLElement);
    const go = (n: number) => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
        return go(i < 0 ? 0 : i + 1);
      case 'ArrowUp':
        return go(i < 0 ? items.length - 1 : i - 1);
      case 'Home':
        return go(0);
      case 'End':
        return go(items.length - 1);
      case 'Tab': {
        // Leaving either end of the panel closes it, so focus never gets stranded in a floating layer.
        const root = this.doc.querySelector('.tng-profile__panel');
        const stops = root
          ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
              (el) => el.getAttribute('tabindex') !== '-1' && !(el as HTMLButtonElement).disabled,
            )
          : [];
        const active = e.target as HTMLElement;
        const onItem = active.getAttribute('role') === 'menuitem';
        const after = (s: HTMLElement) => !!(active.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING);
        const before = (s: HTMLElement) => !!(active.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING);
        const at = stops.indexOf(active);
        const firstEnd = e.shiftKey && (onItem ? !stops.some(before) : at === 0);
        const lastEnd = !e.shiftKey && (onItem ? !stops.some(after) : at === stops.length - 1);
        if (firstEnd || lastEnd) this.close();
        return;
      }
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ' && (e.target as HTMLElement).getAttribute('role') === 'menuitem') {
          const now = Date.now();
          this.typed = now - this.typedAt > 700 ? e.key : this.typed + e.key;
          this.typedAt = now;
          const q = this.typed.toLowerCase();
          const start = this.typed.length === 1 ? i + 1 : i;
          for (let k = 0; k < items.length; k++) {
            const cand = items[(start + k) % items.length];
            if (cand.textContent?.trim().toLowerCase().startsWith(q)) {
              cand.focus();
              break;
            }
          }
        }
    }
  }
}
