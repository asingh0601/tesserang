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
  ViewEncapsulation,
} from '@angular/core';
import { TngMenuItem } from '../menu/menu';
import { TngIcon } from '../shell/icon';
import { TngTextPipe } from '../i18n/i18n';

export type TngSpeedDialType = 'linear' | 'circle' | 'semi-circle' | 'quarter-circle';
export type TngSpeedDialDirection = 'up' | 'down' | 'left' | 'right' | 'up-left' | 'up-right' | 'down-left' | 'down-right';

/** Screen angle in degrees (0 = right, 90 = down) of each direction. */
const ANGLE: Record<TngSpeedDialDirection, number> = {
  right: 0,
  'down-right': 45,
  down: 90,
  'down-left': 135,
  left: 180,
  'up-left': 225,
  up: 270,
  'up-right': 315,
};

/**
 * A round action button that fans out a set of smaller actions: in a line (`linear`), around it
 * (`circle`), on a half circle or on a quarter circle. Position it yourself (for example `position: fixed`
 * in the corner), and choose a `direction` that opens toward free space. Escape closes, arrow keys move
 * between the actions.
 *
 *     <tng-speed-dial [items]="actions" direction="up" />
 *
 * @example
 * ```html
 * <tng-speed-dial [items]="actions" type="semi-circle" direction="up" />
 * ```
 */
@Component({
  selector: 'tng-speed-dial',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './speed-dial.scss',
  host: {
    class: 'tng-speed-dial',
    '[class.tng-speed-dial--open]': 'open()',
    '(document:pointerdown)': 'onDocDown($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <button
      type="button"
      class="tng-speed-dial__button"
      aria-haspopup="true"
      [attr.aria-expanded]="open()"
      [attr.aria-label]="label() | tngText: 'tng.speedDial.label' : 'Actions'"
      [disabled]="disabled()"
      (click)="open.set(!open())"
      (keydown)="onButtonKey($event)"
    >
      @if (open() && openIcon()) {
        <tng-icon [name]="openIcon()" />
      } @else if (icon()) {
        <tng-icon [name]="icon()" />
      } @else {
        <svg class="tng-speed-dial__plus" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      }
    </button>
    <div class="tng-speed-dial__items" role="menu" [attr.aria-label]="label() | tngText: 'tng.speedDial.label' : 'Actions'">
      @for (it of visibleItems(); track $index) {
        <button
          type="button"
          class="tng-speed-dial__item"
          role="menuitem"
          [style.transform]="open() ? offset($index) : 'translate(0, 0) scale(0.4)'"
          [style.transition-delay.ms]="open() ? $index * 30 : 0"
          [attr.aria-label]="it.label || null"
          [attr.title]="it.label || null"
          [disabled]="it.disabled"
          [tabindex]="open() ? 0 : -1"
          (click)="choose($event, it)"
          (keydown)="onItemKey($event)"
        >
          <tng-icon [name]="it.icon" />
        </button>
      }
    </div>
  `,
})
export class TngSpeedDial {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Actions shown when the dial is open. */
  readonly items = input<TngMenuItem[]>([]);
  /** Whether the actions are shown. */
  readonly open = model(false);
  /** Layout of the actions: linear (default), circle, semi-circle or quarter-circle. */
  readonly type = input<TngSpeedDialType>('linear');
  /** Direction the actions open in, such as up (default), down, left, right or a diagonal. */
  readonly direction = input<TngSpeedDialDirection>('up');
  /** Distance in px between action centres (linear). */
  readonly spacing = input(52);
  /** Distance in px from the main button's centre to the actions (curved types). */
  readonly radius = input(96);
  /** `tng-icon` name of the main button; empty draws a plus. */
  readonly icon = input('');
  /** Icon shown while open; empty keeps the main icon (it then rotates). */
  readonly openIcon = input('');
  /** Accessible name of the main button. */
  readonly label = input('Actions');
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Emits the action the user selects. */
  readonly itemSelected = output<TngMenuItem>();

  protected readonly visibleItems = computed(() => this.items().filter((i) => i.visible !== false && !i.separator));

  /** Translation of the action at `i`, from the centre of the main button. */
  protected offset(i: number): string {
    const n = this.visibleItems().length;
    const dir = ANGLE[this.direction()];
    let deg: number;
    let dist: number;
    switch (this.type()) {
      case 'circle':
        deg = (360 * i) / n - 90;
        dist = this.radius();
        break;
      case 'semi-circle':
        deg = n > 1 ? dir - 90 + (180 * i) / (n - 1) : dir;
        dist = this.radius();
        break;
      case 'quarter-circle':
        deg = n > 1 ? dir - 45 + (90 * i) / (n - 1) : dir;
        dist = this.radius();
        break;
      default:
        deg = dir;
        dist = (i + 1) * this.spacing() + 8;
    }
    const r = (deg * Math.PI) / 180;
    return `translate(${(Math.cos(r) * dist).toFixed(1)}px, ${(Math.sin(r) * dist).toFixed(1)}px) scale(1)`;
  }

  protected choose(e: Event, it: TngMenuItem): void {
    if (it.disabled) return;
    it.command?.({ originalEvent: e, item: it });
    this.itemSelected.emit(it);
    this.open.set(false);
    this.host.nativeElement.querySelector<HTMLElement>('.tng-speed-dial__button')?.focus();
  }

  protected onDocDown(e: Event): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  protected onEscape(e: Event): void {
    if (!this.open()) return;
    e.preventDefault();
    this.open.set(false);
    this.host.nativeElement.querySelector<HTMLElement>('.tng-speed-dial__button')?.focus();
  }

  private actions(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-speed-dial__item:not(:disabled)'));
  }

  protected onButtonKey(e: KeyboardEvent): void {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      this.open.set(true);
      // Wait one frame for the actions to become focusable.
      const win = this.host.nativeElement.ownerDocument.defaultView;
      win?.requestAnimationFrame(() => this.actions()[0]?.focus());
    }
  }

  protected onItemKey(e: KeyboardEvent): void {
    const els = this.actions();
    const i = els.indexOf(e.currentTarget as HTMLElement);
    let n = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % els.length;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + els.length) % els.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = els.length - 1;
    if (n >= 0) {
      e.preventDefault();
      els[n].focus();
    }
  }
}
