import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TngMenuItem } from '../menu/menu';
import { TngIcon } from '../shell/icon';

export type TngDockPosition = 'bottom' | 'top' | 'left' | 'right';

/** A dock entry. `image` (a URL) replaces the icon. */
export interface TngDockItem extends TngMenuItem {
  image?: string;
}

/**
 * A bar of large icons that magnify near the pointer, like an application dock. Items grow with a
 * smooth curve and push their neighbours aside; the dock itself keeps its size, so leave room on the
 * side the icons grow into. Arrow keys move between items. Magnification is off with reduced motion.
 *
 *     <tng-dock [items]="apps" position="bottom" />
 *
 * @example
 * ```html
 * <tng-dock [items]="apps" ariaLabel="Applications" (itemSelected)="onOpen($event)" />
 * ```
 */
@Component({
  selector: 'tng-dock',
  imports: [TngIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './dock.scss',
  host: {
    class: 'tng-dock',
    '[class]': '"tng-dock tng-dock--" + position()',
    '[style.--tng-dock-size]': 'size() + "px"',
  },
  template: `
    <ul
      class="tng-dock__list"
      role="toolbar"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-orientation]="vertical() ? 'vertical' : 'horizontal'"
      (pointermove)="onMove($event)"
      (pointerleave)="reset()"
    >
      @for (it of items(); track $index) {
        @if (it.visible !== false) {
          <li class="tng-dock__li" role="none">
            @if (it.separator) {
              <span class="tng-dock__sep" role="separator"></span>
            } @else if (it.url && !it.disabled) {
              <a
                class="tng-dock__item"
                [attr.href]="it.url"
                [attr.target]="it.target || null"
                [attr.aria-label]="it.label"
                [attr.data-label]="it.label"
                [tabindex]="$index === stop() ? 0 : -1"
                (click)="select($event, it)"
                (keydown)="onKey($event)"
                (focus)="tabStop.set($index)"
              >
                <ng-container *ngTemplateOutlet="glyph; context: { $implicit: it }" />
              </a>
            } @else {
              <button
                type="button"
                class="tng-dock__item"
                [disabled]="it.disabled"
                [attr.aria-label]="it.label"
                [attr.data-label]="it.label"
                [tabindex]="$index === stop() ? 0 : -1"
                (click)="select($event, it)"
                (keydown)="onKey($event)"
                (focus)="tabStop.set($index)"
              >
                <ng-container *ngTemplateOutlet="glyph; context: { $implicit: it }" />
              </button>
            }
          </li>
        }
      }
    </ul>
    <ng-template #glyph let-it>
      @if (it.image) {
        <img class="tng-dock__img" [src]="it.image" alt="" draggable="false" />
      } @else {
        <tng-icon class="tng-dock__icon" [name]="it.icon" />
      }
    </ng-template>
  `,
})
export class TngDock {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Dock items to display. */
  readonly items = input<TngDockItem[]>([]);
  /** Screen edge the dock is attached to; bottom by default. */
  readonly position = input<TngDockPosition>('bottom');
  /** Size of an item at rest, in px. */
  readonly size = input(48);
  /** Scale of the item under the pointer. 1 turns magnification off. */
  readonly magnification = input(1.6);
  /** Distance in px over which the effect fades out. */
  readonly distance = input(110);
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();
  /** Emits the dock item the user activates. */
  readonly itemSelected = output<TngDockItem>();

  protected readonly tabStop = signal(0);
  /** The one entry in the tab order: the last focused one, or the first usable one when that is gone, disabled or a separator. */
  protected readonly stop = computed(() => {
    const list = this.items();
    const usable = (i: number) => {
      const it = list[i];
      return !!it && !it.separator && it.visible !== false && !it.disabled;
    };
    const t = this.tabStop();
    return usable(t) ? t : list.findIndex((_, i) => usable(i));
  });
  protected vertical(): boolean {
    return this.position() === 'left' || this.position() === 'right';
  }

  protected select(e: Event, it: TngDockItem): void {
    if (it.disabled) {
      e.preventDefault();
      return;
    }
    it.command?.({ originalEvent: e, item: it });
    this.itemSelected.emit(it);
  }

  private reduced(): boolean {
    return !!this.host.nativeElement.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  protected onMove(e: PointerEvent): void {
    const max = this.magnification();
    if (max <= 1 || e.pointerType === 'touch' || this.reduced()) return;
    const list = e.currentTarget as HTMLElement;
    const lis = Array.from(list.querySelectorAll<HTMLElement>(':scope > li'));
    const v = this.vertical();
    const rect = list.getBoundingClientRect();
    const p = v ? e.clientY - rect.top : e.clientX - rect.left;
    const base = this.size();
    const dist = this.distance();
    // Scale from the position the item has at rest (offset values ignore transforms), so nothing jitters.
    const scales = lis.map((li) => {
      const c = v ? li.offsetTop + li.offsetHeight / 2 : li.offsetLeft + li.offsetWidth / 2;
      const t = Math.max(0, 1 - Math.abs(p - c) / dist);
      return 1 + (max - 1) * (0.5 - 0.5 * Math.cos(Math.PI * t));
    });
    const extra = scales.map((s) => (s - 1) * base);
    const total = extra.reduce((a, b) => a + b, 0);
    let before = 0;
    lis.forEach((li, i) => {
      const shift = before + extra[i] / 2 - total / 2;
      before += extra[i];
      li.style.setProperty('--tng-dock-scale', scales[i].toFixed(3));
      li.style.setProperty('--tng-dock-shift', `${shift.toFixed(1)}px`);
    });
  }

  protected reset(): void {
    this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-dock__list > li').forEach((li) => {
      li.style.removeProperty('--tng-dock-scale');
      li.style.removeProperty('--tng-dock-shift');
    });
  }

  protected onKey(e: KeyboardEvent): void {
    const v = this.vertical();
    const prev = v ? 'ArrowUp' : 'ArrowLeft';
    const next = v ? 'ArrowDown' : 'ArrowRight';
    const els = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-dock__item:not(:disabled)'));
    const i = els.indexOf(e.currentTarget as HTMLElement);
    let n = -1;
    if (e.key === next) n = (i + 1) % els.length;
    else if (e.key === prev) n = (i - 1 + els.length) % els.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = els.length - 1;
    if (n >= 0) {
      e.preventDefault();
      els[n].focus();
    }
  }
}
