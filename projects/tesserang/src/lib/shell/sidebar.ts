import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, effect, ElementRef, Injector, input, model, output, PLATFORM_ID, signal, TemplateRef, ViewEncapsulation } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TngTextPipe } from '../i18n/i18n';
import { TngIcon } from './icon';
import { TngAppShell } from './app-shell';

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
  /** An address outside the app (or any plain address). Drawn as a normal `<a href>`, not a router link. */
  href?: string;
  /** Where `href` opens, for example `_blank` (adds `rel="noopener noreferrer"`). */
  target?: string;
  /** Shown greyed out and not clickable (`aria-disabled`). */
  disabled?: boolean;
  /** Tooltip. In the collapsed icon rail the label is the tooltip when this is not set. */
  title?: string;
  /** Colour of the badge: `danger` (default), `primary`, `info`, `success`, `warning` or `neutral`. */
  badgeTone?: 'danger' | 'primary' | 'info' | 'success' | 'warning' | 'neutral';
  /** Spoken name of the badge, for example "3 unread". */
  badgeLabel?: string;
  /** Draws a small arrow-up-right mark after the label. Default: on for `href` entries that open in a new tab (`target="_blank"`). */
  external?: boolean;
  /** Stable hook rendered as `data-nav-id` on the link, for tours and tests. */
  id?: string;
}

/** Context of the `#item` template of `tng-sidebar`. */
export interface TngSidebarItemContext {
  $implicit: TngNavItem;
  item: TngNavItem;
  depth: number;
  /** True when this entry is the open page. */
  active: boolean;
  /** True while the sidebar is the collapsed icon rail. */
  collapsed: boolean;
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
  host: {
    class: 'tng-sidebar',
    '[class.tng-sidebar--rail]': "variant() === 'rail'",
    '[class.tng-sidebar--collapsed]': 'collapsed() && !peek()',
    '[class.tng-sidebar--peek]': 'peek()',
    '[class.tng-sidebar--drawer]': 'shell?.compact()',
    '(mouseenter)': 'hover(true)',
    '(mouseleave)': 'hover(false)',
    '(focusin)': 'hover(true)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <div class="tng-sidebar__brand"><ng-content select="[brand]" /></div>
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

    <ng-template #content let-item let-depth="depth">
      @if (itemTpl(); as tpl) {
        <ng-container *ngTemplateOutlet="tpl; context: { $implicit: item, item: item, depth: depth, active: groupActive(item), collapsed: collapsed() }" />
      } @else {
        @if (item.icon ?? (depth ? 'dot' : undefined); as ic) {
          <tng-icon [name]="ic" />
        }
        <span class="tng-nav__label">{{ item.label }}</span>
        @if (item.external ?? (!!item.href && item.target === '_blank')) {
          <svg class="tng-nav__ext" viewBox="0 0 16 16" aria-hidden="true" width="10" height="10"><path d="M5 11l6-6M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        }
        @if (item.badge !== undefined && item.badge !== '') {
          <span class="tng-nav__badge" [class]="'tng-nav__badge tng-nav__badge--' + (item.badgeTone ?? 'danger')" [attr.aria-label]="item.badgeLabel ?? null">{{ item.badge }}</span>
        }
      }
    </ng-template>

    <ng-template #node let-item let-depth="depth">
      @if (item.children?.length) {
        <div class="tng-nav__row">
          @if (item.link && !item.expandOnly) {
            <a class="tng-nav__link" [attr.data-nav-id]="item.id ?? null" [class.is-active]="active(item.link, item.exact)" [routerLink]="item.link" [style.padding-left.rem]="pad(depth)" [attr.title]="tip(item)" [attr.aria-label]="collapsed() ? item.label : null" (click)="itemClicked.emit(item)">
              <ng-container *ngTemplateOutlet="content; context: { $implicit: item, depth: depth }" />
            </a>
            <button type="button" class="tng-nav__toggle" [attr.aria-expanded]="isOpen(item)" [attr.aria-label]="item.label" (click)="toggle(item)">
              <tng-icon [name]="isOpen(item) ? 'chevron-down' : 'chevron-right'" />
            </button>
          } @else {
            <button type="button" class="tng-nav__link tng-nav__group" [attr.data-nav-id]="item.id ?? null" [class.is-active]="groupActive(item)" [attr.aria-expanded]="isOpen(item)" [style.padding-left.rem]="pad(depth)" [attr.title]="tip(item)" [attr.aria-label]="collapsed() ? item.label : null" (click)="toggle(item)">
              <ng-container *ngTemplateOutlet="content; context: { $implicit: item, depth: depth }" />
              <tng-icon class="tng-nav__chev" [name]="isOpen(item) ? 'chevron-down' : 'chevron-right'" />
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
      } @else if (item.href && !item.disabled) {
        <a class="tng-nav__link" [attr.data-nav-id]="item.id ?? null" [href]="item.href" [attr.target]="item.target ?? null" [attr.rel]="item.target === '_blank' ? 'noopener noreferrer' : null" [style.padding-left.rem]="pad(depth)" [attr.title]="tip(item)" [attr.aria-label]="collapsed() ? item.label : null" (click)="itemClicked.emit(item)">
          <ng-container *ngTemplateOutlet="content; context: { $implicit: item, depth: depth }" />
        </a>
      } @else if (item.disabled) {
        <span class="tng-nav__link is-disabled" role="link" aria-disabled="true" [style.padding-left.rem]="pad(depth)" [attr.title]="tip(item)" [attr.aria-label]="collapsed() ? item.label : null">
          <ng-container *ngTemplateOutlet="content; context: { $implicit: item, depth: depth }" />
        </span>
      } @else {
        <a class="tng-nav__link" [attr.data-nav-id]="item.id ?? null" [class.is-active]="active(item.link, item.exact)" [routerLink]="item.link" [style.padding-left.rem]="pad(depth)" [attr.title]="tip(item)" [attr.aria-label]="collapsed() ? item.label : null" [attr.aria-current]="active(item.link, item.exact) ? 'page' : null" (click)="itemClicked.emit(item)">
          <ng-container *ngTemplateOutlet="content; context: { $implicit: item, depth: depth }" />
        </a>
      }
    </ng-template>

    <div class="tng-sidebar__footer"><ng-content select="[footer]" /></div>
    @if (collapsible()) {
      <button type="button" class="tng-nav__collapse" [attr.aria-pressed]="collapsed()" [attr.aria-label]="(collapsed() ? 'Expand sidebar' : 'Collapse sidebar') | tngText: (collapsed() ? 'tng.sidebar.expand' : 'tng.sidebar.collapse') : (collapsed() ? 'Expand sidebar' : 'Collapse sidebar')" (click)="toggleCollapsed()">
        <tng-icon [name]="collapsed() ? 'chevrons-right' : 'chevrons-left'" />
      </button>
    }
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
      height: calc(100dvh - var(--tng-header-height));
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
    .tng-nav__link.is-disabled { opacity: 0.5; cursor: not-allowed; }
    .tng-nav__link.is-disabled:hover { background: none; }
    .tng-nav__collapse {
      position: sticky; bottom: -0.75rem; display: flex; align-items: center; justify-content: center; width: 100%; margin-top: 0.75rem; padding: 0.5rem;
      border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-bg); color: var(--tng-text-muted); cursor: pointer;
    }
    .tng-nav__collapse:hover { background: var(--tng-surface-raised); color: var(--tng-text); }
    .tng-nav__collapse:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .tng-sidebar { transition: width var(--tng-transition); }
    .tng-nav__badge--primary { background: var(--tng-primary); color: var(--tng-on-primary); }
    .tng-nav__badge--success { background: var(--tng-success); }
    .tng-nav__badge--warning { background: var(--tng-warning); }
    .tng-nav__badge--info { background: var(--tng-info); }
    .tng-nav__badge--neutral { background: var(--tng-text-subtle); }
    .tng-nav__ext { flex: none; margin-left: -0.15rem; opacity: 0.7; }
    .tng-sidebar__brand { position: sticky; top: -0.75rem; z-index: 2; display: flex; align-items: center; box-sizing: border-box; height: var(--tng-header-height); margin: -0.75rem -0.75rem 0.5rem; padding: 0 0.75rem; border-bottom: 1px solid var(--tng-border); background: var(--tng-bg); }
    .tng-sidebar__brand:empty { display: none; }
    .tng-sidebar__footer { position: sticky; bottom: -0.75rem; z-index: 2; margin: 0.75rem -0.75rem -0.75rem; padding: 0.75rem; border-top: 1px solid var(--tng-border); background: var(--tng-bg); }
    .tng-sidebar__footer:empty { display: none; }
    .tng-shell--sidebar-first .tng-sidebar { top: 0; height: 100vh; height: 100dvh; }
    .tng-shell--sidebar-first .tng-sidebar--drawer { top: 0; }
    .tng-sidebar--peek { position: sticky; z-index: calc(var(--tng-z-drawer, 30) + 1); width: var(--tng-sidebar-width); margin-right: calc(var(--tng-sidebar-collapsed-width, 4rem) - var(--tng-sidebar-width)); box-shadow: var(--tng-shadow-lg); }
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) { width: var(--tng-sidebar-collapsed-width, 4rem); padding-inline: 0.5rem; overflow-x: hidden; }
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__label,
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__badge,
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__ext,
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__chev,
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__toggle,
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__filter,
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__list--sub,
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__empty { display: none; }
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__link { justify-content: center; padding-inline: 0 !important; }
    .tng-sidebar--collapsed:not(.tng-sidebar--drawer) .tng-nav__heading { height: 1px; margin: 0.75rem 0.5rem; padding: 0; overflow: hidden; background: var(--tng-border); font-size: 0; opacity: 1; }
    .tng-sidebar--drawer .tng-nav__collapse { display: none; }
    .tng-sidebar--drawer {
      position: fixed;
      top: var(--tng-header-height);
      bottom: 0;
      left: 0;
      z-index: var(--tng-z-drawer, 30);
      width: min(18rem, 84vw);
      height: auto;
      transform: translateX(-100%);
      transition: transform var(--tng-transition);
    }
    .tng-shell--menu-open .tng-sidebar--drawer {
      transform: none;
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
  /**
   * The collapsed icon rail: only icons show (the label becomes the tooltip) and the sidebar narrows to `--tng-sidebar-collapsed-width` (4rem).
   * Two way bindable. On a phone the sidebar is a drawer and ignores this.
   */
  readonly collapsed = model(false);
  /** Shows a button at the bottom that collapses and expands the sidebar. */
  readonly collapsible = input(false);
  /** Remembers the collapsed state in this browser under `tng-sidebar:<key>`. Leave empty to not remember it. */
  readonly persistKey = input<string | null>(null);
  /** Labels of the groups that are open. Two way bindable: bind it to open or close groups from outside, and read it to see what the person opened. */
  readonly expanded = model<string[]>([]);
  /** Emits when a group is opened or closed by the person. */
  readonly groupToggled = output<{ item: TngNavItem; open: boolean }>();
  /** Emits the entry a person clicked (links, external links and groups with a link). */
  readonly itemClicked = output<TngNavItem>();
  /** `#item` template that draws the inside of every entry (icon, label, badge): context `$implicit`/`item`, `depth`, `active`, `collapsed`. The link, its active style and the groups stay. */
  protected readonly itemTpl = contentChild<TemplateRef<TngSidebarItemContext>>('item');
  protected readonly query = signal('');

  protected readonly shell = inject(TngAppShell, { optional: true });
  /** With `collapsed`: the rail opens over the content while the pointer or keyboard focus is on it, and closes again after (nothing is pushed aside). */
  readonly expandOnHover = input(false, { transform: booleanAttribute });
  /** True while the collapsed rail is temporarily open because of `expandOnHover`. */
  protected readonly peek = signal(false);
  protected hover(on: boolean): void {
    this.peek.set(on && this.expandOnHover() && this.collapsed() && !this.shell?.compact());
  }
  protected onFocusOut(e: FocusEvent): void {
    if (!(e.relatedTarget instanceof Node) || !(e.currentTarget as HTMLElement).contains(e.relatedTarget)) this.peek.set(false);
  }

  private readonly url = signal(this.router.url);
  private readonly openGroups = signal<Record<string, boolean>>({});
  private readonly handOpened = new Set<string>();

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
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (!(e instanceof NavigationEnd)) return;
      {
        this.url.set(this.router.url);
        this.openGroups.set({});
        // groups the person opened by hand close again; the ones the app put in `expanded` stay
        if (this.handOpened.size) this.expanded.update((list) => list.filter((l) => !this.handOpened.has(l)));
        this.handOpened.clear();
        this.revealActive();
      }
    });
    // a page opened by its own address (or after a reload) shows its entry too
    this.revealActive();
    // the collapsed state is restored after the first render (never during it, so server and browser HTML agree) and written on every change
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    let restored = false;
    afterNextRender(() => {
      const key = this.persistKey();
      if (key) {
        try {
          const v = localStorage.getItem(`tng-sidebar:${key}`);
          if (v === '1' || v === '0') this.collapsed.set(v === '1');
        } catch {
          // storage can be blocked
        }
      }
      restored = true;
    });
    effect(() => {
      const key = this.persistKey();
      const value = this.collapsed();
      if (!browser || !restored || !key) return;
      try {
        localStorage.setItem(`tng-sidebar:${key}`, value ? '1' : '0');
      } catch {
        // ignore
      }
    });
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
    return this.openGroups()[item.label] ?? (this.expanded().includes(item.label) || this.groupActive(item));
  }

  protected toggle(item: TngNavItem): void {
    // a group cannot show its children in the icon rail: open the sidebar first
    if (this.collapsed() && !this.isOpen(item)) this.collapsed.set(false);
    this.setGroupOpen(item.label, !this.isOpen(item), item);
  }

  /** Opens or closes the group with this label. */
  setGroupOpen(label: string, open: boolean, item?: TngNavItem): void {
    this.openGroups.update((g) => ({ ...g, [label]: open }));
    if (open && !this.expanded().includes(label)) this.handOpened.add(label);
    else this.handOpened.delete(label);
    this.expanded.update((list) => (open ? (list.includes(label) ? list : [...list, label]) : list.filter((l) => l !== label)));
    this.groupToggled.emit({ item: item ?? this.find(label) ?? { label }, open });
  }

  /** Opens every group. */
  expandAll(): void {
    this.expanded.set(this.groupLabels());
    this.openGroups.set(Object.fromEntries(this.groupLabels().map((l) => [l, true])));
  }

  /** Closes every group, the one holding the open page as well. */
  collapseAll(): void {
    this.expanded.set([]);
    this.openGroups.set(Object.fromEntries(this.groupLabels().map((l) => [l, false])));
  }

  /** Narrows the sidebar to the icon rail, or widens it again. */
  toggleCollapsed(): void {
    this.collapsed.update((v) => !v);
  }

  protected tip(item: TngNavItem): string | null {
    return item.title ?? (this.collapsed() ? item.label : null);
  }

  private groupLabels(): string[] {
    const out: string[] = [];
    const walk = (list: TngNavItem[]) => list.forEach((i) => { if (i.children?.length) { out.push(i.label); walk(i.children); } });
    walk(this.items());
    return out;
  }

  private find(label: string): TngNavItem | undefined {
    const walk = (list: TngNavItem[]): TngNavItem | undefined => {
      for (const i of list) {
        if (i.label === label) return i;
        const f = i.children && walk(i.children);
        if (f) return f;
      }
      return undefined;
    };
    return walk(this.items());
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
