import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { tngEscapeClaimed, tngUid } from '../overlay/overlay';
import {
  tngFocusInitial,
  tngLockScroll,
  tngModalIsTop,
  tngModalPop,
  tngModalPush,
  tngTrapTab,
  tngUnlockScroll,
} from './modal-utils';

export type TngDialogPosition = 'center' | 'top' | 'bottom';

/**
 * A dialog window. Bind `[(visible)]`; project the body, and optionally `<div tngHeader>` and `<div tngFooter>`.
 * Traps focus, closes on Escape, locks page scroll and restores focus to the opener on close.
 *
 * @example
 * ```html
 * <tng-dialog [(visible)]="show" header="Drag me" [draggable]="true" [dismissableMask]="true">
 *   Press and hold the header, then move the pointer.
 * </tng-dialog>
 * ```
 */
@Component({
  selector: 'tng-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './dialog.scss',
  host: { class: 'tng-dialog-host', '(document:keydown.escape)': 'onEscape($event)' },
  template: `
    @if (visible()) {
      <div
        #mask
        class="tng-dialog__mask"
        [class.tng-dialog__mask--modal]="modal()"
        [class.tng-dialog__mask--top]="position() === 'top'"
        [class.tng-dialog__mask--bottom]="position() === 'bottom'"
        (pointerdown)="onMask($event)"
      >
        <div
          #box
          class="tng-dialog"
          [class.tng-dialog--dragging]="dragging()"
          role="dialog"
          [attr.aria-modal]="modal() ? 'true' : null"
          [attr.aria-labelledby]="titleId"
          tabindex="-1"
          [style.width]="width()"
          [style.max-width]="maxWidth()"
          [style.transform]="offsetX() || offsetY() ? 'translate(' + offsetX() + 'px,' + offsetY() + 'px)' : null"
          (keydown)="onKeydown($event)"
        >
          <div class="tng-dialog__header" [class.tng-dialog__header--draggable]="draggable()" (pointerdown)="dragStart($event)">
            <div class="tng-dialog__title" [id]="titleId">{{ header() }}<ng-content select="[tngHeader]" /></div>
            @if (closable()) {
              <button type="button" class="tng-dialog__close" data-tng-close [attr.aria-label]="closeLabel()" (click)="close()">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            }
          </div>
          <div class="tng-dialog__body"><ng-content /></div>
          <div class="tng-dialog__footer"><ng-content select="[tngFooter]" /></div>
        </div>
      </div>
    }
  `,
})
export class TngDialog implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Whether the dialog is open. Two-way bindable. */
  readonly visible = model(false);
  /** Title text shown in the header. */
  readonly header = input('');
  /** Shows a backdrop and blocks interaction with the page behind. */
  readonly modal = input(true, { transform: booleanAttribute });
  /** Shows a close button and lets the user dismiss it. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Closes when the user presses Escape. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Close when the backdrop is pressed. */
  readonly dismissableMask = input(false, { transform: booleanAttribute });
  /** Lets the user drag the dialog by its header. */
  readonly draggable = input(false, { transform: booleanAttribute });
  /** Where the dialog sits on screen: center (default), top or bottom. */
  readonly position = input<TngDialogPosition>('center');
  /** CSS width, for example `32rem`. */
  readonly width = input<string>('30rem');
  /** Largest CSS width of the dialog. */
  readonly maxWidth = input<string>('calc(100vw - 2rem)');
  /** Accessible label of the close button. */
  readonly closeLabel = input('Close');

  /** Emits after it has opened. */
  readonly opened = output<void>();
  /** Emits after it has closed. */
  readonly closed = output<void>();

  protected readonly titleId = tngUid('tng-dialog-title');
  protected readonly offsetX = signal(0);
  protected readonly offsetY = signal(0);
  protected readonly dragging = signal(false);

  private readonly maskRef = viewChild<ElementRef<HTMLElement>>('mask');
  private readonly boxRef = viewChild<ElementRef<HTMLElement>>('box');
  private active = false;
  private locked = false;
  private opener: HTMLElement | null = null;
  private maskEl: HTMLElement | null = null;
  private stopDrag: (() => void) | null = null;

  constructor() {
    effect(() => {
      const v = this.visible();
      untracked(() => (v ? this.onOpen() : this.onClose()));
    });
  }

  close(): void {
    this.visible.set(false);
  }

  private onOpen(): void {
    if (this.active || !this.browser) return;
    this.active = true;
    this.opener = this.doc.activeElement as HTMLElement | null;
    this.locked = this.modal();
    if (this.locked) tngLockScroll(this.doc);
    tngModalPush(this);
    afterNextRender(
      () => {
        const mask = this.maskRef()?.nativeElement;
        if (!this.active || !mask) return;
        this.maskEl = mask;
        this.doc.body.appendChild(mask);
        const box = this.boxRef()?.nativeElement;
        if (box) tngFocusInitial(box);
        this.opened.emit();
      },
      { injector: this.injector },
    );
  }

  private onClose(): void {
    if (!this.active) return;
    this.active = false;
    this.finish();
    this.closed.emit();
  }

  private finish(): void {
    this.stopDrag?.();
    this.maskEl?.remove();
    this.maskEl = null;
    tngModalPop(this);
    if (this.locked) tngUnlockScroll(this.doc);
    this.locked = false;
    this.offsetX.set(0);
    this.offsetY.set(0);
    const o = this.opener;
    this.opener = null;
    if (o && this.doc.contains(o)) o.focus();
  }

  ngOnDestroy(): void {
    if (this.active) {
      this.active = false;
      this.finish();
    }
  }

  protected onEscape(e: Event): void {
    if (tngEscapeClaimed(e)) return;
    if (this.visible() && this.closeOnEscape() && this.closable() && tngModalIsTop(this)) this.close();
  }

  protected onKeydown(e: KeyboardEvent): void {
    const box = this.boxRef()?.nativeElement;
    if (box && this.modal()) tngTrapTab(e, box);
  }

  protected onMask(e: PointerEvent): void {
    if (this.dismissableMask() && this.closable() && e.target === this.maskRef()?.nativeElement) this.close();
  }

  protected dragStart(e: PointerEvent): void {
    if (!this.draggable() || (e.target as HTMLElement).closest('button')) return;
    const sx = e.clientX - this.offsetX();
    const sy = e.clientY - this.offsetY();
    this.dragging.set(true);
    const move = (m: PointerEvent) => {
      this.offsetX.set(m.clientX - sx);
      this.offsetY.set(m.clientY - sy);
    };
    const up = () => this.stopDrag?.();
    this.doc.addEventListener('pointermove', move);
    this.doc.addEventListener('pointerup', up);
    this.stopDrag = () => {
      this.doc.removeEventListener('pointermove', move);
      this.doc.removeEventListener('pointerup', up);
      this.stopDrag = null;
      this.dragging.set(false);
    };
    e.preventDefault();
  }
}
