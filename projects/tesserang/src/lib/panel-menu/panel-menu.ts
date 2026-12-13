import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TngMenuItem } from '../menu/menu';
import { TngIcon } from '../shell/icon';
import { tngSafeUrl } from '../menu/safe-url';

/**
 * A stacked menu whose entries expand in place to show their children, to any depth. Fits sidebars.
 * `expanded` holds the open items (by reference). Up and Down walk the visible rows, Right opens a
 * branch or enters it, Left closes it or goes to the parent, Enter and Space activate.
 *
 *     <tng-panel-menu [items]="items" [(expanded)]="open" />
 *
 * @example
 * ```html
 * <tng-panel-menu [items]="items" [(expanded)]="open" ariaLabel="Navigation" />
 * ```
 */
@Component({
  selector: 'tng-panel-menu',
  imports: [NgTemplateOutlet, TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './panel-menu.scss',
  host: { class: 'tng-panel-menu' },
  template: `
    <ul class="tng-panel-menu__list" role="tree" [attr.aria-label]="ariaLabel() || null">
      <ng-container *ngTemplateOutlet="nodes; context: { $implicit: items(), depth: 0, anc: [] }" />
    </ul>

    <ng-template #nodes let-entries let-depth="depth" let-anc="anc">
      @for (it of entries; track $index) {
        @if (it.visible !== false) {
          @if (it.separator) {
            <li class="tng-panel-menu__sep" role="separator"></li>
          } @else {
            <li
              class="tng-panel-menu__node"
              [class.tng-panel-menu__node--top]="depth === 0"
              role="treeitem"
              [attr.aria-expanded]="it.items ? isOpen(it) : null"
              [attr.aria-disabled]="it.disabled || null"
              [attr.aria-level]="depth + 1"
            >
              @if (safeUrl(it.url) && !it.items && !it.disabled) {
                <a
                  class="tng-panel-menu__row"
                  [style.padding-inline-start.rem]="0.75 + depth * 1"
                  [attr.href]="safeUrl(it.url)"
                  [attr.target]="it.target || null"
                  [attr.rel]="it.target === '_blank' ? 'noopener noreferrer' : null"
                  [tabindex]="isStop(it) ? 0 : -1"
                  (click)="activate($event, it)"
                  (keydown)="onKey($event, it)"
                  (focus)="tabStop.set(it)"
                >
                  <ng-container *ngTemplateOutlet="content; context: { $implicit: it }" />
                </a>
              } @else {
                <button
                  type="button"
                  class="tng-panel-menu__row"
                  [class.tng-panel-menu__row--open]="isOpen(it)"
                  [class.tng-panel-menu__row--danger]="it.danger"
                  [style.padding-inline-start.rem]="0.75 + depth * 1"
                  [disabled]="it.disabled"
                  [tabindex]="isStop(it) ? 0 : -1"
                  (click)="activate($event, it)"
                  (keydown)="onKey($event, it)"
                  (focus)="tabStop.set(it)"
                >
                  <ng-container *ngTemplateOutlet="content; context: { $implicit: it }" />
                </button>
              }
              @if (it.items && isOpen(it) && !anc.includes(it)) {
                <ul class="tng-panel-menu__group" role="group">
                  <ng-container *ngTemplateOutlet="nodes; context: { $implicit: it.items, depth: depth + 1, anc: anc.concat([it]) }" />
                </ul>
              }
            </li>
          }
        }
      }
    </ng-template>

    <ng-template #content let-it>
      <span class="tng-panel-menu__icon">
        @if (it.icon) {
          <tng-icon [name]="it.icon" />
        }
      </span>
      <span class="tng-panel-menu__label">{{ it.label }}</span>
      @if (it.items) {
        <svg class="tng-panel-menu__chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      }
    </ng-template>
  `,
})
export class TngPanelMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Menu entries, each with an optional list of nested items. */
  readonly items = input<TngMenuItem[]>([]);
  /** The items that are open. */
  readonly expanded = model<TngMenuItem[]>([]);
  /** Allow several branches open at the same level. Default true. */
  readonly multiple = input(true, { transform: booleanAttribute });
  /** Accessible name of the menu. */
  readonly ariaLabel = input<string>();
  /** A leaf item was chosen. */
  readonly itemSelected = output<TngMenuItem>();

  protected readonly tabStop = signal<TngMenuItem | null>(null);

  /** The row that is the single tab stop: the last focused one while it is still visible, else the first. */
  private readonly stop = computed(() => {
    const rows: TngMenuItem[] = [];
    const walk = (list: TngMenuItem[], anc: TngMenuItem[]) => {
      for (const x of list ?? []) {
        if (x.separator || x.visible === false) continue;
        if (!x.disabled) rows.push(x);
        // `anc` stops a cyclic model (an item that contains itself) from recursing forever.
        if (x.items && this.expanded().includes(x) && !anc.includes(x)) walk(x.items, [...anc, x]);
      }
    };
    walk(this.items(), []);
    const t = this.tabStop();
    return t && rows.includes(t) ? t : (rows[0] ?? null);
  });

  protected safeUrl(u?: string): string | null {
    return tngSafeUrl(u);
  }

  protected isStop(it: TngMenuItem): boolean {
    return this.stop() === it;
  }

  protected isOpen(it: TngMenuItem): boolean {
    return this.expanded().includes(it);
  }

  /** Opens or closes a branch. */
  toggle(it: TngMenuItem, open = !this.isOpen(it)): void {
    const cur = this.expanded();
    if (!open) {
      if (cur.includes(it)) this.expanded.set(cur.filter((x) => x !== it));
      return;
    }
    if (cur.includes(it)) return;
    if (this.multiple()) {
      this.expanded.set([...cur, it]);
      return;
    }
    const siblings = this.siblingsOf(it, this.items());
    this.expanded.set([...cur.filter((x) => !siblings.includes(x)), it]);
  }

  private siblingsOf(it: TngMenuItem, list: TngMenuItem[]): TngMenuItem[] {
    if (list.includes(it)) return list;
    for (const x of list) {
      const r = x.items ? this.siblingsOf(it, x.items) : [];
      if (r.length) return r;
    }
    return [];
  }

  protected activate(e: Event, it: TngMenuItem): void {
    if (it.disabled) {
      e.preventDefault();
      return;
    }
    if (it.items) {
      this.toggle(it);
      return;
    }
    it.command?.({ originalEvent: e, item: it });
    this.itemSelected.emit(it);
  }

  private rows(): HTMLElement[] {
    return Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-panel-menu__row:not(:disabled)'),
    );
  }

  protected onKey(e: KeyboardEvent, it: TngMenuItem): void {
    const el = e.currentTarget as HTMLElement;
    const rows = this.rows();
    const i = rows.indexOf(el);
    const go = (n: number) => {
      e.preventDefault();
      rows[Math.max(0, Math.min(rows.length - 1, n))]?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
        return go(i + 1);
      case 'ArrowUp':
        return go(i - 1);
      case 'Home':
        return go(0);
      case 'End':
        return go(rows.length - 1);
      case 'ArrowRight':
        if (it.items) {
          e.preventDefault();
          if (!this.isOpen(it)) this.toggle(it, true);
          else go(i + 1);
        }
        return;
      case 'ArrowLeft':
        if (it.items && this.isOpen(it)) {
          e.preventDefault();
          this.toggle(it, false);
        } else {
          const group = el.closest('li')?.parentElement;
          const parentRow = group?.closest('li')?.querySelector<HTMLElement>(':scope > .tng-panel-menu__row');
          if (group?.getAttribute('role') === 'group' && parentRow) {
            e.preventDefault();
            parentRow.focus();
          }
        }
        return;
      case '*':
        e.preventDefault();
        this.expanded.set(this.allBranches(this.items()));
        return;
    }
  }

  private allBranches(list: TngMenuItem[], anc: TngMenuItem[] = []): TngMenuItem[] {
    return (list ?? []).flatMap((x) => (x.items && !anc.includes(x) ? [x, ...this.allBranches(x.items, [...anc, x])] : []));
  }
}
