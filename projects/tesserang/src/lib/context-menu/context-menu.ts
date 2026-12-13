import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TngMenu, TngMenuItem } from '../menu/menu';

/**
 * A menu that opens at the pointer on right click (or a long press on touch screens) over a target.
 * By default the target is the element the component sits in; set `target` to another element, an
 * `ElementRef`, or `'document'` for the whole page.
 *
 *     <div>Right-click me <tng-context-menu [items]="items" /></div>
 *
 * @example
 * ```html
 * <tng-context-menu target="document" [items]="items" />
 * ```
 */
@Component({
  selector: 'tng-context-menu',
  imports: [TngMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-context-menu' },
  styles: `
    .tng-context-menu {
      display: none;
    }
  `,
  template: `
    <tng-menu
      #menu
      [popup]="true"
      [items]="items()"
      [ariaLabel]="ariaLabel()"
      (itemSelected)="itemSelected.emit($event)"
      (shown)="shown.emit()"
      (hidden)="hidden.emit()"
    />
  `,
})
export class TngContextMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly menu = viewChild.required(TngMenu);

  /** The menu items to show. */
  readonly items = input<TngMenuItem[]>([]);
  /** Element, `ElementRef` or `'document'`. Default: the parent element. */
  readonly target = input<HTMLElement | ElementRef<HTMLElement> | 'document' | null>(null);
  /** Accessible name of the menu. */
  readonly ariaLabel = input<string>();
  /** Open on a long press of this many milliseconds on touch screens; 0 turns it off. */
  readonly longPress = input(600);
  /** Leave the browser's own menu alone while this is true. */
  readonly disabled = input(false);

  /** Emits the item the user chooses. */
  readonly itemSelected = output<TngMenuItem>();
  /** Emits when the menu opens. */
  readonly shown = output<void>();
  /** Emits when the menu closes. */
  readonly hidden = output<void>();

  constructor() {
    effect((onCleanup) => {
      const t = this.target();
      const el: EventTarget | null =
        t === 'document' ? this.doc : t instanceof ElementRef ? t.nativeElement : (t ?? this.host.nativeElement.parentElement);
      if (!el) return;
      const delay = this.longPress();
      let timer: ReturnType<typeof setTimeout> | null = null;
      let startX = 0;
      let startY = 0;
      const clear = () => {
        if (timer) clearTimeout(timer);
        timer = null;
      };
      const onCtx = (e: Event) => {
        if (this.disabled()) return;
        e.preventDefault();
        this.show(e as MouseEvent);
      };
      const onDown = (e: Event) => {
        const p = e as PointerEvent;
        if (!delay || p.pointerType !== 'touch' || this.disabled()) return;
        startX = p.clientX;
        startY = p.clientY;
        clear();
        timer = setTimeout(() => this.menu().showAt(startX, startY), delay);
      };
      const onMove = (e: Event) => {
        const p = e as PointerEvent;
        if (timer && Math.hypot(p.clientX - startX, p.clientY - startY) > 10) clear();
      };
      el.addEventListener('contextmenu', onCtx);
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', clear);
      el.addEventListener('pointercancel', clear);
      onCleanup(() => {
        clear();
        el.removeEventListener('contextmenu', onCtx);
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', clear);
        el.removeEventListener('pointercancel', clear);
      });
    });
  }

  /** Opens at the pointer of a `contextmenu` (or any mouse) event. */
  show(e: MouseEvent): void {
    e.preventDefault();
    this.menu().onContextMenu(e);
  }

  showAt(x: number, y: number): void {
    this.menu().showAt(x, y);
  }

  hide(): void {
    this.menu().hide();
  }
}
