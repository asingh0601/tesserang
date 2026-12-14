import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import {
  TngCropHandle,
  TngPoint,
  TngCropRect,
  tngClampCenter,
  tngConstrainRect,
  tngFitAspect,
  tngFitScale,
  tngInitialBox,
  tngLimitSide,
  tngMaxScaleForMin,
  tngMinScale,
  tngOutputSize,
  tngRectInStage,
  tngRectInsideImage,
  tngResizeRect,
  tngRotatedBounds,
  tngSeedRect,
  tngSlideRect,
} from './image-cropper-math';

/** Options of `crop()`. */
export interface TngCropOptions {
  /** The file type: `image/png` (default), `image/jpeg` or `image/webp`. */
  type?: 'image/png' | 'image/jpeg' | 'image/webp';
  /** The quality from 0 to 1 for JPEG and WebP (default 0.92). */
  quality?: number;
  /** The largest width of the result; a bigger crop is scaled down (overrides `maxOutputWidth`). */
  maxWidth?: number;
  /** The largest height of the result (overrides `maxOutputHeight`). */
  maxHeight?: number;
}

/** Why the picture could not be loaded or cropped. */
export interface TngCropFailure {
  /** `decode`: the file is not a picture the browser can read. `tainted`: a picture from another origin without CORS cannot be exported. */
  code: 'decode' | 'tainted' | 'nosource' | 'export';
  /** The message shown to the user. */
  message: string;
}

/** The payload of the `loaded` output. */
export interface TngCropLoaded {
  /** The width in pixels as used by the cropper (after the size guard). */
  width: number;
  /** The height in pixels as used by the cropper. */
  height: number;
  /** The width of the original picture. */
  originalWidth: number;
  /** The height of the original picture. */
  originalHeight: number;
  /** True when the picture was scaled down because it was larger than `maxSourceSize`. */
  downscaled: boolean;
}

/** A button of the aspect ratio row. */
export interface TngAspectPreset {
  /** The text on the button. */
  label: string;
  /** Width divided by height; `null` is free. */
  value: number | null;
}

/** Every user-visible text of the cropper. */
export interface TngImageCropperLabels {
  stage: string;
  hint: string;
  aspect: string;
  free: string;
  rotateLeft: string;
  rotateRight: string;
  flipHorizontal: string;
  flipVertical: string;
  zoomOut: string;
  zoomIn: string;
  zoom: string;
  rotation: string;
  reset: string;
  size: string;
  loading: string;
  errorDecode: string;
  errorTainted: string;
  errorNoSource: string;
  errorExport: string;
}

const DEFAULT_LABELS: TngImageCropperLabels = {
  stage: 'Crop area',
  hint: 'Arrow keys move the crop area, Shift makes the steps bigger, Alt with arrows resizes it, plus and minus zoom, square brackets rotate.',
  aspect: 'Aspect ratio',
  free: 'Free',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  flipHorizontal: 'Flip horizontally',
  flipVertical: 'Flip vertically',
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  zoom: 'Zoom',
  rotation: 'Fine rotation',
  reset: 'Reset',
  size: '{width} × {height} px',
  loading: 'Loading picture',
  errorDecode: 'This file could not be read as a picture.',
  errorTainted: 'This picture comes from another site that does not allow it to be cropped.',
  errorNoSource: 'There is no picture to crop.',
  errorExport: 'The cropped picture could not be created.',
};

const HANDLES: TngCropHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const MIN_BOX = 24;

interface Loaded {
  image: CanvasImageSource;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  tainted: boolean;
}

interface Drag {
  mode: 'move' | 'resize' | 'pan';
  handle: TngCropHandle | null;
  startX: number;
  startY: number;
  box: TngCropRect;
  center: TngPoint;
}

let uid = 0;

/**
 * An image cropper: drag the box or its eight handles, zoom with the wheel, pinch or slider, rotate by 90 degrees or freely, flip,
 * lock an aspect ratio and pick a rectangle or circle mask. The crop box always stays inside the picture. EXIF orientation is applied,
 * and pictures larger than `maxSourceSize` are scaled down on load. Call `crop()` to get the result as a Blob.
 * Keyboard (focus the crop area): arrows move the box (Shift: 10 px), Alt+arrows resize it, plus and minus zoom, `[` and `]` rotate.
 *
 * @example
 * ```html
 * <tng-image-cropper />
 * ```
 */
@Component({
  selector: 'tng-image-cropper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './image-cropper.scss',
  host: { class: 'tng-image-cropper' },
  template: `
    <div
      #stage
      class="tng-crop__stage"
      role="group"
      tabindex="0"
      [style.height]="height()"
      [attr.aria-label]="L().stage"
      [attr.aria-describedby]="hintId"
      (keydown)="onKey($event)"
      (pointerdown)="onDown($event)"
      (pointermove)="onMove($event)"
      (pointerup)="onUp($event)"
      (pointercancel)="onUp($event)"
      (wheel)="onWheel($event)"
    >
      <canvas #view class="tng-crop__canvas" aria-hidden="true"></canvas>
      @if (ready()) {
        <div
          class="tng-crop__box"
          [class.tng-crop__box--circle]="shape() === 'circle'"
          [class.is-active]="dragging()"
          [style.left.px]="box().x"
          [style.top.px]="box().y"
          [style.width.px]="box().w"
          [style.height.px]="box().h"
          data-part="box"
        >
          @if (showGrid()) {
            <span class="tng-crop__grid" aria-hidden="true"></span>
          }
          @for (h of handles; track h) {
            <span class="tng-crop__h" [attr.data-handle]="h" aria-hidden="true"></span>
          }
        </div>
      }
      @if (loading()) {
        <div class="tng-crop__msg" role="status">{{ L().loading }}</div>
      }
      @if (error(); as err) {
        <div class="tng-crop__msg tng-crop__msg--error" role="alert">{{ err.message }}</div>
      }
    </div>
    <span class="tng-crop__hint" [id]="hintId">{{ L().hint }}</span>

    @if (showToolbar()) {
      <div class="tng-crop__bar">
        @if (shape() !== 'circle' && presets().length) {
          <div class="tng-crop__group" role="group" [attr.aria-label]="L().aspect">
            @for (p of presets(); track p.label) {
              <button type="button" class="tng-crop__chip" [attr.aria-pressed]="aspectRatio() === p.value" [class.is-on]="aspectRatio() === p.value" [disabled]="!ready()" (click)="aspectRatio.set(p.value)">{{ p.label === 'Free' ? L().free : p.label }}</button>
            }
          </div>
        }
        <div class="tng-crop__tools">
          <button type="button" class="tng-crop__tool" [attr.aria-label]="L().rotateLeft" [attr.title]="L().rotateLeft" [disabled]="!ready()" (click)="rotate(-1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 109-9 M3 4v5h5" /></svg>
          </button>
          <button type="button" class="tng-crop__tool" [attr.aria-label]="L().rotateRight" [attr.title]="L().rotateRight" [disabled]="!ready()" (click)="rotate(1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 11-9-9 M21 4v5h-5" /></svg>
          </button>
          <button type="button" class="tng-crop__tool" [attr.aria-label]="L().flipHorizontal" [attr.title]="L().flipHorizontal" [attr.aria-pressed]="flipX()" [class.is-on]="flipX()" [disabled]="!ready()" (click)="flip('horizontal')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18 M8 7L3 17h5z M16 7l5 10h-5z" /></svg>
          </button>
          <button type="button" class="tng-crop__tool" [attr.aria-label]="L().flipVertical" [attr.title]="L().flipVertical" [attr.aria-pressed]="flipY()" [class.is-on]="flipY()" [disabled]="!ready()" (click)="flip('vertical')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18 M7 8L17 3v5z M7 16l10 5v-5z" /></svg>
          </button>
          <span class="tng-crop__sep" aria-hidden="true"></span>
          <button type="button" class="tng-crop__tool" [attr.aria-label]="L().zoomOut" [attr.title]="L().zoomOut" [disabled]="!ready()" (click)="zoomBy(1 / 1.15)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
          </button>
          <input type="range" class="tng-crop__range" min="1" [attr.max]="maxZoom()" step="0.01" [attr.aria-label]="L().zoom" [value]="zoom()" [disabled]="!ready()" (input)="onZoomSlider($event)" />
          <button type="button" class="tng-crop__tool" [attr.aria-label]="L().zoomIn" [attr.title]="L().zoomIn" [disabled]="!ready()" (click)="zoomBy(1.15)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14 M12 5v14" /></svg>
          </button>
          <button type="button" class="tng-crop__tool tng-crop__tool--text" [disabled]="!ready()" (click)="reset()">{{ L().reset }}</button>
        </div>
        <label class="tng-crop__fine">
          <span>{{ L().rotation }}</span>
          <input type="range" class="tng-crop__range" min="-45" max="45" step="0.5" [value]="fine()" [disabled]="!ready()" (input)="onFine($event)" />
          <output>{{ fine() }}°</output>
        </label>
        <span class="tng-crop__size" aria-live="polite">{{ sizeText() }}</span>
      </div>
    }
    <span class="tng-crop__live" role="status" aria-live="polite">{{ announce() }}</span>
  `,
})
export class TngImageCropper {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly i18n = inject(TngI18n);

  /** The picture: an address (URL or data URL), a File or a Blob. */
  readonly src = input<string | File | Blob | null>(null);
  /** `rect` for a rectangular box or `circle` for a round one (the aspect is then 1; the exported pixels stay square unless `maskOutput` is set). */
  readonly shape = input<'rect' | 'circle'>('rect');
  /** Width divided by height of the box; `null` is free (two-way). */
  readonly aspectRatio = model<number | null>(null);
  /** The buttons of the aspect row; an empty list hides the row. */
  readonly aspectPresets = input<TngAspectPreset[]>([
    { label: 'Free', value: null },
    { label: '1:1', value: 1 },
    { label: '4:3', value: 4 / 3 },
    { label: '16:9', value: 16 / 9 },
  ]);
  /** Shows the toolbar; hide it to build your own and use the public methods. */
  readonly showToolbar = input(true, { transform: booleanAttribute });
  /** Shows the rule-of-thirds lines inside the box. */
  readonly showGrid = input(true, { transform: booleanAttribute });
  /** The height of the crop area, as a CSS length. */
  readonly height = input<string>('22rem');
  /** The largest zoom, as a multiple of the zoom that fits the picture. */
  readonly maxZoom = input(8, { transform: numberAttribute });
  /** The smallest result width in image pixels; the box cannot be made smaller than this (0 is no limit). */
  readonly minOutputWidth = input(0, { transform: numberAttribute });
  /** The smallest result height in image pixels (0 is no limit). */
  readonly minOutputHeight = input(0, { transform: numberAttribute });
  /** The largest result width in pixels; a bigger crop is scaled down on export (0 is no limit). */
  readonly maxOutputWidth = input(0, { transform: numberAttribute });
  /** The largest result height in pixels (0 is no limit). */
  readonly maxOutputHeight = input(0, { transform: numberAttribute });
  /** Pictures with a side longer than this are scaled down when loaded (default 8192). */
  readonly maxSourceSize = input(8192, { transform: numberAttribute });
  /** The colour behind the picture in a JPEG result, where the picture does not cover the box. */
  readonly background = input<string>('#ffffff');
  /** With the circle shape, makes the area outside the circle transparent in the result (it is square pixels otherwise). */
  readonly maskOutput = input(false, { transform: booleanAttribute });
  /** Replaces any of the texts of the cropper (for translation). */
  readonly labels = input<Partial<TngImageCropperLabels>>({});

  /** Emits when the picture has been loaded and decoded. */
  readonly loaded = output<TngCropLoaded>();
  /** Emits the size in pixels the result would have, whenever the box, zoom or limits change. */
  readonly cropChange = output<{ width: number; height: number }>();
  /** Emits when the picture cannot be read or the crop cannot be exported (for example a CORS tainted canvas). */
  readonly failed = output<TngCropFailure>();

  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly view = viewChild<ElementRef<HTMLCanvasElement>>('view');

  protected readonly handles = HANDLES;
  protected readonly hintId = `tng-crop-hint-${++uid}`;
  protected readonly L = computed<TngImageCropperLabels>(() => {
    const user = this.labels();
    const out = { ...DEFAULT_LABELS, ...user };
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngImageCropperLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.imageCropper.labels.' + k, user[k], DEFAULT_LABELS[k]);
    }
    return out;
  });
  protected readonly presets = computed(() => this.aspectPresets());
  protected readonly source = signal<Loaded | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<TngCropFailure | null>(null);
  protected readonly stageW = signal(0);
  protected readonly stageH = signal(0);
  protected readonly rot90 = signal(0);
  protected readonly fine = signal(0);
  protected readonly flipX = signal(false);
  protected readonly flipY = signal(false);
  protected readonly scale = signal(1);
  protected readonly center = signal<TngPoint>({ x: 0, y: 0 });
  protected readonly box = signal<TngCropRect>({ x: 0, y: 0, w: 0, h: 0 });
  protected readonly dragging = signal(false);
  protected readonly announce = signal('');

  protected readonly ready = computed(() => !!this.source() && this.stageW() > 0 && this.box().w > 0);
  protected readonly deg = computed(() => this.rot90() * 90 + this.fine());
  protected readonly effectiveAspect = computed(() => (this.shape() === 'circle' ? 1 : this.aspectRatio() || null));
  protected readonly fit = computed(() => {
    const s = this.source();
    return s ? tngFitScale(this.stageW(), this.stageH(), s.width, s.height, this.deg()) : 1;
  });
  protected readonly zoom = computed(() => Math.max(1, Math.round((this.scale() / this.fit()) * 100) / 100));
  protected readonly outSize = computed(() => {
    const b = this.box();
    const s = this.scale();
    if (!this.ready() || !(s > 0)) return { width: 0, height: 0 };
    return tngOutputSize(b.w / s, b.h / s, this.limits());
  });
  protected readonly sizeText = computed(() => {
    const o = this.outSize();
    return o.width ? this.L().size.replace('{width}', String(o.width)).replace('{height}', String(o.height)) : '';
  });

  private readonly pointers = new Map<number, TngPoint>();
  private drag: Drag | null = null;
  private lastPinch: { d: number; mid: TngPoint } | null = null;
  private lastAspect: number | null | undefined = undefined;
  private loadId = 0;

  constructor() {
    // Load the picture whenever `src` changes; a newer load cancels the older one.
    effect((onCleanup) => {
      const s = this.src();
      const max = this.maxSourceSize();
      const id = ++this.loadId;
      const ac = new AbortController();
      onCleanup(() => ac.abort());
      untracked(() => {
        this.source.set(null);
        this.error.set(null);
        this.box.set({ x: 0, y: 0, w: 0, h: 0 });
        this.loading.set(!!s);
      });
      if (!s || !this.browser) return;
      this.load(s, max, ac.signal)
        .then((l) => {
          if (id !== this.loadId || ac.signal.aborted) return;
          this.rot90.set(0);
          this.fine.set(0);
          this.flipX.set(false);
          this.flipY.set(false);
          this.source.set(l);
          this.loading.set(false);
          this.layout();
          this.loaded.emit({ width: l.width, height: l.height, originalWidth: l.originalWidth, originalHeight: l.originalHeight, downscaled: l.width !== l.originalWidth || l.height !== l.originalHeight });
        })
        .catch((e: unknown) => {
          if (id !== this.loadId || ac.signal.aborted || (e as { name?: string })?.name === 'AbortError') return;
          this.loading.set(false);
          this.fail({ code: 'decode', message: this.L().errorDecode });
        });
    });

    // Keep the geometry in step with the size of the crop area.
    effect((onCleanup) => {
      const el = this.stage()?.nativeElement;
      if (!el || !this.browser || typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(() => this.onStageResize(el));
      ro.observe(el);
      this.onStageResize(el);
      onCleanup(() => ro.disconnect());
    });

    // A new aspect ratio or shape reshapes the box.
    effect(() => {
      const a = this.effectiveAspect();
      untracked(() => {
        if (this.lastAspect === undefined || !this.ready()) {
          this.lastAspect = a;
          return;
        }
        if (a === this.lastAspect) return;
        this.lastAspect = a;
        this.reshape(a);
      });
    });

    // Limits that depend on the box may need the scale pulled back.
    effect(() => {
      this.limits();
      untracked(() => {
        if (this.ready()) this.setScale(this.scale(), this.boxCenter());
      });
    });

    // Paint the picture.
    effect(() => {
      const canvas = this.view()?.nativeElement;
      const src = this.source();
      const w = this.stageW();
      const h = this.stageH();
      const c = this.center();
      const s = this.scale();
      const deg = this.deg();
      const fx = this.flipX();
      const fy = this.flipY();
      if (!canvas || !this.browser) return;
      const dpr = Math.min(this.doc.defaultView?.devicePixelRatio ?? 1, 3);
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pw, ph);
      if (!src || !ready(src)) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.paint(ctx, src, c, s, deg, fx, fy);
    });

    // Report the result size.
    effect(() => {
      const o = this.outSize();
      if (o.width) untracked(() => this.cropChange.emit(o));
    });
  }

  // ----- public methods -----

  /** Renders the cropped area to a Blob. Rejects (and emits `failed`) when there is no picture or the canvas is tainted. */
  async crop(options: TngCropOptions = {}): Promise<Blob> {
    const src = this.source();
    if (!src || !this.ready()) return this.reject({ code: 'nosource', message: this.L().errorNoSource });
    const b = this.box();
    const s = this.scale();
    const size = tngOutputSize(b.w / s, b.h / s, {
      ...this.limits(),
      maxWidth: options.maxWidth ?? this.maxOutputWidth(),
      maxHeight: options.maxHeight ?? this.maxOutputHeight(),
    });
    const type = options.type ?? 'image/png';
    const canvas = this.doc.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return this.reject({ code: 'export', message: this.L().errorExport });
    const kx = size.width / b.w;
    const ky = size.height / b.h;
    if (type === 'image/jpeg') {
      ctx.fillStyle = this.background();
      ctx.fillRect(0, 0, size.width, size.height);
    }
    ctx.setTransform(kx, 0, 0, ky, -b.x * kx, -b.y * ky);
    if (this.shape() === 'circle' && this.maskOutput()) {
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
      ctx.clip();
    }
    this.paint(ctx, src, this.center(), s, this.deg(), this.flipX(), this.flipY());
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, options.quality ?? 0.92));
      if (!blob) return this.reject({ code: 'export', message: this.L().errorExport });
      return blob;
    } catch (e) {
      const tainted = (e as { name?: string })?.name === 'SecurityError' || src.tainted;
      return this.reject(tainted ? { code: 'tainted', message: this.L().errorTainted } : { code: 'export', message: this.L().errorExport });
    }
  }

  /** Rotates by 90 degrees (1 is clockwise, -1 counter-clockwise) and resets the box and zoom. */
  rotate(direction: 1 | -1): void {
    if (!this.source()) return;
    this.rot90.set((this.rot90() + direction + 4) % 4);
    this.layout();
  }

  /** Sets the fine rotation in degrees (kept between -45 and 45); the picture zooms in as far as needed to cover the box. */
  setFineRotation(degrees: number): void {
    if (!this.ready() || !Number.isFinite(degrees)) return;
    this.fine.set(Math.min(45, Math.max(-45, Math.round(degrees * 2) / 2)));
    this.settle();
  }

  /** Mirrors the picture horizontally or vertically. */
  flip(axis: 'horizontal' | 'vertical'): void {
    if (!this.ready()) return;
    if (axis === 'horizontal') this.flipX.set(!this.flipX());
    else this.flipY.set(!this.flipY());
    // A mirror image turns the fine rotation round as well.
    this.rot90.set((4 - this.rot90()) % 4);
    this.fine.set(-this.fine() || 0);
    this.settle();
  }

  /** Multiplies the zoom by `factor` around the middle of the box. */
  zoomBy(factor: number): void {
    if (this.ready()) this.setScale(this.scale() * factor, this.boxCenter());
  }

  /** Sets the zoom as a multiple of the zoom that fits the picture (1 is fit). */
  setZoom(zoom: number): void {
    if (this.ready()) this.setScale(this.fit() * zoom, this.boxCenter());
  }

  /** Puts the picture, zoom, rotation and box back to the start. */
  reset(): void {
    if (!this.source()) return;
    this.rot90.set(0);
    this.fine.set(0);
    this.flipX.set(false);
    this.flipY.set(false);
    this.layout();
  }

  // ----- geometry -----

  private limits() {
    return {
      minWidth: this.minOutputWidth(),
      minHeight: this.minOutputHeight(),
      maxWidth: this.maxOutputWidth(),
      maxHeight: this.maxOutputHeight(),
    };
  }

  private boxCenter(): TngPoint {
    const b = this.box();
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  }

  private ok = (r: TngCropRect): boolean => {
    const s = this.source();
    if (!s) return false;
    return tngRectInStage(r, this.stageW(), this.stageH()) && tngRectInsideImage(r, this.center(), this.scale(), this.deg(), s.width, s.height);
  };

  private minBox(): { w: number; h: number } {
    const s = this.scale();
    return { w: Math.max(MIN_BOX, this.minOutputWidth() * s), h: Math.max(MIN_BOX, this.minOutputHeight() * s) };
  }

  /** Fits the picture to the stage, centres it and puts a first box on it. */
  private layout(): void {
    const s = this.source();
    const W = this.stageW();
    const H = this.stageH();
    if (!s || W <= 0 || H <= 0) return;
    const fit = tngFitScale(W, H, s.width, s.height, this.deg());
    this.scale.set(fit);
    this.center.set({ x: W / 2, y: H / 2 });
    const b = tngRotatedBounds(s.width, s.height, this.deg());
    const aw = Math.min(W, b.w * fit);
    const ah = Math.min(H, b.h * fit);
    const aspect = this.effectiveAspect();
    const target = tngInitialBox({ x: (W - aw) / 2, y: (H - ah) / 2, w: aw, h: ah }, aspect);
    this.box.set(tngConstrainRect(tngSeedRect({ x: W / 2, y: H / 2 }, aspect), target, this.ok));
    this.lastAspect = aspect;
  }

  /** After a rotation, flip or limit change: zoom in if the box is no longer covered, then pull the picture back under it. */
  private settle(): void {
    const s = this.source();
    if (!s) return;
    const need = tngMinScale(this.box(), this.deg(), s.width, s.height);
    const next = Math.max(this.scale(), need);
    this.scale.set(next);
    this.center.set(tngClampCenter(this.box(), this.center(), next, this.deg(), s.width, s.height));
  }

  private setScale(target: number, anchor: TngPoint): void {
    const s = this.source();
    if (!s) return;
    const b = this.box();
    const lo = Math.max(this.fit(), tngMinScale(b, this.deg(), s.width, s.height));
    let hi = this.fit() * Math.max(1, this.maxZoom());
    hi = Math.min(hi, tngMaxScaleForMin(b.w, b.h, this.minOutputWidth(), this.minOutputHeight()));
    const next = Math.min(Math.max(target, lo), Math.max(lo, hi));
    const old = this.scale();
    const c = this.center();
    const k = next / old;
    const moved = { x: anchor.x + (c.x - anchor.x) * k, y: anchor.y + (c.y - anchor.y) * k };
    this.scale.set(next);
    this.center.set(tngClampCenter(b, moved, next, this.deg(), s.width, s.height));
  }

  private reshape(aspect: number | null): void {
    const b = this.box();
    const target = aspect ? tngFitAspect(b, aspect) : b;
    const c = this.boxCenter();
    this.box.set(tngConstrainRect(tngSeedRect(c, aspect), target, this.ok));
  }

  private onStageResize(el: HTMLElement): void {
    const w = el.clientWidth;
    const h = el.clientHeight;
    const ow = this.stageW();
    const oh = this.stageH();
    if (w === ow && h === oh) return;
    this.stageW.set(w);
    this.stageH.set(h);
    if (!this.source() || w <= 0 || h <= 0) return;
    if (ow <= 0 || oh <= 0 || this.box().w <= 0) {
      this.layout();
      return;
    }
    const f = Math.min(w / ow, h / oh);
    const mx = (w - ow * f) / 2;
    const my = (h - oh * f) / 2;
    const map = (p: TngPoint): TngPoint => ({ x: p.x * f + mx, y: p.y * f + my });
    const b = this.box();
    const tl = map({ x: b.x, y: b.y });
    this.scale.set(this.scale() * f);
    this.center.set(map(this.center()));
    this.box.set({ x: tl.x, y: tl.y, w: b.w * f, h: b.h * f });
  }

  // ----- pointer, wheel, keyboard -----

  private point(e: { clientX: number; clientY: number }): TngPoint {
    const r = this.stage()!.nativeElement.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  protected onDown(e: PointerEvent): void {
    if (!this.ready() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const stage = this.stage()!.nativeElement;
    this.pointers.set(e.pointerId, this.point(e));
    stage.setPointerCapture?.(e.pointerId);
    if (this.pointers.size === 2) {
      this.drag = null;
      this.dragging.set(false);
      this.lastPinch = this.pinchState();
      return;
    }
    if (this.pointers.size > 2) return;
    const t = e.target as HTMLElement;
    const handle = t.dataset?.['handle'] as TngCropHandle | undefined;
    const inBox = !!t.closest?.('[data-part="box"]');
    const p = this.point(e);
    this.drag = { mode: handle ? 'resize' : inBox ? 'move' : 'pan', handle: handle ?? null, startX: p.x, startY: p.y, box: this.box(), center: this.center() };
    this.dragging.set(true);
    if (e.pointerType === 'mouse') stage.focus({ preventScroll: true });
  }

  protected onMove(e: PointerEvent): void {
    if (!this.pointers.has(e.pointerId)) return;
    const p = this.point(e);
    this.pointers.set(e.pointerId, p);
    const s = this.source();
    if (!s) return;
    if (this.pointers.size >= 2 && this.lastPinch) {
      const now = this.pinchState();
      if (now && this.lastPinch.d > 0) {
        this.setScale(this.scale() * (now.d / this.lastPinch.d), now.mid);
        const c = this.center();
        const moved = { x: c.x + (now.mid.x - this.lastPinch.mid.x), y: c.y + (now.mid.y - this.lastPinch.mid.y) };
        this.center.set(tngClampCenter(this.box(), moved, this.scale(), this.deg(), s.width, s.height));
      }
      this.lastPinch = now;
      return;
    }
    const d = this.drag;
    if (!d) return;
    const dx = p.x - d.startX;
    const dy = p.y - d.startY;
    if (d.mode === 'move') {
      this.box.set(tngSlideRect(d.box, dx, dy, this.ok));
    } else if (d.mode === 'resize' && d.handle) {
      const min = this.minBox();
      const next = tngResizeRect(d.box, d.handle, dx, dy, this.effectiveAspect(), min.w, min.h);
      this.box.set(tngConstrainRect(d.box, next, this.ok));
    } else {
      this.center.set(tngClampCenter(this.box(), { x: d.center.x + dx, y: d.center.y + dy }, this.scale(), this.deg(), s.width, s.height));
    }
  }

  protected onUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    this.stage()?.nativeElement.releasePointerCapture?.(e.pointerId);
    if (this.pointers.size < 2) this.lastPinch = null;
    if (this.pointers.size === 0) {
      this.drag = null;
      this.dragging.set(false);
    }
  }

  private pinchState(): { d: number; mid: TngPoint } | null {
    const [a, b] = [...this.pointers.values()];
    if (!a || !b) return null;
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }

  protected onWheel(e: WheelEvent): void {
    if (!this.ready()) return;
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015));
    this.setScale(this.scale() * factor, this.point(e));
  }

  protected onZoomSlider(e: Event): void {
    this.setZoom(Number((e.target as HTMLInputElement).value));
  }

  protected onFine(e: Event): void {
    this.setFineRotation(Number((e.target as HTMLInputElement).value));
  }

  protected onKey(e: KeyboardEvent): void {
    if (!this.ready() || e.ctrlKey || e.metaKey) return;
    const step = e.shiftKey ? 10 : 1;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const a = arrows[e.key];
    if (a) {
      e.preventDefault();
      const b = this.box();
      if (e.altKey) {
        const handle: TngCropHandle = a[0] !== 0 ? 'e' : 's';
        const min = this.minBox();
        const next = tngResizeRect(b, handle, a[0] * step, a[1] * step, this.effectiveAspect(), min.w, min.h);
        this.box.set(tngConstrainRect(b, next, this.ok));
      } else {
        this.box.set(tngSlideRect(b, a[0] * step, a[1] * step, this.ok));
      }
      const o = this.outSize();
      this.announce.set(this.L().size.replace('{width}', String(o.width)).replace('{height}', String(o.height)));
      return;
    }
    switch (e.key) {
      case '+':
      case '=':
        e.preventDefault();
        this.zoomBy(1.1);
        break;
      case '-':
      case '_':
        e.preventDefault();
        this.zoomBy(1 / 1.1);
        break;
      case '[':
        e.preventDefault();
        this.rotate(-1);
        break;
      case ']':
        e.preventDefault();
        this.rotate(1);
        break;
    }
  }

  // ----- drawing -----

  private paint(ctx: CanvasRenderingContext2D, src: Loaded, c: TngPoint, s: number, deg: number, fx: boolean, fy: boolean): void {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(c.x, c.y);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.scale(s * (fx ? -1 : 1), s * (fy ? -1 : 1));
    ctx.drawImage(src.image, -src.width / 2, -src.height / 2, src.width, src.height);
    ctx.restore();
  }

  // ----- loading -----

  private async load(src: string | Blob, max: number, signal: AbortSignal): Promise<Loaded> {
    let blob: Blob | null = null;
    if (typeof src !== 'string') blob = src;
    else {
      try {
        const r = await fetch(src, { signal });
        if (r.ok) blob = await r.blob();
      } catch (e) {
        if ((e as { name?: string })?.name === 'AbortError') throw e;
      }
    }
    if (blob && typeof createImageBitmap === 'function') {
      try {
        return await this.fromBitmap(blob, max);
      } catch {
        // fall back to an image element
      }
    }
    return this.fromImage(blob, typeof src === 'string' ? src : '', max, signal);
  }

  private async fromBitmap(blob: Blob, max: number): Promise<Loaded> {
    let bmp: ImageBitmap;
    try {
      bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      bmp = await createImageBitmap(blob);
    }
    const ow = bmp.width;
    const oh = bmp.height;
    const lim = tngLimitSide(ow, oh, Math.max(256, max));
    if (lim.scale < 1) {
      const small = await createImageBitmap(bmp, { resizeWidth: lim.width, resizeHeight: lim.height, resizeQuality: 'high' });
      bmp.close();
      return { image: small, width: small.width, height: small.height, originalWidth: ow, originalHeight: oh, tainted: false };
    }
    return { image: bmp, width: ow, height: oh, originalWidth: ow, originalHeight: oh, tainted: false };
  }

  private fromImage(blob: Blob | null, url: string, max: number, signal: AbortSignal): Promise<Loaded> {
    return new Promise<Loaded>((resolve, reject) => {
      const img = new Image();
      const objectUrl = blob ? URL.createObjectURL(blob) : null;
      const done = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
      signal.addEventListener('abort', () => {
        done();
        reject(new DOMException('aborted', 'AbortError'));
      });
      img.onload = () => {
        const ow = img.naturalWidth;
        const oh = img.naturalHeight;
        if (!ow || !oh) {
          done();
          reject(new Error('decode'));
          return;
        }
        const lim = tngLimitSide(ow, oh, Math.max(256, max));
        let image: CanvasImageSource = img;
        if (lim.scale < 1) {
          const c = this.doc.createElement('canvas');
          c.width = lim.width;
          c.height = lim.height;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, lim.width, lim.height);
            image = c;
          }
        }
        done();
        const w = image === img ? ow : lim.width;
        const h = image === img ? oh : lim.height;
        resolve({ image, width: w, height: h, originalWidth: ow, originalHeight: oh, tainted: !blob });
      };
      img.onerror = () => {
        done();
        reject(new Error('decode'));
      };
      img.src = objectUrl ?? url;
    });
  }

  private fail(f: TngCropFailure): void {
    this.error.set(f);
    this.failed.emit(f);
  }

  private reject(f: TngCropFailure): never {
    this.failed.emit(f);
    throw f;
  }
}

function ready(s: Loaded): boolean {
  return s.width > 0 && s.height > 0;
}
