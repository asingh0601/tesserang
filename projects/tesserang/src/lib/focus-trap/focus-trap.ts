import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  OnDestroy,
  PLATFORM_ID,
} from '@angular/core';

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',');

/** True when Tab can reach the element: not disabled, not tabindex -1, not inert, shown, and the checked radio of its group. */
function isTabbable(n: HTMLElement): boolean {
  const attr = n.getAttribute('tabindex');
  if (attr !== null) {
    const v = parseInt(attr, 10);
    if (!Number.isNaN(v) && v < 0) return false;
  }
  if (n.matches(':disabled') || n.closest('[inert]')) return false;
  if (n.getClientRects().length === 0 || getComputedStyle(n).visibility === 'hidden') return false;
  if (n instanceof HTMLInputElement && n.type === 'radio' && n.name && !n.checked) {
    const root = n.form ?? n.getRootNode();
    const group = Array.from((root as ParentNode).querySelectorAll<HTMLInputElement>('input[type="radio"]')).filter((r) => r.name === n.name);
    if (group.some((r) => r.checked)) return false;
  }
  return true;
}

/**
 * Keeps Tab and Shift+Tab inside the element, for dialogs and menus built by hand. On creation focus moves to the
 * first tabbable child (or the element itself); when the directive is destroyed focus returns to where it was.
 *
 *     <div tngFocusTrap role="dialog" aria-modal="true">...</div>
 *
 * @example
 * ```html
 * <div tngFocusTrap role="dialog">
 *   <input tngInputText tngAutoFocus />
 *   <button tng-button>Done</button>
 * </div>
 * ```
 */
@Directive({
  selector: '[tngFocusTrap]',
  host: { '(keydown)': 'onKey($event)' },
})
export class TngFocusTrap implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private previous: HTMLElement | null = null;

  /** Suspend the trap without removing the directive. */
  readonly tngFocusTrapDisabled = input(false, { transform: booleanAttribute });
  /** Move focus into the element when it appears. */
  readonly captureFocus = input(true, { transform: booleanAttribute });
  /** Return focus to the previously focused element on destroy. */
  readonly restoreFocus = input(true, { transform: booleanAttribute });

  constructor() {
    if (!this.browser) return;
    this.previous = this.doc.activeElement as HTMLElement | null;
    afterNextRender(() => {
      if (!this.captureFocus() || this.tngFocusTrapDisabled()) return;
      if (this.el.contains(this.doc.activeElement)) return;
      this.focusFirst();
    });
  }

  private tabbables(): HTMLElement[] {
    return Array.from(this.el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isTabbable);
  }

  private focusFirst(): void {
    const first = this.tabbables()[0];
    if (first) first.focus();
    else {
      if (!this.el.hasAttribute('tabindex')) this.el.setAttribute('tabindex', '-1');
      this.el.focus();
    }
  }

  protected onKey(e: KeyboardEvent): void {
    // a trap inside this one has already handled the key: do not wrap a second time
    if (e.key !== 'Tab' || e.defaultPrevented || this.tngFocusTrapDisabled()) return;
    const items = this.tabbables();
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = this.doc.activeElement;
    if (e.shiftKey && (active === first || !this.el.contains(active) || active === this.el)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !this.el.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  }

  ngOnDestroy(): void {
    if (!this.browser || !this.restoreFocus() || !this.previous?.isConnected) return;
    // do not take focus back from something the user (or the app) has moved it to on purpose
    const now = this.doc.activeElement;
    if (!now || now === this.doc.body || this.el.contains(now)) this.previous.focus();
  }
}
