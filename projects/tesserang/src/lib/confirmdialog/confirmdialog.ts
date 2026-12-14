import { ChangeDetectionStrategy, Component, computed, inject, Injectable, input, signal, TemplateRef, ViewEncapsulation } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TngButton, TngButtonVariant } from '../button/button';
import { TngIcon } from '../shell/icon';
import { TngDialog } from '../dialog/dialog';
import { TngI18n, tngText } from '../i18n/i18n';

export type TngConfirmOutcome = 'accept' | 'reject' | 'cancel';

export interface TngConfirmOptions {
  header?: string;
  /** The message text, or a template (so a name can be bold or a link). A template gets `{ $implicit: options }` as context. */
  message: string | TemplateRef<unknown>;
  /** Called when the user accepts. */
  accept?: () => void;
  /** Called when the user rejects or dismisses (Escape, close button, backdrop). */
  reject?: (outcome: Exclude<TngConfirmOutcome, 'accept'>) => void;
  acceptLabel?: string;
  rejectLabel?: string;
  /** Style of the accept button. Use `danger` for destructive actions. Default `solid`. */
  acceptVariant?: TngButtonVariant;
  /** Style of the reject button. Default `outline`. */
  rejectVariant?: TngButtonVariant;
  /** Icon name (see `tng-icon`) shown beside the message. */
  icon?: string;
  /** Identifies this confirmation; reported in `TngConfirm.answered` so callers can tell which one was answered. */
  key?: string;
  /** Hide the reject button (an alert-style dialog). */
  hideReject?: boolean;
  /** Allow closing without choosing (Escape, close button, backdrop). Default true. */
  dismissable?: boolean;
  /** Optional width, e.g. `26rem`. */
  width?: string;
  /** Meaning of the request. `danger` makes the accept button red and tints the icon; `warning`, `info` and `success` tint the icon. Sets a default icon and a `tng-confirm--<severity>` class on the dialog panel. An explicit `acceptVariant` or `icon` wins. */
  severity?: 'danger' | 'warning' | 'info' | 'success';
  /** Extra class or classes put on the dialog panel, so a page can restyle this one prompt. */
  panelClass?: string | string[];
  /** `badge` draws the icon in a tinted rounded badge above the title text and an accent band along the top edge in the colour of `severity`. Default `plain`. */
  appearance?: 'plain' | 'badge';
  /** Stack the buttons full width below 480px with the accept button on top. Default true with `appearance: 'badge'`, false otherwise. */
  stackButtonsOnPhone?: boolean;
}

const SEVERITY_ICON: Record<NonNullable<TngConfirmOptions['severity']>, string> = { danger: 'alert-triangle', warning: 'alert-triangle', info: 'info', success: 'check-circle' };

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
  private readonly last = signal<{ key: string | undefined; outcome: TngConfirmOutcome } | null>(null);
  /** The most recent answer with the `key` of the request it belongs to; null until the first answer. */
  readonly answered = this.last.asReadonly();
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
    this.last.set({ key: req.key, outcome });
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
  imports: [TngDialog, TngButton, TngIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: `
    .tng-confirm__message {
      margin: 0;
      color: var(--tng-text);
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
    .tng-confirm__body {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .tng-confirm__icon {
      width: 1.75rem;
      height: 1.75rem;
      color: var(--tng-text-muted);
    }
    .tng-confirm--danger .tng-confirm__icon { color: var(--tng-danger); }
    .tng-confirm--warning .tng-confirm__icon { color: var(--tng-warning); }
    .tng-confirm--info .tng-confirm__icon { color: var(--tng-info); }
    .tng-confirm--success .tng-confirm__icon { color: var(--tng-success); }
    .tng-confirm--badge {
      --_tone: var(--tng-primary);
      position: relative;
      overflow: hidden;
      border-radius: 18px;
    }
    .tng-confirm--badge.tng-confirm--danger { --_tone: var(--tng-danger); }
    .tng-confirm--badge.tng-confirm--warning { --_tone: var(--tng-warning); }
    .tng-confirm--badge.tng-confirm--info { --_tone: var(--tng-info); }
    .tng-confirm--badge.tng-confirm--success { --_tone: var(--tng-success); }
    .tng-confirm--badge::before {
      content: '';
      position: absolute;
      inset: 0 0 auto 0;
      height: 5px;
      background: linear-gradient(90deg, var(--_tone), color-mix(in srgb, var(--_tone) 55%, white));
    }
    .tng-confirm--badge .tng-confirm__body { flex-direction: column; align-items: center; text-align: center; padding-top: 0.25rem; }
    .tng-confirm--badge .tng-confirm__icon {
      box-sizing: border-box;
      width: 3.25rem;
      height: 3.25rem;
      padding: 0.8rem;
      border-radius: 1rem;
      color: var(--_tone);
      background: color-mix(in srgb, var(--_tone) 14%, var(--tng-surface));
    }
    :root[data-tng-mode='dark'] .tng-confirm--badge .tng-confirm__icon { background: color-mix(in srgb, var(--_tone) 24%, var(--tng-surface)); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-confirm--badge .tng-confirm__icon { background: color-mix(in srgb, var(--_tone) 24%, var(--tng-surface)); }
    }
    .tng-confirm--badge .tng-dialog__footer { justify-content: center; }
    .tng-confirm--badge .tng-dialog__footer > [tngFooter] { justify-content: center; }
    .tng-confirm--badge .tng-dialog__footer > [tngFooter] > * { min-width: 6.75rem; }
    @media (max-width: 480px) {
      .tng-confirm--stack .tng-dialog__footer > [tngFooter] { flex-direction: column-reverse; align-items: stretch; }
      .tng-confirm--stack .tng-dialog__footer > [tngFooter] > * { width: 100%; }
    }
  `,
  template: `
    <tng-dialog
      [visible]="open()"
      (visibleChange)="onVisible($event)"
      [header]="req()?.header ?? headerText()"
      [width]="req()?.width ?? '26rem'"
      [panelClass]="panelClasses()"
      [closable]="req()?.dismissable !== false"
      [dismissableMask]="req()?.dismissable !== false"
      [closeOnEscape]="req()?.dismissable !== false"
      [closeLabel]="closeText()"
    >
      <div class="tng-confirm__body">
        @if (iconName(); as ic) {
          <tng-icon class="tng-confirm__icon" [name]="ic" />
        }
        <p class="tng-confirm__message">@if (messageTemplate(); as tpl) {<ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: req() }" />} @else {{{ messageText() }}}</p>
      </div>
      <div tngFooter>
        @if (!req()?.hideReject) {
          <button type="button" tng-button [variant]="req()?.rejectVariant ?? 'outline'" (click)="answer('reject')">
            {{ req()?.rejectLabel ?? rejectText() }}
          </button>
        }
        <button type="button" tng-button [variant]="req()?.acceptVariant ?? (req()?.severity === 'danger' ? 'danger' : 'solid')" autofocus (click)="answer('accept')">
          {{ req()?.acceptLabel ?? acceptText() }}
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
  protected readonly iconName = computed(() => {
    const r = this.req();
    return r?.icon ?? (r?.severity ? SEVERITY_ICON[r.severity] : null);
  });
  protected readonly messageTemplate = computed(() => {
    const m = this.req()?.message;
    return m && typeof m !== 'string' ? m : null;
  });
  protected readonly messageText = computed(() => {
    const m = this.req()?.message;
    return typeof m === 'string' ? m : '';
  });
  protected readonly panelClasses = computed(() => {
    const r = this.req();
    const extra = r?.panelClass ? (Array.isArray(r.panelClass) ? r.panelClass : [r.panelClass]) : [];
    const badge = r?.appearance === 'badge';
    const stack = r?.stackButtonsOnPhone ?? badge;
    return ['tng-confirm', ...(badge ? ['tng-confirm--badge'] : []), ...(stack ? ['tng-confirm--stack'] : []), ...(r?.severity ? [`tng-confirm--${r.severity}`] : []), ...extra].join(' ');
  });
  private readonly i18n = inject(TngI18n);
  protected readonly headerText = computed(() => tngText(this.i18n, 'tng.confirmDialog.defaultHeader', this.defaultHeader(), 'Confirm'));
  protected readonly acceptText = computed(() => tngText(this.i18n, 'tng.confirmDialog.acceptLabel', this.acceptLabel(), 'Yes'));
  protected readonly rejectText = computed(() => tngText(this.i18n, 'tng.confirmDialog.rejectLabel', this.rejectLabel(), 'No'));
  protected readonly closeText = computed(() => tngText(this.i18n, 'tng.confirmDialog.closeLabel', this.closeLabel(), 'Close'));

  protected onVisible(v: boolean): void {
    if (!v) this.service.resolve('cancel');
  }

  protected answer(o: 'accept' | 'reject'): void {
    this.service.resolve(o);
  }
}
