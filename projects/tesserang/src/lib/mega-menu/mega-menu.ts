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
import { TngMenuItem } from '../menu/menu';
import { TngIcon } from '../shell/icon';
import { tngSafeUrl } from '../menu/safe-url';

/** A column of a mega menu panel: an optional heading and a flat list of links. */
export interface TngMegaMenuColumn {
  label?: string;
  items: TngMenuItem[];
}

/** A top level entry. With `columns` it opens a multi column panel; without, it acts as a link or button. */
export interface TngMegaMenuItem {
  label?: string;
  icon?: string;
  disabled?: boolean;
  visible?: boolean;
  url?: string;
  target?: string;
  command?: (event: { originalEvent: Event; item: TngMegaMenuItem }) => void;
  columns?: TngMegaMenuColumn[];
}

/**
 * A bar (or a vertical list) of entries that open a wide panel of several columns.
 * Left and Right (Up and Down when vertical) move along the bar, Down (Right when vertical) or Enter opens
 * the panel, inside it Up and Down walk a column, Left and Right jump columns, Escape closes.
 *
 *     <tng-mega-menu [items]="items" />
 *
 * @example
 * ```html
 * <tng-mega-menu orientation="vertical" [items]="mega" />
 * ```
 */
@Component({
  selector: 'tng-mega-menu',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './mega-menu.scss',
  host: {
    class: 'tng-mega',
    '[class.tng-mega--vertical]': 'orientation() === "vertical"',
    '(document:pointerdown)': 'onDocDown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <ul class="tng-mega__list" role="menubar" [attr.aria-orientation]="orientation()" [attr.aria-label]="ariaLabel() || null">
      @for (it of items(); track $index) {
        @if (it.visible !== false) {
          <li class="tng-mega__entry" role="none">
            @if (safeUrl(it.url) && !it.columns && !it.disabled) {
              <a
                class="tng-mega__top"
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
                class="tng-mega__top"
                role="menuitem"
                [attr.data-i]="$index"
                [disabled]="it.disabled"
                [class.tng-mega__top--open]="openIndex() === $index"
                [attr.aria-haspopup]="it.columns ? 'menu' : null"
                [attr.aria-expanded]="it.columns ? openIndex() === $index : null"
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
                @if (it.columns) {
                  <svg class="tng-mega__chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                }
              </button>
              @if (it.columns && openIndex() === $index) {
                <div class="tng-mega__panel" [class.tng-mega__panel--end]="alignEnd()" (keydown)="onPanelKey($event, $index)">
                  @for (col of it.columns; track $index) {
                    <div class="tng-mega__col" role="group" [attr.aria-label]="col.label || null">
                      @if (col.label) {
                        <div class="tng-mega__heading">{{ col.label }}</div>
                      }
                      @for (ci of col.items; track $index) {
                        @if (ci.visible !== false) {
                          @if (ci.separator) {
                            <div class="tng-mega__sep" role="separator"></div>
                          } @else if (safeUrl(ci.url) && !ci.disabled) {
                            <a
                              class="tng-mega__link"
                              role="menuitem"
                              tabindex="-1"
                              [attr.href]="safeUrl(ci.url)"
                              [attr.target]="ci.target || null"
                              [attr.rel]="ci.target === '_blank' ? 'noopener noreferrer' : null"
                              (click)="chooseChild(ci, $event)"
                            >
                              @if (ci.icon) {
                                <tng-icon [name]="ci.icon" />
                              }
                              <span>{{ ci.label }}</span>
                            </a>
                          } @else {
                            <button
                              type="button"
                              class="tng-mega__link"
                              role="menuitem"
                              tabindex="-1"
                              [disabled]="ci.disabled"
                              [class.tng-mega__link--danger]="ci.danger"
                              (click)="chooseChild(ci, $event)"
                            >
                              @if (ci.icon) {
                                <tng-icon [name]="ci.icon" />
                              }
                              <span>{{ ci.label }}</span>
                            </button>
                          }
                        }
                      }
                    </div>
                  }
                </div>
              }
            }
          </li>
        }
      }
    </ul>
  `,
})
export class TngMegaMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Top-level menu items with their columns. */
  readonly items = input<TngMegaMenuItem[]>([]);
  /** Direction of the menu bar: horizontal (default) or vertical. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Accessible name of the menu. */
  readonly ariaLabel = input<string>();
  /** A link inside a panel (or a top level link) was chosen. */
  readonly itemSelected = output<TngMenuItem | TngMegaMenuItem>();

  protected readonly openIndex = signal(-1);
  protected readonly tabStop = signal(0);
  protected readonly alignEnd = signal(false);

  protected safeUrl(u?: string): string | null {
    return tngSafeUrl(u);
  }

  private tops(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-mega__top:not(:disabled)'));
  }
  private columns(): HTMLElement[][] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-mega__col')).map((c) =>
      Array.from(c.querySelectorAll<HTMLElement>('.tng-mega__link:not(:disabled)')),
    );
  }

  protected onFocusOut(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (this.openIndex() >= 0 && to && !this.host.nativeElement.contains(to)) this.openIndex.set(-1);
  }

  protected onDocDown(e: Event): void {
    if (this.openIndex() >= 0 && !this.host.nativeElement.contains(e.target as Node)) this.openIndex.set(-1);
  }

  private open(i: number, it: TngMegaMenuItem, focusPanel: boolean): void {
    if (!it.columns || it.disabled) {
      this.openIndex.set(-1);
      return;
    }
    const btn = this.host.nativeElement.querySelector<HTMLElement>(`.tng-mega__top[data-i="${i}"]`);
    if (btn) {
      const win = btn.ownerDocument.defaultView;
      const want = Math.min(it.columns.length, 4) * 13 * 16;
      this.alignEnd.set(!!win && this.orientation() === 'horizontal' && btn.getBoundingClientRect().left + want > win.innerWidth);
    }
    this.openIndex.set(i);
    if (focusPanel) {
      afterNextRender(
        () => this.host.nativeElement.querySelector<HTMLElement>('.tng-mega__panel .tng-mega__link:not(:disabled)')?.focus(),
        { injector: this.injector },
      );
    }
  }

  private close(refocus: boolean): void {
    const i = this.openIndex();
    this.openIndex.set(-1);
    if (refocus) this.host.nativeElement.querySelector<HTMLElement>(`.tng-mega__top[data-i="${i}"]`)?.focus();
  }

  protected onTopClick(e: Event, i: number, it: TngMegaMenuItem): void {
    if (it.columns) {
      if (this.openIndex() === i) this.close(false);
      else this.open(i, it, false);
      return;
    }
    this.select(it, e);
  }

  protected onTopEnter(i: number, it: TngMegaMenuItem): void {
    if (this.openIndex() >= 0 && this.openIndex() !== i) this.open(i, it, false);
  }

  protected select(it: TngMegaMenuItem, e: Event): void {
    if (it.disabled) {
      e.preventDefault();
      return;
    }
    it.command?.({ originalEvent: e, item: it });
    this.itemSelected.emit(it);
    this.openIndex.set(-1);
  }

  protected chooseChild(ci: TngMenuItem, e: Event): void {
    if (ci.disabled) {
      e.preventDefault();
      return;
    }
    ci.command?.({ originalEvent: e, item: ci });
    this.itemSelected.emit(ci);
    this.openIndex.set(-1);
  }

  protected onTopKey(e: KeyboardEvent, i: number, it: TngMegaMenuItem): void {
    const vertical = this.orientation() === 'vertical';
    const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    const openKey = vertical ? 'ArrowRight' : 'ArrowDown';
    const tops = this.tops();
    const cur = tops.indexOf(e.currentTarget as HTMLElement);
    const move = (n: number) => {
      e.preventDefault();
      const t = tops[(n + tops.length) % tops.length];
      if (!t) return;
      t.focus();
      if (this.openIndex() >= 0) {
        const ni = Number(t.dataset['i']);
        this.open(ni, this.items()[ni], false);
      }
    };
    if (e.key === next) return move(cur + 1);
    if (e.key === prev) return move(cur - 1);
    if (e.key === 'Home') return move(0);
    if (e.key === 'End') return move(tops.length - 1);
    if ((e.key === openKey || e.key === 'Enter' || e.key === ' ') && it.columns) {
      e.preventDefault();
      this.open(i, it, true);
    } else if (e.key === 'Escape' && this.openIndex() >= 0) {
      e.preventDefault();
      this.close(true);
    }
  }

  protected onPanelKey(e: KeyboardEvent, i: number): void {
    const t = e.target as HTMLElement;
    const cols = this.columns();
    const ci = cols.findIndex((c) => c.includes(t));
    if (ci < 0) return;
    const row = cols[ci].indexOf(t);
    const focus = (el: HTMLElement | undefined) => {
      if (el) {
        e.preventDefault();
        el.focus();
      }
    };
    switch (e.key) {
      case 'ArrowDown':
        return focus(cols[ci][(row + 1) % cols[ci].length]);
      case 'ArrowUp':
        return focus(cols[ci][(row - 1 + cols[ci].length) % cols[ci].length]);
      case 'ArrowRight': {
        const c = cols.slice(ci + 1).find((x) => x.length);
        return focus(c?.[Math.min(row, c.length - 1)]);
      }
      case 'ArrowLeft': {
        const c = cols
          .slice(0, ci)
          .reverse()
          .find((x) => x.length);
        if (c) return focus(c[Math.min(row, c.length - 1)]);
        if (this.orientation() === 'vertical') {
          e.preventDefault();
          this.close(true);
        }
        return;
      }
      case 'Home':
        return focus(cols[ci][0]);
      case 'End':
        return focus(cols[ci][cols[ci].length - 1]);
      case 'Escape':
        e.preventDefault();
        return this.close(true);
      case 'Tab':
        this.openIndex.set(-1);
        return;
      default:
        void i;
    }
  }
}
