/**
 * DOM helpers for the image selection frame of the rich text editor. Everything works on the editing surface (`root`) and returns
 * whether the document changed, so the editor can record history. None of them read or write HTML strings.
 */

/** Alignment of the block that holds an image. */
export type TngRteImageAlign = 'left' | 'center' | 'right';

/** Smallest width the resize handle and the width box allow, in px. */
export const TNG_RTE_IMAGE_MIN_WIDTH = 24;

const BLOCKS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'TD', 'TH', 'PRE']);

/** The nearest block element (paragraph, heading, list item, table cell ...) that contains the image, or null when none is inside `root`. */
export function tngImageBlock(img: HTMLElement, root: HTMLElement): HTMLElement | null {
  let n: HTMLElement | null = img.parentElement;
  while (n && n !== root) {
    if (BLOCKS.has(n.tagName)) return n;
    n = n.parentElement;
  }
  return null;
}

/** The child of `root` that contains the image. */
function topBlock(img: HTMLElement, root: HTMLElement): HTMLElement | null {
  let n: HTMLElement | null = img;
  while (n && n.parentElement !== root) n = n.parentElement;
  return n;
}

/** Current alignment of the block holding the image (`left` when none is set). */
export function tngImageAlign(img: HTMLElement, root: HTMLElement): TngRteImageAlign {
  const v = tngImageBlock(img, root)?.style.textAlign;
  return v === 'center' || v === 'right' ? v : 'left';
}

/** Aligns the block that holds the image with an inline `text-align` (mail clients ignore classes). `left` removes the style. */
export function tngSetImageAlign(img: HTMLElement, root: HTMLElement, align: TngRteImageAlign): boolean {
  const block = tngImageBlock(img, root);
  if (!block || tngImageAlign(img, root) === align) return false;
  if (align === 'left') {
    block.style.removeProperty('text-align');
    if (!block.getAttribute('style')) block.removeAttribute('style');
  } else {
    block.style.textAlign = align;
  }
  return true;
}

/** Current width of the image in px (the `width` attribute, else the rendered width). */
export function tngImageWidth(img: HTMLElement): number {
  const attr = Number(img.getAttribute('width'));
  return attr > 0 ? attr : Math.round(img.getBoundingClientRect().width) || 0;
}

/** Sets the width in px (clamped between the minimum and `max`, 0 = no maximum). The height attribute is dropped so the ratio is kept. */
export function tngSetImageWidth(img: HTMLElement, width: number, max = 0): boolean {
  if (!Number.isFinite(width)) return false;
  let w = Math.max(TNG_RTE_IMAGE_MIN_WIDTH, Math.round(width));
  if (max > 0) w = Math.min(w, Math.max(TNG_RTE_IMAGE_MIN_WIDTH, Math.round(max)));
  w = Math.min(w, 4000);
  const same = img.getAttribute('width') === String(w) && !img.hasAttribute('height');
  img.setAttribute('width', String(w));
  img.removeAttribute('height');
  return !same;
}

/** Sets the alternative text. */
export function tngSetImageAlt(img: HTMLElement, alt: string): boolean {
  const v = alt.slice(0, 500);
  if ((img.getAttribute('alt') ?? '') === v) return false;
  img.setAttribute('alt', v);
  return true;
}

function onlyImage(block: HTMLElement, img: HTMLElement): boolean {
  return Array.from(block.childNodes).every((c) => c === img || (c.nodeType === 3 && !(c.textContent ?? '').trim()) || (c as HTMLElement).tagName === 'BR');
}

/**
 * Moves the image above (`-1`) or below (`1`) its paragraph. A paragraph that only holds the image swaps places with its neighbour; an image
 * inside text moves into a new paragraph of its own beside the text. Returns false at the first or last position.
 */
export function tngMoveImage(img: HTMLElement, root: HTMLElement, dir: -1 | 1): boolean {
  const top = topBlock(img, root);
  if (!top) return false;
  const doc = root.ownerDocument;
  if (top === img.parentElement && top.tagName === 'P' && onlyImage(top, img)) {
    const sib = (dir < 0 ? top.previousElementSibling : top.nextElementSibling) as HTMLElement | null;
    if (!sib) return false;
    if (dir < 0) sib.before(top);
    else sib.after(top);
    return true;
  }
  const p = doc.createElement('p');
  const block = tngImageBlock(img, root);
  const align = block?.style.textAlign;
  if (align) p.style.textAlign = align;
  img.before(p);
  p.appendChild(img);
  if (dir < 0) top.before(p);
  else top.after(p);
  // Leave no empty shell behind (an emptied paragraph gets its line break back from the editor's own normaliser).
  if (block && block !== p && !block.textContent?.trim() && !block.querySelector('img')) block.innerHTML = '<br>';
  return true;
}

/** Removes the image; a paragraph that held only the image goes with it (unless it is the last block). */
export function tngRemoveImage(img: HTMLElement, root: HTMLElement): boolean {
  const block = tngImageBlock(img, root);
  const top = topBlock(img, root);
  img.remove();
  if (block && block === top && block.tagName === 'P' && !block.textContent?.trim() && !block.querySelector('img') && root.children.length > 1) block.remove();
  else if (block && !block.firstChild) block.innerHTML = '<br>';
  return true;
}

/** True when the range covers exactly one image (for example after Shift+Arrow). */
export function tngRangeImage(range: Range | null, root: HTMLElement): HTMLImageElement | null {
  if (!range || range.collapsed || range.startContainer !== range.endContainer || range.endOffset - range.startOffset !== 1) return null;
  const n = range.startContainer.childNodes[range.startOffset];
  return n && (n as HTMLElement).tagName === 'IMG' && root.contains(n) ? (n as HTMLImageElement) : null;
}
