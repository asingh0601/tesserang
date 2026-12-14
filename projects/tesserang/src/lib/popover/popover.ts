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
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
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
  host: { class: 'tng-popover-host', '(document:keydown.escape)': 'onEscape()' },
  template: `
    <ng-template #tpl>
      <div
        class="tng-popover"
        role="dialog"
        [attr.aria-label]="ariaLabel() || null"
        tabindex="-1"
        [style.width]="width() || null"
      >
        <ng-content />
      </div>
    </ng-template>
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
  private stopClassSync: (() => void) | null = null;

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
      // Keyboard users start inside the panel so Tab reaches its content; Escape gives focus back.
      if (this.opener && this.opener !== this.doc.body) pane.querySelector<HTMLElement>('.tng-popover')?.focus({ preventScroll: true });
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

  private afterClose(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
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
    this.stopClassSync?.();
    this.stopClassSync = null;
    this.panel?.close();
    this.panel = null;
  }
}
