import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injectable,
  Injector,
  input,
  model,
  numberAttribute,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { TngI18n, tngText } from '../i18n/i18n';
import { tngUid } from '../overlay/overlay';
import { tngFocusInitial } from '../dialog/modal-utils';
import {
  TNG_WINDOW_HANDLES,
  tngWindowClamp,
  tngWindowFitSize,
  TngWindowHandle,
  tngWindowKeyboard,
  tngWindowMove,
  TngWindowRect,
  tngWindowResize,
  TngWindowLimits,
} from './window-math';

export * from './window-math';

/** A point on screen in CSS pixels, measured from the top left of the viewport. */
export interface TngWindowPoint {
  x: number;
  y: number;
}

/** A window size in CSS pixels. */
export interface TngWindowSize {
  width: number;
  height: number;
}

/**
 * Keeps the stacking order of every open `tng-window`: the most recently used one is on top.
 * Provided in root; inject it to bring a window to the front yourself or to read which one is on top.
 *
 * @example
 * ```ts
 * protected readonly windows = inject(TngWindowManager);
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngWindowManager {
  private nextZ = 1100;
  private readonly order = signal<string[]>([]);
  /** Ids of the windows that are minimised to a chip, in the order they were minimised. */
  readonly minimisedIds = signal<string[]>([]);
  /** Id of the window on top, or null when none is open. */
  readonly topId = computed(() => this.order().at(-1) ?? null);
  /** How many windows are open now. */
  readonly count = computed(() => this.order().length);

  /** Adds a window and returns its z-index. */
  register(id: string): number {
    this.order.update((o) => (o.includes(id) ? o : [...o, id]));
    return ++this.nextZ;
  }

  /** Brings a window to the top and returns its new z-index. */
  bringToFront(id: string): number {
    this.order.update((o) => [...o.filter((x) => x !== id), id]);
    return ++this.nextZ;
  }

  /** Removes a window (closed or destroyed). */
  unregister(id: string): void {
    this.order.update((o) => o.filter((x) => x !== id));
    this.setMinimised(id, false);
  }

  /** Records whether a window is minimised, which decides the place of its chip. */
  setMinimised(id: string, on: boolean): void {
    this.minimisedIds.update((m) => (on ? (m.includes(id) ? m : [...m, id]) : m.filter((x) => x !== id)));
  }
}

interface Gesture {
  kind: 'move' | 'resize';
  handle: TngWindowHandle | null;
  pointerId: number;
  x: number;
  y: number;
  rect: TngWindowRect;
}

/**
 * A floating, non-modal window. Bind `[(open)]`, give it a `header`, and project the body; optionally
 * `<div tngHeader>` extra title content and `<div tngFooter>` footer content. Drag by the title bar, resize from any
 * edge or corner, minimise to a chip, maximise (also by double click on the title bar). Alt+arrows move it and
 * Alt+Shift+arrows resize it. On a phone it opens maximised.
 *
 * @example
 * ```html
 * <tng-window header="Inspector" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [closeOnEscape]="true">
 *   <p>Selected: order-4821</p>
 * </tng-window>
 * ```
 */
@Component({
  selector: 'tng-window',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './window.scss',
  host: { class: 'tng-window-host', '(window:resize)': 'onViewport()' },
  template: `
    @if (open()) {
      <div
        #box
        class="tng-window"
        [class.tng-window--max]="isMaximised()"
        [class.tng-window--min]="isMinimised()"
        [class.tng-window--active]="active()"
        [class.tng-window--busy]="busy()"
        role="dialog"
        aria-modal="false"
        tabindex="-1"
        [attr.aria-label]="ariaLabel() || header() || null"
        [style.left.px]="isMaximised() ? null : rect().x"
        [style.top.px]="isMaximised() ? null : rect().y"
        [style.width.px]="isMaximised() ? null : rect().width"
        [style.height.px]="isMaximised() ? null : rect().height"
        [style.z-index]="z()"
        (pointerdown)="bringToFront()"
        (focusin)="bringToFront()"
        (keydown)="onKeydown($event)"
      >
        <div
          class="tng-window__header"
          [class.tng-window__header--movable]="!isMaximised()"
          (pointerdown)="gestureStart($event, 'move', null)"
          (pointermove)="gestureMove($event)"
          (pointerup)="gestureEnd($event)"
          (pointercancel)="gestureEnd($event)"
          (dblclick)="onHeaderDblClick($event)"
        >
          <div class="tng-window__title" [id]="titleId">{{ header() }}<ng-content select="[tngHeader]" /></div>
          <div class="tng-window__actions">
            @if (minimizable()) {
              <button type="button" class="tng-window__btn" data-tng-close [attr.aria-label]="minimiseText()" (click)="minimise()">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 18h12" /></svg>
              </button>
            }
            @if (maximizable()) {
              <button
                type="button"
                class="tng-window__btn"
                data-tng-close
                [attr.aria-label]="isMaximised() ? restoreText() : maximiseText()"
                (click)="toggleMaximise()"
              >
                @if (isMaximised()) {
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 8V4h12v12h-4M4 8h12v12H4z" /></svg>
                } @else {
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14v14H5z" /></svg>
                }
              </button>
            }
            @if (closable()) {
              <button type="button" class="tng-window__btn tng-window__btn--close" data-tng-close [attr.aria-label]="closeText()" (click)="close()">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            }
          </div>
        </div>
        <div class="tng-window__body"><ng-content /></div>
        <div class="tng-window__footer"><ng-content select="[tngFooter]" /></div>
        @if (resizable() && !isMaximised()) {
          @for (h of handles; track h) {
            <div
              [class]="'tng-window__handle tng-window__handle--' + h"
              aria-hidden="true"
              (pointerdown)="gestureStart($event, 'resize', h)"
              (pointermove)="gestureMove($event)"
              (pointerup)="gestureEnd($event)"
              (pointercancel)="gestureEnd($event)"
            ></div>
          }
        }
      </div>
      @if (isMinimised()) {
        <button
          #chip
          type="button"
          class="tng-window__chip"
          [style.--tng-chip-i]="chipIndex()"
          [style.z-index]="z()"
          [attr.aria-label]="restoreText() + ': ' + (ariaLabel() || header())"
          (click)="restore()"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v14H4zM4 9h16" /></svg>
          <span class="tng-window__chip-text">{{ header() }}</span>
        </button>
      }
    }
  `,
})
export class TngWindow implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly manager = inject(TngWindowManager);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly i18n = inject(TngI18n);

  /** Whether the window is open. Two-way bindable. */
  readonly open = model(false);
  /** Title shown in the title bar. */
  readonly header = input('');
  /** Accessible name of the window; falls back to the header text. */
  readonly ariaLabel = input('');
  /** Position of the top left corner in CSS pixels. Two-way bindable; null places it by cascade when it opens. */
  readonly position = model<TngWindowPoint | null>(null);
  /** Size in CSS pixels. Two-way bindable. */
  readonly size = model<TngWindowSize>({ width: 480, height: 320 });
  /** The size with a null or incomplete value replaced by the default. */
  private readonly sz = computed<TngWindowSize>(() => {
    const s = this.size();
    return s && Number.isFinite(s.width) && Number.isFinite(s.height) ? s : { width: 480, height: 320 };
  });
  /** Smallest width the user can resize to. */
  readonly minWidth = input(240, { transform: numberAttribute });
  /** Smallest height the user can resize to. */
  readonly minHeight = input(140, { transform: numberAttribute });
  /** Largest width the user can resize to (the viewport also limits it). */
  readonly maxWidth = input(Infinity, { transform: numberAttribute });
  /** Largest height the user can resize to (the viewport also limits it). */
  readonly maxHeight = input(Infinity, { transform: numberAttribute });
  /** Lets the user resize from the edges and corners. */
  readonly resizable = input(true, { transform: booleanAttribute });
  /** Shows the minimise button. */
  readonly minimizable = input(true, { transform: booleanAttribute });
  /** Shows the maximise button and maximises on a double click of the title bar. */
  readonly maximizable = input(true, { transform: booleanAttribute });
  /** Shows the close button. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Closes the focused window when the user presses Escape. */
  readonly closeOnEscape = input(false, { transform: booleanAttribute });
  /** Opens maximised on a narrow screen. */
  readonly maximizeOnMobile = input(true, { transform: booleanAttribute });
  /** Viewport width in pixels at or below which the mobile behaviour applies. */
  readonly mobileBreakpoint = input(480, { transform: numberAttribute });
  /** Pixels one Alt+arrow press moves (or resizes, with Shift). */
  readonly keyboardStep = input(16, { transform: numberAttribute });
  /** Accessible label of the close button. */
  readonly closeLabel = input('Close');
  /** Accessible label of the minimise button. */
  readonly minimiseLabel = input('Minimise');
  /** Accessible label of the maximise button. */
  readonly maximiseLabel = input('Maximise');
  /** Accessible label of the restore button and of the minimised chip. */
  readonly restoreLabel = input('Restore');

  /** Emits after the window has closed. */
  readonly closed = output<void>();
  /** Emits true when the window is minimised and false when it is restored from a chip. */
  readonly minimised = output<boolean>();
  /** Emits true when the window is maximised and false when it is restored to its size. */
  readonly maximised = output<boolean>();

  protected readonly closeText = computed(() => tngText(this.i18n, 'tng.window.closeLabel', this.closeLabel(), 'Close'));
  protected readonly minimiseText = computed(() => tngText(this.i18n, 'tng.window.minimiseLabel', this.minimiseLabel(), 'Minimise'));
  protected readonly maximiseText = computed(() => tngText(this.i18n, 'tng.window.maximiseLabel', this.maximiseLabel(), 'Maximise'));
  protected readonly restoreText = computed(() => tngText(this.i18n, 'tng.window.restoreLabel', this.restoreLabel(), 'Restore'));
  protected readonly handles = TNG_WINDOW_HANDLES;
  protected readonly titleId = tngUid('tng-window-title');
  private readonly id = tngUid('tng-window');
  protected readonly isMaximised = signal(false);
  protected readonly isMinimised = signal(false);
  protected readonly z = signal(1100);
  protected readonly busy = signal(false);
  private readonly viewport = signal({ width: 1024, height: 768 });
  private readonly live = signal<TngWindowRect | null>(null);

  protected readonly active = computed(() => this.manager.topId() === this.id);
  protected readonly chipIndex = computed(() => Math.max(0, this.manager.minimisedIds().indexOf(this.id)));
  protected readonly rect = computed<TngWindowRect>(() => {
    const live = this.live();
    if (live) return live;
    const p = this.position() ?? { x: 48, y: 48 };
    const s = this.sz();
    return tngWindowClamp({ x: p.x, y: p.y, width: s.width, height: s.height }, this.viewport());
  });

  private readonly boxRef = viewChild<ElementRef<HTMLElement>>('box');
  private readonly chipRef = viewChild<ElementRef<HTMLElement>>('chip');
  private isOpen = false;
  private opener: HTMLElement | null = null;
  private gesture: Gesture | null = null;

  constructor() {
    effect(() => {
      const o = this.open();
      untracked(() => (o ? this.onOpen() : this.onClose()));
    });
  }

  /** Brings the window above every other window. */
  bringToFront(): void {
    if (!this.isOpen) return;
    if (this.manager.topId() !== this.id) this.z.set(this.manager.bringToFront(this.id));
  }

  /** Minimises the window to a chip at the bottom of the screen. */
  minimise(): void {
    if (!this.isOpen || this.isMinimised()) return;
    const hadFocus = this.boxRef()?.nativeElement.contains(this.doc.activeElement) ?? false;
    this.isMinimised.set(true);
    this.manager.setMinimised(this.id, true);
    this.minimised.emit(true);
    if (hadFocus) afterNextRender(() => this.chipRef()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Brings a minimised window back and focuses it. */
  restore(): void {
    if (!this.isOpen || !this.isMinimised()) return;
    this.isMinimised.set(false);
    this.manager.setMinimised(this.id, false);
    this.minimised.emit(false);
    this.bringToFront();
    afterNextRender(() => this.focusBox(), { injector: this.injector });
  }

  /** Maximises the window to fill the viewport. */
  maximise(): void {
    if (!this.isOpen || this.isMaximised()) return;
    this.isMaximised.set(true);
    this.maximised.emit(true);
  }

  /** Returns a maximised window to its previous position and size. */
  unmaximise(): void {
    if (!this.isMaximised()) return;
    this.isMaximised.set(false);
    this.maximised.emit(false);
  }

  /** Maximises, or restores when it already is maximised. */
  toggleMaximise(): void {
    if (this.isMaximised()) this.unmaximise();
    else this.maximise();
  }

  /** Closes the window. */
  close(): void {
    this.open.set(false);
  }

  private onOpen(): void {
    if (this.isOpen || !this.browser) return;
    this.isOpen = true;
    this.opener = this.doc.activeElement as HTMLElement | null;
    this.measure();
    if (!this.position()) {
      const n = this.manager.count() % 6;
      this.position.set({ x: 48 + n * 28, y: 48 + n * 28 });
    }
    this.z.set(this.manager.register(this.id));
    this.manager.bringToFront(this.id);
    if (this.maximizeOnMobile() && this.viewport().width <= this.mobileBreakpoint()) {
      this.isMaximised.set(true);
      this.maximised.emit(true);
    }
    afterNextRender(() => this.focusBox(), { injector: this.injector });
  }

  private onClose(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.gesture = null;
    this.live.set(null);
    this.busy.set(false);
    this.isMinimised.set(false);
    this.isMaximised.set(false);
    this.manager.unregister(this.id);
    const o = this.opener;
    this.opener = null;
    if (o && this.doc.contains(o)) o.focus();
    this.closed.emit();
  }

  ngOnDestroy(): void {
    if (this.isOpen) {
      this.isOpen = false;
      this.manager.unregister(this.id);
    }
  }

  private focusBox(): void {
    const box = this.boxRef()?.nativeElement;
    if (this.isOpen && box) tngFocusInitial(box);
  }

  private limits(): TngWindowLimits {
    return { minWidth: this.minWidth(), minHeight: this.minHeight(), maxWidth: this.maxWidth(), maxHeight: this.maxHeight() };
  }

  private measure(): void {
    const win = this.doc.defaultView;
    if (win) this.viewport.set({ width: win.innerWidth, height: win.innerHeight });
  }

  /** Keeps the window inside the viewport after the browser window changed size. */
  protected onViewport(): void {
    this.measure();
    if (!this.isOpen) return;
    const vp = this.viewport();
    const fit = tngWindowFitSize(this.sz().width, this.sz().height, this.limits(), vp);
    if (fit.width !== this.sz().width || fit.height !== this.sz().height) this.size.set(fit);
    const p = this.position();
    if (p) {
      const c = tngWindowClamp({ x: p.x, y: p.y, ...fit }, vp);
      if (c.x !== p.x || c.y !== p.y) this.position.set({ x: c.x, y: c.y });
    }
    if (this.maximizeOnMobile() && vp.width <= this.mobileBreakpoint()) this.maximise();
  }

  protected onHeaderDblClick(e: MouseEvent): void {
    if (!this.maximizable() || (e.target as HTMLElement).closest('button')) return;
    this.toggleMaximise();
  }

  protected gestureStart(e: PointerEvent, kind: 'move' | 'resize', handle: TngWindowHandle | null): void {
    if (e.button > 0 || this.gesture) return;
    if (kind === 'move' && (this.isMaximised() || (e.target as HTMLElement).closest('button'))) return;
    this.measure();
    this.gesture = { kind, handle, pointerId: e.pointerId, x: e.clientX, y: e.clientY, rect: { ...this.rect() } };
    this.capture(e, true);
    this.busy.set(true);
    if (kind === 'resize') e.preventDefault();
  }

  protected gestureMove(e: PointerEvent): void {
    const g = this.gesture;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    const vp = this.viewport();
    this.live.set(
      g.kind === 'move'
        ? tngWindowMove(g.rect, dx, dy, vp)
        : tngWindowResize(g.rect, g.handle as TngWindowHandle, dx, dy, this.limits(), vp),
    );
  }

  protected gestureEnd(e: PointerEvent): void {
    const g = this.gesture;
    if (!g || g.pointerId !== e.pointerId) return;
    this.gesture = null;
    this.busy.set(false);
    this.capture(e, false);
    this.commit(this.live());
  }

  private capture(e: PointerEvent, on: boolean): void {
    try {
      const t = e.currentTarget as HTMLElement;
      if (on) t.setPointerCapture?.(e.pointerId);
      else t.releasePointerCapture?.(e.pointerId);
    } catch {
      // The pointer is already gone (synthetic or cancelled events): dragging still works without capture.
    }
  }

  private commit(r: TngWindowRect | null): void {
    this.live.set(null);
    if (!r) return;
    this.position.set({ x: r.x, y: r.y });
    this.size.set({ width: r.width, height: r.height });
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.closeOnEscape() && !e.defaultPrevented) {
      e.preventDefault();
      e.stopPropagation();
      this.close();
      return;
    }
    if (!e.altKey || e.ctrlKey || e.metaKey || this.isMaximised()) return;
    if (e.shiftKey && !this.resizable()) return;
    const next = tngWindowKeyboard(this.rect(), e.key, e.shiftKey, this.keyboardStep(), this.limits(), this.viewport());
    if (!next) return;
    e.preventDefault();
    e.stopPropagation();
    this.commit(next);
  }
}
