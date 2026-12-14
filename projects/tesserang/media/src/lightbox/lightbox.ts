import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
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
import { TngFocusTrap, TngI18n, tngText } from 'tesserang';
import { TngMediaPlayer } from '../media-player/media-player';
import {
  tngLightboxClamp,
  tngLightboxClampScale,
  tngLightboxClampView,
  tngLightboxDefaultEmbedHosts,
  tngLightboxDefaultLabels,
  tngLightboxEmbedUrl,
  tngLightboxDistance,
  tngLightboxFormat,
  tngLightboxKind,
  tngLightboxPanLimit,
  tngLightboxPreloadIndexes,
  tngLightboxStep,
  tngLightboxSwipe,
  tngLightboxZoomAt,
  TngLightboxItem,
  TngLightboxLabels,
  TngLightboxView,
} from './lightbox-logic';

type Status = 'loaded' | 'error';

let scrollLocks = 0;
let savedOverflow = '';
let savedPadding = '';

function lockScroll(doc: Document): void {
  const body = doc.body;
  if (!body) return;
  if (scrollLocks++ === 0) {
    savedOverflow = body.style.overflow;
    savedPadding = body.style.paddingRight;
    const bar = Math.max(0, (doc.defaultView?.innerWidth ?? 0) - doc.documentElement.clientWidth);
    body.style.overflow = 'hidden';
    if (bar > 0) body.style.paddingRight = `calc(${getComputedStyle(body).paddingRight} + ${bar}px)`;
  }
}

function unlockScroll(doc: Document): void {
  const body = doc.body;
  if (!body || scrollLocks === 0) return;
  if (--scrollLocks === 0) {
    body.style.overflow = savedOverflow;
    body.style.paddingRight = savedPadding;
  }
}

/**
 * A full-screen viewer for a list of pictures (and optionally videos): open it at any index, step with the buttons, the keys or a swipe,
 * zoom with the wheel (Ctrl), a double tap or a pinch, drag to pan when zoomed, and follow along in the thumbnail strip. It locks page scroll,
 * traps focus, returns focus to the trigger on close and announces "Image 2 of 8" to screen readers.
 *
 * @example
 * ```html
 * <tng-lightbox [items]="photos" [(open)]="isOpen" [(index)]="current" [showDownload]="true" />
 * <button tng-button (click)="isOpen = true">View photos</button>
 * ```
 */
@Component({
  selector: 'tng-lightbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngFocusTrap, TngMediaPlayer],
  host: { class: 'tng-lightbox-host' },
  template: `
    @if (visible()) {
      <div
        #dlg
        class="tng-lightbox"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        popover="manual"
        tngFocusTrap
        [captureFocus]="false"
        [attr.aria-label]="text().dialog"
        (keydown)="onKey($event)"
      >
        <div class="tng-lightbox__bar">
          @if (count() > 1) {
            <span class="tng-lightbox__counter" aria-hidden="true">{{ current() + 1 }} / {{ count() }}</span>
          }
          <span class="tng-lightbox__spacer"></span>
          @if (canZoom()) {
            <button type="button" class="tng-lightbox__tool" [attr.aria-label]="text().zoomOut" [disabled]="view().scale <= 1" (click)="zoomBy(1 / 1.4)">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M8 11h6" /></svg>
            </button>
            <button type="button" class="tng-lightbox__zoom" [attr.aria-label]="text().resetZoom" [disabled]="view().scale <= 1" (click)="resetZoom()">{{ percent() }}%</button>
            <button type="button" class="tng-lightbox__tool" [attr.aria-label]="text().zoomIn" [disabled]="view().scale >= maxScale()" (click)="zoomBy(1.4)">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M11 8v6M8 11h6" /></svg>
            </button>
          }
          @if (showOpenOriginal() && item(); as it) {
            <a class="tng-lightbox__tool" [href]="it.original || it.src" target="_blank" rel="noopener noreferrer" [attr.aria-label]="text().openOriginal" [attr.title]="text().openOriginal">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
            </a>
          }
          @if (showDownload() && item(); as it) {
            <a class="tng-lightbox__tool" [href]="it.original || it.src" [attr.download]="it.downloadName || ''" [attr.aria-label]="text().download" [attr.title]="text().download">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>
            </a>
          }
          <button type="button" class="tng-lightbox__tool tng-lightbox__close" [attr.aria-label]="text().close" (click)="hide()">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div
          #stage
          class="tng-lightbox__stage"
          [class.is-zoomed]="view().scale > 1"
          [class.is-dragging]="dragging()"
          (pointerdown)="onDown($event)"
          (pointermove)="onMove($event)"
          (pointerup)="onUp($event)"
          (pointercancel)="onCancel($event)"
          (wheel)="onWheel($event)"
        >
          @for (c of shown(); track c.i) {
            <div class="tng-lightbox__media" [class.tng-lightbox__media--video]="c.video || c.embed">
              @if (c.embed) {
                @if (embedSrc()) {
                  <iframe
                    #embedFrame
                    class="tng-lightbox__embed"
                    [title]="c.item.caption || c.item.alt || text().embedTitle"
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    referrerpolicy="strict-origin-when-cross-origin"
                    sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
                    allowfullscreen
                    loading="lazy"
                  ></iframe>
                } @else {
                  <div class="tng-lightbox__error" role="alert">
                    <span>{{ text().embedBlocked }}</span>
                  </div>
                }
              } @else if (c.video) {
                <tng-media-player class="tng-lightbox__player" type="video" [src]="c.item.src" [poster]="c.item.poster || ''" [title]="c.item.caption || ''" />
              } @else if (status() === 'error') {
                <div class="tng-lightbox__error" role="alert">
                  <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 16l5-5 4 4M14 13l2-2 5 5M9 8.5h.01" /><path d="M4 4l16 16" /></svg>
                  <span>{{ text().error }}</span>
                </div>
              } @else {
                <img
                  class="tng-lightbox__img"
                  [src]="c.item.src"
                  [alt]="c.item.alt ?? c.item.caption ?? ''"
                  draggable="false"
                  [style.transform]="transform()"
                  [class.is-loading]="status() === 'loading'"
                  (load)="onImageLoad(c.i)"
                  (error)="onImageError(c.i)"
                />
                @if (status() === 'loading') {
                  <span class="tng-lightbox__spinner" role="status"><span class="tng-lightbox__sr">{{ text().loading }}</span></span>
                }
              }
            </div>
          }
        </div>

        @if (count() > 1) {
          <button type="button" class="tng-lightbox__nav tng-lightbox__nav--prev" [class.is-disabled]="!canPrevious()" [attr.aria-disabled]="!canPrevious()" [attr.aria-label]="text().previous" (click)="previous()">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" class="tng-lightbox__nav tng-lightbox__nav--next" [class.is-disabled]="!canNext()" [attr.aria-disabled]="!canNext()" [attr.aria-label]="text().next" (click)="next()">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        }

        @if (item()?.caption; as cap) {
          <p class="tng-lightbox__caption">{{ cap }}</p>
        }

        @if (showThumbnails() && count() > 1) {
          <div #strip class="tng-lightbox__thumbs" role="group" [attr.aria-label]="text().thumbnails">
            @for (it of items(); track $index) {
              <button
                type="button"
                class="tng-lightbox__thumb"
                [class.is-active]="$index === current()"
                [attr.aria-current]="$index === current() ? 'true' : null"
                [attr.aria-label]="thumbLabel($index, it)"
                [tabindex]="$index === current() ? 0 : -1"
                (click)="goTo($index)"
              >
                @if (thumbSrc(it); as t) {
                  <img [src]="t" alt="" loading="lazy" decoding="async" draggable="false" />
                } @else {
                  <span class="tng-lightbox__thumb-blank" aria-hidden="true"></span>
                }
                @if (kindOf(it) !== 'image') {
                  <svg class="tng-lightbox__thumb-play" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                }
              </button>
            }
          </div>
        }

        <p class="tng-lightbox__sr" aria-live="polite" aria-atomic="true">{{ announcement() }}</p>
      </div>
    }
  `,
  styleUrl: './lightbox.scss',
})
export class TngLightbox {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly injector = inject(Injector);

  /** The pictures (and videos) to show. */
  readonly items = input<TngLightboxItem[]>([]);
  /** Whether the viewer is open; two-way bindable. */
  readonly open = model(false);
  /** Index of the shown item; two-way bindable. An index outside the list is moved to the nearest valid one. */
  readonly index = model(0);
  /** Show the strip of thumbnails under the picture. */
  readonly showThumbnails = input(true, { transform: booleanAttribute });
  /** Wrap round from the last item to the first and back. */
  readonly loop = input(false, { transform: booleanAttribute });
  /** Allow zoom (wheel with Ctrl, double tap, pinch, buttons, keys) and panning. */
  readonly zoomable = input(true, { transform: booleanAttribute });
  /** The largest zoom factor. */
  readonly maxZoom = input(4, { transform: numberAttribute });
  /** How many items on each side of the shown one to load in advance. */
  readonly preload = input(1, { transform: numberAttribute });
  /** Close when the empty area around the picture is clicked or tapped. */
  readonly closeOnBackdrop = input(true, { transform: booleanAttribute });
  /** Show a download button for the shown item. */
  readonly showDownload = input(false, { transform: booleanAttribute });
  /** Show an "open original in a new tab" button for the shown item. */
  readonly showOpenOriginal = input(false, { transform: booleanAttribute });
  /** Hosts an `embed` item may be loaded from (an entry also allows its sub-domains). Default: YouTube and Vimeo. Your Content-Security-Policy `frame-src` must allow the host that is loaded. */
  readonly allowedEmbedHosts = input<readonly string[]>(tngLightboxDefaultEmbedHosts);
  /** Privacy mode for embeds (default on): YouTube loads from `youtube-nocookie.com` and Vimeo gets `dnt=1`, so no tracking cookies are set until the viewer plays the video. */
  readonly embedPrivacy = input(true, { transform: booleanAttribute });
  /** Replaces some or all of the English texts, for translation. */
  readonly labels = input<Partial<TngLightboxLabels>>({});

  /** Emits when the picture of an item has loaded. */
  readonly itemLoad = output<{ index: number; item: TngLightboxItem }>();
  /** Emits when the picture of an item could not be loaded. */
  readonly itemError = output<{ index: number; item: TngLightboxItem }>();

  protected readonly stageEl = viewChild<ElementRef<HTMLElement>>('stage');
  protected readonly dlgEl = viewChild<ElementRef<HTMLElement>>('dlg');
  protected readonly stripEl = viewChild<ElementRef<HTMLElement>>('strip');

  private readonly i18n = inject(TngI18n);
  protected readonly text = computed<TngLightboxLabels>(() => {
    const user = this.labels();
    const out = { ...tngLightboxDefaultLabels } as Record<string, string>;
    for (const k of Object.keys(tngLightboxDefaultLabels) as (keyof TngLightboxLabels)[]) {
      out[k] = tngText(this.i18n, `tng.lightbox.labels.${k}`, user[k], tngLightboxDefaultLabels[k]);
    }
    return out as unknown as TngLightboxLabels;
  });
  /** The checked iframe address of the shown item when it is an allowed https embed; null otherwise. */
  protected readonly embedSrc = computed<string | null>(() => {
    const item = this.item();
    if (!item || tngLightboxKind(item) !== 'embed') return null;
    return tngLightboxEmbedUrl(item.embedUrl || item.src, this.allowedEmbedHosts(), this.embedPrivacy());
  });
  private readonly embedFrame = viewChild<ElementRef<HTMLIFrameElement>>('embedFrame');
  // The address passed the https and allowed-host check, so it is set straight on the frame (a template binding to an iframe src is blocked by Angular).
  private readonly embedWire = effect(() => {
    const f = this.embedFrame()?.nativeElement;
    const url = this.embedSrc();
    if (f && url && f.getAttribute('src') !== url) f.setAttribute('src', url);
  });
  protected readonly count = computed(() => this.items().length);
  /** Whether the viewer is on screen: open and with something to show. */
  protected readonly visible = computed(() => this.open() && this.count() > 0);
  protected readonly current = computed(() => tngLightboxClamp(this.index(), this.count()));
  protected readonly item = computed<TngLightboxItem | null>(() => this.items()[this.current()] ?? null);
  protected readonly shown = computed(() => {
    const item = this.item();
    return item ? [{ i: this.current(), item, video: tngLightboxKind(item) === 'video', embed: tngLightboxKind(item) === 'embed' }] : [];
  });
  protected readonly maxScale = computed(() => Math.max(1, this.maxZoom() || 1));
  private readonly statuses = signal<ReadonlyMap<string, Status>>(new Map());
  protected readonly status = computed<'loading' | Status>(() => {
    const item = this.item();
    return (item && this.statuses().get(item.src)) || 'loading';
  });
  protected readonly canZoom = computed(() => this.zoomable() && this.maxScale() > 1 && !!this.item() && tngLightboxKind(this.item()) === 'image' && this.status() === 'loaded');
  protected readonly canPrevious = computed(() => this.loop() || this.current() > 0);
  protected readonly canNext = computed(() => this.loop() || this.current() < this.count() - 1);
  protected readonly view = signal<TngLightboxView>({ scale: 1, x: 0, y: 0 });
  protected readonly dragging = signal(false);
  protected readonly percent = computed(() => Math.round(this.view().scale * 100));
  protected readonly transform = computed(() => {
    const v = this.view();
    return v.scale === 1 && v.x === 0 && v.y === 0 ? null : `translate(${v.x}px, ${v.y}px) scale(${v.scale})`;
  });
  protected readonly announcement = computed(() => {
    if (!this.visible()) return '';
    const base = tngLightboxFormat(this.text().counter, { n: this.current() + 1, total: this.count() });
    const cap = this.item()?.caption;
    return cap ? `${base}: ${cap}` : base;
  });

  private locked = false;
  private returnTo: HTMLElement | null = null;
  private readonly preloaders = new Map<string, HTMLImageElement>();
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private gesture = { t: 0, x: 0, y: 0, vx: 0, vy: 0, moved: false, multi: false, startDist: 0, startScale: 1, target: null as EventTarget | null };
  private lastTap = { t: 0, x: 0, y: 0 };

  constructor() {
    effect(() => {
      const v = this.visible();
      untracked(() => (v ? this.onShow() : this.onHide()));
    });
    effect(() => {
      const c = this.current();
      const visible = this.visible();
      untracked(() => {
        this.view.set({ scale: 1, x: 0, y: 0 });
        if (visible && this.index() !== c) this.index.set(c);
      });
    });
    effect(() => {
      if (!this.visible() || !this.browser) return;
      const items = this.items();
      const list = tngLightboxPreloadIndexes(this.current(), items.length, this.preload(), this.loop());
      untracked(() => {
        for (const i of list) {
          const it = items[i];
          if (!it || tngLightboxKind(it) !== 'image' || this.preloaders.has(it.src) || this.statuses().has(it.src)) continue;
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => this.setStatus(it.src, 'loaded');
          img.onerror = () => this.setStatus(it.src, 'error');
          this.preloaders.set(it.src, img);
          img.src = it.src;
        }
      });
    });
    effect(() => {
      this.current();
      if (!this.visible() || !this.browser) return;
      afterNextRender(() => this.scrollThumbIntoView(), { injector: this.injector });
    });
    inject(DestroyRef).onDestroy(() => this.onHide());
  }

  /** Opens the viewer at an index (the first item by default). */
  show(index = 0): void {
    this.index.set(tngLightboxClamp(index, this.count()));
    this.open.set(true);
  }

  /** Closes the viewer. */
  hide(): void {
    this.open.set(false);
  }

  /** Shows the next item (the first one after the last when `loop` is set). */
  next(): void {
    this.goTo(tngLightboxStep(this.current(), this.count(), 1, this.loop()));
  }

  /** Shows the previous item (the last one before the first when `loop` is set). */
  previous(): void {
    this.goTo(tngLightboxStep(this.current(), this.count(), -1, this.loop()));
  }

  /** Shows the item at an index; an index outside the list is moved to the nearest valid one. */
  goTo(index: number): void {
    const i = tngLightboxClamp(index, this.count());
    if (i !== this.current()) this.index.set(i);
  }

  /** Multiplies the zoom by a factor around the middle of the picture; 1 or less goes back toward the fitted size. */
  zoomBy(factor: number, px = 0, py = 0): void {
    if (!this.canZoom()) return;
    const next = tngLightboxClampScale(this.view().scale * factor, 1, this.maxScale());
    this.setScale(next, px, py);
  }

  /** Goes back to the fitted size. */
  resetZoom(): void {
    this.view.set({ scale: 1, x: 0, y: 0 });
  }

  protected kindOf(item: TngLightboxItem): 'image' | 'video' | 'embed' {
    return tngLightboxKind(item);
  }

  protected thumbSrc(item: TngLightboxItem): string {
    return item.thumb || (tngLightboxKind(item) !== 'image' ? item.poster || '' : item.src);
  }

  protected thumbLabel(i: number, item: TngLightboxItem): string {
    const base = tngLightboxFormat(this.text().thumbnail, { n: i + 1, total: this.count() });
    return item.caption ? `${base}: ${item.caption}` : base;
  }

  private onShow(): void {
    if (!this.browser) return;
    if (!this.locked) {
      lockScroll(this.doc);
      this.locked = true;
      const a = this.doc.activeElement as HTMLElement | null;
      this.returnTo = a && a !== this.doc.body ? a : null;
    }
    afterNextRender(
      () => {
        const el = this.dlgEl()?.nativeElement;
        if (!el) return;
        // the top layer puts the viewer above every header and stacking context of the page
        try {
          (el as HTMLElement & { showPopover?: () => void }).showPopover?.();
        } catch {
          /* already open, or not supported: the fixed position still covers the page */
        }
        el.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private onHide(): void {
    if (this.locked) {
      unlockScroll(this.doc);
      this.locked = false;
      const back = this.returnTo;
      this.returnTo = null;
      // after the viewer has left the top layer the browser may move focus to the page; put it back on the trigger
      if (back) {
        try {
          afterNextRender(() => back.isConnected && back.focus({ preventScroll: true }), { injector: this.injector });
        } catch {
          /* destroyed together with the page: nothing to restore */
        }
      }
    }
    for (const img of this.preloaders.values()) {
      img.onload = null;
      img.onerror = null;
    }
    this.preloaders.clear();
    this.pointers.clear();
    this.dragging.set(false);
    if (this.statuses().size) this.statuses.set(new Map());
    this.view.set({ scale: 1, x: 0, y: 0 });
  }

  private setStatus(src: string, s: Status): void {
    if (this.statuses().get(src) === s) return;
    const next = new Map(this.statuses());
    next.set(src, s);
    this.statuses.set(next);
  }

  protected onImageLoad(i: number): void {
    const item = this.items()[i];
    if (!item) return;
    this.setStatus(item.src, 'loaded');
    this.itemLoad.emit({ index: i, item });
  }

  protected onImageError(i: number): void {
    const item = this.items()[i];
    if (!item) return;
    this.setStatus(item.src, 'error');
    this.itemError.emit({ index: i, item });
  }

  private scrollThumbIntoView(): void {
    const strip = this.stripEl()?.nativeElement;
    const active = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !active || !active.scrollIntoView) return;
    const reduce = this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }

  // ----- zoom and pan -----

  private metrics(): { cx: number; cy: number; sw: number; sh: number; bw: number; bh: number } | null {
    const stage = this.stageEl()?.nativeElement;
    const img = stage?.querySelector<HTMLElement>('.tng-lightbox__img');
    if (!stage || !img) return null;
    const r = stage.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, sw: r.width, sh: r.height, bw: img.offsetWidth, bh: img.offsetHeight };
  }

  private setView(v: TngLightboxView): void {
    const m = this.metrics();
    if (!m || v.scale <= 1) {
      this.view.set({ scale: 1, x: 0, y: 0 });
      return;
    }
    this.view.set(tngLightboxClampView(v, tngLightboxPanLimit(v.scale, m.bw, m.bh, m.sw, m.sh)));
  }

  private setScale(scale: number, px: number, py: number): void {
    if (scale <= 1) {
      this.resetZoom();
      return;
    }
    this.setView(tngLightboxZoomAt(this.view(), scale, px, py));
  }

  protected onWheel(e: WheelEvent): void {
    if (!this.canZoom()) return;
    const m = this.metrics();
    if (!m) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const target = tngLightboxClampScale(this.view().scale * Math.exp(-e.deltaY * 0.0025), 1, this.maxScale());
      this.setScale(target, e.clientX - m.cx, e.clientY - m.cy);
    } else if (this.view().scale > 1) {
      e.preventDefault();
      const v = this.view();
      this.setView({ scale: v.scale, x: v.x - e.deltaX, y: v.y - e.deltaY });
    }
  }

  protected onDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest?.('tng-media-player')) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* capture is optional */
    }
    const v = this.view();
    if (this.pointers.size === 1) {
      this.gesture = { t: performance.now(), x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, moved: false, multi: false, startDist: 0, startScale: v.scale, target: e.target };
    } else {
      const [a, b] = [...this.pointers.values()];
      this.gesture.multi = true;
      this.gesture.startDist = tngLightboxDistance(a.x, a.y, b.x, b.y);
      this.gesture.startScale = v.scale;
    }
  }

  protected onMove(e: PointerEvent): void {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = this.gesture;
    if (this.pointers.size >= 2) {
      if (!this.canZoom() || g.startDist <= 0) return;
      const [a, b] = [...this.pointers.values()];
      const m = this.metrics();
      if (!m) return;
      g.moved = true;
      this.dragging.set(true);
      const scale = tngLightboxClampScale((g.startScale * tngLightboxDistance(a.x, a.y, b.x, b.y)) / g.startDist, 1, this.maxScale());
      this.setScale(scale, (a.x + b.x) / 2 - m.cx, (a.y + b.y) / 2 - m.cy);
      return;
    }
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) > 6) g.moved = true;
    if (!g.multi && g.moved && this.view().scale > 1) {
      this.dragging.set(true);
      this.setView({ scale: this.view().scale, x: g.vx + dx, y: g.vy + dy });
    }
  }

  protected onUp(e: PointerEvent): void {
    if (!this.pointers.delete(e.pointerId)) return;
    if (this.pointers.size > 0) return;
    this.dragging.set(false);
    const g = this.gesture;
    if (g.multi) {
      g.multi = false;
      if (this.view().scale < 1.03) this.resetZoom();
      return;
    }
    const dt = performance.now() - g.t;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.moved && dt < 500) {
      this.onTap(e, g.target);
    } else if (this.view().scale === 1) {
      const dir = tngLightboxSwipe(dx, dy, dt);
      if (dir) this.goTo(tngLightboxStep(this.current(), this.count(), dir, this.loop()));
    }
  }

  protected onCancel(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size === 0) {
      this.dragging.set(false);
      this.gesture.multi = false;
    }
  }

  private onTap(e: PointerEvent, target: EventTarget | null): void {
    const now = performance.now();
    const last = this.lastTap;
    const onMedia = !!(target as HTMLElement | null)?.closest?.('.tng-lightbox__media');
    if (onMedia && this.canZoom() && now - last.t < 350 && tngLightboxDistance(last.x, last.y, e.clientX, e.clientY) < 32) {
      this.lastTap = { t: 0, x: 0, y: 0 };
      if (this.view().scale > 1) this.resetZoom();
      else {
        const m = this.metrics();
        if (m) this.setScale(Math.min(2, this.maxScale()), e.clientX - m.cx, e.clientY - m.cy);
      }
      return;
    }
    this.lastTap = { t: now, x: e.clientX, y: e.clientY };
    if (!onMedia && this.closeOnBackdrop()) this.hide();
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.defaultPrevented) return;
    const inPlayer = !!(e.target as HTMLElement).closest?.('tng-media-player');
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        this.hide();
        return;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'Home':
      case 'End':
        if (inPlayer || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        if (e.key === 'ArrowLeft') this.previous();
        else if (e.key === 'ArrowRight') this.next();
        else this.goTo(e.key === 'Home' ? 0 : this.count() - 1);
        return;
      case '+':
      case '=':
        if (inPlayer || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        this.zoomBy(1.4);
        return;
      case '-':
      case '_':
        if (inPlayer || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        this.zoomBy(1 / 1.4);
        return;
      case '0':
        if (inPlayer || e.ctrlKey || e.metaKey) return;
        this.resetZoom();
        return;
    }
  }
}

/**
 * Turns any element (a thumbnail, a link, a card) into a button that opens a lightbox at a given index. Elements that are not buttons or links
 * get `role="button"`, a tab stop and Enter/Space handling.
 *
 * @example
 * ```html
 * <tng-lightbox #lb [items]="photos" />
 * @for (p of photos; track p.src) {
 *   <img [src]="p.thumb" alt="" [tngLightboxTrigger]="lb" [tngLightboxIndex]="$index" />
 * }
 * ```
 */
@Directive({
  selector: '[tngLightboxTrigger]',
  host: {
    '[attr.role]': 'native ? null : "button"',
    '[attr.tabindex]': 'native ? null : 0',
    'aria-haspopup': 'dialog',
    '(click)': 'activate($event)',
    '(keydown)': 'onKey($event)',
  },
})
export class TngLightboxTrigger {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The lightbox to open (a template reference such as `#lb`). */
  readonly tngLightboxTrigger = input.required<TngLightbox>();
  /** The index to open it at. */
  readonly tngLightboxIndex = input(0, { transform: numberAttribute });

  /** True when the element already works with the keyboard (a button, or a link with an address). */
  protected readonly native = this.el.tagName === 'BUTTON' || (this.el.tagName === 'A' && this.el.hasAttribute('href'));

  protected activate(e: Event): void {
    if (this.el.tagName === 'A') e.preventDefault();
    this.tngLightboxTrigger().show(this.tngLightboxIndex());
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.native || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    this.activate(e);
  }
}
