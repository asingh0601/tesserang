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
import { tngUid } from '../overlay/overlay';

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
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './tabs.scss',
  host: { class: 'tng-tabs' },
  template: `
    @if (!hideHeader()) {
    <div #strip class="tng-tabs__strip" role="tablist" [attr.aria-orientation]="'horizontal'" (keydown)="onKey($event)">
      @for (t of tabs(); track t.value(); let i = $index) {
        <button
          #btn
          type="button"
          role="tab"
          class="tng-tabs__tab"
          [class.tng-tabs__tab--active]="i === activeIndex()"
          [attr.id]="uid + '-tab-' + i"
          [attr.aria-selected]="i === activeIndex()"
          [attr.aria-controls]="!hidePanels() && (keepAlive() || i === activeIndex()) ? panelId(i) : null"
          [attr.tabindex]="i === activeIndex() ? 0 : -1"
          [disabled]="t.disabled()"
          (click)="select(i)"
        >
          @if (t.labelTpl(); as lt) {
            <span class="tng-tabs__tab-label"><ng-container [ngTemplateOutlet]="lt.template" [ngTemplateOutletContext]="{ $implicit: t.value(), active: i === activeIndex() }" /></span>
          } @else {
            {{ t.label() }}
          }
        </button>
      }
    </div>
    }
    @if (!hidePanels()) {
      @if (keepAlive()) {
        @for (t of tabs(); track t.value(); let i = $index) {
          @if (i === activeIndex() || visited().has(t.value())) {
            <div class="tng-tabs__panel" role="tabpanel" [hidden]="i !== activeIndex()" [attr.id]="panelId(i)" [attr.aria-labelledby]="hideHeader() ? null : uid + '-tab-' + i">
              <ng-container [ngTemplateOutlet]="t.body()" />
            </div>
          }
        }
      } @else if (active(); as a) {
        <div class="tng-tabs__panel" role="tabpanel" [attr.id]="panelId(activeIndex())" [attr.aria-labelledby]="hideHeader() ? null : uid + '-tab-' + activeIndex()">
          <ng-container [ngTemplateOutlet]="a.body()" />
        </div>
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
  /** Emits the new active tab value when the user selects a tab. */
  readonly changed = output<T>();

  protected readonly tabs = contentChildren<TngTab<T>>(forwardRef(() => TngTab) as never);
  protected readonly visited = signal<ReadonlySet<T>>(new Set());
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('btn');

  protected panelId(i: number): string {
    return this.keepAlive() ? `${this.uid}-panel-${i}` : `${this.uid}-panel`;
  }

  constructor() {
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

  protected readonly activeIndex = computed(() => {
    const tabs = this.tabs();
    const v = this.value();
    const i = v === undefined ? -1 : tabs.findIndex((t) => t.value() === v);
    if (i >= 0) return i;
    const first = tabs.findIndex((t) => !t.disabled());
    return first;
  });
  protected readonly active = computed(() => this.tabs()[this.activeIndex()]);

  protected select(i: number): void {
    const t = this.tabs()[i];
    if (!t || t.disabled() || i === this.activeIndex()) return;
    this.value.set(t.value());
    this.changed.emit(t.value());
  }

  protected onKey(e: KeyboardEvent): void {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const tabs = this.tabs();
    const enabled = tabs.map((t, i) => (t.disabled() ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    e.preventDefault();
    const pos = enabled.indexOf(this.activeIndex());
    const nextPos =
      e.key === 'Home' ? 0 : e.key === 'End' ? enabled.length - 1 : (pos + (e.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length;
    const i = enabled[nextPos];
    this.select(i);
    this.buttons()[i]?.nativeElement.focus();
  }
}
