import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  effect,
  output,
  signal,
  TemplateRef,
  viewChild,
  viewChildren,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { tngUid } from '../overlay/overlay';
import { TngIcon } from '../shell/icon';

/**
 * Marks an `<ng-template>` inside a `<tng-tab>` as the tab's label, for an icon, a count badge or any markup.
 * The template context has `$implicit` (the tab value) and `active` (whether the tab is selected).
 * It replaces the `label` text; `label` still works when no template is given.
 *
 * @example
 * ```html
 * <tng-tab value="a"><ng-template tngTabLabel let-active="active">Inbox <span class="badge">3</span></ng-template>...</tng-tab>
 * ```
 */
@Directive({ selector: 'ng-template[tngTabLabel]' })
export class TngTabLabel {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Marks an `<ng-template>` inside a `<tng-tab>` as the tab's lazy content: it is created when the tab is first opened,
 * not with the page. Use it for heavy panels (grids, charts, editors). Without it the tab's plain content is built up front.
 *
 * @example
 * ```html
 * <tng-tab value="log" label="Log"><ng-template tngTabContent><app-log /></ng-template></tng-tab>
 * ```
 */
@Directive({ selector: 'ng-template[tngTabContent]' })
export class TngTabContent {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * One tab. Its content is the tab's panel and shows while the tab is selected.
 *
 * @example
 * ```html
 * <tng-tab value="c" label="Disabled" [disabled]="true">...</tng-tab>
 * ```
 */
@Component({
  selector: 'tng-tab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-template><ng-content /></ng-template>',
})
export class TngTab<T extends string | number = string | number> {
  /** Identifier of the tab, used to match the active value. */
  readonly value = input.required<T>();
  /** Text shown on the tab button. */
  readonly label = input('');
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** A small count or text shown after the label as a bubble, for example `3` or `New`. `0` is shown; `null`, `undefined` and an empty string show nothing. */
  readonly badge = input<string | number | null | undefined>();
  /** A `tng-icon` name drawn before the label; empty (default) shows none. */
  readonly icon = input('');
  /** Router commands (a URL string or an array) that make this tab a link: the tab is an `<a>` that navigates, and it is the active tab while the router URL is at or below that link. Such a tab has no panel of its own: put a `<router-outlet>` or your own content below the strip. */
  readonly link = input<string | readonly unknown[] | null | undefined>();
  /** Custom label template (`<ng-template tngTabLabel>`); replaces `label` when present. */
  readonly labelTpl = contentChild(TngTabLabel);
  /** Lazy content (`<ng-template tngTabContent>`); built when the tab is first opened. */
  readonly lazyTpl = contentChild(TngTabContent);
  readonly template = viewChild.required(TemplateRef);
  /** The template the tabs component draws as this tab's panel. */
  readonly body = computed(() => this.lazyTpl()?.template ?? this.template());
}

/**
 * Tabs with a header strip and one visible panel. A tab's label can be markup (an icon, a count badge): put an `<ng-template tngTabLabel>` inside the
 * `tng-tab`; its context has `$implicit` (the tab value) and `active`.
 *
 *     <tng-tabs [(value)]="tab"><tng-tab value="a" label="First">...</tng-tab></tng-tabs>
 *
 * @example
 * ```html
 * <tng-tabs [(value)]="tab">
 *   <tng-tab value="a" label="Overview"><p>Overview content.</p></tng-tab>
 *   <tng-tab value="b" label="Activity"><p>Activity content.</p></tng-tab>
 *   <tng-tab value="c" label="Disabled" [disabled]="true">...</tng-tab>
 * </tng-tabs>
 * ```
 */
@Component({
  selector: 'tng-tabs',
  imports: [NgTemplateOutlet, TngIcon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './tabs.scss',
  host: {
    class: 'tng-tabs',
    '[class.tng-tabs--vertical]': "orientation() === 'vertical'",
    '[class.tng-tabs--pill]': "variant() === 'pill'",
  },
  template: `
    @if (!hideHeader()) {
    <div #strip class="tng-tabs__strip" role="tablist" [attr.aria-orientation]="orientation()" (keydown)="onKey($event)">
      @for (t of tabs(); track t.value(); let i = $index) {
        @if (t.link() && !t.disabled()) {
          <a
            #btn
            role="tab"
            class="tng-tabs__tab"
            [class.tng-tabs__tab--active]="i === activeIndex()"
            [attr.id]="uid + '-tab-' + i"
            [attr.aria-selected]="i === activeIndex()"
            [attr.aria-current]="i === activeIndex() ? 'page' : null"
            [attr.tabindex]="i === activeIndex() ? 0 : -1"
            [routerLink]="t.link()!"
            (click)="select(i, false)"
          >
            <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ t: t, i: i }" />
          </a>
        } @else {
          <button
            #btn
            type="button"
            role="tab"
            class="tng-tabs__tab"
            [class.tng-tabs__tab--active]="i === activeIndex()"
            [attr.id]="uid + '-tab-' + i"
            [attr.aria-selected]="i === activeIndex()"
            [attr.aria-controls]="!hidePanels() && !t.link() && (keepAlive() || i === activeIndex()) ? panelId(i) : null"
            [attr.tabindex]="i === activeIndex() ? 0 : -1"
            [disabled]="t.disabled()"
            (click)="select(i)"
          >
            <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ t: t, i: i }" />
          </button>
        }
      }
    </div>
    }
    <ng-template #content let-t="t" let-i="i">
      @if (t.labelTpl(); as lt) {
        <span class="tng-tabs__tab-label"><ng-container [ngTemplateOutlet]="lt.template" [ngTemplateOutletContext]="{ $implicit: t.value(), active: i === activeIndex() }" /></span>
      } @else {
        @if (t.icon()) {
          <tng-icon class="tng-tabs__icon" [name]="t.icon()" />
        }
        {{ t.label() }}
        @if (hasBadge(t)) {
          <span class="tng-tabs__badge">{{ t.badge() }}</span>
        }
      }
    </ng-template>
    @if (!hidePanels()) {
      @if (keepAlive()) {
        @for (t of tabs(); track t.value(); let i = $index) {
          @if (!t.link() && (i === activeIndex() || visited().has(t.value()))) {
            <div class="tng-tabs__panel" role="tabpanel" [hidden]="i !== activeIndex()" [attr.id]="panelId(i)" [attr.aria-labelledby]="hideHeader() ? null : uid + '-tab-' + i">
              <ng-container [ngTemplateOutlet]="t.body()" />
            </div>
          }
        }
      } @else if (active(); as a) {
        @if (!a.link()) {
        <div class="tng-tabs__panel" role="tabpanel" [attr.id]="panelId(activeIndex())" [attr.aria-labelledby]="hideHeader() ? null : uid + '-tab-' + activeIndex()">
          <ng-container [ngTemplateOutlet]="a.body()" />
        </div>
        }
      }
    }
  `,
})
export class TngTabs<T extends string | number = string | number> {
  protected readonly uid = tngUid('tng-tabs');

  /** The selected tab's `value`. Defaults to the first tab. The type follows what you bind, for example a union of strings. */
  readonly value = model<T | undefined>();
  /** Hides the tab strip, for when something else sets `value`. Defaults to `false`. */
  readonly hideHeader = input(false, { transform: booleanAttribute });
  /** Draws only the strip and no panels, for tabs that filter one list that sits elsewhere; read `value` or `(changed)`. Defaults to `false`. */
  readonly hidePanels = input(false, { transform: booleanAttribute });
  /** Keeps a panel alive after its tab was opened (it is hidden, not destroyed), so half-typed input and scroll positions survive a tab switch. Defaults to `false`. */
  readonly keepAlive = input(false, { transform: booleanAttribute });
  /** Look of the strip: `underline` (default) or `pill` (a filled rounded tab for the active one). */
  readonly variant = input<'underline' | 'pill'>('underline');
  /** `horizontal` (default) puts the strip above the panel; `vertical` puts it at the start, beside the panel, and moves between tabs with Up and Down. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Emits the new active tab value when the user selects a tab. */
  readonly changed = output<T>();

  protected readonly tabs = contentChildren<TngTab<T>>(forwardRef(() => TngTab) as never);
  protected readonly visited = signal<ReadonlySet<T>>(new Set());
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');
  private readonly buttons = viewChildren<ElementRef<HTMLElement>>('btn');
  private readonly router = inject(Router, { optional: true });
  /** The router URL, kept so that the tab of a link follows navigation. */
  private readonly url = signal(this.router?.url ?? '');

  protected panelId(i: number): string {
    return this.keepAlive() ? `${this.uid}-panel-${i}` : `${this.uid}-panel`;
  }

  protected hasBadge(t: TngTab<T>): boolean {
    const b = t.badge();
    return b !== null && b !== undefined && b !== '';
  }

  constructor() {
    this.router?.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.url.set(this.router!.url));
    effect(() => {
      if (!this.keepAlive()) return;
      const a = this.active();
      if (a) {
        const v = a.value();
        if (!this.visited().has(v)) this.visited.update((s) => new Set(s).add(v));
      }
    });
    // Keeps the active tab inside the scrolled strip (phones). Scrolls the strip only, never the page.
    afterRenderEffect(() => {
      const strip = this.strip()?.nativeElement;
      const btn = this.buttons()[this.activeIndex()]?.nativeElement;
      if (!strip || !btn) return;
      const s = strip.getBoundingClientRect();
      const b = btn.getBoundingClientRect();
      if (b.left < s.left) strip.scrollLeft += b.left - s.left;
      else if (b.right > s.right) strip.scrollLeft += b.right - s.right;
    });
  }

  /** The index of the first link tab whose link the router is at or below, or -1. */
  private readonly linkIndex = computed(() => {
    const router = this.router;
    if (!router) return -1;
    this.url();
    return this.tabs().findIndex((t) => {
      const l = t.link();
      if (!l || t.disabled()) return false;
      try {
        return router.isActive(typeof l === 'string' ? router.parseUrl(l) : router.createUrlTree(l as unknown[]), { paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' });
      } catch {
        return false;
      }
    });
  });

  protected readonly activeIndex = computed(() => {
    const tabs = this.tabs();
    const li = this.linkIndex();
    if (li >= 0) return li;
    const v = this.value();
    const i = v === undefined ? -1 : tabs.findIndex((t) => t.value() === v);
    if (i >= 0) return i;
    const first = tabs.findIndex((t) => !t.disabled());
    return first;
  });
  protected readonly active = computed(() => this.tabs()[this.activeIndex()]);

  protected select(i: number, navigate = true): void {
    const t = this.tabs()[i];
    if (!t || t.disabled() || i === this.activeIndex()) return;
    this.value.set(t.value());
    this.changed.emit(t.value());
    const l = t.link();
    if (navigate && l && this.router) void (typeof l === 'string' ? this.router.navigateByUrl(l) : this.router.navigate(l as unknown[]));
  }

  protected onKey(e: KeyboardEvent): void {
    const next = this.orientation() === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    const prev = this.orientation() === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
    if (![next, prev, 'Home', 'End'].includes(e.key)) return;
    const tabs = this.tabs();
    const enabled = tabs.map((t, i) => (t.disabled() ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    e.preventDefault();
    const pos = enabled.indexOf(this.activeIndex());
    const nextPos =
      e.key === 'Home' ? 0 : e.key === 'End' ? enabled.length - 1 : (pos + (e.key === next ? 1 : -1) + enabled.length) % enabled.length;
    const i = enabled[nextPos];
    this.select(i);
    this.buttons()[i]?.nativeElement.focus();
  }
}
