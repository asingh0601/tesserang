import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  OnDestroy,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';

interface Thumb {
  size: number;
  offset: number;
  visible: boolean;
}
const NONE: Thumb = { size: 0, offset: 0, visible: false };

/**
 * A scrollable region with a styled scrollbar drawn from the tokens, in both directions. Scrolling
 * itself stays native (wheel, touch, keyboard, find in page); only the bars are custom. Give the panel
 * a height (and a width if it should scroll sideways).
 *
 *     <tng-scroll-panel style="height: 200px">long content</tng-scroll-panel>
 *
 * @example
 * ```html
 * <tng-scroll-panel />
 * ```
 */
@Component({
  selector: 'tng-scroll-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './scroll-panel.scss',
  host: { class: 'tng-scroll-panel', '[class.tng-scroll-panel--auto-hide]': 'autoHide()' },
  template: `
    <div
      #viewport
      class="tng-scroll-panel__viewport"
      tabindex="0"
      [attr.role]="ariaLabel() ? 'region' : null"
      [attr.aria-label]="ariaLabel() || null"
      (scroll)="update()"
    >
      <div #content class="tng-scroll-panel__content"><ng-content /></div>
    </div>
    @if (y().visible) {
      <div class="tng-scroll-panel__track tng-scroll-panel__track--y" aria-hidden="true" (pointerdown)="onTrack($event, 'y')">
        <div
          class="tng-scroll-panel__thumb"
          [class.tng-scroll-panel__thumb--drag]="dragging() === 'y'"
          [style.height.px]="y().size"
          [style.transform]="'translateY(' + y().offset + 'px)'"
          (pointerdown)="onThumbDown($event, 'y')"
          (pointermove)="onThumbMove($event)"
          (pointerup)="onThumbUp($event)"
          (pointercancel)="onThumbUp($event)"
        ></div>
      </div>
    }
    @if (x().visible) {
      <div class="tng-scroll-panel__track tng-scroll-panel__track--x" aria-hidden="true" (pointerdown)="onTrack($event, 'x')">
        <div
          class="tng-scroll-panel__thumb"
          [class.tng-scroll-panel__thumb--drag]="dragging() === 'x'"
          [style.width.px]="x().size"
          [style.transform]="'translateX(' + x().offset + 'px)'"
          (pointerdown)="onThumbDown($event, 'x')"
          (pointermove)="onThumbMove($event)"
          (pointerup)="onThumbUp($event)"
          (pointercancel)="onThumbUp($event)"
        ></div>
      </div>
    }
  `,
})
export class TngScrollPanel implements OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  /** Fade the bars out until the pointer or focus is inside. */
  readonly autoHide = input(false, { transform: booleanAttribute });
  /** Names the scrollable region for screen readers. */
  readonly ariaLabel = input<string>();

  protected readonly y = signal<Thumb>(NONE);
  protected readonly x = signal<Thumb>(NONE);
  protected readonly dragging = signal<'x' | 'y' | null>(null);

  private ro: ResizeObserver | null = null;
  private dragStart = 0;
  private dragScroll = 0;
  private dragRatio = 1;
  private readonly min = 28;

  constructor() {
    afterNextRender(() => {
      this.update();
      if (typeof ResizeObserver === 'undefined') return;
      this.ro = new ResizeObserver(() => this.update());
      this.ro.observe(this.viewport().nativeElement);
      this.ro.observe(this.content().nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.ro?.disconnect();
  }

  /** Scrolls to a position in px. */
  scrollTo(opts: ScrollToOptions): void {
    this.viewport().nativeElement.scrollTo(opts);
  }

  /** Re-measures; called automatically on scroll and size changes. */
  update(): void {
    const v = this.viewport().nativeElement;
    this.y.set(this.measure(v.clientHeight, v.scrollHeight, v.scrollTop, this.trackLength('y')));
    this.x.set(this.measure(v.clientWidth, v.scrollWidth, v.scrollLeft, this.trackLength('x')));
  }

  private trackLength(axis: 'x' | 'y'): number {
    const v = this.viewport().nativeElement;
    // The bars sit inside the viewport; leave a corner for the other bar when both are shown.
    return (axis === 'y' ? v.clientHeight : v.clientWidth) - (this.bothVisible() ? 10 : 0);
  }

  private bothVisible(): boolean {
    const v = this.viewport().nativeElement;
    return v.scrollHeight > v.clientHeight + 1 && v.scrollWidth > v.clientWidth + 1;
  }

  private measure(view: number, total: number, pos: number, track: number): Thumb {
    if (total <= view + 1 || track <= 0) return NONE;
    const size = Math.max(this.min, Math.round((view / total) * track));
    const max = total - view;
    const offset = Math.round((pos / max) * (track - size));
    return { size, offset: Math.max(0, Math.min(track - size, offset)), visible: true };
  }

  protected onThumbDown(e: PointerEvent, axis: 'x' | 'y'): void {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const v = this.viewport().nativeElement;
    this.dragging.set(axis);
    this.dragStart = axis === 'y' ? e.clientY : e.clientX;
    this.dragScroll = axis === 'y' ? v.scrollTop : v.scrollLeft;
    const thumb = axis === 'y' ? this.y() : this.x();
    const track = this.trackLength(axis);
    const total = axis === 'y' ? v.scrollHeight - v.clientHeight : v.scrollWidth - v.clientWidth;
    this.dragRatio = total / Math.max(1, track - thumb.size);
  }

  protected onThumbMove(e: PointerEvent): void {
    const axis = this.dragging();
    if (!axis) return;
    const delta = ((axis === 'y' ? e.clientY : e.clientX) - this.dragStart) * this.dragRatio;
    const v = this.viewport().nativeElement;
    if (axis === 'y') v.scrollTop = this.dragScroll + delta;
    else v.scrollLeft = this.dragScroll + delta;
  }

  protected onThumbUp(e: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(null);
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  }

  /** A press on the empty track pages toward it. */
  protected onTrack(e: PointerEvent, axis: 'x' | 'y'): void {
    if (e.target !== e.currentTarget) return;
    const v = this.viewport().nativeElement;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = axis === 'y' ? e.clientY - rect.top : e.clientX - rect.left;
    const thumb = axis === 'y' ? this.y() : this.x();
    const dir = p < thumb.offset ? -1 : 1;
    if (axis === 'y') v.scrollBy({ top: dir * v.clientHeight * 0.9, behavior: 'smooth' });
    else v.scrollBy({ left: dir * v.clientWidth * 0.9, behavior: 'smooth' });
  }
}
