import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnDestroy,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
  afterNextRender,
  Injector,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TngButton, TngButtonVariant } from '../button/button';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

export interface TngConfirmPopupOptions {
  message: string;
  acceptLabel?: string;
  rejectLabel?: string;
  /** Style of the accept button; `danger` for destructive actions. */
  acceptVariant?: TngButtonVariant;
  /** Hide the reject button. */
  hideReject?: boolean;
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'top' | 'bottom' | 'left' | 'right';
}

/**
 * A small confirmation anchored to the button that asked, instead of a modal dialog. Place one
 * `<tng-confirm-popup #cp />`, then `if (await cp.ask($event, { message: 'Delete?' })) ...`.
 * Escape, a press outside or the reject button answer `false`; focus starts on the accept button.
 *
 * @example
 * ```html
 * <tng-confirm-popup #cp acceptLabel="Delete" rejectLabel="Cancel" />
 * ```
 */
@Component({
  selector: 'tng-confirm-popup',
  imports: [TngButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './confirm-popup.scss',
  host: { class: 'tng-confirm-popup-host', '(document:keydown.escape)': 'onEscape()' },
  template: `
    <ng-template #tpl>
      @if (req(); as r) {
        <div class="tng-confirm-popup" role="alertdialog" [attr.aria-labelledby]="id + '-m'" aria-modal="false">
          <p class="tng-confirm-popup__message" [attr.id]="id + '-m'">{{ r.message }}</p>
          <div class="tng-confirm-popup__actions">
            @if (!r.hideReject) {
              <button type="button" tng-button size="sm" variant="outline" (click)="answer(false)">
                {{ r.rejectLabel ?? tx().reject }}
              </button>
            }
            <button type="button" tng-button size="sm" class="tng-confirm-popup__accept" [variant]="r.acceptVariant ?? 'solid'" (click)="answer(true)">
              {{ r.acceptLabel ?? tx().accept }}
            </button>
          </div>
        </div>
      }
    </ng-template>
  `,
})
export class TngConfirmPopup implements OnDestroy {
  private readonly vcr = inject(ViewContainerRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly tpl = viewChild.required<TemplateRef<unknown>>('tpl');

  /** Default button texts, override for other languages. */
  readonly acceptLabel = input('Yes');
  /** Text of the reject button. */
  readonly rejectLabel = input('No');

  private readonly i18n = inject(TngI18n);
  protected readonly tx = computed(() => ({
    accept: tngText(this.i18n, 'tng.confirmPopup.acceptLabel', this.acceptLabel(), 'Yes'),
    reject: tngText(this.i18n, 'tng.confirmPopup.rejectLabel', this.rejectLabel(), 'No'),
  }));

  protected readonly id = tngUid('tng-confirm-popup');
  protected readonly req = signal<TngConfirmPopupOptions | null>(null);
  readonly isOpen = signal(false);

  private panel: TngOverlayPanel | null = null;
  private resolver: ((v: boolean) => void) | null = null;
  private opener: HTMLElement | null = null;

  /** Opens next to the trigger and resolves with the answer. */
  ask(target: Event | HTMLElement, options: TngConfirmPopupOptions): Promise<boolean> {
    this.panel?.close();
    this.settle(false);
    const el = (target instanceof Event ? (target.currentTarget ?? target.target) : target) as HTMLElement;
    this.opener = this.doc.activeElement as HTMLElement | null;
    this.req.set(options);
    return new Promise<boolean>((resolve) => {
      this.resolver = resolve;
      this.panel = new TngOverlayPanel(this.vcr, () => el, {
        template: () => this.tpl(),
        onOutside: () => this.answer(false),
        onAutoClose: () => this.settle(false),
        placement: () => options.placement ?? 'top',
        matchWidth: false,
        offset: 8,
        zIndex: 1400,
      });
      this.panel.open();
      this.isOpen.set(true);
      afterNextRender(() => this.panel?.element?.querySelector<HTMLElement>('.tng-confirm-popup__accept')?.focus(), {
        injector: this.injector,
      });
    });
  }

  /** Closes without an answer being chosen (resolves `false`). */
  hide(): void {
    this.answer(false);
  }

  protected answer(v: boolean): void {
    this.panel?.close();
    this.settle(v);
  }

  private settle(v: boolean): void {
    const resolve = this.resolver;
    this.resolver = null;
    const wasOpen = this.isOpen();
    this.panel = null;
    this.isOpen.set(false);
    this.req.set(null);
    if (wasOpen) {
      const o = this.opener;
      const a = this.doc.activeElement;
      if (o && (!a || a === this.doc.body) && this.doc.contains(o)) o.focus();
    }
    this.opener = null;
    resolve?.(v);
  }

  protected onEscape(): void {
    if (this.isOpen()) this.answer(false);
  }

  ngOnDestroy(): void {
    this.panel?.close();
    this.settle(false);
  }
}
