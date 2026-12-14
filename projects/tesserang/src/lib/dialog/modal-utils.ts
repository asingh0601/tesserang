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

/**
 * Focuses `[autofocus]` or `[tngAutoFocus]`, else the first focusable control of the body (not the close button and not a control that sits in
 * the header, such as a copy chip in the title), else a control in the header, else the container.
 */
export function tngFocusInitial(root: HTMLElement): void {
  const auto = root.querySelector<HTMLElement>('[autofocus], [tngAutoFocus]');
  if (auto) {
    auto.focus();
    return;
  }
  const items = tngFocusables(root).filter((el) => !el.hasAttribute('data-tng-close'));
  const inChrome = (el: HTMLElement) => !!el.closest('.tng-dialog__header, .tng-drawer__header, .tng-window__header');
  (items.find((el) => !inChrome(el)) ?? items[0] ?? root).focus();
}

/**
 * Copies the classes of a host element to `target` (the mask or panel an overlay component moves to `document.body`) so an app's
 * `<tng-dialog class="wide">` still matches rules like `.wide .tng-dialog__body`, and keeps them in sync while it is open.
 * Returns a function that stops the sync and removes the copied classes.
 */
export function tngSyncHostClasses(host: HTMLElement, target: HTMLElement): () => void {
  const SKIP = /^(ng-|tng-[a-z-]*host$|cdk-)/;
  let copied = new Set<string>();
  const sync = () => {
    const wanted = new Set(Array.from(host.classList).filter((c) => !SKIP.test(c)));
    for (const c of copied) if (!wanted.has(c)) target.classList.remove(c);
    for (const c of wanted) target.classList.add(c);
    copied = wanted;
  };
  sync();
  const view = host.ownerDocument.defaultView;
  if (!view || typeof view.MutationObserver !== 'function') return () => undefined;
  const mo = new view.MutationObserver(sync);
  mo.observe(host, { attributes: true, attributeFilter: ['class'] });
  return () => {
    mo.disconnect();
    for (const c of copied) target.classList.remove(c);
    copied = new Set();
  };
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
