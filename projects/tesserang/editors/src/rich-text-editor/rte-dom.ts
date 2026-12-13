/**
 * Range-based editing operations of the rich text editor.
 *
 * Nothing here calls `document.execCommand`. Every operation reads the live selection, rewrites the DOM with ranges and nodes
 * and puts the selection back. That keeps the behaviour identical in every browser, lets undo and redo be the editor's own history, and
 * makes the operations testable in jsdom (which has no `execCommand`).
 *
 * The editing model: the root holds blocks (`p`, `h1`-`h6`, `pre`, `ul`, `ol`, `blockquote`, `table`, `hr`); a list item and a table cell
 * hold inline content directly (cells wrap it in `p`); inline marks are `strong em u s sub sup code a` and `span` with a style.
 */
import { tngNodeText } from './rte-sanitize';

/** Zero-width space used as an anchor for the caret inside a freshly toggled mark. It is stripped from the output. */
export const TNG_ZWSP = '\u200b';

const LEAF = 'p,h1,h2,h3,h4,h5,h6,pre,li';
const BLOCKS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE', 'UL', 'OL', 'BLOCKQUOTE', 'TABLE', 'HR', 'LI', 'TD', 'TH', 'TR', 'TBODY', 'THEAD', 'TFOOT']);
const TEXT_BLOCKS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE']);
const ALIASES: Record<string, string[]> = {
  strong: ['strong', 'b'],
  em: ['em', 'i'],
  u: ['u'],
  s: ['s', 'strike', 'del'],
  sub: ['sub'],
  sup: ['sup'],
  code: ['code'],
  a: ['a'],
};
/** Inline mark elements that are merged with an identical neighbour. */
const MERGE = 'strong,em,u,s,sub,sup,code,span,a';

/** The marks the editor can toggle. */
export type TngMark = 'strong' | 'em' | 'u' | 's' | 'sub' | 'sup' | 'code';
/** Inline styles the editor can set. */
export type TngStyleProp = 'color' | 'background-color' | 'font-size';

// ------------------------------------------------------------------------------------------------------------------------------------
// Selection helpers
// ------------------------------------------------------------------------------------------------------------------------------------

/** The selection range when it lies inside `root`, otherwise null. */
export function tngSelectionRange(root: HTMLElement): Range | null {
  const sel = root.ownerDocument.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0);
  return root.contains(r.commonAncestorContainer) ? r : null;
}

/** Makes `range` the document selection. */
export function tngSetSelection(root: HTMLElement, range: Range): void {
  const sel = root.ownerDocument.getSelection();
  if (!sel) return;
  sel.removeAllRanges();
  sel.addRange(range);
}

/** Puts the caret at the start of `node` (or at `offset` in a text node). */
export function tngPlaceCaret(root: HTMLElement, node: Node, offset = 0, toEnd = false): void {
  const r = root.ownerDocument.createRange();
  if (toEnd) {
    r.selectNodeContents(node);
    r.collapse(false);
  } else {
    r.setStart(node, offset);
    r.collapse(true);
  }
  tngSetSelection(root, r);
}

function nodeLen(n: Node): number {
  return n.nodeType === 3 ? (n.textContent ?? '').length : n.childNodes.length;
}

function withSelection(root: HTMLElement, fn: (remap: Map<Node, Node>) => void): void {
  const r = tngSelectionRange(root);
  const saved = r ? { sc: r.startContainer, so: r.startOffset, ec: r.endContainer, eo: r.endOffset } : null;
  const remap = new Map<Node, Node>();
  fn(remap);
  if (!saved) return;
  const sc = remap.get(saved.sc) ?? saved.sc;
  const ec = remap.get(saved.ec) ?? saved.ec;
  if (!root.contains(sc) || !root.contains(ec)) return;
  const nr = root.ownerDocument.createRange();
  nr.setStart(sc, Math.min(saved.so, nodeLen(sc)));
  nr.setEnd(ec, Math.min(saved.eo, nodeLen(ec)));
  tngSetSelection(root, nr);
}

/** A selection stored as child-index paths so it survives re-creating the DOM from a string. */
export interface TngSelectionSnapshot {
  sp: number[];
  so: number;
  ep: number[];
  eo: number;
}

function pathOf(root: Node, node: Node): number[] {
  const p: number[] = [];
  let n: Node | null = node;
  while (n && n !== root) {
    const parent: Node | null = n.parentNode;
    if (!parent) return [];
    p.unshift(Array.prototype.indexOf.call(parent.childNodes, n));
    n = parent;
  }
  return p;
}

function nodeAt(root: Node, path: number[]): Node {
  let n: Node = root;
  for (const i of path) {
    const next = n.childNodes[i];
    if (!next) break;
    n = next;
  }
  return n;
}

/** Captures the selection for the history. */
export function tngSnapshotSelection(root: HTMLElement): TngSelectionSnapshot | null {
  const r = tngSelectionRange(root);
  return r ? { sp: pathOf(root, r.startContainer), so: r.startOffset, ep: pathOf(root, r.endContainer), eo: r.endOffset } : null;
}

/** Restores a captured selection as well as the (possibly changed) DOM allows. */
export function tngRestoreSelection(root: HTMLElement, snap: TngSelectionSnapshot | null): void {
  if (!snap) return;
  const s = nodeAt(root, snap.sp);
  const e = nodeAt(root, snap.ep);
  const r = root.ownerDocument.createRange();
  r.setStart(s, Math.min(snap.so, nodeLen(s)));
  r.setEnd(e, Math.min(snap.eo, nodeLen(e)));
  tngSetSelection(root, r);
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Structure helpers
// ------------------------------------------------------------------------------------------------------------------------------------

function isEl(n: Node | null): n is HTMLElement {
  return !!n && n.nodeType === 1;
}

/** The leaf block (paragraph, heading, code block or list item) holding `node`. */
export function tngLeafBlock(node: Node | null, root: HTMLElement): HTMLElement | null {
  let n: Node | null = node;
  while (n && n !== root) {
    if (isEl(n) && (TEXT_BLOCKS.has(n.tagName) || n.tagName === 'LI')) return n;
    n = n.parentNode;
  }
  return null;
}

function closestMark(node: Node, tag: string, root: HTMLElement): HTMLElement | null {
  const names = ALIASES[tag] ?? [tag];
  let n: Node | null = node;
  while (n && n !== root) {
    if (isEl(n) && names.includes(n.tagName.toLowerCase())) return n;
    n = n.parentNode;
  }
  return null;
}

function closestTag(node: Node | null, tags: string[], root: HTMLElement): HTMLElement | null {
  let n: Node | null = node;
  while (n && n !== root) {
    if (isEl(n) && tags.includes(n.tagName)) return n;
    n = n.parentNode;
  }
  return null;
}

function newEl<K extends keyof HTMLElementTagNameMap>(root: HTMLElement, tag: K): HTMLElementTagNameMap[K] {
  return root.ownerDocument.createElement(tag);
}

/** True when a block holds no visible content. */
export function tngIsEmptyBlock(el: Element): boolean {
  if (el.querySelector('img,hr,table')) return false;
  let own = '';
  el.childNodes.forEach((c) => {
    if (c.nodeType === 3) own += c.textContent ?? '';
    else if (isEl(c) && c.tagName !== 'UL' && c.tagName !== 'OL' && c.tagName !== 'BR') own += c.textContent ?? '';
  });
  return own.replace(/[\u200b\s]/g, '') === '' && !el.querySelector(':scope > ul, :scope > ol');
}

function fillEmpty(el: Element): void {
  if (tngIsEmptyBlock(el) && !el.querySelector(':scope > br')) {
    el.querySelectorAll(':scope > *:not(ul):not(ol)').forEach((c) => {
      if (!c.textContent?.replace(/[\u200b\s]/g, '')) c.remove();
    });
    const br = el.ownerDocument.createElement('br');
    const nested = el.querySelector(':scope > ul, :scope > ol');
    if (nested) el.insertBefore(br, nested);
    else el.appendChild(br);
  }
}

/** True when the content has no text and nothing but a paragraph break. */
export function tngIsEmptyContent(root: HTMLElement): boolean {
  if (root.querySelector('img,hr,table')) return false;
  return (root.textContent ?? '').replace(/[\u200b\s]/g, '') === '';
}

/** Visible text of the editing surface (for counters). */
export function tngSurfaceText(root: HTMLElement): string {
  return tngNodeText(root);
}

function intersects(r: Range, n: Node): boolean {
  try {
    return r.intersectsNode(n);
  } catch {
    return false;
  }
}

/** The leaf blocks touched by a range (or the one holding the caret). */
export function tngBlocksInRange(root: HTMLElement, range: Range): HTMLElement[] {
  const start = tngLeafBlock(range.startContainer, root);
  if (range.collapsed) return start ? [start] : [];
  const end = tngLeafBlock(range.endContainer, root);
  const all = Array.from(root.querySelectorAll<HTMLElement>(LEAF));
  const out = all.filter((b) => {
    if (b === start || b === end) return true;
    if (!intersects(range, b)) return false;
    if (b.tagName === 'LI') {
      // A list item whose only intersecting part is a nested list is not itself selected.
      return Array.from(b.childNodes).some((c) => !(isEl(c) && (c.tagName === 'UL' || c.tagName === 'OL')) && intersects(range, c));
    }
    return true;
  });
  // A block only touched by the very end of the selection (caret at its start) is not selected.
  if (out.length > 1) {
    const last = out[out.length - 1];
    if (last !== start && last === end) {
      const probe = root.ownerDocument.createRange();
      probe.setStart(last, 0);
      probe.setEnd(range.endContainer, range.endOffset);
      if (probe.toString() === '' && !probe.cloneContents().querySelector('img')) out.pop();
    }
  }
  return out;
}

/** Wraps stray inline runs of the root, table cells and quotes in paragraphs and guarantees at least one block. */
export function tngEnsureBlocks(root: HTMLElement): void {
  withSelection(root, () => {
    const containers: Element[] = [root, ...Array.from(root.querySelectorAll('td,th,blockquote'))];
    for (const c of containers) wrapRuns(c);
    if (!root.firstChild) {
      const p = newEl(root, 'p');
      p.appendChild(newEl(root, 'br'));
      root.appendChild(p);
    }
  });
}

function wrapRuns(c: Element): void {
  const doc = c.ownerDocument;
  const kids = Array.from(c.childNodes);
  const hasBlock = kids.some((k) => isEl(k) && BLOCKS.has(k.tagName));
  let run: Node[] = [];
  const flush = (): void => {
    if (!run.length) return;
    const blank = run.every((n) => n.nodeType === 3 && !(n.textContent ?? '').trim());
    if (blank && hasBlock) run.forEach((n) => n.parentNode?.removeChild(n));
    else {
      const p = doc.createElement('p');
      run[0].parentNode?.insertBefore(p, run[0]);
      run.forEach((n) => p.appendChild(n));
    }
    run = [];
  };
  for (const k of kids) {
    if (isEl(k) && BLOCKS.has(k.tagName)) flush();
    else run.push(k);
  }
  flush();
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Text node collection and isolation
// ------------------------------------------------------------------------------------------------------------------------------------

function skipText(n: Node): boolean {
  const p = n.parentNode as Element | null;
  return !p || ['UL', 'OL', 'TABLE', 'TBODY', 'THEAD', 'TFOOT', 'TR'].includes(p.tagName);
}

/** Text nodes with a non-empty overlap with the range (nothing is changed). */
function touchedText(root: HTMLElement, r: Range): Text[] {
  const out: Text[] = [];
  const w = root.ownerDocument.createTreeWalker(root, 4);
  while (w.nextNode()) {
    const n = w.currentNode as Text;
    if (!intersects(r, n) || skipText(n)) continue;
    const len = (n.textContent ?? '').length;
    if (len === 0) continue;
    if (n === r.startContainer && r.startOffset >= len) continue;
    if (n === r.endContainer && r.endOffset <= 0) continue;
    out.push(n);
  }
  return out;
}

/** Splits the text nodes at both range edges so that the selected text consists of whole nodes, and returns those nodes. */
function splitAndCollect(root: HTMLElement, r: Range): Text[] {
  const ec = r.endContainer;
  if (ec.nodeType === 3 && r.endOffset > 0 && r.endOffset < nodeLen(ec)) (ec as Text).splitText(r.endOffset);
  const sc = r.startContainer;
  if (sc.nodeType === 3 && r.startOffset > 0 && r.startOffset < nodeLen(sc)) {
    const tail = (sc as Text).splitText(r.startOffset);
    r.setStart(tail, 0);
  }
  return touchedText(root, r);
}

function hasContent(frag: DocumentFragment): boolean {
  return (frag.textContent ?? '') !== '' || !!frag.querySelector('img,br,hr,table');
}

/** Splits `anc` around `node` so that `anc` holds only the chain leading to `node`. */
function isolate(node: Node, anc: HTMLElement): void {
  const doc = anc.ownerDocument;
  const after = doc.createRange();
  after.setStartAfter(node);
  after.setEnd(anc, anc.childNodes.length);
  const before = doc.createRange();
  before.setStart(anc, 0);
  before.setEndBefore(node);
  const afterFrag = after.extractContents();
  const beforeFrag = before.extractContents();
  if (hasContent(afterFrag)) {
    const a2 = anc.cloneNode(false) as HTMLElement;
    a2.removeAttribute('id');
    a2.appendChild(afterFrag);
    anc.after(a2);
  }
  if (hasContent(beforeFrag)) {
    const b2 = anc.cloneNode(false) as HTMLElement;
    b2.removeAttribute('id');
    b2.appendChild(beforeFrag);
    anc.before(b2);
  }
}

function unwrap(el: Element): void {
  el.replaceWith(...Array.from(el.childNodes));
}

function sameAttrs(a: Element, b: Element): boolean {
  if (a.attributes.length !== b.attributes.length) return false;
  for (const at of Array.from(a.attributes)) if (b.getAttribute(at.name) !== at.value) return false;
  return true;
}

/** Merges neighbouring identical marks and removes empty ones. */
export function tngMergeInline(root: HTMLElement): void {
  root.querySelectorAll(MERGE).forEach((el) => {
    if (!el.isConnected) return;
    if (el.tagName === 'SPAN' && !el.getAttribute('style')) {
      unwrap(el);
      return;
    }
    if (!el.firstChild) {
      el.remove();
      return;
    }
    let next = el.nextSibling;
    while (next && isEl(next) && next.tagName === el.tagName && sameAttrs(el, next)) {
      while (next.firstChild) el.appendChild(next.firstChild);
      next.remove();
      next = el.nextSibling;
    }
  });
  // A mark wrapping exactly one identical mark is redundant.
  root.querySelectorAll('strong,em,u,s,sub,sup,code').forEach((el) => {
    if (el.isConnected && el.children.length === 1 && el.childNodes.length === 1 && el.firstElementChild?.tagName === el.tagName) unwrap(el.firstElementChild);
  });
}

/** For a collapsed caret, inserts a zero-width anchor and returns a range around it; otherwise returns the selection. */
function anchorRange(root: HTMLElement, r: Range): { range: Range; anchor: Text | null } {
  if (!r.collapsed) return { range: r, anchor: null };
  const z = root.ownerDocument.createTextNode(TNG_ZWSP);
  r.insertNode(z);
  const nr = root.ownerDocument.createRange();
  nr.setStart(z, 0);
  nr.setEnd(z, 1);
  return { range: nr, anchor: z };
}

function finishRange(root: HTMLElement, range: Range, anchor: Text | null, nodes: Text[]): void {
  const doc = root.ownerDocument;
  const fin = doc.createRange();
  if (anchor && anchor.isConnected) {
    fin.setStart(anchor, 1);
    fin.collapse(true);
  } else if (nodes.length && nodes[0].isConnected && nodes[nodes.length - 1].isConnected) {
    fin.setStart(nodes[0], 0);
    const last = nodes[nodes.length - 1];
    fin.setEnd(last, nodeLen(last));
  } else {
    fin.setStart(range.startContainer, range.startOffset);
    fin.setEnd(range.endContainer, range.endOffset);
  }
  tngMergeInline(root);
  tngSetSelection(root, fin);
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Inline marks and styles
// ------------------------------------------------------------------------------------------------------------------------------------

/** True when the whole selection (or the caret) is inside the mark. */
export function tngMarkActive(root: HTMLElement, tag: TngMark | 'a'): boolean {
  const r = tngSelectionRange(root);
  if (!r) return false;
  if (r.collapsed) return !!closestMark(r.startContainer, tag, root);
  const nodes = touchedText(root, r);
  return nodes.length > 0 && nodes.every((n) => closestMark(n, tag, root));
}

/** Turns an inline mark on or off for the selection. A collapsed caret starts or ends the mark for the next typing. */
export function tngToggleMark(root: HTMLElement, tag: TngMark): boolean {
  const r0 = tngSelectionRange(root);
  if (!r0) return false;
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root) ?? r0;
  const { range, anchor } = anchorRange(root, r);
  const nodes = splitAndCollect(root, range);
  if (!nodes.length) return false;
  const on = nodes.every((n) => closestMark(n, tag, root));
  if (on) {
    for (const n of nodes) {
      const anc = closestMark(n, tag, root);
      if (anc) {
        isolate(n, anc);
        unwrap(anc.isConnected ? anc : (n.parentNode as Element));
      }
    }
  } else {
    const other = tag === 'sub' ? 'sup' : tag === 'sup' ? 'sub' : '';
    for (const n of nodes) {
      if (other) {
        const o = closestMark(n, other, root);
        if (o) {
          isolate(n, o);
          unwrap(o);
        }
      }
      if (!closestMark(n, tag, root)) {
        const w = newEl(root, tag);
        n.parentNode?.insertBefore(w, n);
        w.appendChild(n);
      }
    }
  }
  finishRange(root, range, anchor, nodes);
  return true;
}

function styleHas(el: HTMLElement, prop: string): boolean {
  return el.tagName === 'SPAN' && el.style.getPropertyValue(prop) !== '';
}

function closestStyled(node: Node, prop: string, root: HTMLElement): HTMLElement | null {
  let n: Node | null = node;
  while (n && n !== root) {
    if (isEl(n) && styleHas(n, prop)) return n;
    n = n.parentNode;
  }
  return null;
}

/** Sets (or, with `null`, removes) a text colour, background colour or font size on the selection. */
export function tngApplyStyle(root: HTMLElement, prop: TngStyleProp, value: string | null): boolean {
  const r0 = tngSelectionRange(root);
  if (!r0) return false;
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root) ?? r0;
  const { range, anchor } = anchorRange(root, r);
  const nodes = splitAndCollect(root, range);
  if (!nodes.length) return false;
  for (const n of nodes) {
    let anc = closestStyled(n, prop, root);
    while (anc) {
      isolate(n, anc);
      anc.style.removeProperty(prop);
      if (!anc.getAttribute('style')) unwrap(anc);
      else if (!anc.getAttribute('style')?.trim()) unwrap(anc);
      anc = closestStyled(n, prop, root);
    }
  }
  if (value) {
    for (const n of nodes) {
      const p = n.parentElement;
      if (p && p !== root && p.tagName === 'SPAN' && p.childNodes.length === 1) p.style.setProperty(prop, value);
      else {
        const s = newEl(root, 'span');
        s.style.setProperty(prop, value);
        n.parentNode?.insertBefore(s, n);
        s.appendChild(n);
      }
    }
  }
  finishRange(root, range, anchor, nodes);
  return true;
}

/** Reads the colour, background or font size at the caret (empty string when none is set). */
export function tngStyleAt(root: HTMLElement, prop: TngStyleProp): string {
  const r = tngSelectionRange(root);
  if (!r) return '';
  const el = closestStyled(r.startContainer, prop, root);
  return el ? el.style.getPropertyValue(prop) : '';
}

/** Removes every mark, style span and block formatting from the selection (links are kept). */
export function tngClearFormatting(root: HTMLElement): boolean {
  const r0 = tngSelectionRange(root);
  if (!r0) return false;
  tngEnsureBlocks(root);
  let changed = false;
  withSelection(root, (remap) => {
    const r = tngSelectionRange(root) ?? r0;
    const { range, anchor } = anchorRange(root, r);
    const nodes = splitAndCollect(root, range);
    for (const n of nodes) {
      for (const tag of ['strong', 'em', 'u', 's', 'sub', 'sup', 'code'] as const) {
        const anc = closestMark(n, tag, root);
        if (anc && !closestTag(anc, ['PRE'], root)) {
          isolate(n, anc);
          unwrap(anc);
          changed = true;
        }
      }
      let sp = closestTag(n, ['SPAN'], root);
      while (sp) {
        isolate(n, sp);
        unwrap(sp);
        changed = true;
        sp = closestTag(n, ['SPAN'], root);
      }
    }
    for (const b of tngBlocksInRange(root, range)) {
      if (b.style.textAlign) {
        b.style.removeProperty('text-align');
        if (!b.getAttribute('style')) b.removeAttribute('style');
        changed = true;
      }
      if (/^(H[1-6]|PRE)$/.test(b.tagName)) {
        renameBlock(b, 'p', remap);
        changed = true;
      }
    }
    if (anchor && anchor.isConnected) {
      /* the anchor keeps the caret; it is merged away below */
    }
  });
  tngMergeInline(root);
  return changed;
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Blocks
// ------------------------------------------------------------------------------------------------------------------------------------

function blockText(el: Element): string {
  let out = '';
  el.childNodes.forEach((c) => {
    if (c.nodeType === 3) out += (c.textContent ?? '').replace(/\u200b/g, '');
    else if (isEl(c)) out += c.tagName === 'BR' ? '\n' : blockText(c);
  });
  return out;
}

function renameBlock(b: HTMLElement, tag: string, remap: Map<Node, Node>): HTMLElement {
  if (b.tagName.toLowerCase() === tag) return b;
  const n = b.ownerDocument.createElement(tag);
  const align = b.style.textAlign;
  if (align) n.style.textAlign = align;
  if (tag === 'pre') {
    n.textContent = blockText(b).replace(/\n$/, '');
    if (!n.textContent) n.appendChild(b.ownerDocument.createElement('br'));
    // A selection inside the old content moves to the end of the new text.
  } else if (b.tagName === 'PRE') {
    const lines = blockText(b).split('\n');
    lines.forEach((l, i) => {
      if (i) n.appendChild(b.ownerDocument.createElement('br'));
      if (l) n.appendChild(b.ownerDocument.createTextNode(l));
    });
    if (!n.firstChild) n.appendChild(b.ownerDocument.createElement('br'));
  } else {
    while (b.firstChild) n.appendChild(b.firstChild);
  }
  // The selection pointed into content that was rebuilt: point it at the new text node (same text) or at the new block.
  const onlyText = b.childNodes.length === 1 && b.firstChild?.nodeType === 3 ? (b.firstChild as Text) : null;
  if (onlyText && n.firstChild?.nodeType === 3 && n.firstChild.textContent === onlyText.textContent) remap.set(onlyText, n.firstChild);
  else if (tag === 'pre' || b.tagName === 'PRE') {
    const w = b.ownerDocument.createTreeWalker(b, 4);
    while (w.nextNode()) remap.set(w.currentNode, n);
  }
  b.replaceWith(n);
  remap.set(b, n);
  return n;
}

/** The block type at the caret: `p`, `h1`...`h6`, `pre` or `li`. */
export function tngBlockAt(root: HTMLElement): string {
  const r = tngSelectionRange(root);
  const b = r ? tngLeafBlock(r.startContainer, root) : null;
  return b ? b.tagName.toLowerCase() : '';
}

/** True when the caret is in a list of the given kind. */
export function tngListActive(root: HTMLElement, kind: 'ul' | 'ol' | 'task'): boolean {
  const r = tngSelectionRange(root);
  const li = r ? closestTag(r.startContainer, ['LI'], root) : null;
  const list = li?.parentElement;
  if (!list) return false;
  const task = list.hasAttribute('data-task');
  return kind === 'task' ? task : list.tagName.toLowerCase() === kind && !task;
}

/** True when the caret is inside a block quote. */
export function tngInQuote(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  return !!r && !!closestTag(r.startContainer, ['BLOCKQUOTE'], root);
}

/** Sets the block type of the selected paragraphs, headings and code blocks. Choosing the type they already have returns them to paragraphs. */
export function tngSetBlock(root: HTMLElement, tag: 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'pre'): boolean {
  if (!tngSelectionRange(root)) return false;
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root);
  if (!r) return false;
  const blocks = tngBlocksInRange(root, r).filter((b) => TEXT_BLOCKS.has(b.tagName));
  if (!blocks.length) return false;
  const target = tag !== 'p' && blocks.every((b) => b.tagName.toLowerCase() === tag) ? 'p' : tag;
  withSelection(root, (remap) => blocks.forEach((b) => renameBlock(b, target, remap)));
  return true;
}

function topOf(b: HTMLElement, root: HTMLElement): HTMLElement {
  let n: HTMLElement = b;
  while (n.parentElement && n.parentElement !== root && !['TD', 'TH'].includes(n.parentElement.tagName)) n = n.parentElement;
  return n;
}

/** Wraps the selected blocks in a block quote, or lifts them out of one. */
export function tngToggleQuote(root: HTMLElement): boolean {
  const r0 = tngSelectionRange(root);
  if (!r0) return false;
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root);
  if (!r) return false;
  const blocks = tngBlocksInRange(root, r);
  if (!blocks.length) return false;
  withSelection(root, () => {
    const quotes = new Set(blocks.map((b) => closestTag(b, ['BLOCKQUOTE'], root)));
    if (!quotes.has(null)) {
      quotes.forEach((q) => q && unwrap(q));
      return;
    }
    const tops: HTMLElement[] = [];
    for (const b of blocks) {
      const t = topOf(b, root);
      if (!tops.includes(t)) tops.push(t);
    }
    let group: HTMLElement | null = null;
    let prev: HTMLElement | null = null;
    for (const t of tops) {
      if (t.tagName === 'BLOCKQUOTE') {
        group = null;
        prev = t;
        continue;
      }
      if (!group || prev?.nextElementSibling !== t) {
        group = newEl(root, 'blockquote');
        t.before(group);
      }
      group.appendChild(t);
      prev = group;
    }
  });
  return true;
}

/** Sets text alignment on the selected blocks (`left` removes the style). */
export function tngSetAlign(root: HTMLElement, align: 'left' | 'center' | 'right' | 'justify'): boolean {
  const r = tngSelectionRange(root);
  if (!r) return false;
  tngEnsureBlocks(root);
  const rr = tngSelectionRange(root) ?? r;
  const blocks = tngBlocksInRange(root, rr);
  if (!blocks.length) return false;
  for (const b of blocks) {
    if (align === 'left') b.style.removeProperty('text-align');
    else b.style.textAlign = align;
    if (!b.getAttribute('style')) b.removeAttribute('style');
  }
  return true;
}

/** The alignment at the caret. */
export function tngAlignAt(root: HTMLElement): string {
  const r = tngSelectionRange(root);
  const b = r ? tngLeafBlock(r.startContainer, root) : null;
  return b?.style.textAlign || 'left';
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Lists
// ------------------------------------------------------------------------------------------------------------------------------------

function listMatches(list: Element | null, kind: 'ul' | 'ol' | 'task'): boolean {
  if (!list) return false;
  return list.tagName.toLowerCase() === (kind === 'ol' ? 'ol' : 'ul') && list.hasAttribute('data-task') === (kind === 'task');
}

function retagList(list: HTMLElement, kind: 'ul' | 'ol' | 'task', remap: Map<Node, Node>): HTMLElement {
  const n = list.ownerDocument.createElement(kind === 'ol' ? 'ol' : 'ul');
  if (kind === 'task') n.setAttribute('data-task', '');
  while (list.firstChild) n.appendChild(list.firstChild);
  n.querySelectorAll(':scope > li').forEach((li) => {
    if (kind === 'task') {
      if (!li.hasAttribute('data-checked')) li.setAttribute('data-checked', 'false');
    } else li.removeAttribute('data-checked');
  });
  list.replaceWith(n);
  remap.set(list, n);
  return n;
}

function liftToParagraph(li: HTMLElement, remap: Map<Node, Node>): void {
  const list = li.parentElement as HTMLElement;
  const holder = list.parentElement;
  if (holder && holder.tagName === 'LI') {
    outdentItem(li);
    return;
  }
  const doc = li.ownerDocument;
  const p = doc.createElement('p');
  if (li.style.textAlign) p.style.textAlign = li.style.textAlign;
  const nested: Element[] = [];
  Array.from(li.childNodes).forEach((c) => {
    if (isEl(c) && (c.tagName === 'UL' || c.tagName === 'OL')) nested.push(c);
    else p.appendChild(c);
  });
  const following: Node[] = [];
  for (let n = li.nextSibling; n; n = n.nextSibling) following.push(n);
  list.after(p);
  let anchor: Element = p;
  for (const nl of nested) {
    anchor.after(nl);
    anchor = nl;
  }
  if (following.some((f) => isEl(f))) {
    const l2 = list.cloneNode(false) as HTMLElement;
    following.forEach((f) => l2.appendChild(f));
    anchor.after(l2);
  }
  li.remove();
  if (!list.querySelector(':scope > li')) list.remove();
  fillEmpty(p);
  remap.set(li, p);
}

function outdentItem(li: HTMLElement): boolean {
  const list = li.parentElement;
  const holder = list?.parentElement;
  if (!list || !holder || holder.tagName !== 'LI') return false;
  const following: Node[] = [];
  for (let n = li.nextSibling; n; n = n.nextSibling) following.push(n);
  if (following.length) {
    let nested = li.querySelector(':scope > ul, :scope > ol');
    if (!nested) {
      nested = list.cloneNode(false) as HTMLElement;
      li.appendChild(nested);
    }
    following.forEach((f) => (nested as HTMLElement).appendChild(f));
  }
  holder.after(li);
  if (!list.querySelector(':scope > li')) list.remove();
  return true;
}

function indentItem(li: HTMLElement): boolean {
  const prev = li.previousElementSibling;
  const list = li.parentElement;
  if (!prev || prev.tagName !== 'LI' || !list) return false;
  let nested = Array.from(prev.children).filter((c) => c.tagName === list.tagName).pop() as HTMLElement | undefined;
  if (!nested) {
    nested = list.cloneNode(false) as HTMLElement;
    prev.appendChild(nested);
  }
  nested.appendChild(li);
  return true;
}

/** Turns the selected blocks into a bullet, numbered or task list, or back into paragraphs when they already are one. */
export function tngToggleList(root: HTMLElement, kind: 'ul' | 'ol' | 'task'): boolean {
  if (!tngSelectionRange(root)) return false;
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root);
  if (!r) return false;
  const blocks = tngBlocksInRange(root, r);
  if (!blocks.length) return false;
  withSelection(root, (remap) => {
    if (blocks.every((b) => b.tagName === 'LI' && listMatches(b.parentElement, kind))) {
      // Last item first, so splitting a list does not disturb the items still to do.
      [...blocks].reverse().forEach((li) => liftToParagraph(li, remap));
      return;
    }
    const doc = root.ownerDocument;
    let list: HTMLElement | null = null;
    for (const b of blocks) {
      if (b.tagName === 'LI') {
        const l = b.parentElement as HTMLElement;
        if (!listMatches(l, kind)) retagList(l, kind, remap);
        list = null;
        continue;
      }
      const li = doc.createElement('li');
      if (b.style.textAlign) li.style.textAlign = b.style.textAlign;
      if (b.tagName === 'PRE') {
        blockText(b).split('\n').forEach((line, i) => {
          if (i) li.appendChild(doc.createElement('br'));
          if (line) li.appendChild(doc.createTextNode(line));
        });
      } else while (b.firstChild) li.appendChild(b.firstChild);
      if (!li.firstChild) li.appendChild(doc.createElement('br'));
      if (kind === 'task') li.setAttribute('data-checked', 'false');
      const prev = b.previousElementSibling as HTMLElement | null;
      if (list && prev === list) list.appendChild(li);
      else if (prev && listMatches(prev, kind)) {
        list = prev;
        list.appendChild(li);
      } else {
        list = doc.createElement(kind === 'ol' ? 'ol' : 'ul');
        if (kind === 'task') list.setAttribute('data-task', '');
        b.before(list);
        list.appendChild(li);
      }
      remap.set(b, li);
      b.remove();
    }
  });
  return true;
}

/** Moves the selected list items one level in. Returns false when nothing could be indented. */
export function tngIndent(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  if (!r) return false;
  const items = tngBlocksInRange(root, r).filter((b) => b.tagName === 'LI');
  if (!items.length) return false;
  let any = false;
  withSelection(root, () => {
    for (const li of items) {
      // Indenting an item whose parent item is also selected would nest it twice.
      const parentItem = li.parentElement?.parentElement;
      if (parentItem && items.includes(parentItem) && parentItem.tagName === 'LI') continue;
      any = indentItem(li) || any;
    }
  });
  return any;
}

/** Moves the selected list items one level out; a top-level item becomes a paragraph. */
export function tngOutdent(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  if (!r) return false;
  const items = tngBlocksInRange(root, r).filter((b) => b.tagName === 'LI');
  if (!items.length) return false;
  withSelection(root, (remap) => {
    for (const li of [...items].reverse()) {
      if (!outdentItem(li)) liftToParagraph(li, remap);
    }
  });
  return true;
}

/** Toggles a task item's checkbox. */
export function tngToggleTask(li: HTMLElement): void {
  li.setAttribute('data-checked', li.getAttribute('data-checked') === 'true' ? 'false' : 'true');
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Links and images
// ------------------------------------------------------------------------------------------------------------------------------------

/** What the link dialog starts with. */
export interface TngLinkContext {
  href: string;
  text: string;
  newTab: boolean;
  /** True when the caret or selection is on an existing link. */
  existing: boolean;
}

/** Reads the link at the selection (or the selected text for a new one). */
export function tngLinkContext(root: HTMLElement): TngLinkContext {
  const r = tngSelectionRange(root);
  if (!r) return { href: '', text: '', newTab: false, existing: false };
  const a = closestTag(r.startContainer, ['A'], root) as HTMLAnchorElement | null;
  if (a) return { href: a.getAttribute('href') ?? '', text: a.textContent ?? '', newTab: a.getAttribute('target') === '_blank', existing: true };
  return { href: '', text: r.collapsed ? '' : r.toString().replace(/\u200b/g, ''), newTab: false, existing: false };
}

/** Creates or updates a link on the selection. The caller validates the URL first. */
export function tngApplyLink(root: HTMLElement, opts: { href: string; text: string; newTab: boolean }): boolean {
  const r = tngSelectionRange(root);
  if (!r) return false;
  tngEnsureBlocks(root);
  const rr = tngSelectionRange(root) ?? r;
  const doc = root.ownerDocument;
  const setup = (a: HTMLElement): void => {
    a.setAttribute('href', opts.href);
    a.setAttribute('rel', 'noopener noreferrer');
    if (opts.newTab) a.setAttribute('target', '_blank');
    else a.removeAttribute('target');
  };
  const existing = closestTag(rr.startContainer, ['A'], root);
  if (existing) {
    setup(existing);
    if (opts.text && opts.text !== existing.textContent) existing.textContent = opts.text;
    tngPlaceCaret(root, existing, 0, true);
    return true;
  }
  const selected = rr.collapsed ? '' : rr.toString();
  if (!rr.collapsed && (!opts.text || opts.text === selected)) {
    const nodes = splitAndCollect(root, rr);
    for (const n of nodes) {
      const a = doc.createElement('a');
      setup(a);
      n.parentNode?.insertBefore(a, n);
      a.appendChild(n);
    }
    const last = nodes[nodes.length - 1];
    tngMergeInline(root);
    if (last?.isConnected) tngPlaceCaret(root, last, nodeLen(last));
    return nodes.length > 0;
  }
  const a = doc.createElement('a');
  setup(a);
  a.textContent = opts.text || opts.href;
  if (!rr.collapsed) rr.deleteContents();
  rr.insertNode(a);
  tngPlaceCaret(root, a, 0, true);
  return true;
}

/** Removes the link at the selection or caret (the whole link). */
export function tngRemoveLink(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  if (!r) return false;
  const anchors = new Set<HTMLElement>();
  const at = closestTag(r.startContainer, ['A'], root);
  if (at) anchors.add(at);
  if (!r.collapsed) root.querySelectorAll<HTMLElement>('a').forEach((a) => intersects(r, a) && anchors.add(a));
  if (!anchors.size) return false;
  withSelection(root, () => anchors.forEach(unwrap));
  return true;
}

/** Inserts an image at the caret and returns it. The caller validates the source. */
export function tngInsertImage(root: HTMLElement, src: string, alt: string): HTMLImageElement | null {
  const r = tngSelectionRange(root);
  if (!r) return null;
  tngEnsureBlocks(root);
  const rr = tngSelectionRange(root) ?? r;
  if (!rr.collapsed) rr.deleteContents();
  const img = root.ownerDocument.createElement('img');
  img.setAttribute('src', src);
  img.setAttribute('alt', alt);
  rr.insertNode(img);
  const after = root.ownerDocument.createRange();
  after.setStartAfter(img);
  after.collapse(true);
  tngSetSelection(root, after);
  return img;
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Rule and tables
// ------------------------------------------------------------------------------------------------------------------------------------

function insertBlockAfter(root: HTMLElement, node: HTMLElement): void {
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root);
  const b = r ? tngLeafBlock(r.startContainer, root) : null;
  const doc = root.ownerDocument;
  if (!b) {
    root.appendChild(node);
  } else if (b.tagName === 'P' && tngIsEmptyBlock(b) && b.parentElement === root) {
    b.replaceWith(node);
  } else {
    topOf(b, root).after(node);
  }
  if (!node.nextElementSibling && node.parentElement) {
    const p = doc.createElement('p');
    p.appendChild(doc.createElement('br'));
    node.after(p);
  }
}

/** Inserts a horizontal rule after the current block and moves the caret below it. */
export function tngInsertRule(root: HTMLElement): boolean {
  if (!tngSelectionRange(root)) return false;
  const hr = newEl(root, 'hr');
  insertBlockAfter(root, hr);
  const next = hr.nextElementSibling;
  if (next) tngPlaceCaret(root, next, 0);
  return true;
}

function newCell(root: HTMLElement, header: boolean): HTMLElement {
  const c = newEl(root, header ? 'th' : 'td');
  const p = newEl(root, 'p');
  p.appendChild(newEl(root, 'br'));
  c.appendChild(p);
  return c;
}

/** Inserts a table of `rows` x `cols` (the first row is a header) after the current block. */
export function tngInsertTable(root: HTMLElement, rows: number, cols: number): HTMLTableElement | null {
  const r = tngSelectionRange(root);
  if (!r || closestTag(r.startContainer, ['TD', 'TH'], root)) return null;
  const nr = Math.max(1, Math.min(50, Math.floor(rows)));
  const nc = Math.max(1, Math.min(20, Math.floor(cols)));
  const table = newEl(root, 'table');
  const body = newEl(root, 'tbody');
  for (let i = 0; i < nr; i++) {
    const tr = newEl(root, 'tr');
    for (let j = 0; j < nc; j++) tr.appendChild(newCell(root, i === 0));
    body.appendChild(tr);
  }
  table.appendChild(body);
  insertBlockAfter(root, table);
  const first = table.querySelector('p');
  if (first) tngPlaceCaret(root, first, 0);
  return table;
}

function cellAt(root: HTMLElement): HTMLTableCellElement | null {
  const r = tngSelectionRange(root);
  return r ? (closestTag(r.startContainer, ['TD', 'TH'], root) as HTMLTableCellElement | null) : null;
}

/** True when the caret is in a table cell. */
export function tngInTable(root: HTMLElement): boolean {
  return !!cellAt(root);
}

/** Adds a row above or below the current one. */
export function tngTableAddRow(root: HTMLElement, where: 'above' | 'below'): boolean {
  const cell = cellAt(root);
  const row = cell?.parentElement as HTMLTableRowElement | null;
  if (!cell || !row) return false;
  const tr = newEl(root, 'tr');
  const header = where === 'above' && row.parentElement?.tagName === 'THEAD';
  for (let i = 0; i < row.cells.length; i++) tr.appendChild(newCell(root, header));
  if (where === 'above') row.before(tr);
  else {
    const sec = row.parentElement as HTMLElement;
    if (sec.tagName === 'THEAD') {
      let body = sec.parentElement?.querySelector('tbody');
      if (!body) {
        body = newEl(root, 'tbody');
        sec.after(body);
      }
      body.insertBefore(tr, body.firstChild);
    } else row.after(tr);
  }
  return true;
}

/** Adds a column left or right of the current one. */
export function tngTableAddColumn(root: HTMLElement, where: 'left' | 'right'): boolean {
  const cell = cellAt(root);
  const table = cell?.closest('table');
  if (!cell || !table) return false;
  const idx = cell.cellIndex + (where === 'right' ? 1 : 0);
  table.querySelectorAll('tr').forEach((tr) => {
    const header = tr.cells[0]?.tagName === 'TH' && tr.parentElement?.tagName !== 'TBODY' ? true : tr.cells[Math.min(cell.cellIndex, tr.cells.length - 1)]?.tagName === 'TH';
    const c = newCell(root, header);
    const ref = tr.cells[idx];
    if (ref) tr.insertBefore(c, ref);
    else tr.appendChild(c);
  });
  return true;
}

function moveAfterTableChange(root: HTMLElement, fallback: Element | null): void {
  const target = fallback?.querySelector('p') ?? fallback;
  if (target && root.contains(target)) tngPlaceCaret(root, target, 0);
}

/** Deletes the current row (the table goes with its last row). */
export function tngTableDeleteRow(root: HTMLElement): boolean {
  const cell = cellAt(root);
  const row = cell?.parentElement as HTMLTableRowElement | null;
  const table = cell?.closest('table');
  if (!cell || !row || !table) return false;
  const idx = cell.cellIndex;
  const sibling = (row.nextElementSibling ?? row.previousElementSibling) as HTMLTableRowElement | null;
  if (table.rows.length <= 1) return tngTableDelete(root);
  row.remove();
  moveAfterTableChange(root, sibling?.cells[Math.min(idx, sibling.cells.length - 1)] ?? null);
  return true;
}

/** Deletes the current column (the table goes with its last column). */
export function tngTableDeleteColumn(root: HTMLElement): boolean {
  const cell = cellAt(root);
  const table = cell?.closest('table');
  if (!cell || !table) return false;
  const idx = cell.cellIndex;
  const cols = cell.parentElement ? (cell.parentElement as HTMLTableRowElement).cells.length : 0;
  if (cols <= 1) return tngTableDelete(root);
  const row = cell.parentElement as HTMLTableRowElement;
  table.querySelectorAll('tr').forEach((tr) => tr.cells[idx]?.remove());
  moveAfterTableChange(root, row.cells[Math.min(idx, row.cells.length - 1)] ?? null);
  return true;
}

/** Deletes the whole table and leaves the caret where it stood. */
export function tngTableDelete(root: HTMLElement): boolean {
  const cell = cellAt(root);
  const table = cell?.closest('table');
  if (!table) return false;
  const next = (table.nextElementSibling ?? table.previousElementSibling) as HTMLElement | null;
  table.remove();
  if (!root.firstElementChild) tngEnsureBlocks(root);
  const target = next && root.contains(next) ? next : root.firstElementChild;
  if (target) tngPlaceCaret(root, target, 0);
  return true;
}

/** Tab inside a table moves to the next (Shift+Tab previous) cell; Tab in the last cell adds a row. Returns false outside a table. */
export function tngTableTab(root: HTMLElement, back: boolean): boolean {
  const cell = cellAt(root);
  const table = cell?.closest('table');
  if (!cell || !table) return false;
  const cells = Array.from(table.querySelectorAll<HTMLElement>('th,td'));
  let i = cells.indexOf(cell) + (back ? -1 : 1);
  if (i < 0) return true;
  if (i >= cells.length) {
    tngTableAddRow(root, 'below');
    const all = Array.from(table.querySelectorAll<HTMLElement>('th,td'));
    i = Math.min(i, all.length - 1);
    const t = all[i].querySelector('p') ?? all[i];
    tngPlaceCaret(root, t, 0);
    return true;
  }
  const t = cells[i].querySelector('p') ?? cells[i];
  tngPlaceCaret(root, t, 0);
  return true;
}

// ------------------------------------------------------------------------------------------------------------------------------------
// Inserting content, Enter, Markdown shortcuts
// ------------------------------------------------------------------------------------------------------------------------------------

function splitBlockAt(b: HTMLElement, r: Range): HTMLElement {
  const tail = b.ownerDocument.createRange();
  tail.setStart(r.startContainer, r.startOffset);
  tail.setEnd(b, b.childNodes.length);
  const frag = tail.extractContents();
  const t = b.cloneNode(false) as HTMLElement;
  t.removeAttribute('id'); // a split must not duplicate a heading anchor
  t.appendChild(frag);
  b.after(t);
  return t;
}

function flatten(div: HTMLElement): DocumentFragment {
  const doc = div.ownerDocument;
  const frag = doc.createDocumentFragment();
  const blocks = Array.from(div.querySelectorAll<HTMLElement>('p,h1,h2,h3,h4,h5,h6,pre,li,td,th'))
    .filter((b) => !b.querySelector('p,h1,h2,h3,h4,h5,h6,pre,li,td,th'));
  if (!blocks.length) {
    while (div.firstChild) frag.appendChild(div.firstChild);
    return frag;
  }
  blocks.forEach((b, i) => {
    if (i) frag.appendChild(doc.createElement('br'));
    while (b.firstChild) frag.appendChild(b.firstChild);
  });
  return frag;
}

/** Inserts sanitised HTML at the selection: inline content goes into the text, blocks split the current block. */
export function tngInsertHtml(root: HTMLElement, html: string): boolean {
  const r0 = tngSelectionRange(root);
  if (!r0) return false;
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root) ?? r0;
  const doc = root.ownerDocument;
  if (!r.collapsed) r.deleteContents();
  const holder = doc.createElement('div');
  holder.innerHTML = html;
  if (!holder.firstChild) return false;
  // A single pasted paragraph is a run of text, not a new block: it joins the current line.
  if (holder.children.length === 1 && holder.firstElementChild?.tagName === 'P' && holder.childNodes.length === 1) {
    const p = holder.firstElementChild;
    while (holder.firstChild) holder.removeChild(holder.firstChild);
    while (p.firstChild) holder.appendChild(p.firstChild);
  }
  const b = tngLeafBlock(r.startContainer, root);
  const hasBlocks = Array.from(holder.children).some((c) => BLOCKS.has(c.tagName));
  const insideRestricted = !b || b.tagName === 'LI' || b.tagName === 'PRE' || !!closestTag(b, ['TD', 'TH'], root);
  if (!hasBlocks || (b && insideRestricted && (b.tagName === 'LI' || b.tagName === 'PRE' || holder.querySelector('table')))) {
    const frag = hasBlocks ? flatten(holder) : (() => {
      const f = doc.createDocumentFragment();
      while (holder.firstChild) f.appendChild(holder.firstChild);
      return f;
    })();
    const last = frag.lastChild;
    r.insertNode(frag);
    if (last) {
      const c = doc.createRange();
      c.setStartAfter(last);
      c.collapse(true);
      tngSetSelection(root, c);
    }
    return true;
  }
  if (!b) {
    const kids = Array.from(holder.childNodes);
    kids.forEach((k) => root.appendChild(k));
    const lastEl = root.lastElementChild;
    if (lastEl) tngPlaceCaret(root, lastEl, 0, true);
    return true;
  }
  const tail = splitBlockAt(b, r);
  const nodes: HTMLElement[] = [];
  for (const k of Array.from(holder.childNodes)) {
    if (isEl(k)) nodes.push(k);
    else if ((k.textContent ?? '').trim()) {
      const p = doc.createElement('p');
      p.appendChild(k);
      nodes.push(p);
    }
  }
  const clearPlaceholder = (el: HTMLElement): void => {
    if (tngIsEmptyBlock(el)) while (el.firstChild) el.removeChild(el.firstChild);
  };
  // The first pasted paragraph continues the line at the caret, the last one runs into the text after it (as in every word processor).
  let caret: Range | null = null;
  let tailMerged = false;
  if (nodes.length && nodes[0].tagName === 'P' && TEXT_BLOCKS.has(b.tagName)) {
    const first = nodes.shift() as HTMLElement;
    clearPlaceholder(b);
    while (first.firstChild) b.appendChild(first.firstChild);
    caret = doc.createRange();
    caret.selectNodeContents(b);
    caret.collapse(false);
  }
  if (nodes.length && nodes[nodes.length - 1].tagName === 'P' && TEXT_BLOCKS.has(tail.tagName)) {
    const lastP = nodes.pop() as HTMLElement;
    clearPlaceholder(tail);
    const ref = tail.firstChild;
    let lastNode: Node | null = null;
    while (lastP.firstChild) {
      lastNode = lastP.firstChild;
      tail.insertBefore(lastNode, ref);
    }
    if (lastNode) {
      tailMerged = true;
      caret = doc.createRange();
      caret.setStartAfter(lastNode);
      caret.collapse(true);
    }
  }
  let anchor: HTMLElement = b;
  for (const el of nodes) {
    anchor.after(el);
    anchor = el;
  }
  if (nodes.length && !tailMerged) {
    caret = doc.createRange();
    caret.selectNodeContents(nodes[nodes.length - 1]);
    caret.collapse(false);
  }
  const emptyHead = tngIsEmptyBlock(b);
  const emptyTail = tngIsEmptyBlock(tail);
  if (emptyHead) b.remove();
  else fillEmpty(b);
  if (emptyTail) tail.remove();
  else fillEmpty(tail);
  if (caret) tngSetSelection(root, caret);
  return true;
}

/** Inserts plain text at the selection (line breaks become `<br>`). */
export function tngInsertText(root: HTMLElement, text: string): boolean {
  const r0 = tngSelectionRange(root);
  if (!r0) return false;
  tngEnsureBlocks(root);
  const r = tngSelectionRange(root) ?? r0;
  const doc = root.ownerDocument;
  if (!r.collapsed) r.deleteContents();
  const b = tngLeafBlock(r.startContainer, root);
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const frag = doc.createDocumentFragment();
  const pre = b?.tagName === 'PRE';
  lines.forEach((l, i) => {
    if (i) frag.appendChild(pre ? doc.createTextNode('\n') : doc.createElement('br'));
    if (l) frag.appendChild(doc.createTextNode(l));
  });
  const last = frag.lastChild;
  if (!last) return false;
  r.insertNode(frag);
  const c = doc.createRange();
  c.setStartAfter(last);
  c.collapse(true);
  tngSetSelection(root, c);
  return true;
}

/** Deletes the selected content (used before Enter and typing shortcuts). */
function deleteSelection(root: HTMLElement): Range | null {
  const r = tngSelectionRange(root);
  if (!r) return null;
  if (!r.collapsed) {
    r.deleteContents();
    tngEnsureBlocks(root);
    return tngSelectionRange(root);
  }
  return r;
}

function atEndOf(b: HTMLElement, r: Range): boolean {
  const probe = b.ownerDocument.createRange();
  probe.setStart(r.startContainer, r.startOffset);
  probe.setEnd(b, b.childNodes.length);
  const own = probe.cloneContents();
  own.querySelectorAll('ul,ol').forEach((l) => l.remove());
  return (own.textContent ?? '').replace(/\u200b/g, '') === '' && !own.querySelector('img');
}

/**
 * Enter and Shift+Enter. A paragraph splits; at the end of a heading the next block is a paragraph; an empty list item or an empty line in
 * a quote steps out; a code block takes a line feed (twice at the end leaves it). Returns true when the event was handled.
 */
export function tngEnter(root: HTMLElement, shift: boolean): boolean {
  tngEnsureBlocks(root);
  const r = deleteSelection(root);
  if (!r) return false;
  const doc = root.ownerDocument;
  const b = tngLeafBlock(r.startContainer, root);
  if (!b) return false;
  if (shift || b.tagName === 'PRE') {
    if (b.tagName === 'PRE' && !shift) {
      const before = textBeforeCaret(b, r);
      const after = blockText(b).slice(before.length);
      if (before.endsWith('\n') && after.replace(/\n$/, '') === '') {
        // Second Enter on the empty last line of a code block: drop that line and start a paragraph.
        b.textContent = before.replace(/\n$/, '');
        if (!b.firstChild) b.appendChild(doc.createElement('br'));
        const p = doc.createElement('p');
        p.appendChild(doc.createElement('br'));
        b.after(p);
        tngPlaceCaret(root, p, 0);
        return true;
      }
      const t = doc.createTextNode(after === '' ? '\n\n' : '\n');
      r.insertNode(t);
      const c = doc.createRange();
      c.setStart(t, 1);
      c.collapse(true);
      tngSetSelection(root, c);
      return true;
    }
    const br = doc.createElement('br');
    r.insertNode(br);
    // A <br> at the end of a block collapses; a second one makes the new line visible.
    if (!br.nextSibling || (isEl(br.nextSibling) && br.nextSibling.tagName === 'UL')) br.after(doc.createElement('br'));
    const c = doc.createRange();
    c.setStartAfter(br);
    c.collapse(true);
    tngSetSelection(root, c);
    return true;
  }
  const empty = tngIsEmptyBlock(b);
  if (b.tagName === 'LI') {
    if (empty) {
      withSelection(root, (remap) => {
        if (!outdentItem(b)) liftToParagraph(b, remap);
      });
      const cur = tngSelectionRange(root);
      if (!cur) {
        const lb = b.isConnected ? b : root.querySelector('p');
        if (lb) tngPlaceCaret(root, lb, 0);
      }
      return true;
    }
    const tail = splitBlockAt(b, r);
    if (tail.hasAttribute('data-checked')) tail.setAttribute('data-checked', 'false');
    fillEmpty(b);
    fillEmpty(tail);
    tngPlaceCaret(root, tail, 0);
    return true;
  }
  if (empty && b.tagName === 'P' && b.parentElement?.tagName === 'BLOCKQUOTE') {
    const q = b.parentElement;
    const rest: Node[] = [];
    for (let n = b.nextSibling; n; n = n.nextSibling) rest.push(n);
    q.after(b);
    if (rest.length) {
      const q2 = q.cloneNode(false);
      rest.forEach((n) => q2.appendChild(n));
      b.after(q2);
    }
    if (!q.firstChild) q.remove();
    tngPlaceCaret(root, b, 0);
    return true;
  }
  const atEnd = atEndOf(b, r);
  const tail = splitBlockAt(b, r);
  if (/^H[1-6]$/.test(b.tagName) && atEnd) {
    const p = doc.createElement('p');
    if (b.style.textAlign) p.style.textAlign = b.style.textAlign;
    while (tail.firstChild) p.appendChild(tail.firstChild);
    tail.replaceWith(p);
    fillEmpty(p);
    fillEmpty(b);
    tngPlaceCaret(root, p, 0);
    return true;
  }
  fillEmpty(b);
  fillEmpty(tail);
  tngPlaceCaret(root, tail, 0);
  return true;
}

/** Text of a leaf block before the caret. */
function textBeforeCaret(b: HTMLElement, r: Range): string {
  const probe = b.ownerDocument.createRange();
  probe.setStart(b, 0);
  probe.setEnd(r.startContainer, r.startOffset);
  return probe.toString().replace(/\u200b/g, '');
}

/**
 * Markdown-style block shortcut, called when the space bar is pressed: `# ` to `###### ` headings, `- `, `* ` or `+ ` bullets, `1. ` numbered,
 * `[] ` task list, `> ` quote. Returns true (and the space must then not be inserted) when a shortcut applied.
 */
export function tngMarkdownSpace(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  if (!r || !r.collapsed) return false;
  const b = tngLeafBlock(r.startContainer, root);
  if (!b || b.tagName !== 'P') return false;
  const before = textBeforeCaret(b, r);
  const clear = (): void => {
    const del = root.ownerDocument.createRange();
    del.setStart(b, 0);
    del.setEnd(r.startContainer, r.startOffset);
    del.deleteContents();
    fillEmpty(b);
  };
  const run = (fn: () => boolean): boolean => {
    clear();
    tngPlaceCaret(root, b, 0);
    return fn();
  };
  const h = /^(#{1,6})$/.exec(before);
  if (h) return run(() => tngSetBlock(root, ('h' + h[1].length) as 'h1'));
  if (/^[-*+]$/.test(before)) return run(() => tngToggleList(root, 'ul'));
  if (/^\d{1,3}[.)]$/.test(before)) return run(() => tngToggleList(root, 'ol'));
  if (/^\[\s?\]$/.test(before)) return run(() => tngToggleList(root, 'task'));
  if (before === '>') return run(() => tngToggleQuote(root));
  return false;
}

/** Markdown-style code fence: a paragraph that reads "```" becomes a code block when Enter is pressed. */
export function tngMarkdownFence(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  if (!r || !r.collapsed) return false;
  const b = tngLeafBlock(r.startContainer, root);
  if (!b || b.tagName !== 'P' || blockText(b).trim() !== '```') return false;
  b.textContent = '';
  b.appendChild(root.ownerDocument.createElement('br'));
  tngPlaceCaret(root, b, 0);
  return tngSetBlock(root, 'pre');
}

/** Markdown-style inline code, called when a backtick is typed: `text` followed by a backtick becomes a code mark. */
export function tngMarkdownBacktick(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  if (!r || !r.collapsed || r.startContainer.nodeType !== 3) return false;
  const node = r.startContainer as Text;
  const before = (node.textContent ?? '').slice(0, r.startOffset);
  const m = /`([^`]+)$/.exec(before);
  if (!m || closestMark(node, 'code', root) || closestTag(node, ['PRE'], root)) return false;
  const start = before.length - m[0].length;
  const doc = root.ownerDocument;
  const tail = node.splitText(r.startOffset);
  const mid = node.splitText(start);
  mid.textContent = m[1];
  const code = doc.createElement('code');
  mid.before(code);
  code.appendChild(mid);
  const z = doc.createTextNode(TNG_ZWSP);
  code.after(z);
  void tail;
  const c = doc.createRange();
  c.setStart(z, 1);
  c.collapse(true);
  tngSetSelection(root, c);
  return true;
}

/** True when the caret sits at the very start of its leaf block (Backspace there turns the block into a paragraph). */
export function tngAtBlockStart(root: HTMLElement): boolean {
  const r = tngSelectionRange(root);
  if (!r || !r.collapsed) return false;
  const b = tngLeafBlock(r.startContainer, root);
  return !!b && textBeforeCaret(b, r) === '' && !r.cloneContents().querySelector('img');
}

/** Backspace at the start of a heading, code block, list item or quote steps the block back to a plain paragraph. Returns true when handled. */
export function tngBackspaceAtStart(root: HTMLElement): boolean {
  if (!tngAtBlockStart(root)) return false;
  const r = tngSelectionRange(root);
  const b = r ? tngLeafBlock(r.startContainer, root) : null;
  if (!b) return false;
  if (b.tagName === 'LI') return tngOutdent(root);
  if (/^(H[1-6]|PRE)$/.test(b.tagName)) return tngSetBlock(root, 'p');
  if (b.tagName === 'P' && b.parentElement?.tagName === 'BLOCKQUOTE' && !b.previousElementSibling) return tngToggleQuote(root);
  return false;
}

/** Selects the nearest enclosing block's contents (used by tests and commands). */
export function tngSelectNode(root: HTMLElement, node: Node, start = 0, end?: number): void {
  const r = root.ownerDocument.createRange();
  r.setStart(node, start);
  r.setEnd(node, end ?? nodeLen(node));
  tngSetSelection(root, r);
}
