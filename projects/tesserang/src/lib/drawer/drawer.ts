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
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { tngUid } from '../overlay/overlay';
import {
  tngFocusInitial,
  tngLockScroll,
  tngModalIsTop,
  tngModalPop,
  tngModalPush,
  tngTrapTab,
  tngUnlockScroll,
} from '../dialog/modal-utils';

export type TngDrawerPosition = 'left' | 'right' | 'top' | 'bottom';

/**
 * A panel that slides in from an edge of the screen. Bind `[(visible)]`; project the body and
 * optionally `<div tngFooter>`. Traps focus, closes on Escape and restores focus on close.
 */
@Component({
  selector: 'tng-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './drawer.scss',
  host: { class: 'tng-drawer-host', '(document:keydown.escape)': 'onEscape()' },
  template: `
    @if (visible()) {
      <div
        #mask
        class="tng-drawer__mask"
        [class.tng-drawer__mask--modal]="modal()"
        (pointerdown)="onMask($event)"
      >
        <aside
          #panel
          [class]="'tng-drawer tng-drawer--' + position()"
          role="dialog"
          [attr.aria-modal]="modal() ? 'true' : null"
          [attr.aria-labelledby]="titleId"
          tabindex="-1"
          [style.width]="horizontal() ? size() : null"
          [style.height]="horizontal() ? null : size()"
          (keydown)="onKeydown($event)"
        >
          <div class="tng-drawer__header">
            <div class="tng-drawer__title" [id]="titleId">{{ header() }}<ng-content select="[tngHeader]" /></div>
            @if (closable()) {
              <button type="button" class="tng-drawer__close" data-tng-close [attr.aria-label]="closeLabel()" (click)="close()">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            }
          </div>
          <div class="tng-drawer__body"><ng-content /></div>
          <div class="tng-drawer__footer"><ng-content select="[tngFooter]" /></div>
        </aside>
      </div>
    }
  `,
})
export class TngDrawer implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly visible = model(false);
  readonly header = input('');
  readonly position = input<TngDrawerPosition>('right');
  /** CSS width (left/right) or height (top/bottom). Default `24rem` / `40dvh`. */
  readonly width = input<string>();
  readonly modal = input(true, { transform: booleanAttribute });
  readonly closable = input(true, { transform: booleanAttribute });
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly dismissableMask = input(true, { transform: booleanAttribute });
  readonly closeLabel = input('Close');

  readonly opened = output<void>();
  readonly closed = output<void>();

  protected readonly titleId = tngUid('tng-drawer-title');
  private readonly maskRef = viewChild<ElementRef<HTMLElement>>('mask');
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private active = false;
  private opener: HTMLElement | null = null;
  private maskEl: HTMLElement | null = null;

  protected horizontal(): boolean {
    return this.position() === 'left' || this.position() === 'right';
  }
  protected size(): string {
    return this.width() ?? (this.horizontal() ? '24rem' : '40dvh');
  }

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
    if (this.modal()) tngLockScroll(this.doc);
    tngModalPush(this);
    afterNextRender(
      () => {
        const mask = this.maskRef()?.nativeElement;
        if (!this.active || !mask) return;
        this.maskEl = mask;
        this.doc.body.appendChild(mask);
        const panel = this.panelRef()?.nativeElement;
        if (panel) tngFocusInitial(panel);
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
    this.maskEl?.remove();
    this.maskEl = null;
    tngModalPop(this);
    if (this.modal()) tngUnlockScroll(this.doc);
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

  protected onEscape(): void {
    if (this.visible() && this.closeOnEscape() && this.closable() && tngModalIsTop(this)) this.close();
  }

  protected onKeydown(e: KeyboardEvent): void {
    const el = this.panelRef()?.nativeElement;
    if (el && this.modal()) tngTrapTab(e, el);
  }

  protected onMask(e: PointerEvent): void {
    if (this.dismissableMask() && this.closable() && e.target === this.maskRef()?.nativeElement) this.close();
  }
}
