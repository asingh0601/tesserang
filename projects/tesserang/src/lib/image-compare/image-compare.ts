import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, model, numberAttribute, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

/**
 * A before / after comparison: drag the handle (or use the arrow keys) to reveal more of either image.
 *
 * @example
 * ```html
 * <tng-image-compare [before]="beforeUrl" [after]="afterUrl" [(position)]="pos" />
 * ```
 */
@Component({
  selector: 'tng-image-compare',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-compare', '[class.tng-compare--vertical]': 'orientation() === "vertical"' },
  template: `
    <img class="tng-compare__img" [src]="after()" [alt]="afterAltText()" draggable="false" />
    <img class="tng-compare__img tng-compare__before" [src]="before()" [alt]="beforeAltText()" draggable="false" [style.clip-path]="clip()" />
    <div
      class="tng-compare__handle"
      role="slider"
      tabindex="0"
      [attr.aria-label]="labelText()"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="rounded()"
      [attr.aria-orientation]="orientation()"
      [class.is-active]="active()"
      [style.left.%]="orientation() === 'horizontal' ? pos() : null"
      [style.top.%]="orientation() === 'vertical' ? pos() : null"
      (pointerdown)="start($event)"
      (pointermove)="move($event)"
      (pointerup)="end($event)"
      (pointercancel)="end($event)"
      (keydown)="onKey($event)"
    >
      <span class="tng-compare__grip" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg>
      </span>
    </div>
  `,
  styles: `
    .tng-compare { position: relative; display: block; overflow: hidden; max-width: 100%; border-radius: var(--tng-radius); background: var(--tng-surface-raised); user-select: none; line-height: 0; }
    .tng-compare__img { display: block; width: 100%; height: auto; pointer-events: none; }
    .tng-compare__before { position: absolute; inset: 0; height: 100%; object-fit: cover; }
    .tng-compare__handle {
      position: absolute; top: 0; bottom: 0; width: 2.5rem; margin-left: -1.25rem; display: flex; align-items: center; justify-content: center;
      cursor: ew-resize; touch-action: none; outline: none;
    }
    .tng-compare__handle::before { content: ''; position: absolute; top: 0; bottom: 0; left: calc(50% - 1px); width: 2px; background: #fff; box-shadow: 0 0 4px rgba(0, 0, 0, 0.5); }
    .tng-compare__grip {
      position: relative; display: inline-flex; align-items: center; justify-content: center; width: 2.4rem; height: 2.4rem; border-radius: 50%;
      background: var(--tng-primary); color: var(--tng-on-primary); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35); transition: box-shadow var(--tng-transition);
    }
    .tng-compare__handle:focus-visible .tng-compare__grip { box-shadow: 0 0 0 3px #fff, 0 0 0 6px var(--tng-primary); }
    .tng-compare--vertical .tng-compare__handle { left: 0 !important; right: 0; top: auto; bottom: auto; width: auto; height: 2.5rem; margin: -1.25rem 0 0; cursor: ns-resize; }
    .tng-compare--vertical .tng-compare__handle::before { top: calc(50% - 1px); bottom: auto; left: 0; right: 0; width: auto; height: 2px; }
    .tng-compare--vertical .tng-compare__grip svg { transform: rotate(90deg); }
    @media (prefers-reduced-motion: reduce) { .tng-compare__grip { transition: none; } }
  `,
})
export class TngImageCompare {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The image shown on the left (or top). */
  readonly before = input.required<string>();
  /** URL of the image shown on the right or bottom of the slider. */
  readonly after = input.required<string>();
  /** Alternative text of the before image. */
  readonly beforeAlt = input('Before');
  /** Alternative text of the after image. */
  readonly afterAlt = input('After');
  /** Accessible name of the slider handle. */
  readonly label = input('Comparison position');
  /** Direction of the split: horizontal (default) or vertical. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** The divider position, 0 to 100. */
  readonly position = model(50);
  /** Percentage the handle moves per arrow key press. */
  readonly step = input(2, { transform: numberAttribute });

  private readonly i18n = inject(TngI18n);
  protected readonly beforeAltText = computed(() => tngText(this.i18n, 'tng.imageCompare.beforeAlt', this.beforeAlt(), 'Before'));
  protected readonly afterAltText = computed(() => tngText(this.i18n, 'tng.imageCompare.afterAlt', this.afterAlt(), 'After'));
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.imageCompare.label', this.label(), 'Comparison position'));

  protected readonly active = signal(false);
  /** The position kept inside 0 to 100; a bound NaN or out of range value cannot break the layout. */
  protected readonly pos = computed(() => {
    const p = Number(this.position());
    return Number.isFinite(p) ? Math.min(100, Math.max(0, p)) : 50;
  });
  protected readonly rounded = computed(() => Math.round(this.pos()));
  protected readonly clip = computed(() =>
    this.orientation() === 'horizontal' ? `inset(0 ${100 - this.pos()}% 0 0)` : `inset(0 0 ${100 - this.pos()}% 0)`,
  );

  protected start(e: PointerEvent): void {
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is no longer active; dragging still works without capture */
    }
    this.active.set(true);
    this.update(e);
  }

  protected move(e: PointerEvent): void {
    if (this.active()) this.update(e);
  }

  protected end(e: PointerEvent): void {
    this.active.set(false);
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  }

  private update(e: PointerEvent): void {
    const r = this.el.nativeElement.getBoundingClientRect();
    const p = this.orientation() === 'horizontal' ? ((e.clientX - r.left) / r.width) * 100 : ((e.clientY - r.top) / r.height) * 100;
    if (!Number.isFinite(p)) return; // a hidden or zero sized box has no meaningful position
    this.position.set(Math.min(100, Math.max(0, p)));
  }

  protected onKey(e: KeyboardEvent): void {
    const dec = this.orientation() === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
    const inc = this.orientation() === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
    const st = Number.isFinite(this.step()) ? this.step() : 2;
    let v = this.pos();
    if (e.key === dec || e.key === (this.orientation() === 'horizontal' ? 'ArrowDown' : 'ArrowLeft')) v -= st * (e.shiftKey ? 5 : 1);
    else if (e.key === inc || e.key === (this.orientation() === 'horizontal' ? 'ArrowUp' : 'ArrowRight')) v += st * (e.shiftKey ? 5 : 1);
    else if (e.key === 'Home') v = 0;
    else if (e.key === 'End') v = 100;
    else if (e.key === 'PageDown') v -= 10;
    else if (e.key === 'PageUp') v += 10;
    else return;
    e.preventDefault();
    this.position.set(Math.min(100, Math.max(0, v)));
  }
}
