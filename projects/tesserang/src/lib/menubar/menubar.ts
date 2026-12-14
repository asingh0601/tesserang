import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngMenu, TngMenuItem } from '../menu/menu';
import { TngIcon } from '../shell/icon';
import { tngSafeUrl } from '../menu/safe-url';
import { TngTextPipe } from '../i18n/i18n';

/**
 * A horizontal bar of top level entries; entries with `items` open a drop down (sub menus cascade).
 * Left and Right move along the bar (and switch the open drop down), Down or Enter opens, Escape closes.
 * Below 40rem the bar collapses behind a toggle button.
 *
 *     <tng-menubar [items]="items"><b tngMenubarStart>Brand</b><input tngMenubarEnd /></tng-menubar>
 *
 * @example
 * ```html
 * <tng-menubar [items]="items" ariaLabel="Main" (itemSelected)="onPick($event)">
 *   <strong tngMenubarStart>Acme</strong>
 *   <input tngMenubarEnd placeholder="Search" />
 * </tng-menubar>
 * ```
 */
@Component({
  selector: 'tng-menubar',
  imports: [TngMenu, TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './menubar.scss',
  host: {
    class: 'tng-menubar',
    '[class.tng-menubar--mobile-open]': 'mobileOpen()',
    '(document:pointerdown)': 'onDocDown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <div class="tng-menubar__start"><ng-content select="[tngMenubarStart]" /></div>
    <button
      type="button"
      class="tng-menubar__burger"
      [attr.aria-label]="toggleLabel() | tngText: 'tng.menubar.toggleLabel' : 'Toggle menu'"
      [attr.aria-expanded]="mobileOpen()"
      (click)="mobileOpen.set(!mobileOpen())"
    >
      <tng-icon name="menu" />
    </button>
    <nav class="tng-menubar__nav" [attr.aria-label]="ariaLabel() || null">
      <ul class="tng-menubar__list" role="menubar">
        @for (it of items(); track $index) {
          @if (it.visible !== false) {
            @if (it.separator) {
              <li class="tng-menubar__sep" role="separator"></li>
            } @else {
              <li class="tng-menubar__entry" role="none">
                @if (safeUrl(it.url) && !it.items && !it.disabled) {
                  <a
                    class="tng-menubar__top"
                    role="menuitem"
                    [attr.data-i]="$index"
                    [attr.href]="safeUrl(it.url)"
                    [attr.target]="it.target || null"
                    [attr.rel]="it.target === '_blank' ? 'noopener noreferrer' : null"
                    [tabindex]="$index === tabStop() ? 0 : -1"
                    (click)="select(it, $event)"
                    (keydown)="onTopKey($event, $index, it)"
                    (focus)="tabStop.set($index)"
                  >
                    @if (it.icon) {
                      <tng-icon [name]="it.icon" />
                    }
                    <span>{{ it.label }}</span>
                  </a>
                } @else {
                  <button
                    type="button"
                    class="tng-menubar__top"
                    role="menuitem"
                    [attr.data-i]="$index"
                    [disabled]="it.disabled"
                    [class.tng-menubar__top--open]="openIndex() === $index"
                    [attr.aria-haspopup]="it.items ? 'menu' : null"
                    [attr.aria-expanded]="it.items ? openIndex() === $index : null"
                    [tabindex]="$index === tabStop() ? 0 : -1"
                    (click)="onTopClick($event, $index, it)"
                    (mouseenter)="onTopEnter($index, it)"
                    (keydown)="onTopKey($event, $index, it)"
                    (focus)="tabStop.set($index)"
                  >
                    @if (it.icon) {
                      <tng-icon [name]="it.icon" />
                    }
                    <span>{{ it.label }}</span>
                    @if (it.items) {
                      <svg class="tng-menubar__chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                    }
                  </button>
                  @if (it.items && openIndex() === $index) {
                    <div class="tng-menubar__drop" [class.tng-menubar__drop--end]="alignEnd()" (keydown)="onDropKey($event, $index)">
                      <tng-menu [items]="it.items" [ariaLabel]="it.label" (itemSelected)="onDropSelected($event)" />
                    </div>
                  }
                }
              </li>
            }
          }
        }
      </ul>
    </nav>
    <div class="tng-menubar__end"><ng-content select="[tngMenubarEnd]" /></div>
  `,
})
export class TngMenubar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Top-level menu entries, each with an optional submenu. */
  readonly items = input<TngMenuItem[]>([]);
  /** Accessible name of the menu bar. */
  readonly ariaLabel = input<string>();
  /** Label of the toggle button shown on narrow screens. */
  readonly toggleLabel = input('Toggle menu');
  /** A leaf item was chosen. */
  readonly itemSelected = output<TngMenuItem>();

  protected readonly openIndex = signal(-1);
  protected readonly tabStop = signal(0);
  protected readonly mobileOpen = signal(false);
  protected readonly alignEnd = signal(false);

  protected safeUrl(u?: string): string | null {
    return tngSafeUrl(u);
  }

  private tops(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-menubar__top:not(:disabled)'));
  }

  protected onFocusOut(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (this.openIndex() >= 0 && to && !this.host.nativeElement.contains(to)) this.openIndex.set(-1);
  }

  protected onDocDown(e: Event): void {
    if (this.openIndex() >= 0 && !this.host.nativeElement.contains(e.target as Node)) this.openIndex.set(-1);
  }

  private open(i: number, it: TngMenuItem, focusMenu: boolean): void {
    if (!it.items || it.disabled) {
      this.openIndex.set(-1);
      return;
    }
    const btn = this.host.nativeElement.querySelector<HTMLElement>(`.tng-menubar__top[data-i="${i}"]`);
    if (btn) {
      const win = btn.ownerDocument.defaultView;
      this.alignEnd.set(!!win && btn.getBoundingClientRect().left + 260 > win.innerWidth);
    }
    this.openIndex.set(i);
    if (focusMenu) {
      afterNextRender(
        () => this.host.nativeElement.querySelector<HTMLElement>('.tng-menubar__drop [role=menuitem]:not([disabled])')?.focus(),
        { injector: this.injector },
      );
    }
  }

  private close(refocus: boolean): void {
    const i = this.openIndex();
    this.openIndex.set(-1);
    if (refocus) this.host.nativeElement.querySelector<HTMLElement>(`.tng-menubar__top[data-i="${i}"]`)?.focus();
  }

  protected onTopClick(e: Event, i: number, it: TngMenuItem): void {
    if (it.items) {
      if (this.openIndex() === i) this.close(false);
      else this.open(i, it, false);
      return;
    }
    this.select(it, e);
  }

  protected onTopEnter(i: number, it: TngMenuItem): void {
    if (this.openIndex() >= 0 && this.openIndex() !== i) this.open(i, it, false);
  }

  protected select(it: TngMenuItem, e: Event): void {
    if (it.disabled) {
      e.preventDefault();
      return;
    }
    it.command?.({ originalEvent: e, item: it });
    this.itemSelected.emit(it);
    this.openIndex.set(-1);
    this.mobileOpen.set(false);
  }

  protected onDropSelected(it: TngMenuItem): void {
    this.itemSelected.emit(it);
    this.openIndex.set(-1);
    this.mobileOpen.set(false);
  }

  protected onTopKey(e: KeyboardEvent, i: number, it: TngMenuItem): void {
    const tops = this.tops();
    const cur = tops.indexOf(e.currentTarget as HTMLElement);
    const move = (n: number) => {
      e.preventDefault();
      const next = tops[(n + tops.length) % tops.length];
      if (!next) return;
      next.focus();
      if (this.openIndex() >= 0) {
        const ni = Number(next.dataset['i']);
        this.open(ni, this.items()[ni], false);
      }
    };
    switch (e.key) {
      case 'ArrowRight':
        return move(cur + 1);
      case 'ArrowLeft':
        return move(cur - 1);
      case 'Home':
        return move(0);
      case 'End':
        return move(tops.length - 1);
      case 'ArrowDown':
      case 'Enter':
      case ' ':
        if (it.items) {
          e.preventDefault();
          this.open(i, it, true);
        }
        return;
      case 'ArrowUp':
        if (it.items) {
          e.preventDefault();
          this.open(i, it, true);
        }
        return;
      case 'Escape':
        if (this.openIndex() >= 0) {
          e.preventDefault();
          this.close(true);
        }
        return;
    }
  }

  /** Keys that bubble out of the drop down's menu: Escape, Tab and Left and Right at the first level. */
  protected onDropKey(e: KeyboardEvent, i: number): void {
    const t = e.target as HTMLElement;
    const nested = !!t.closest('.tng-menu__sub');
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close(true);
    } else if (e.key === 'Tab') {
      this.openIndex.set(-1);
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !nested) {
      if (e.key === 'ArrowRight' && t.getAttribute('aria-haspopup')) return;
      e.preventDefault();
      const tops = this.tops();
      const cur = tops.findIndex((x) => x.dataset['i'] === String(i));
      const next = tops[(cur + (e.key === 'ArrowRight' ? 1 : -1) + tops.length) % tops.length];
      const ni = Number(next.dataset['i']);
      next.focus();
      this.open(ni, this.items()[ni], true);
    }
  }
}
