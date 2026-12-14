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
  output,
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
export class TngTab {
  /** Identifier of the tab, used to match the active value. */
  readonly value = input.required<string | number>();
  /** Text shown on the tab button. */
  readonly label = input('');
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Custom label template (`<ng-template tngTabLabel>`); replaces `label` when present. */
  readonly labelTpl = contentChild(TngTabLabel);
  readonly template = viewChild.required(TemplateRef);
}

/**
 * Tabs with a header strip and one visible panel.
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
          [attr.aria-controls]="i === activeIndex() ? uid + '-panel' : null"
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
    @if (active(); as a) {
      <div class="tng-tabs__panel" role="tabpanel" [attr.id]="uid + '-panel'" [attr.aria-labelledby]="hideHeader() ? null : uid + '-tab-' + activeIndex()">
        <ng-container [ngTemplateOutlet]="a.template()" />
      </div>
    }
  `,
})
export class TngTabs {
  protected readonly uid = tngUid('tng-tabs');

  /** The selected tab's `value`. Defaults to the first tab. */
  readonly value = model<string | number | undefined>();
  /** Hides the tab strip, for when something else sets `value`. Defaults to `false`. */
  readonly hideHeader = input(false, { transform: booleanAttribute });
  /** Emits the new active tab value when the user selects a tab. */
  readonly changed = output<string | number>();

  protected readonly tabs = contentChildren(forwardRef(() => TngTab));
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('btn');

  constructor() {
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
