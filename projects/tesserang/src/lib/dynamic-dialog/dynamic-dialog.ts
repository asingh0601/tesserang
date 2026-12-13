import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  createComponent,
  EnvironmentInjector,
  inject,
  Injectable,
  InjectionToken,
  Injector,
  PLATFORM_ID,
  signal,
  Type,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { AsyncSubject, Observable } from 'rxjs';
import { TngDialog } from '../dialog/dialog';

/** Injection token that gives a component opened by `TngDialogService` the `data` of its config. */
export const TNG_DIALOG_DATA = new InjectionToken<unknown>('TNG_DIALOG_DATA');

/** Options for `TngDialogService.open`. */
export interface TngDialogConfig<D = unknown> {
  /** Title shown in the dialog header. */
  header?: string;
  /** CSS width of the dialog, for example `32rem`. Default `30rem`. */
  width?: string;
  /** Shows a backdrop and blocks the page behind. Default true. */
  modal?: boolean;
  /** Shows the close button and lets the user dismiss the dialog. Default true. */
  closable?: boolean;
  /** Closes when the user presses Escape (only the top-most dialog answers). Default true. */
  closeOnEscape?: boolean;
  /** Closes when the backdrop is pressed. Default false. */
  dismissableMask?: boolean;
  /** Any value; the opened component reads it with `inject(TNG_DIALOG_DATA)`. */
  data?: D;
  /** Initial values for the opened component's `input()`s, applied with `setInput`. */
  inputs?: Record<string, unknown>;
  /** Accessible label of the close button. Default `Close`. */
  closeLabel?: string;
  /** Parent injector of the opened component. Defaults to the root injector. */
  injector?: Injector;
}

/**
 * Handle to an open dialog. The opened component can inject it to close itself: `inject(TngDialogRef).close(value)`.
 *
 * Results: `onClose` is an Observable that emits once with the result and completes; late subscribers still receive it,
 * and `toSignal(ref.onClose)` makes it a signal. `result` and `closed` are signals that read the same outcome.
 * When the user dismisses the dialog (Escape, close button, backdrop) the result is `undefined`.
 */
export class TngDialogRef<C = unknown, R = unknown> {
  private readonly subject = new AsyncSubject<R | undefined>();
  private readonly resultSignal = signal<R | undefined>(undefined);
  private readonly closedSignal = signal(false);
  private dispose: (() => void) | null = null;

  /** The component instance shown in the dialog. */
  componentInstance!: C;
  /** Emits the result once when the dialog closes, then completes. Late subscribers receive it too. */
  readonly onClose: Observable<R | undefined> = this.subject.asObservable();
  /** Signal of the result; `undefined` until the dialog closes, and when it was dismissed. */
  readonly result = this.resultSignal.asReadonly();
  /** Signal that turns true once the dialog has closed. */
  readonly closed = this.closedSignal.asReadonly();

  /** Closes the dialog and delivers `result` to `onClose`. Safe to call more than once. */
  close(result?: R): void {
    if (this.closedSignal()) return;
    this.resultSignal.set(result);
    this.closedSignal.set(true);
    this.subject.next(result);
    this.subject.complete();
    const d = this.dispose;
    this.dispose = null;
    d?.();
  }

  /** @internal Set by the service: tears down the host component. */
  _bind(dispose: () => void): void {
    this.dispose = dispose;
  }
}

/**
 * The modal that hosts the opened component. Created by `TngDialogService`; not for direct use.
 *
 * @example
 * ```html
 * <tng-dynamic-dialog-host />
 * ```
 */
@Component({
  selector: 'tng-dynamic-dialog-host',
  imports: [TngDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-dynamic-dialog-host' },
  styles: `
    .tng-dynamic-dialog-host {
      display: contents;
    }
    .tng-dynamic-dialog__content {
      min-width: 0;
    }
  `,
  template: `
    <tng-dialog
      [visible]="visible()"
      (visibleChange)="onVisible($event)"
      [header]="header()"
      [width]="width()"
      [modal]="modal()"
      [closable]="closable()"
      [closeOnEscape]="closeOnEscape()"
      [dismissableMask]="dismissableMask()"
      [closeLabel]="closeLabel()"
    >
      <div class="tng-dynamic-dialog__content"><ng-container #outlet /></div>
    </tng-dialog>
  `,
})
export class TngDynamicDialogHost {
  private readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });
  private ref: TngDialogRef | null = null;

  protected readonly visible = signal(true);
  protected readonly header = signal('');
  protected readonly width = signal('30rem');
  protected readonly modal = signal(true);
  protected readonly closable = signal(true);
  protected readonly closeOnEscape = signal(true);
  protected readonly dismissableMask = signal(false);
  protected readonly closeLabel = signal('Close');

  /** Applies the config and creates the component. The host view must have been rendered once. */
  mount<C>(component: Type<C>, config: TngDialogConfig, ref: TngDialogRef, injector: Injector): ComponentRef<C> {
    this.ref = ref;
    this.header.set(config.header ?? '');
    this.width.set(config.width ?? '30rem');
    this.modal.set(config.modal !== false);
    this.closable.set(config.closable !== false);
    this.closeOnEscape.set(config.closeOnEscape !== false);
    this.dismissableMask.set(config.dismissableMask === true);
    this.closeLabel.set(config.closeLabel ?? 'Close');
    const child = Injector.create({
      parent: injector,
      providers: [
        { provide: TNG_DIALOG_DATA, useValue: config.data },
        { provide: TngDialogRef, useValue: ref },
      ],
    });
    const created = this.outlet().createComponent(component, { injector: child });
    for (const [k, v] of Object.entries(config.inputs ?? {})) created.setInput(k, v);
    return created;
  }

  protected onVisible(v: boolean): void {
    if (!v) this.ref?.close(undefined);
  }
}

/**
 * Opens any standalone component in a dialog from code. No template tag is needed: the service creates the
 * modal, attaches it to the page and destroys it again on close. Dialogs stack; Escape closes the top one.
 *
 * ```ts
 * const ref = inject(TngDialogService).open(EditUser, { header: 'Edit user', data: user });
 * ref.onClose.subscribe((saved) => ...);
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngDialogService {
  private readonly appRef = inject(ApplicationRef);
  private readonly env = inject(EnvironmentInjector);
  private readonly injector = inject(Injector);
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly stack: TngDialogRef[] = [];

  /** Opens `component` in a dialog and returns its handle. On the server nothing is rendered and the handle is already closed. */
  open<C, D = unknown, R = unknown>(component: Type<C>, config: TngDialogConfig<D> = {}): TngDialogRef<C, R> {
    const ref = new TngDialogRef<C, R>();
    if (!this.browser) {
      ref.close(undefined);
      return ref;
    }
    const host = createComponent(TngDynamicDialogHost, { environmentInjector: this.env });
    this.appRef.attachView(host.hostView);
    this.doc.body.appendChild(host.location.nativeElement);
    host.changeDetectorRef.detectChanges();
    const created = host.instance.mount(component, config, ref as TngDialogRef, config.injector ?? this.injector);
    ref.componentInstance = created.instance;
    this.stack.push(ref as TngDialogRef);
    ref._bind(() => {
      const i = this.stack.indexOf(ref as TngDialogRef);
      if (i >= 0) this.stack.splice(i, 1);
      host.destroy();
    });
    host.changeDetectorRef.detectChanges();
    return ref;
  }

  /** Closes every dialog opened through this service, top-most first, delivering `result` to each. */
  closeAll(result?: unknown): void {
    for (const r of [...this.stack].reverse()) r.close(result);
  }

  /** Number of dialogs currently open through this service. */
  get openCount(): number {
    return this.stack.length;
  }
}
