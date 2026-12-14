import {
  EmbeddedViewRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  ApplicationRef,
  inject,
} from '@angular/core';

let uid = 0;
const escapeClaimed = new WeakSet<Event>();
/**
 * True when an open overlay panel has already claimed this Escape key press, so a modal behind it
 * (dialog, drawer) must not close on the same press.
 */
export function tngEscapeClaimed(e: Event): boolean {
  return escapeClaimed.has(e);
}

/** A unique id with a prefix, for aria wiring. */
export function tngUid(prefix: string): string {
  uid += 1;
  return `${prefix}-${uid}`;
}

export interface TngOverlayConfig {
  /** The panel's template. */
  template: () => TemplateRef<unknown> | null | undefined;
  /** Pointer pressed outside both the origin and the panel. */
  onOutside: () => void;
  /** The panel closed itself (window resized, origin scrolled out of view). */
  onAutoClose: () => void;
  /** Panel placement relative to the origin. Default 'bottom-start'. */
  placement?: () => 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left' | 'top' | 'bottom';
  /** Match the origin's width as the panel's min-width. Default true. */
  matchWidth?: boolean;
  /** Gap between origin and panel in px. Default 4. */
  offset?: number;
  /** Stacking order of the panel. Default is the `--tng-z-overlay` token (1200); inside a dialog or drawer it is lifted above `--tng-z-dialog`. */
  zIndex?: number;
}

/**
 * A panel rendered in a host element on `<body>`, positioned (fixed) next to an origin element.
 * Flips above when short of space, stays inside the viewport and closes on outside press, resize
 * and when the origin scrolls out of view. Needs no CDK: the template is stamped into a wrapper
 * appended to the body and positioned by hand.
 */
export class TngOverlayPanel {
  private view: EmbeddedViewRef<unknown> | null = null;
  private wrapper: HTMLElement | null = null;
  private cleanup: (() => void)[] = [];

  constructor(
    private readonly vcr: ViewContainerRef,
    private readonly origin: () => HTMLElement,
    private readonly cfg: TngOverlayConfig,
  ) {}

  get isOpen(): boolean {
    return this.view !== null;
  }
  get element(): HTMLElement | null {
    return this.wrapper;
  }

  open(): void {
    const tpl = this.cfg.template();
    if (this.view || !tpl) return;
    const origin = this.origin();
    const doc = origin.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;

    const wrapper = doc.createElement('div');
    wrapper.className = 'tng-overlay-pane';
    // Inside a dialog or drawer (z-index 1300) the panel has to sit above the modal mask.
    const inModal = !!origin.closest('.tng-dialog__mask, .tng-drawer__mask');
    const token = (name: string, fallback: number): number => {
      const n = parseInt(win.getComputedStyle(origin).getPropertyValue(name), 10);
      return Number.isFinite(n) ? n : fallback;
    };
    const z = Math.max(this.cfg.zIndex ?? token('--tng-z-overlay', 1200), inModal ? token('--tng-z-dialog', 1300) + 100 : 0);
    wrapper.style.cssText = `position:fixed;z-index:${z};left:0;top:0;visibility:hidden;`;
    doc.body.appendChild(wrapper);
    this.wrapper = wrapper;

    const view = this.vcr.createEmbeddedView(tpl);
    view.detectChanges();
    view.rootNodes.forEach((n) => wrapper.appendChild(n));
    this.view = view;

    if (this.cfg.matchWidth !== false) {
      wrapper.style.minWidth = `${origin.getBoundingClientRect().width}px`;
    }
    this.position();
    wrapper.style.visibility = '';

    const onDown = (e: Event) => {
      const t = e.target as Node | null;
      if (!t || wrapper.contains(t) || origin.contains(t)) return;
      this.cfg.onOutside();
    };
    doc.addEventListener('pointerdown', onDown, true);
    this.cleanup.push(() => doc.removeEventListener('pointerdown', onDown, true));

    // Content that grows or shrinks after opening (images, async data, wrapped text) must not push the panel off screen.
    if (typeof win.ResizeObserver !== 'undefined') {
      const ro = new win.ResizeObserver(() => this.position());
      ro.observe(wrapper);
      this.cleanup.push(() => ro.disconnect());
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') escapeClaimed.add(e);
    };
    doc.addEventListener('keydown', onKey, true);
    this.cleanup.push(() => doc.removeEventListener('keydown', onKey, true));

    let width = win.innerWidth;
    const onResize = () => {
      if (win.innerWidth !== width) {
        width = win.innerWidth;
        this.close();
        this.cfg.onAutoClose();
      } else this.position();
    };
    win.addEventListener('resize', onResize);
    this.cleanup.push(() => win.removeEventListener('resize', onResize));

    const onScroll = (e: Event) => {
      if (wrapper.contains(e.target as Node)) return;
      const r = origin.getBoundingClientRect();
      if (r.bottom < 0 || r.top > win.innerHeight) {
        this.close();
        this.cfg.onAutoClose();
      } else this.position();
    };
    win.addEventListener('scroll', onScroll, true);
    this.cleanup.push(() => win.removeEventListener('scroll', onScroll, true));
  }

  /** Re-measures and moves the panel; call after its content changes size. */
  position(): void {
    const wrapper = this.wrapper;
    if (!wrapper) return;
    const origin = this.origin();
    const win = origin.ownerDocument.defaultView!;
    const o = origin.getBoundingClientRect();
    const p = wrapper.getBoundingClientRect();
    const gap = this.cfg.offset ?? 4;
    const place = this.cfg.placement?.() ?? 'bottom-start';
    const vw = win.innerWidth;
    const vh = win.innerHeight;
    let top: number;
    let left: number;

    if (place === 'right' || place === 'left') {
      top = o.top + o.height / 2 - p.height / 2;
      left = place === 'right' ? o.right + gap : o.left - p.width - gap;
      if (place === 'right' && left + p.width > vw && o.left - p.width - gap >= 0) left = o.left - p.width - gap;
      if (place === 'left' && left < 0 && o.right + gap + p.width <= vw) left = o.right + gap;
    } else {
      const wantTop = place.startsWith('top');
      const below = o.bottom + gap;
      const above = o.top - p.height - gap;
      const fitsBelow = below + p.height <= vh;
      const fitsAbove = above >= 0;
      top = wantTop ? (fitsAbove || !fitsBelow ? above : below) : fitsBelow || !fitsAbove ? below : above;
      if (place === 'top' || place === 'bottom') left = o.left + o.width / 2 - p.width / 2;
      else left = place.endsWith('end') ? o.right - p.width : o.left;
    }
    left = Math.max(4, Math.min(left, vw - p.width - 4));
    top = Math.max(4, Math.min(top, vh - p.height - 4));
    wrapper.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }

  close(): void {
    const view = this.view;
    if (!view) return;
    this.view = null;
    const fns = this.cleanup;
    this.cleanup = [];
    fns.forEach((f) => f());
    view.destroy();
    this.wrapper?.remove();
    this.wrapper = null;
  }
}

/** Injects the pieces a component needs to build a {@link TngOverlayPanel}. */
export function injectOverlayDeps(): { vcr: ViewContainerRef; injector: Injector; appRef: ApplicationRef } {
  return { vcr: inject(ViewContainerRef), injector: inject(Injector), appRef: inject(ApplicationRef) };
}
