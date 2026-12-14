import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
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
import { TngTextPipe } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';
import {
  tngFocusInitial,
  tngSyncHostClasses,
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
 * The panel is moved to `document.body` while open; the classes of `<tng-dialog class="x">` are copied to its mask (and kept in sync).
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
  imports: [TngTextPipe, TngIcon],
  host: { class: 'tng-dialog-host', '(document:keydown.escape)': 'onEscape($event)' },
  template: `
    @if (visible()) {
      <div
        #mask
        class="tng-dialog__mask"
        [class]="maskClass()"
        [class.tng-dialog__mask--modal]="modal()"
        [class.tng-dialog__mask--top]="position() === 'top'"
        [class.tng-dialog__mask--bottom]="position() === 'bottom'"
        [class.tng-dialog__mask--full]="fullScreen()"
        (pointerdown)="onMask($event)"
      >
        <div
          #box
          class="tng-dialog"
          [class]="panelClass()"
          [class.tng-dialog--dragging]="dragging() || resizing()"
          [class.tng-dialog--resizable]="resizable()"
          [class.tng-dialog--full]="fullScreen()"
          [class.tng-dialog--compact]="density() === 'compact'"
          [class.tng-dialog--flush]="density() === 'flush'"
          [class.tng-dialog--r-lg]="radius() === 'lg'"
          [class.tng-dialog--r-xl]="radius() === 'xl'"
          [class.tng-dialog--stack-phone]="footerStack() === 'phone'"
          role="dialog"
          [attr.aria-modal]="modal() ? 'true' : null"
          [attr.aria-labelledby]="showHeader() ? titleId : null"
          [attr.aria-label]="showHeader() ? null : header() || null"
          tabindex="-1"
          [style.width]="shownWidth()"
          [style.height]="sizeH() === null ? null : sizeH() + 'px'"
          [style.max-width]="fullScreen() ? '100vw' : maxWidth()"
          [style.max-height]="fullScreen() ? '100dvh' : maxHeight() || null"
          [style.transform]="offsetX() || offsetY() ? 'translate(' + offsetX() + 'px,' + offsetY() + 'px)' : null"
          (keydown)="onKeydown($event)"
        >
          @if (showHeader()) {
          <div class="tng-dialog__header" [class.tng-dialog__header--draggable]="draggable()" (pointerdown)="dragStart($event)">
            @if (headerIcon(); as hi) {
              <span class="tng-dialog__icon" [class]="'tng-dialog__icon--' + headerTone()" aria-hidden="true"><tng-icon [name]="hi" /></span>
            }
            <div class="tng-dialog__title" [id]="titleId">{{ header() }}<ng-content select="[tngHeader]" /></div>
            @if (closable()) {
              <button type="button" class="tng-dialog__close" data-tng-close [attr.aria-label]="closeLabel() | tngText: 'tng.dialog.closeLabel' : 'Close'" (click)="close()">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            }
          </div>
          }
          <div class="tng-dialog__body" [style]="contentStyle()"><ng-content /></div>
          <div class="tng-dialog__footer"><ng-content select="[tngFooter]" /></div>
          @if (resizable()) {
            <button
              type="button"
              class="tng-dialog__resize"
              [attr.aria-label]="resizeLabel() | tngText: 'tng.dialog.resizeLabel' : 'Resize dialog'"
              (pointerdown)="resizeStart($event)"
              (keydown)="resizeKey($event)"
            ></button>
          }
        </div>
      </div>
    }
  `,
})
export class TngDialog implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private stopClassSync: (() => void) | null = null;
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Whether the dialog is open. Two-way bindable. */
  readonly visible = model(false);
  /** Title text shown in the header. */
  readonly header = input('');
  /** Shows a backdrop and blocks interaction with the page behind. */
  readonly modal = input(true, { transform: booleanAttribute });
  /** Shows a close button and lets the user dismiss it. When false, Escape and a click on the mask do not close it either: close it from your own code. */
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
  /** Shows the header bar with title and close button. When false the title is only the accessible name. */
  readonly showHeader = input(true, { transform: booleanAttribute });
  /** Inline style of the scrolling body, for example `{ 'max-height': '60vh' }`. */
  readonly contentStyle = input<Record<string, string> | string | null>(null);
  /** Extra CSS class names added to the dialog panel. */
  readonly panelClass = input<string>('');
  /** Extra classes on the full-screen mask that holds the panel (the host's own classes are copied there too, so `.my-dialog .tng-dialog__body` works). */
  readonly maskClass = input<string>('');
  /** Adds a drag handle in the bottom-right corner (also operable with the arrow keys) to resize the dialog. */
  readonly resizable = input(false, { transform: booleanAttribute });
  /** Accessible label of the resize handle. */
  readonly resizeLabel = input('Resize dialog');
  /**
   * Width changes below a viewport width, for example `{ '960px': '75vw', '640px': '100vw' }`. The smallest key that is
   * at least the viewport width wins; `100vw` (or `100%`) turns the dialog full-screen.
   */
  readonly breakpoints = input<Record<string, string> | null>(null);

  /** Spacing: `comfortable` (default), `compact` (tighter header, body and footer) or `flush` (no body padding and an edge-to-edge footer, for content that draws its own layout). */
  readonly density = input<'comfortable' | 'compact' | 'flush'>('comfortable');
  /** Corner radius of the panel: `md` (default), `lg` or `xl`. */
  readonly radius = input<'md' | 'lg' | 'xl'>('md');
  /** Icon name (see `tng-icon`) drawn in a tinted rounded badge before the title. */
  readonly headerIcon = input<string>('');
  /** Colour of the header icon badge. */
  readonly headerTone = input<'primary' | 'danger' | 'warning' | 'success' | 'info' | 'neutral'>('primary');
  /** Largest CSS height of the panel, for example `min(88vh, 900px)`; the body scrolls. Unset keeps the default `100dvh - 2rem`. */
  readonly maxHeight = input<string>('');
  /** `phone` stacks the footer buttons full width below 480px with the last (primary) button on top. */
  readonly footerStack = input<'never' | 'phone'>('never');

  /** Emits after it has opened. */
  readonly opened = output<void>();
  /** Emits after it has closed. */
  readonly closed = output<void>();

  protected readonly titleId = tngUid('tng-dialog-title');
  protected readonly offsetX = signal(0);
  protected readonly offsetY = signal(0);
  protected readonly dragging = signal(false);
  protected readonly resizing = signal(false);
  protected readonly sizeW = signal<number | null>(null);
  protected readonly sizeH = signal<number | null>(null);
  private readonly viewport = signal(0);
  private readonly bpWidth = computed(() => {
    const bp = this.breakpoints();
    const vw = this.viewport();
    if (!bp || !vw) return null;
    let best = Infinity;
    let val: string | null = null;
    for (const [k, v] of Object.entries(bp)) {
      const px = parseFloat(k);
      if (!isNaN(px) && vw <= px && px < best) {
        best = px;
        val = v;
      }
    }
    return val;
  });
  protected readonly fullScreen = computed(() => {
    const w = this.bpWidth();
    return w === '100vw' || w === '100%';
  });
  protected readonly shownWidth = computed(() => (this.sizeW() !== null ? this.sizeW() + 'px' : (this.bpWidth() ?? this.width())));
  private stopResize: (() => void) | null = null;
  private onWindowResize = () => this.viewport.set(this.doc.defaultView?.innerWidth ?? 0);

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
    this.onWindowResize();
    this.doc.defaultView?.addEventListener('resize', this.onWindowResize);
    this.locked = this.modal();
    if (this.locked) tngLockScroll(this.doc);
    tngModalPush(this);
    afterNextRender(
      () => {
        const mask = this.maskRef()?.nativeElement;
        if (!this.active || !mask) return;
        this.maskEl = mask;
        this.doc.body.appendChild(mask);
        this.stopClassSync = tngSyncHostClasses(this.host, mask);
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
    this.stopResize?.();
    this.doc.defaultView?.removeEventListener('resize', this.onWindowResize);
    this.sizeW.set(null);
    this.sizeH.set(null);
    this.stopClassSync?.();
    this.stopClassSync = null;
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

  protected resizeStart(e: PointerEvent): void {
    const box = this.boxRef()?.nativeElement;
    if (!box) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const w0 = box.offsetWidth;
    const h0 = box.offsetHeight;
    this.resizing.set(true);
    const move = (m: PointerEvent) => {
      this.sizeW.set(Math.max(240, w0 + m.clientX - sx));
      this.sizeH.set(Math.max(120, h0 + m.clientY - sy));
    };
    const up = () => this.stopResize?.();
    this.doc.addEventListener('pointermove', move);
    this.doc.addEventListener('pointerup', up);
    this.stopResize = () => {
      this.doc.removeEventListener('pointermove', move);
      this.doc.removeEventListener('pointerup', up);
      this.stopResize = null;
      this.resizing.set(false);
    };
    e.preventDefault();
  }

  protected resizeKey(e: KeyboardEvent): void {
    const d = { ArrowRight: [16, 0], ArrowLeft: [-16, 0], ArrowDown: [0, 16], ArrowUp: [0, -16] }[e.key];
    const box = this.boxRef()?.nativeElement;
    if (!d || !box) return;
    this.sizeW.set(Math.max(240, (this.sizeW() ?? box.offsetWidth) + d[0]));
    this.sizeH.set(Math.max(120, (this.sizeH() ?? box.offsetHeight) + d[1]));
    e.preventDefault();
  }
}
