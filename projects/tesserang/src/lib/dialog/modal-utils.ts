/** Small helpers shared by the modal surfaces (dialog, drawer). Not part of the public API. */

let locks = 0;
let savedOverflow = '';
let savedPadding = '';

/** Stops the page behind a modal from scrolling; calls nest, the last unlock restores the page. */
export function tngLockScroll(doc: Document): void {
  if (locks++ > 0) return;
  const body = doc.body;
  const win = doc.defaultView;
  savedOverflow = body.style.overflow;
  savedPadding = body.style.paddingRight;
  const bar = win ? win.innerWidth - doc.documentElement.clientWidth : 0;
  body.style.overflow = 'hidden';
  if (bar > 0) body.style.paddingRight = `${bar}px`;
}

export function tngUnlockScroll(doc: Document): void {
  if (locks === 0) return;
  if (--locks > 0) return;
  doc.body.style.overflow = savedOverflow;
  doc.body.style.paddingRight = savedPadding;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';

export function tngFocusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('hidden') && el.getClientRects().length > 0,
  );
}

/** Keeps Tab and Shift+Tab inside the container. Call from a keydown handler. */
export function tngTrapTab(e: KeyboardEvent, root: HTMLElement): void {
  if (e.key !== 'Tab') return;
  const items = tngFocusables(root);
  if (items.length === 0) {
    e.preventDefault();
    root.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = root.ownerDocument.activeElement;
  if (e.shiftKey && (active === first || active === root)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

/** Focuses `[autofocus]`, else the first focusable control that is not the close button, else the container. */
export function tngFocusInitial(root: HTMLElement): void {
  const auto = root.querySelector<HTMLElement>('[autofocus]');
  if (auto) {
    auto.focus();
    return;
  }
  const items = tngFocusables(root).filter((el) => !el.hasAttribute('data-tng-close'));
  (items[0] ?? root).focus();
}

export function tngReducedMotion(doc: Document): boolean {
  return !!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

const stack: object[] = [];
/** Registers an open modal; only the top-most one answers Escape. */
export function tngModalPush(o: object): void {
  if (!stack.includes(o)) stack.push(o);
}
export function tngModalPop(o: object): void {
  const i = stack.indexOf(o);
  if (i >= 0) stack.splice(i, 1);
}
export function tngModalIsTop(o: object): boolean {
  return stack[stack.length - 1] === o;
}
