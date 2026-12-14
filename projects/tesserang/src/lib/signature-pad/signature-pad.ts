import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText, TngTextPipe } from '../i18n/i18n';
import { inkWidth, segmentAt, strokeToSvg, TngSignatureSegment, TngSignatureStroke, xmlAttr } from './signature-logic';

export * from './signature-logic';

/** Texts spoken by the live region of the pad. */
export interface TngSignaturePadMessages {
  /** Spoken after a stroke was added. */
  stroke: (count: number) => string;
  /** Spoken after the pad was cleared. */
  cleared: string;
  /** Spoken after the last stroke was removed. */
  undone: (count: number) => string;
}

const DEFAULT_MESSAGES: TngSignaturePadMessages = {
  stroke: (n) => (n === 1 ? 'Signature started, 1 stroke' : `${n} strokes`),
  cleared: 'Signature cleared',
  undone: (n) => (n === 0 ? 'Last stroke removed, the pad is empty' : `Last stroke removed, ${n} ${n === 1 ? 'stroke' : 'strokes'} left`),
};

/**
 * A canvas to draw a signature with mouse, touch or pen. The form value is a PNG data URL, or an empty string while
 * the pad is empty. The default ink follows the theme text colour (`--tng-text`), so it is light in dark mode.
 * Drawing needs a pointer; keyboard users get the Clear and Undo buttons and can set the value programmatically.
 *
 * @example
 * ```html
 * <tng-signature-pad #pad [showActions]="false" [height]="150" (changed)="refresh()" />
 * ```
 */
@Component({
  selector: 'tng-signature-pad',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngSignaturePad), multi: true }],
  host: {
    class: 'tng-sigpad',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-sigpad--readonly]': 'readonly()',
    '[class.tng-sigpad--empty]': 'empty()',
  },
  template: `
    <div #wrap class="tng-sigpad__wrap" [style.width]="cssWidth()" [style.height.px]="height()">
      <canvas
        #canvas
        class="tng-sigpad__canvas"
        role="img"
        [attr.aria-label]="ariaLabel() | tngText: 'tng.signaturePad.ariaLabel' : 'Signature pad. Draw with a mouse, finger or pen; use the buttons to undo or clear.'"
        (pointerdown)="onDown($event)"
        (pointermove)="onMove($event)"
        (pointerup)="onUp($event)"
        (pointercancel)="onUp($event)"
        (lostpointercapture)="onUp($event)"
      ></canvas>
      @if (empty() && !drawing() && placeholder()) {
        <span class="tng-sigpad__placeholder" aria-hidden="true">{{ placeholder() | tngText: 'tng.signaturePad.placeholder' : 'Sign here' }}</span>
      }
    </div>
    @if (showActions()) {
      <div class="tng-sigpad__actions">
        <button type="button" class="tng-sigpad__btn" data-action="undo" [disabled]="isDisabled() || readonly() || strokeCount() === 0" (click)="undo()">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a3.5 3.5 0 010 7H7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          {{ undoLabel() | tngText: 'tng.signaturePad.undoLabel' : 'Undo' }}
        </button>
        <button type="button" class="tng-sigpad__btn" data-action="clear" [disabled]="isDisabled() || readonly() || empty()" (click)="clear()">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 4h10M6.5 4V2.8h3V4M4.5 4l.6 9h5.8l.6-9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          {{ clearLabel() | tngText: 'tng.signaturePad.clearLabel' : 'Clear' }}
        </button>
      </div>
    }
    <div class="tng-sigpad__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
  `,
  styleUrl: './signature-pad.scss',
})
export class TngSignaturePad implements ControlValueAccessor {
  private readonly i18n = inject(TngI18n);

  /** Width of the pad in pixels or any CSS length; by default it fills its container. */
  readonly width = input<number | string | null>(null);
  /** Height of the pad in pixels. */
  readonly height = input(200, { transform: numberAttribute });
  /** Ink colour. Empty follows the theme text colour and changes with light and dark mode. */
  readonly penColor = input('');
  /** Ink width in pixels (a pen varies it with the pressure). */
  readonly penWidth = input(2.5, { transform: numberAttribute });
  /** Fill drawn behind the ink and included in the exported image; transparent by default. */
  readonly backgroundColor = input('transparent');
  /** Disables drawing and the buttons when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the signature without allowing changes when true. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the pad as invalid when true. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Hint drawn in the empty pad. */
  readonly placeholder = input('Sign here');
  /** Shows the Undo and Clear buttons under the pad. */
  readonly showActions = input(true, { transform: booleanAttribute });
  /** Text of the Clear button. */
  readonly clearLabel = input('Clear');
  /** Text of the Undo button. */
  readonly undoLabel = input('Undo');
  /** Accessible name of the drawing area. */
  readonly ariaLabel = input('Signature pad. Draw with a mouse, finger or pen; use the buttons to undo or clear.');
  /** Replaces any of the texts spoken by the live region (for translation). */
  readonly messages = input<Partial<TngSignaturePadMessages>>({});
  /** Emits the PNG data URL (or an empty string) after a stroke ends, after Undo and after Clear. */
  readonly changed = output<string>();

  protected readonly strokeCount = signal(0);
  protected readonly hasBase = signal(false);
  protected readonly drawing = signal(false);
  protected readonly announcement = signal('');
  protected readonly empty = computed(() => this.strokeCount() === 0 && !this.hasBase());
  protected readonly cssWidth = computed(() => {
    const w = this.width();
    return w == null || w === '' ? null : typeof w === 'number' ? `${w}px` : /^\d+(\.\d+)?$/.test(w) ? `${w}px` : w;
  });
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly wrapRef = viewChild<ElementRef<HTMLElement>>('wrap');
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private strokes: TngSignatureStroke[] = [];
  private current: TngSignatureStroke | null = null;
  private currentColor = '#000';
  private base: HTMLImageElement | null = null;
  private baseToken = 0;
  private pointerId: number | null = null;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private toggle = false;

  private onModelChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.endCapture());

    afterNextRender(() => {
      this.syncSize();
      const wrap = this.wrapRef()!.nativeElement;
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => this.syncSize());
        ro.observe(wrap);
        destroyRef.onDestroy(() => ro.disconnect());
      }
      const onResize = () => this.syncSize();
      window.addEventListener('resize', onResize);
      destroyRef.onDestroy(() => window.removeEventListener('resize', onResize));
      // The default ink follows the theme, so repaint when light or dark mode changes.
      const repaint = () => this.redraw();
      if (typeof MutationObserver !== 'undefined') {
        const mo = new MutationObserver(repaint);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tng-mode', 'class'] });
        destroyRef.onDestroy(() => mo.disconnect());
      }
      if (typeof matchMedia === 'function') {
        const mq = matchMedia('(prefers-color-scheme: dark)');
        mq.addEventListener?.('change', repaint);
        destroyRef.onDestroy(() => mq.removeEventListener?.('change', repaint));
      }
    });

    effect(() => {
      this.height();
      this.width();
      if (this.browser) afterNextRender(() => this.syncSize(), { injector: this.injector });
    });
    effect(() => {
      this.backgroundColor();
      if (this.browser && this.cssW > 0) this.redraw();
    });
    effect(() => {
      if (this.isDisabled() || this.readonly()) this.endCapture();
    });
  }

  // ---- public methods ---------------------------------------------------------------------------------------

  /** Removes the whole drawing and the value. */
  clear(): void {
    if (this.empty() && !this.current) return;
    this.strokes = [];
    this.current = null;
    this.base = null;
    this.baseToken++;
    this.hasBase.set(false);
    this.strokeCount.set(0);
    this.redraw();
    this.commit();
    this.say(this.msg().cleared);
  }

  /** Removes the last stroke. */
  undo(): void {
    if (this.strokes.length === 0) return;
    this.strokes.pop();
    this.strokeCount.set(this.strokes.length);
    this.redraw();
    this.commit();
    this.say(this.msg().undone(this.strokes.length));
  }

  /** Returns the drawing as a data URL of the given image type (PNG by default). */
  toDataURL(type = 'image/png', quality?: number): string {
    const canvas = this.canvasRef()?.nativeElement;
    return this.browser && canvas ? canvas.toDataURL(type, quality) : '';
  }

  /** Returns the drawing as an SVG document (vector strokes; an imported image is embedded). */
  toSVG(): string {
    const w = Math.round(this.cssW || this.fallbackW());
    const h = Math.round(this.cssH || this.height());
    const bg = this.backgroundColor();
    const parts: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`];
    if (bg && bg !== 'transparent') parts.push(`<rect width="100%" height="100%" fill="${xmlAttr(bg)}"/>`);
    if (this.base?.src) parts.push(`<image href="${xmlAttr(this.base.src)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`);
    parts.push('<g fill="none" stroke-linecap="round" stroke-linejoin="round">');
    const dflt = this.defaultColor();
    for (const s of this.strokes) parts.push(strokeToSvg(s, s.color ?? dflt));
    parts.push('</g></svg>');
    return parts.join('');
  }

  /** True when nothing is drawn. */
  isEmpty(): boolean {
    return this.empty();
  }

  // ---- pointer ----------------------------------------------------------------------------------------------

  protected onDown(e: PointerEvent): void {
    if (this.isDisabled() || this.readonly() || this.pointerId !== null || !e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try {
      this.canvasRef()?.nativeElement.setPointerCapture?.(e.pointerId);
    } catch {
      /* the pointer may already be gone */
    }
    this.pointerId = e.pointerId;
    this.currentColor = this.penColor() || this.defaultColor();
    this.current = { points: [this.pointFrom(e)], color: this.penColor() || null };
    this.strokes.push(this.current);
    this.drawing.set(true);
  }

  protected onMove(e: PointerEvent): void {
    const s = this.current;
    if (!s || e.pointerId !== this.pointerId) return;
    const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e]) this.addPoint(this.pointFrom(ev, s.points[s.points.length - 1].w));
  }

  protected onUp(e: PointerEvent): void {
    const s = this.current;
    if (!s || e.pointerId !== this.pointerId) return;
    if (e.type === 'pointerup') this.addPoint(this.pointFrom(e, s.points[s.points.length - 1].w));
    this.current = null;
    this.endCapture();
    this.drawing.set(false);
    const ctx = this.context();
    if (ctx) {
      if (s.points.length === 1) this.dot(ctx, s);
      else this.paint(ctx, segmentAt(s.points, s.points.length - 1), this.currentColor);
    }
    this.strokeCount.set(this.strokes.length);
    this.commit();
    this.say(this.msg().stroke(this.strokes.length));
    this.onTouched();
  }

  private pointFrom(e: PointerEvent, previousWidth?: number) {
    const r = this.canvasRef()!.nativeElement.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: inkWidth(this.penWidth(), e.pointerType, e.pressure, previousWidth) };
  }

  private addPoint(p: { x: number; y: number; w: number }): void {
    const s = this.current;
    if (!s) return;
    const last = s.points[s.points.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 1) return;
    s.points.push(p);
    const ctx = this.context();
    if (ctx && s.points.length >= 2) this.paint(ctx, segmentAt(s.points, s.points.length - 2), this.currentColor);
  }

  private endCapture(): void {
    if (this.pointerId === null) return;
    const id = this.pointerId;
    this.pointerId = null;
    try {
      const c = this.canvasRef()?.nativeElement;
      if (c?.hasPointerCapture?.(id)) c.releasePointerCapture(id);
    } catch {
      /* already released */
    }
  }

  // ---- drawing ----------------------------------------------------------------------------------------------

  private context(): CanvasRenderingContext2D | null {
    const canvas = this.canvasRef()?.nativeElement;
    return this.browser && canvas ? (canvas.getContext('2d') ?? null) : null;
  }

  private defaultColor(): string {
    const canvas = this.canvasRef()?.nativeElement;
    return this.browser && canvas ? getComputedStyle(canvas).color || '#000' : '#000';
  }

  private fallbackW(): number {
    const w = this.width();
    return typeof w === 'number' ? w : parseFloat(String(w)) || 300;
  }

  private paint(ctx: CanvasRenderingContext2D, s: TngSignatureSegment, color: string): void {
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    if (s.cx === undefined) ctx.lineTo(s.x1, s.y1);
    else ctx.quadraticCurveTo(s.cx, s.cy!, s.x1, s.y1);
    ctx.strokeStyle = color;
    ctx.lineWidth = s.w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  private dot(ctx: CanvasRenderingContext2D, s: TngSignatureStroke, color = s.color ?? this.currentColor): void {
    const p = s.points[0];
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.w / 2), 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  private redraw(): void {
    const ctx = this.context();
    const canvas = this.canvasRef()?.nativeElement;
    if (!ctx || !canvas) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssW, this.cssH);
    const bg = this.backgroundColor();
    if (bg && bg !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }
    if (this.base) ctx.drawImage(this.base, 0, 0, this.cssW, this.cssH);
    const dflt = this.defaultColor();
    if (this.current && !this.penColor()) this.currentColor = dflt;
    for (const s of this.strokes) {
      const color = s.color ?? dflt;
      const p = s.points;
      if (p.length === 1) {
        this.dot(ctx, s, color);
        continue;
      }
      const last = s === this.current ? p.length - 2 : p.length - 1;
      for (let i = 0; i <= last; i++) this.paint(ctx, segmentAt(p, i), color);
    }
  }

  /** Matches the canvas to the size of its container and the device pixel ratio, scaling the strokes with it. */
  private syncSize(): void {
    const wrap = this.wrapRef()?.nativeElement;
    const canvas = this.canvasRef()?.nativeElement;
    if (!this.browser || !wrap || !canvas) return;
    const w = wrap.clientWidth || this.fallbackW();
    const h = wrap.clientHeight || this.height();
    const dpr = window.devicePixelRatio || 1;
    if (w === this.cssW && h === this.cssH && dpr === this.dpr) return;
    if (this.cssW > 0 && this.cssH > 0 && (w !== this.cssW || h !== this.cssH)) {
      const fx = w / this.cssW;
      const fy = h / this.cssH;
      for (const s of this.strokes) {
        for (const p of s.points) {
          p.x *= fx;
          p.y *= fy;
        }
      }
    }
    this.cssW = w;
    this.cssH = h;
    this.dpr = dpr;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    this.redraw();
  }

  // ---- value ------------------------------------------------------------------------------------------------

  private msg(): TngSignaturePadMessages {
    const user = this.messages();
    const i18n = this.i18n;
    return {
      stroke:
        user.stroke ??
        ((n) => (n === 1 ? tngText(i18n, 'tng.signaturePad.messages.strokeFirst', undefined, DEFAULT_MESSAGES.stroke(1)) : tngText(i18n, 'tng.signaturePad.messages.strokes', undefined, '{count} strokes', { count: n }))),
      cleared: tngText(i18n, 'tng.signaturePad.messages.cleared', user.cleared, DEFAULT_MESSAGES.cleared),
      undone:
        user.undone ??
        ((n) =>
          n === 0
            ? tngText(i18n, 'tng.signaturePad.messages.undoneEmpty', undefined, DEFAULT_MESSAGES.undone(0))
            : n === 1
              ? tngText(i18n, 'tng.signaturePad.messages.undoneOne', undefined, DEFAULT_MESSAGES.undone(1))
              : tngText(i18n, 'tng.signaturePad.messages.undoneMany', undefined, 'Last stroke removed, {count} strokes left', { count: n })),
    };
  }

  private say(text: string): void {
    this.toggle = !this.toggle;
    this.announcement.set(text + (this.toggle ? ' ' : ''));
  }

  private commit(): void {
    const v = this.empty() ? '' : this.toDataURL('image/png');
    this.onModelChange(v);
    this.changed.emit(v);
  }

  writeValue(v: unknown): void {
    const url = typeof v === 'string' ? v : '';
    this.strokes = [];
    this.current = null;
    this.base = null;
    const token = ++this.baseToken;
    this.strokeCount.set(0);
    this.hasBase.set(false);
    if (this.browser && this.cssW > 0) this.redraw();
    if (!url || !this.browser || typeof Image === 'undefined') return;
    const img = new Image();
    img.onload = () => {
      if (token !== this.baseToken) return;
      this.base = img;
      this.hasBase.set(true);
      this.redraw();
    };
    img.src = url;
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
