import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TngIcon } from '../shell/icon';

export interface TngBreadcrumbItem {
  label: string;
  /** Router link; leave out for the current page. */
  link?: string;
}

/** The path to the current page, e.g. Data / Data grid. */
@Component({
  selector: 'tng-breadcrumb',
  imports: [RouterLink, TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-breadcrumb', role: 'navigation', 'aria-label': 'Breadcrumb' },
  template: `
    @for (i of items(); track $index; let last = $last) {
      @if (i.link && !last) {
        <a [routerLink]="i.link">{{ i.label }}</a>
      } @else {
        <span [class.is-current]="last" [attr.aria-current]="last ? 'page' : null">{{ i.label }}</span>
      }
      @if (!last) {
        <tng-icon name="chevron-right" />
      }
    }
  `,
  styles: `
    .tng-breadcrumb { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-breadcrumb a { color: inherit; text-decoration: none; }
    .tng-breadcrumb a:hover { color: var(--tng-text); }
    .tng-breadcrumb .tng-icon { width: 0.85rem; height: 0.85rem; }
    .tng-breadcrumb .is-current { color: var(--tng-primary); font-weight: 600; }
  `,
})
export class TngBreadcrumb {
  readonly items = input.required<TngBreadcrumbItem[]>();
}
