import { DOCUMENT } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, model, numberAttribute, output, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

/**
 * An image with an optional click-to-preview overlay: full-screen view with zoom (buttons, wheel, keys
 * + and -), rotate (buttons, R), drag to pan and Escape to close.
 *
 * @example
 * ```html
 * <tng-image [src]="thumb" alt="Snowy peaks" width="240px" [preview]="true" [previewSrc]="large" />
 * ```
 */
@Component({
  selector: 'tng-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-image' },
  template: `
    @if (preview()) {
      <button type="button" #trigger class="tng-image__trigger" [attr.aria-label]="previewText() + (alt() ? ': ' + alt() : '')" (click)="open()">
        <img class="tng-image__img" [src]="src()" [alt]="alt()" [style.width]="width() || null" [style.height]="height() || null" [attr.loading]="lazy() ? 'lazy' : null" />
        <span class="tng-image__hover" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M11 8v6M8 11h6" /></svg>
          <span>{{ previewText() }}</span>
        </span>
      </button>
    } @else {
      <img class="tng-image__img" [src]="src()" [alt]="alt()" [style.width]="width() || null" [style.height]="height() || null" [attr.loading]="lazy() ? 'lazy' : null" />
    }

    @if (opened()) {
      <div class="tng-image__mask" role="dialog" aria-modal="true" [attr.aria-label]="alt() || previewText()" tabindex="-1" #dlg (keydown)="onKey($event)" (wheel)="onWheel($event)">
        <div class="tng-image__toolbar">
          <button type="button" class="tng-image__tool" [attr.aria-label]="rotateLeftText()" (click)="rotate(-90)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 109-9M3 4v5h5" /></svg></button>
          <button type="button" class="tng-image__tool" [attr.aria-label]="rotateRightText()" (click)="rotate(90)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12A9 9 0 1112 3M21 4v5h-5" /></svg></button>
          <button type="button" class="tng-image__tool" [attr.aria-label]="zoomOutText()" [disabled]="scale() <= minScale()" (click)="zoom(-0.25)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M8 11h6" /></svg></button>
          <button type="button" class="tng-image__tool" [attr.aria-label]="zoomInText()" [disabled]="scale() >= maxScale()" (click)="zoom(0.25)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M11 8v6M8 11h6" /></svg></button>
          <span class="tng-image__zoom" aria-live="polite">{{ percent() }}%</span>
          <button type="button" class="tng-image__tool" [attr.aria-label]="closeText()" (click)="close()"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        <div class="tng-image__stage" (click)="onStageClick($event)">
          <img
            class="tng-image__full"
            [src]="previewSrc() || src()"
            [alt]="alt()"
            draggable="false"
            [style.transform]="transform()"
            [class.is-dragging]="dragging()"
            (pointerdown)="dragStart($event)"
            (pointermove)="dragMove($event)"
            (pointerup)="dragEnd($event)"
            (pointercancel)="dragEnd($event)"
            (dblclick)="reset()"
          />
        </div>
      </div>
    }
  `,
  styles: `
    .tng-image { display: inline-block; position: relative; vertical-align: top; max-width: 100%; }
    .tng-image__img { display: block; max-width: 100%; border-radius: var(--tng-radius-sm); }
    .tng-image__trigger { position: relative; display: block; padding: 0; border: 0; background: none; cursor: zoom-in; border-radius: var(--tng-radius-sm); overflow: hidden; color: #fff; }
    .tng-image__trigger:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-image__hover {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 0.4rem;
      background: rgba(0, 0, 0, 0.45); font: 600 0.85rem var(--tng-font); opacity: 0; transition: opacity var(--tng-transition);
    }
    .tng-image__trigger:hover .tng-image__hover, .tng-image__trigger:focus-visible .tng-image__hover { opacity: 1; }
    .tng-image__mask { position: fixed; inset: 0; z-index: 1400; display: flex; flex-direction: column; background: rgba(5, 10, 20, 0.88); color: #fff; outline: none; overscroll-behavior: contain; }
    .tng-image__toolbar { position: absolute; top: 0.75rem; left: 50%; z-index: 1; display: flex; align-items: center; gap: 0.25rem; padding: 0.3rem 0.5rem; transform: translateX(-50%); border-radius: 999px; background: rgba(20, 28, 44, 0.85); }
    .tng-image__tool { display: inline-flex; align-items: center; justify-content: center; width: 2.4rem; height: 2.4rem; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
    .tng-image__tool:hover:not(:disabled) { background: rgba(255, 255, 255, 0.16); }
    .tng-image__tool:disabled { opacity: 0.4; cursor: default; }
    .tng-image__tool:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
    .tng-image__zoom { min-width: 3rem; text-align: center; font: 600 0.8rem var(--tng-font); font-variant-numeric: tabular-nums; }
    .tng-image__stage { flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 4rem 1rem 1rem; }
    .tng-image__full { max-width: 100%; max-height: 100%; user-select: none; touch-action: none; cursor: grab; transition: transform 160ms ease; }
    .tng-image__full.is-dragging { cursor: grabbing; transition: none; }
    @media (prefers-reduced-motion: reduce) { .tng-image__full, .tng-image__hover { transition: none; } }
  `,
})
export class TngImage {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  protected readonly previewText = computed(() => tngText(this.i18n, 'tng.image.previewLabel', this.previewLabel(), 'Preview'));
  protected readonly closeText = computed(() => tngText(this.i18n, 'tng.image.closeLabel', this.closeLabel(), 'Close'));
  protected readonly zoomInText = computed(() => tngText(this.i18n, 'tng.image.zoomInLabel', this.zoomInLabel(), 'Zoom in'));
  protected readonly zoomOutText = computed(() => tngText(this.i18n, 'tng.image.zoomOutLabel', this.zoomOutLabel(), 'Zoom out'));
  protected readonly rotateLeftText = computed(() => tngText(this.i18n, 'tng.image.rotateLeftLabel', this.rotateLeftLabel(), 'Rotate left'));
  protected readonly rotateRightText = computed(() => tngText(this.i18n, 'tng.image.rotateRightLabel', this.rotateRightLabel(), 'Rotate right'));
  private readonly dlg = viewChild<ElementRef<HTMLElement>>('dlg');
  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');

  /** URL of the image. */
  readonly src = input.required<string>();
  /** A larger image to show in the preview. Defaults to `src`. */
  readonly previewSrc = input<string>('');
  /** Alternative text of the image. */
  readonly alt = input('');
  /** CSS width of the image. */
  readonly width = input<string>('');
  /** CSS height of the image. */
  readonly height = input<string>('');
  /** Lets the user open a full-size preview by clicking the image. */
  readonly preview = input(false, { transform: booleanAttribute });
  /** Loads the image only when it is about to enter the viewport. */
  readonly lazy = input(true, { transform: booleanAttribute });
  /** Smallest zoom factor in the preview. */
  readonly minScale = input(0.5, { transform: numberAttribute });
  /** Largest zoom factor in the preview. */
  readonly maxScale = input(4, { transform: numberAttribute });
  /** Two-way flag that is true while the preview is open. */
  readonly opened = model(false);
  /** Accessible label of the preview trigger. */
  readonly previewLabel = input('Preview');
  /** Accessible label of the close button. */
  readonly closeLabel = input('Close');
  /** Accessible label of the zoom in button. */
  readonly zoomInLabel = input('Zoom in');
  /** Accessible label of the zoom out button. */
  readonly zoomOutLabel = input('Zoom out');
  /** Accessible label of the rotate left button. */
  readonly rotateLeftLabel = input('Rotate left');
  /** Accessible label of the rotate right button. */
  readonly rotateRightLabel = input('Rotate right');
  /** Emits when the preview is closed. */
  readonly previewClosed = output<void>();

  protected readonly scale = signal(1);
  protected readonly rotation = signal(0);
  protected readonly tx = signal(0);
  protected readonly ty = signal(0);
  protected readonly dragging = signal(false);
  protected readonly percent = computed(() => Math.round(this.scale() * 100));
  protected readonly transform = computed(() => `translate(${this.tx()}px, ${this.ty()}px) rotate(${this.rotation()}deg) scale(${this.scale()})`);
  private origin: { x: number; y: number; tx: number; ty: number } | null = null;
  private moved = false;

  open(): void {
    this.reset();
    this.opened.set(true);
    queueMicrotask(() => setTimeout(() => this.dlg()?.nativeElement.focus()));
  }

  close(): void {
    if (!this.opened()) return;
    this.opened.set(false);
    this.previewClosed.emit();
    setTimeout(() => this.trigger()?.nativeElement.focus());
  }

  protected reset(): void {
    this.scale.set(1);
    this.rotation.set(0);
    this.tx.set(0);
    this.ty.set(0);
  }

  protected zoom(delta: number): void {
    const next = Math.min(this.maxScale(), Math.max(this.minScale(), +(this.scale() + delta).toFixed(2)));
    this.scale.set(next);
    if (next <= 1) {
      this.tx.set(0);
      this.ty.set(0);
    }
  }

  protected rotate(deg: number): void {
    this.rotation.update((r) => r + deg);
  }

  protected onWheel(e: WheelEvent): void {
    e.preventDefault();
    this.zoom(e.deltaY < 0 ? 0.15 : -0.15);
  }

  protected onStageClick(e: MouseEvent): void {
    if (e.target === e.currentTarget && !this.moved) this.close();
  }

  protected onKey(e: KeyboardEvent): void {
    switch (e.key) {
      case 'Escape': e.preventDefault(); this.close(); break;
      case '+': case '=': this.zoom(0.25); break;
      case '-': case '_': this.zoom(-0.25); break;
      case 'r': case 'R': this.rotate(e.shiftKey ? -90 : 90); break;
      case '0': this.reset(); break;
      case 'Tab': this.trap(e); break;
    }
  }

  private trap(e: KeyboardEvent): void {
    const root = this.dlg()?.nativeElement;
    if (!root) return;
    const f = Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled)'));
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    const active = this.doc.activeElement;
    if (e.shiftKey && (active === first || active === root)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  protected dragStart(e: PointerEvent): void {
    this.moved = false;
    if (this.scale() <= 1) return;
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is no longer active; dragging still works without capture */
    }
    this.origin = { x: e.clientX, y: e.clientY, tx: this.tx(), ty: this.ty() };
    this.dragging.set(true);
  }

  protected dragMove(e: PointerEvent): void {
    if (!this.origin) return;
    this.moved = true;
    this.tx.set(this.origin.tx + e.clientX - this.origin.x);
    this.ty.set(this.origin.ty + e.clientY - this.origin.y);
  }

  protected dragEnd(e: PointerEvent): void {
    if (!this.origin) return;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    this.origin = null;
    this.dragging.set(false);
    setTimeout(() => (this.moved = false));
  }
}
