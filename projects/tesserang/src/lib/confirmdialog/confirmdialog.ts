import { ChangeDetectionStrategy, Component, computed, inject, Injectable, input, signal, ViewEncapsulation } from '@angular/core';
import { TngButton, TngButtonVariant } from '../button/button';
import { TngDialog } from '../dialog/dialog';

export type TngConfirmOutcome = 'accept' | 'reject' | 'cancel';

export interface TngConfirmOptions {
  header?: string;
  message: string;
  /** Called when the user accepts. */
  accept?: () => void;
  /** Called when the user rejects or dismisses (Escape, close button, backdrop). */
  reject?: (outcome: Exclude<TngConfirmOutcome, 'accept'>) => void;
  acceptLabel?: string;
  rejectLabel?: string;
  /** Style of the accept button. Use `danger` for destructive actions. Default `solid`. */
  acceptVariant?: TngButtonVariant;
  /** Hide the reject button (an alert-style dialog). */
  hideReject?: boolean;
  /** Allow closing without choosing (Escape, close button, backdrop). Default true. */
  dismissable?: boolean;
  /** Optional width, e.g. `26rem`. */
  width?: string;
}

/**
 * Opens confirmation dialogs. Place one `<tng-confirm-dialog />` in the app, then call `confirm()`.
 *
 * @example
 * ```ts
 * confirm = inject(TngConfirm);
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngConfirm {
  private readonly current = signal<TngConfirmOptions | null>(null);
  /** The request being shown, or null. Read by `tng-confirm-dialog`. */
  readonly request = this.current.asReadonly();

  confirm(options: TngConfirmOptions): void {
    // A request that is replaced never gets stuck: it is answered as cancelled.
    if (this.current()) this.resolve('cancel');
    this.current.set(options);
  }

  /** Same as `confirm`, resolved with the outcome. */
  ask(options: Omit<TngConfirmOptions, 'accept' | 'reject'>): Promise<boolean> {
    return new Promise((resolve) =>
      this.confirm({ ...options, accept: () => resolve(true), reject: () => resolve(false) }),
    );
  }

  /** Called by the host once the dialog has been answered. */
  resolve(outcome: TngConfirmOutcome): void {
    const req = this.current();
    if (!req) return;
    this.current.set(null);
    if (outcome === 'accept') req.accept?.();
    else req.reject?.(outcome);
  }

  close(): void {
    this.resolve('cancel');
  }
}

/**
 * The single host for `TngConfirm` requests.
 *
 * @example
 * ```html
 * <tng-confirm-dialog />
 * ```
 */
@Component({
  selector: 'tng-confirm-dialog',
  imports: [TngDialog, TngButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: `
    .tng-confirm__message {
      margin: 0;
      color: var(--tng-text);
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
  `,
  template: `
    <tng-dialog
      [visible]="open()"
      (visibleChange)="onVisible($event)"
      [header]="req()?.header ?? defaultHeader()"
      [width]="req()?.width ?? '26rem'"
      [closable]="req()?.dismissable !== false"
      [dismissableMask]="req()?.dismissable !== false"
      [closeOnEscape]="req()?.dismissable !== false"
      [closeLabel]="closeLabel()"
    >
      <p class="tng-confirm__message">{{ req()?.message }}</p>
      <div tngFooter>
        @if (!req()?.hideReject) {
          <button type="button" tng-button variant="outline" (click)="answer('reject')">
            {{ req()?.rejectLabel ?? rejectLabel() }}
          </button>
        }
        <button type="button" tng-button [variant]="req()?.acceptVariant ?? 'solid'" autofocus (click)="answer('accept')">
          {{ req()?.acceptLabel ?? acceptLabel() }}
        </button>
      </div>
    </tng-dialog>
  `,
})
export class TngConfirmDialog {
  private readonly service = inject(TngConfirm);

  /** Default texts, override for other languages. */
  readonly defaultHeader = input('Confirm');
  /** Text of the accept button. */
  readonly acceptLabel = input('Yes');
  /** Text of the reject button. */
  readonly rejectLabel = input('No');
  /** Accessible text of the close button. */
  readonly closeLabel = input('Close');

  protected readonly req = this.service.request;
  protected readonly open = computed(() => this.req() !== null);

  protected onVisible(v: boolean): void {
    if (!v) this.service.resolve('cancel');
  }

  protected answer(o: 'accept' | 'reject'): void {
    this.service.resolve(o);
  }
}
