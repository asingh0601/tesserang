import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, Injector, input, signal, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { TngTextPipe } from '../i18n/i18n';
import { TngIcon } from './icon';

export interface TngNavItem {
  label: string;
  /** Router link. A heading without one only opens and closes its children. */
  link?: string;
  /** A built in icon name, or an icon font class such as `bi bi-gear`. */
  icon?: string;
  /** Extra words the sidebar filter matches besides the label (synonyms, old names). */
  keywords?: string;
  /** A small count or text shown at the end of the row. */
  badge?: string | number;
  /** Heading printed above the first visible entry of this category. */
  category?: string;
  children?: TngNavItem[];
  /** A heading with a link of its own whose click only opens and closes its children. */
  expandOnly?: boolean;
  /** With expandOnly: keep the heading even when a single child shows. */
  keepHeading?: boolean;
  /** Match the link exactly (default for "/"). */
  exact?: boolean;
}

interface Entry {
  key: string;
  item: TngNavItem;
  heading: string | null;
}

/**
 * Data driven navigation. Hide what a person may not open with `visible`; category headings and
 * groups that end up empty disappear, and a group with one child shows that child directly.
 *
 * @example
 * ```html
 * <tng-sidebar [items]="nav" />
 * ```
 */
@Component({
  selector: 'tng-sidebar',
  imports: [RouterLink, TngIcon, NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-sidebar', '[class.tng-sidebar--rail]': "variant() === 'rail'" },
  template: `
    @if (filterable()) {
      <label class="tng-nav__filter">
        <tng-icon name="search" />
        <input type="search" [attr.placeholder]="filterPlaceholder() | tngText: 'tng.sidebar.filterPlaceholder' : 'Filter'" [attr.aria-label]="filterPlaceholder() | tngText: 'tng.sidebar.filterPlaceholder' : 'Filter'" [value]="query()" (input)="query.set($any($event.target).value)" />
      </label>
    }
    <nav class="tng-nav" [attr.aria-label]="label() | tngText: 'tng.sidebar.label' : 'Main navigation'">
      @for (e of entries(); track e.key) {
        @if (e.heading) {
          <h2 class="tng-nav__heading">{{ e.heading }}</h2>
        }
        <ul class="tng-nav__list">
          <li><ng-container *ngTemplateOutlet="node; context: { $implicit: e.item, depth: 0 }" /></li>
        </ul>
      } @empty {
        <p class="tng-nav__empty">{{ undefined | tngText: 'tng.sidebar.noMatches' : 'No matches' }}</p>
      }
    </nav>

    <ng-template #node let-item let-depth="depth">
      @if (item.children?.length) {
        <div class="tng-nav__row">
          @if (item.link && !item.expandOnly) {
            <a class="tng-nav__link" [class.is-active]="active(item.link, item.exact)" [routerLink]="item.link" [style.padding-left.rem]="pad(depth)">
              <tng-icon [name]="item.icon" />
              <span class="tng-nav__label">{{ item.label }}</span>
            </a>
            <button type="button" class="tng-nav__toggle" [attr.aria-expanded]="isOpen(item)" [attr.aria-label]="item.label" (click)="toggle(item)">
              <tng-icon [name]="isOpen(item) ? 'chevron-down' : 'chevron-right'" />
            </button>
          } @else {
            <button type="button" class="tng-nav__link tng-nav__group" [class.is-active]="groupActive(item)" [attr.aria-expanded]="isOpen(item)" [style.padding-left.rem]="pad(depth)" (click)="toggle(item)">
              <tng-icon [name]="item.icon" />
              <span class="tng-nav__label">{{ item.label }}</span>
              <tng-icon [name]="isOpen(item) ? 'chevron-down' : 'chevron-right'" />
            </button>
          }
        </div>
        @if (isOpen(item)) {
          <ul class="tng-nav__list tng-nav__list--sub">
            @for (c of item.children; track c.label + (c.link ?? '')) {
              <li><ng-container *ngTemplateOutlet="node; context: { $implicit: c, depth: depth + 1 }" /></li>
            }
          </ul>
        }
      } @else {
        <a class="tng-nav__link" [class.is-active]="active(item.link, item.exact)" [routerLink]="item.link" [style.padding-left.rem]="pad(depth)">
          @if (item.icon ?? (depth ? 'dot' : undefined); as ic) {
            <tng-icon [name]="ic" />
          }
          <span class="tng-nav__label">{{ item.label }}</span>
          @if (item.badge !== undefined && item.badge !== '') {
            <span class="tng-nav__badge">{{ item.badge }}</span>
          }
        </a>
      }
    </ng-template>
  `,
  styles: `
    .tng-sidebar {
      box-sizing: border-box;
      position: sticky;
      top: var(--tng-header-height);
      align-self: flex-start;
      flex: none;
      width: var(--tng-sidebar-width);
      height: calc(100vh - var(--tng-header-height));
      overflow-y: auto;
      padding: 0.75rem;
      border-right: 1px solid var(--tng-border);
      background: var(--tng-bg);
    }
    .tng-nav__heading {
      margin: 1.25rem 0.5rem 0.4rem;
      color: var(--tng-text);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.62;
    }
    .tng-nav__filter {
      position: sticky; top: -0.75rem; z-index: 1; display: block; margin: -0.75rem -0.75rem 0.5rem;
      padding: 0.75rem; background: var(--tng-bg); color: var(--tng-text-muted);
    }
    .tng-nav__filter input {
      display: block; box-sizing: border-box; width: 100%; height: 2.25rem; padding: 0 0.75rem 0 2.5rem; border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); color: var(--tng-text); font: inherit; font-size: 0.875rem; outline: none;
    }
    .tng-nav__filter tng-icon { position: absolute; z-index: 1; left: 1.6rem; top: 50%; transform: translateY(-50%); pointer-events: none; }
    .tng-nav__filter input:focus { border-color: var(--tng-primary); box-shadow: 0 0 0 3px var(--tng-focus-ring); background: var(--tng-surface); }
    .tng-nav__empty { margin: 1rem 0.5rem; color: var(--tng-text-muted); font-size: 0.875rem; }
    .tng-sidebar--rail .tng-nav__list { margin-left: 0.6rem; }
    .tng-sidebar--rail .tng-nav__label { white-space: normal; line-height: 1.3; }
    .tng-sidebar--rail .tng-nav__link { border-left: 1px solid var(--tng-border-strong); border-radius: 0 var(--tng-radius-sm) var(--tng-radius-sm) 0; padding-left: 0.9rem !important; font-size: 0.9rem; }
    .tng-sidebar--rail .tng-nav__link.is-active { border-left-color: var(--tng-primary); box-shadow: inset 2px 0 0 var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 10%, transparent); }
    .tng-sidebar--rail .tng-nav__link:hover:not(.is-active) { background: var(--tng-surface-raised); }
    .tng-nav__list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tng-nav__row {
      display: flex;
      align-items: stretch;
    }
    .tng-nav__link {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 0.6rem;
      min-width: 0;
      padding: 0.5rem 0.6rem;
      border: 0;
      border-radius: var(--tng-radius-sm);
      background: none;
      color: var(--tng-text);
      font: inherit;
      font-family: var(--tng-font);
      text-align: left;
      text-decoration: none;
      cursor: pointer;
    }
    .tng-nav__link:hover {
      background: var(--tng-surface-raised);
    }
    .tng-nav__link:focus-visible,
    .tng-nav__toggle:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-nav__link.is-active {
      background: color-mix(in srgb, var(--tng-primary) 14%, transparent);
      color: var(--tng-primary);
      font-weight: 600;
    }
    .tng-nav__label {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tng-nav__toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2rem;
      border: 0;
      border-radius: var(--tng-radius-sm);
      background: none;
      color: var(--tng-text-muted);
      cursor: pointer;
    }
    .tng-nav__badge {
      min-width: 1.25rem;
      padding: 0 0.4rem;
      border-radius: 999px;
      background: var(--tng-danger);
      color: #fff;
      font-size: 0.72rem;
      line-height: 1.25rem;
      text-align: center;
    }
    @media (max-width: 900px) {
      .tng-sidebar {
        position: fixed;
        top: var(--tng-header-height);
        bottom: 0;
        left: 0;
        z-index: 30;
        width: min(18rem, 84vw);
        height: auto;
        transform: translateX(-100%);
        transition: transform var(--tng-transition);
      }
      .tng-shell--menu-open .tng-sidebar {
        transform: none;
      }
    }
  `,
})
export class TngSidebar {
  private readonly router = inject(Router);

  /** Navigation entries, each with an optional list of children. */
  readonly items = input.required<TngNavItem[]>();
  /** Return false to hide an entry (for example when the person lacks a permission). */
  readonly visible = input<(item: TngNavItem) => boolean>(() => true);
  /** Accessible name of the navigation. */
  readonly label = input('Main navigation');
  /** Adds a search box above the list that filters entries by label and keywords. */
  readonly filterable = input(false);
  /** Placeholder of the filter box. */
  readonly filterPlaceholder = input('Filter');
  /** `rail` draws a guide line beside text-only entries, as documentation sites do. */
  readonly variant = input<'default' | 'rail'>('default');
  protected readonly query = signal('');

  private readonly url = signal(this.router.url);
  private readonly openGroups = signal<Record<string, boolean>>({});

  protected readonly entries = computed<Entry[]>(() => {
    const keep = this.visible();
    const out: Entry[] = [];
    let last: string | undefined;
    const q = this.query().trim().toLowerCase();
    for (const raw of this.items()) {
      if (q && !this.matches(raw, q)) continue;
      const item = this.prune(raw, keep);
      if (!item) continue;
      const shown = this.collapse(item);
      if (!shown) continue;
      const heading = raw.category && raw.category !== last ? raw.category : null;
      last = raw.category ?? last;
      out.push({ key: `${shown.label}|${shown.link ?? ''}`, item: shown, heading });
    }
    return out;
  });

  constructor() {
    // A group opened by hand stays open only until the person goes somewhere.
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.url.set(this.router.url);
        this.openGroups.set({});
        this.revealActive();
      });
    // a page opened by its own address (or after a reload) shows its entry too
    this.revealActive();
  }

  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** Scrolls the sidebar (not the page) so the open route's entry sits in view, centred when it was out of range. */
  private revealActive(): void {
    afterNextRender(
      () => {
        const host = this.hostEl;
        const links = host.querySelectorAll<HTMLElement>('.tng-nav__link.is-active:not(.tng-nav__group)');
        const el = links[links.length - 1] ?? host.querySelector<HTMLElement>('.tng-nav__link.is-active');
        const box = host.getBoundingClientRect();
        if (!el || box.height === 0) return; // not shown, e.g. a closed drawer on a phone
        const r = el.getBoundingClientRect();
        const margin = Math.min(48, box.height / 4);
        if (r.top >= box.top + margin && r.bottom <= box.bottom - margin) return;
        host.scrollTo({ top: host.scrollTop + (r.top - box.top) - box.height / 2 + r.height / 2, behavior: 'instant' });
      },
      { injector: this.injector },
    );
  }

  private matches(item: TngNavItem, q: string): boolean {
    const hay = `${item.label} ${item.keywords ?? ''}`.toLowerCase();
    const words = q.split(/\s+/).filter(Boolean).map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));
    return words.every((w) => hay.includes(w)) || (item.children ?? []).some((c) => this.matches(c, q));
  }

  protected pad(depth: number): number {
    return 0.6 + depth * 1.1;
  }

  protected active(link: string | undefined, exact?: boolean): boolean {
    this.url();
    if (!link) return false;
    return this.router.isActive(link, {
      paths: exact || link === '/' ? 'exact' : 'subset',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored',
    });
  }

  protected groupActive(item: TngNavItem): boolean {
    return this.active(item.link, item.exact) || (item.children ?? []).some((c) => this.groupActive(c));
  }

  protected isOpen(item: TngNavItem): boolean {
    return this.openGroups()[item.label] ?? this.groupActive(item);
  }

  protected toggle(item: TngNavItem): void {
    this.openGroups.update((g) => ({ ...g, [item.label]: !this.isOpen(item) }));
  }

  /** Drops hidden entries and children; a group left with no children and no link disappears. */
  private prune(item: TngNavItem, keep: (i: TngNavItem) => boolean): TngNavItem | null {
    if (!keep(item)) return null;
    if (!item.children) return item;
    const children = item.children.map((c) => this.prune(c, keep)).filter((c): c is TngNavItem => !!c);
    if (!children.length && (item.expandOnly || !item.link)) return null;
    return { ...item, children };
  }

  /** An expand-only heading with a single child shows that child instead. */
  private collapse(item: TngNavItem): TngNavItem | null {
    if (item.expandOnly && item.children?.length === 1 && !item.keepHeading) {
      const only = item.children[0];
      return { ...only, icon: only.icon && only.icon !== 'dot' ? only.icon : item.icon, category: item.category };
    }
    return item;
  }
}
