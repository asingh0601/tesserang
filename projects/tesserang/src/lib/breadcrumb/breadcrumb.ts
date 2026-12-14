import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, inject, input, TemplateRef, ViewEncapsulation } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';
import { TngMenu, TngMenuItem } from '../menu/menu';

export interface TngBreadcrumbItem {
  label: string;
  /** Router link; leave out for the current page. */
  link?: string;
  /** Icon name (see `tng-icon`) shown before the label. */
  icon?: string;
}

interface Crumb {
  item?: TngBreadcrumbItem;
  more?: TngMenuItem[];
  last: boolean;
}

function toMaxItems(v: unknown): number {
  const n = Number(v);
  return v === null || v === undefined || v === '' || !Number.isFinite(n) ? Number.POSITIVE_INFINITY : Math.max(2, Math.floor(n));
}

/**
 * The path to the current page, e.g. Data / Data grid. With `maxItems`, the middle items collapse into an
 * ellipsis button that opens a menu of the hidden items.
 *
 * @example
 * ```html
 * <tng-breadcrumb [items]="trail" [maxItems]="2" moreLabel="Show the pages in between" />
 * ```
 */
@Component({
  selector: 'tng-breadcrumb',
  imports: [RouterLink, TngIcon, TngMenu, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-breadcrumb', role: 'navigation', '[attr.aria-label]': 'navLabel()' },
  template: `
    @for (c of crumbs(); track $index) {
      @if (c.more) {
        <button type="button" class="tng-breadcrumb__more" aria-haspopup="menu" [attr.aria-label]="moreText()" (click)="m.toggle($event)">
          <span aria-hidden="true">&hellip;</span>
        </button>
        <tng-menu #m [popup]="true" [items]="c.more" [ariaLabel]="moreText()" />
      } @else if (c.item; as i) {
        @if (itemTpl(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl; context: { $implicit: i, item: i, last: c.last }" />
        } @else if (i.link && !c.last) {
          <a [routerLink]="i.link">
            @if (i.icon) {<tng-icon [name]="i.icon" />}{{ i.label }}
          </a>
        } @else {
          <span [class.is-current]="c.last" [attr.aria-current]="c.last ? 'page' : null">
            @if (i.icon) {<tng-icon [name]="i.icon" />}{{ i.label }}
          </span>
        }
      }
      @if (!c.last) {
        <tng-icon name="chevron-right" />
      }
    }
  `,
  styles: `
    .tng-breadcrumb { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-breadcrumb a { color: inherit; text-decoration: none; }
    .tng-breadcrumb a, .tng-breadcrumb span { display: inline-flex; align-items: center; gap: 0.3rem; }
    .tng-breadcrumb a:hover { color: var(--tng-text); }
    .tng-breadcrumb .tng-icon { width: 0.85rem; height: 0.85rem; }
    .tng-breadcrumb .is-current { color: var(--tng-primary); font-weight: 600; }
    .tng-breadcrumb__more {
      display: inline-flex; align-items: center; justify-content: center; min-width: 1.75rem; height: 1.5rem; padding: 0 0.35rem;
      border: 1px solid transparent; border-radius: var(--tng-radius-sm); background: transparent; color: inherit;
      font: inherit; line-height: 1; cursor: pointer;
    }
    .tng-breadcrumb__more:hover { background: var(--tng-surface-raised); color: var(--tng-text); }
    .tng-breadcrumb__more:focus-visible { outline: 0; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
  `,
})
export class TngBreadcrumb {
  private readonly router = inject(Router);

  /** The trail of breadcrumb items, from root to current page. */
  readonly items = input.required<TngBreadcrumbItem[]>();
  /** Template `#item` draws each crumb yourself: context `$implicit`/`item` (the item) and `last`. The separators stay. */
  protected readonly itemTpl = contentChild('item', { read: TemplateRef });
  /** Most items shown at once (at least 2); the first and the last stay, the middle ones collapse into an ellipsis menu. Unlimited by default. */
  readonly maxItems = input<number, unknown>(Number.POSITIVE_INFINITY, { transform: toMaxItems });
  /** Accessible name of the ellipsis button and of the menu of hidden items. */
  readonly moreLabel = input('Show hidden items');

  private readonly i18n = inject(TngI18n);
  protected readonly navLabel = computed(() => tngText(this.i18n, 'tng.breadcrumb.ariaLabel', undefined, 'Breadcrumb'));
  protected readonly moreText = computed(() => tngText(this.i18n, 'tng.breadcrumb.moreLabel', this.moreLabel(), 'Show hidden items'));

  protected readonly crumbs = computed<Crumb[]>(() => {
    const all = this.items();
    const max = this.maxItems();
    if (all.length <= max) return all.map((item, i) => ({ item, last: i === all.length - 1 }));
    const tail = max - 1;
    const hidden = all.slice(1, all.length - tail);
    const menu: TngMenuItem[] = hidden.map((h) => ({
      label: h.label,
      disabled: !h.link,
      command: () => {
        if (h.link) void this.router.navigateByUrl(h.link);
      },
    }));
    const out: Crumb[] = [{ item: all[0], last: false }, { more: menu, last: false }];
    all.slice(all.length - tail).forEach((item, i, a) => out.push({ item, last: i === a.length - 1 }));
    return out;
  });
}
