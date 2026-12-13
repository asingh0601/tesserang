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
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

export type TngPopoverPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left' | 'top' | 'bottom';

/**
 * A floating panel anchored to any element. Call `toggle(event)` (or pass an element) from a
 * button's click handler. Closes on outside press, Escape, resize and when the anchor scrolls away.
 *
 * `<button (click)="pop.toggle($event)">Open</button> <tng-popover #pop>content</tng-popover>`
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

  readonly placement = input<TngPopoverPlacement>('bottom-start');
  readonly width = input<string>();
  readonly ariaLabel = input<string>();
  /** Close when a press lands outside. Default true. */
  readonly dismissable = input(true, { transform: booleanAttribute });
  /** Gap between anchor and panel in px. */
  readonly offset = input(8);

  readonly shown = output<void>();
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
    if (pane) pane.id = this.id;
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
    this.panel?.close();
    this.panel = null;
  }
}
