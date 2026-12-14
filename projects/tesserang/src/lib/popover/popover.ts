import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
  booleanAttribute,
  afterNextRender,
  DestroyRef,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { tngSyncHostClasses } from '../dialog/modal-utils';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

export type TngPopoverPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left' | 'top' | 'bottom';

/**
 * A floating panel anchored to any element. Call `toggle(event)` (or pass an element) from a
 * button's click handler. Closes on outside press, Escape, resize and when the anchor scrolls away.
 *
 * `<button (click)="pop.toggle($event)">Open</button> <tng-popover #pop>content</tng-popover>`
 *
 * @example
 * ```html
 * <tng-popover #pop width="16rem" ariaLabel="Account">
 *   <strong>Signed in</strong>
 *   <button tng-button size="sm" (click)="pop.hide()">Close</button>
 * </tng-popover>
 * ```
 */
@Component({
  selector: 'tng-popover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './popover.scss',
  imports: [NgTemplateOutlet],
  host: { class: 'tng-popover-host', '(document:keydown.escape)': 'onEscape()' },
  template: `
    <ng-template #tpl>
      <div
        class="tng-popover"
        [attr.role]="menu() ? 'menu' : 'dialog'"
        [attr.aria-label]="ariaLabel() || null"
        tabindex="-1"
        [style.width]="width() || null"
      >
        <ng-content />
      </div>
    </ng-template>
    @if (keepMounted() && !isOpen()) {
      <div hidden class="tng-popover-mounted"><ng-container [ngTemplateOutlet]="tpl" /></div>
    }
  `,
})
export class TngPopover implements OnDestroy {
  private readonly vcr = inject(ViewContainerRef);
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly tpl = viewChild.required<TemplateRef<unknown>>('tpl');

  /** Where the popover opens relative to its anchor (default bottom-start). */
  readonly placement = input<TngPopoverPlacement>('bottom-start');
  /** Width of the popover as a CSS length; sized to its content when unset. */
  readonly width = input<string>();
  /** Accessible name of the popover. */
  readonly ariaLabel = input<string>();
  /** Close when a press lands outside. Default true. */
  readonly dismissable = input(true, { transform: booleanAttribute });
  /** Gap between anchor and panel in px. */
  readonly offset = input(8);
  /**
   * Extra classes on the overlay pane (`.tng-overlay-pane`, the element that holds the `.tng-popover` panel inside `document.body`). The classes of
   * `<tng-popover class="x">` are copied to the same element, so write `.x .tng-popover` to style the panel.
   */
  readonly panelClass = input<string>('');
  /** A menu: the panel gets `role="menu"`, arrow keys, Home and End move between its items, and Tab closes it. */
  readonly menu = input(false, { transform: booleanAttribute });
  /** With `menu`: Tab and Shift+Tab move through the panel's items one by one instead of closing it (a panel with several links, such as an account card). Tab past the last item closes it. */
  readonly tabWalk = input(false, { transform: booleanAttribute });
  /** Close when an item inside is activated: a link, a button or an element with `role="menuitem"` (not `aria-haspopup`/`aria-expanded` controls). */
  readonly closeOnItemClick = input(false, { transform: booleanAttribute });
  /** Move focus into the panel on open (default true). Turn off for a hover card or a panel opened from a field being typed in. */
  readonly autoFocus = input(true, { transform: booleanAttribute });
  /**
   * Keep the content in the page (hidden) while the panel is closed, so crawlers and server-rendered HTML contain its links.
   * It is moved into the floating panel on open and back on close.
   */
  readonly keepMounted = input(false, { transform: booleanAttribute });
  /** Close when the page or any ancestor of the anchor scrolls (not when the panel itself scrolls). */
  readonly closeOnScroll = input(false, { transform: booleanAttribute });
  /**
   * Below 640px: `phone` shows the panel as a bottom sheet across the full width; `inset` shows it as a full-width card with 10px side margins
   * under its anchor (an account menu under a header bar); `never` keeps the floating panel.
   */
  readonly sheet = input<'never' | 'phone' | 'inset'>('never');
  /** `bare` removes the frame (padding, border, background, shadow, clipping, max height) so the content draws its own card. */
  readonly appearance = input<'framed' | 'bare'>('framed');
  /**
   * Opens the popover without wiring events by hand. `click` toggles on a click of the anchor, `hover` opens on pointer enter (after `openDelay`) and closes on leave
   * (after `closeDelay`), `focus` opens on focus and closes on blur, `tap` opens on hover with a mouse and on a tap/click on touch screens, `manual` (default) leaves it to `toggle()`/`show()`.
   */
  readonly trigger = input<'click' | 'hover' | 'focus' | 'tap' | 'manual'>('manual');
  /** The element `trigger` listens on: an element or a CSS selector. Defaults to the element just before the popover in the template. */
  readonly triggerElement = input<HTMLElement | string>();
  /** Only one popover with the same group name is open at a time. */
  readonly group = input<string>();
  /** Delay in ms before `hoverEnter()` opens. */
  readonly openDelay = input(0);
  /** Delay in ms before `hoverLeave()` closes; moving onto the panel cancels it. */
  readonly closeDelay = input(150);
  private static readonly groups = new Map<string, Set<TngPopover>>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private abort: AbortController | null = null;
  private stopClassSync: (() => void) | null = null;
  private stopTrigger: (() => void) | null = null;

  constructor() {
    afterNextRender(() => this.wireTrigger());
    inject(DestroyRef).onDestroy(() => this.stopTrigger?.());
  }

  /** Attaches the `trigger` listeners; call again after changing `trigger` or `triggerElement` at run time. */
  wireTrigger(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    const mode = this.trigger();
    if (mode === 'manual') return;
    const t = this.triggerElement();
    const el = typeof t === 'string' ? this.doc.querySelector<HTMLElement>(t) : (t ?? (this.host.nativeElement.previousElementSibling as HTMLElement | null));
    if (!el) return;
    const ac = new AbortController();
    const on = { signal: ac.signal };
    if (mode === 'click') el.addEventListener('click', (e) => this.toggle(e), on);
    if (mode === 'hover' || mode === 'tap') {
      el.addEventListener('pointerenter', (e) => { if (mode === 'hover' || (e as PointerEvent).pointerType === 'mouse') this.hoverEnter(el); }, on);
      el.addEventListener('pointerleave', (e) => { if (mode === 'hover' || (e as PointerEvent).pointerType === 'mouse') this.hoverLeave(); }, on);
      el.addEventListener('focusin', () => this.hoverEnter(el), on);
      el.addEventListener('focusout', () => this.hoverLeave(), on);
    }
    if (mode === 'tap') el.addEventListener('click', (e) => { if (!this.isOpen() || (e as PointerEvent).pointerType !== 'mouse') this.toggle(el); }, on);
    if (mode === 'focus') {
      el.addEventListener('focusin', () => this.show(el), on);
      el.addEventListener('focusout', () => this.hide(), on);
    }
    this.stopTrigger = () => ac.abort();
  }

  /** Emits when the popover opens. */
  readonly shown = output<void>();
  /** Emits when the popover closes. */
  readonly hidden = output<void>();

  /** Whether the panel is open. */
  readonly isOpen = signal(false);

  private target: HTMLElement | null = null;
  private opener: HTMLElement | null = null;
  private readonly id = tngUid('tng-popover');
  private panel: TngOverlayPanel | null = null;

  /** Opens the panel at the anchor, or closes it when it is open for the same anchor. */
  toggle(target?: Event | HTMLElement): void {
    const el = this.resolve(target);
    if (this.isOpen() && (!el || el === this.target)) this.hide();
    else this.show(target);
  }

  show(target?: Event | HTMLElement): void {
    const el = this.resolve(target) ?? this.target ?? this.host.nativeElement;
    if (this.isOpen()) {
      if (el === this.target) return;
      this.hide();
    }
    this.clearTimer();
    const g = this.group();
    if (g) {
      let set = TngPopover.groups.get(g);
      if (!set) TngPopover.groups.set(g, (set = new Set()));
      for (const other of Array.from(set)) if (other !== this) other.hide();
      set.add(this);
    }
    this.target = el;
    this.opener = this.doc.activeElement as HTMLElement | null;
    this.panel = new TngOverlayPanel(this.vcr, () => this.target!, {
      template: () => this.tpl(),
      onOutside: () => {
        if (this.dismissable()) this.hide();
      },
      onAutoClose: () => this.afterClose(),
      placement: () => this.placement(),
      matchWidth: false,
      offset: this.offset(),
      zIndex: 1400,
    });
    this.panel.open();
    this.isOpen.set(true);
    this.target.setAttribute('aria-expanded', 'true');
    this.target.setAttribute('aria-controls', this.id);
    const pane = this.panel.element;
    if (pane) {
      pane.id = this.id;
      this.stopClassSync = tngSyncHostClasses(this.host.nativeElement, pane);
      for (const c of this.panelClass().split(/\s+/).filter(Boolean)) pane.classList.add(c);
      if (this.sheet() === 'phone') pane.classList.add('tng-overlay-pane--sheet');
      if (this.sheet() === 'inset') pane.classList.add('tng-overlay-pane--inset');
      if (this.appearance() === 'bare') pane.classList.add('tng-overlay-pane--bare');
      this.abort = new AbortController();
      const on = { signal: this.abort.signal };
      pane.addEventListener('keydown', (e) => this.onPaneKey(e as KeyboardEvent, pane), on);
      pane.addEventListener('click', (e) => this.onPaneClick(e), on);
      pane.addEventListener('mouseenter', () => this.clearTimer(), on);
      pane.addEventListener('mouseleave', () => this.hoverLeave(), on);
      if (this.closeOnScroll()) {
        this.doc.addEventListener('scroll', (e) => { if (!pane.contains(e.target as Node)) this.hide(); }, { capture: true, passive: true, signal: this.abort.signal });
      }
      // Keyboard users start inside the panel so Tab reaches its content; Escape gives focus back.
      if (this.autoFocus() && this.opener && this.opener !== this.doc.body) {
        const box = pane.querySelector<HTMLElement>('.tng-popover');
        (this.menu() ? this.items(pane)[0] ?? box : box)?.focus({ preventScroll: true });
      }
    }
    this.shown.emit();
  }

  hide(): void {
    if (!this.panel) return;
    this.panel.close();
    this.afterClose();
  }

  /** Re-measures after the content changes size. */
  reposition(): void {
    this.panel?.position();
  }

  /** Opens after `openDelay` (use from `mouseenter` or `focusin` of the anchor). Does not move focus unless `autoFocus` is on. */
  hoverEnter(target?: Event | HTMLElement): void {
    this.clearTimer();
    const el = this.resolve(target);
    if (this.isOpen() && (!el || el === this.target)) return;
    const d = this.openDelay();
    if (d <= 0) return this.show(target);
    this.timer = setTimeout(() => ((this.timer = null), this.show(el ?? undefined)), d);
  }

  /** Closes after `closeDelay` (use from `mouseleave` or `focusout` of the anchor); the panel cancels it while the pointer is on it. */
  hoverLeave(): void {
    this.clearTimer();
    if (!this.isOpen()) return;
    this.timer = setTimeout(() => ((this.timer = null), this.hide()), this.closeDelay());
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private items(pane: HTMLElement): HTMLElement[] {
    return Array.from(pane.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], a[href], button')).filter(
      (e) => !(e as HTMLButtonElement).disabled && e.getAttribute('aria-disabled') !== 'true' && e.getAttribute('tabindex') !== '-2',
    );
  }

  private onPaneKey(e: KeyboardEvent, pane: HTMLElement): void {
    if (!this.menu()) return;
    if (e.key === 'Tab') {
      if (!this.tabWalk()) return this.hide();
      // Tab walks the items of the panel; leaving it past the last (or before the first) closes it
      const list = this.items(pane);
      const at = list.indexOf(this.doc.activeElement as HTMLElement);
      const to = at + (e.shiftKey ? -1 : 1);
      if (at >= 0 && to >= 0 && to < list.length) {
        e.preventDefault();
        list[to].focus();
        return;
      }
      return this.hide();
    }
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const items = this.items(pane);
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(this.doc.activeElement as HTMLElement);
    const n = items.length;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowDown' ? (i + 1) % n : (i - 1 + n) % n;
    items[next].focus();
  }

  private onPaneClick(e: Event): void {
    if (!this.closeOnItemClick()) return;
    const hit = (e.target as HTMLElement | null)?.closest<HTMLElement>('[role^="menuitem"], a[href], button');
    if (hit && !hit.hasAttribute('aria-haspopup') && !hit.hasAttribute('aria-expanded') && !(hit as HTMLButtonElement).disabled) this.hide();
  }

  private afterClose(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.abort?.abort();
    this.abort = null;
    this.clearTimer();
    const g = this.group();
    if (g) TngPopover.groups.get(g)?.delete(this);
    this.stopClassSync?.();
    this.stopClassSync = null;
    this.panel = null;
    this.target?.removeAttribute('aria-expanded');
    this.target?.removeAttribute('aria-controls');
    this.target = null;
    const o = this.opener;
    this.opener = null;
    // Return focus only when it was inside the closed panel or lost to the page.
    const a = this.doc.activeElement;
    if (o && (!a || a === this.doc.body) && this.doc.contains(o)) o.focus();
    this.hidden.emit();
  }

  protected onEscape(): void {
    if (this.isOpen()) this.hide();
  }

  private resolve(t?: Event | HTMLElement): HTMLElement | null {
    if (!t) return null;
    if (t instanceof Event) return (t.currentTarget ?? t.target) as HTMLElement | null;
    return t;
  }

  ngOnDestroy(): void {
    this.clearTimer();
    this.abort?.abort();
    const g = this.group();
    if (g) TngPopover.groups.get(g)?.delete(this);
    this.stopClassSync?.();
    this.stopClassSync = null;
    this.panel?.close();
    this.panel = null;
  }
}
