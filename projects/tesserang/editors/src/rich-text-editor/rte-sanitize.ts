/**
 * Allow-list HTML sanitiser and paste cleaner of the rich text editor.
 *
 * The input is parsed into a detached document (nothing runs, nothing loads), and a brand new tree is rebuilt from it: only allowed
 * tags, only allowed attributes with validated values, text copied as text. The output is serialised from that new tree, so what the
 * browser later parses again is exactly what was validated.
 */

/** Options of {@link tngSanitizeHtml}. */
export interface TngSanitizeOptions {
  /** Keeps `data:image/png|jpeg|gif|webp|avif;base64,...` image sources (off by default). */
  allowDataImages?: boolean;
  /** Keeps `<img>` elements at all (default true). */
  allowImages?: boolean;
  /** Keeps tables (default true). */
  allowTables?: boolean;
  /** Keeps the safe style subset: colour, background colour, font size, text alignment (default true). */
  allowStyles?: boolean;
  /** URL schemes accepted in links and image sources (default http, https, mailto, tel). Relative URLs are always accepted. */
  allowedProtocols?: readonly string[];
}

const INLINE_TAGS = new Set(['strong', 'em', 'u', 's', 'sub', 'sup', 'code', 'mark', 'span', 'a', 'br', 'img']);
const BLOCK_TAGS = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'ul', 'ol', 'li', 'hr', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
]);
/** Tags renamed to the one the editor uses. */
const RENAME: Record<string, string> = { b: 'strong', i: 'em', strike: 'del', del: 's', ins: 'u', big: 'span', small: 'span', tt: 'code', cite: 'em', dfn: 'em', var: 'em', kbd: 'code', samp: 'code', abbr: 'span', q: 'span', font: 'span' };
/** Elements removed together with everything inside them. */
const DROP = new Set([
  'script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'link', 'meta', 'base', 'template', 'svg', 'math', 'noscript', 'noembed', 'noframes',
  'form', 'input', 'button', 'textarea', 'select', 'option', 'optgroup', 'datalist', 'head', 'title', 'audio', 'video', 'source', 'track', 'canvas', 'map', 'area',
  'xmp', 'plaintext', 'listing', 'dialog', 'portal', 'slot', 'menu', 'o:p', 'xml',
]);
const HTML_NS = 'http://www.w3.org/1999/xhtml';
const DEFAULT_PROTOCOLS: readonly string[] = ['http', 'https', 'mailto', 'tel'];
const DATA_IMAGE = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;
const COLOR = /^(?:#[0-9a-f]{3,8}|(?:rgb|hsl)a?\(\s*[0-9.,%\s/-]+\)|[a-z]{3,24}|transparent)$/i;
const FONT_SIZE = /^(?:\d{1,3}(?:\.\d{1,2})?(?:px|rem|em|%|pt)|xx-small|x-small|small|medium|large|x-large|xx-large)$/i;
const ALIGN = /^(?:left|right|center|justify)$/i;

/** Escapes text for HTML. */
export function tngEscapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * Returns the URL when it is safe to use, otherwise an empty string. A URL with a scheme must use an allowed scheme; whitespace and control
 * characters inside the scheme (`java\tscript:`) are ignored the way browsers ignore them; protocol-relative and backslash URLs are refused.
 */
export function tngSafeHtmlUrl(raw: string | null | undefined, protocols: readonly string[] = DEFAULT_PROTOCOLS): string {
  if (!raw) return '';
  const url = raw.trim();
  // eslint-disable-next-line no-control-regex
  const squeezed = url.replace(/[\u0000-\u0020\u007f-\u009f\u00ad\u200b-\u200f\u2028\u2029\ufeff]/g, '');
  if (!squeezed) return '';
  if (/^[/\\]{2}/.test(squeezed) || /^[\\]/.test(squeezed)) return '';
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(squeezed);
  if (scheme) return protocols.includes(scheme[1].toLowerCase()) ? url : '';
  // No scheme: a relative reference. A colon before the first slash would make it a scheme-looking URL, so it was refused above.
  return /^[^:]*$/.test(squeezed.split(/[/?#]/)[0]) || squeezed.startsWith('#') ? url : '';
}

function safeStyle(el: Element, keep: ReadonlySet<string>): string {
  const raw = el.getAttribute('style');
  if (!raw) return '';
  const out: string[] = [];
  for (const decl of raw.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim().toLowerCase();
    const value = decl.slice(i + 1).trim().replace(/\s*!important$/i, '');
    if (!keep.has(prop) || /[\\"'<>]|url\s*\(|expression|var\s*\(|\/\*/i.test(value)) continue;
    if ((prop === 'color' || prop === 'background-color') && COLOR.test(value) && value.toLowerCase() !== 'inherit') out.push(`${prop}: ${value}`);
    else if (prop === 'font-size' && FONT_SIZE.test(value)) out.push(`${prop}: ${value}`);
    else if (prop === 'text-align' && ALIGN.test(value)) out.push(`${prop}: ${value.toLowerCase()}`);
  }
  return out.join('; ');
}

const STYLE_KEYS: ReadonlySet<string> = new Set(['color', 'background-color', 'font-size', 'text-align']);
const ALIGN_ONLY: ReadonlySet<string> = new Set(['text-align']);

interface Ctx {
  doc: Document;
  opts: Required<Omit<TngSanitizeOptions, 'allowedProtocols'>> & { allowedProtocols: readonly string[] };
  styleKeys: ReadonlySet<string>;
}

function digits(v: string | null, max: number): string {
  return v && /^\d{1,4}$/.test(v.trim()) && +v >= 1 && +v <= max ? String(+v) : '';
}

function copyAttrs(el: Element, copy: Element, tag: string, ctx: Ctx): boolean {
  const set = (k: string, v: string): void => {
    if (v) copy.setAttribute(k, v);
  };
  if (ctx.opts.allowStyles) set('style', safeStyle(el, ctx.styleKeys));
  switch (tag) {
    case 'a': {
      const href = tngSafeHtmlUrl(el.getAttribute('href'), ctx.opts.allowedProtocols);
      if (href) set('href', href);
      set('title', (el.getAttribute('title') ?? '').slice(0, 300));
      if (href && (el.getAttribute('target') ?? '').toLowerCase() === '_blank') copy.setAttribute('target', '_blank');
      if (href) copy.setAttribute('rel', 'noopener noreferrer');
      break;
    }
    case 'img': {
      const src = (el.getAttribute('src') ?? '').trim();
      let ok = '';
      if (/^data:/i.test(src.replace(/[\u0000- ]/g, ''))) ok = ctx.opts.allowDataImages && DATA_IMAGE.test(src.replace(/[\u0000- ]/g, '')) ? src.replace(/[\u0000- ]/g, '') : '';
      else ok = tngSafeHtmlUrl(src, ['http', 'https']);
      if (!ok) return false;
      copy.setAttribute('src', ok);
      copy.setAttribute('alt', (el.getAttribute('alt') ?? '').slice(0, 500));
      set('title', (el.getAttribute('title') ?? '').slice(0, 300));
      set('width', digits(el.getAttribute('width'), 4000));
      set('height', digits(el.getAttribute('height'), 4000));
      break;
    }
    case 'td':
    case 'th':
      set('colspan', digits(el.getAttribute('colspan'), 100));
      set('rowspan', digits(el.getAttribute('rowspan'), 100));
      break;
    case 'ol':
      set('start', digits(el.getAttribute('start'), 9999));
      break;
    case 'ul':
      if (el.hasAttribute('data-task')) copy.setAttribute('data-task', '');
      break;
    case 'li': {
      const c = el.getAttribute('data-checked');
      if (c === 'true' || c === 'false') copy.setAttribute('data-checked', c);
      break;
    }
    case 'code':
    case 'pre': {
      const cls = (el.getAttribute('class') ?? '').split(/\s+/).find((x) => /^language-[a-z0-9+#-]{1,20}$/i.test(x));
      if (cls) copy.setAttribute('class', cls);
      break;
    }
  }
  return true;
}

function hasBlockChild(el: Element): boolean {
  for (const c of Array.from(el.children)) {
    const t = c.tagName.toLowerCase();
    if (BLOCK_TAGS.has(t) || t === 'div' || t === 'section' || t === 'article' || t === 'header' || t === 'footer' || t === 'main' || t === 'aside' || t === 'nav' || t === 'figure' || t === 'details' || t === 'address' || t === 'dl' || t === 'dd' || t === 'dt') return true;
  }
  return false;
}

function build(from: Node, into: Node, ctx: Ctx): void {
  const doc = ctx.doc;
  from.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      // eslint-disable-next-line no-control-regex
      const text = (n.textContent ?? '').replace(/[\u0000\u200b\ufeff]/g, '');
      if (text) into.appendChild(doc.createTextNode(text));
      return;
    }
    if (n.nodeType !== 1) return;
    const el = n as Element;
    if (el.namespaceURI !== HTML_NS) return; // svg and math content is dropped whole
    let tag = el.tagName.toLowerCase();
    if (DROP.has(tag)) return;
    if (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'header' || tag === 'footer' || tag === 'main' || tag === 'aside' || tag === 'nav' || tag === 'figure' || tag === 'figcaption' || tag === 'address' || tag === 'dd' || tag === 'dt') {
      if (hasBlockChild(el)) {
        build(el, into, ctx);
        return;
      }
      tag = 'p';
    }
    if (tag === 'dl' || tag === 'details' || tag === 'summary' || tag === 'center' || tag === 'hgroup' || tag === 'fieldset' || tag === 'legend' || tag === 'label') {
      build(el, into, ctx);
      return;
    }
    tag = RENAME[tag] ?? tag;
    if (tag === 'del') tag = 's';
    const tableTag = tag === 'table' || tag === 'thead' || tag === 'tbody' || tag === 'tfoot' || tag === 'tr' || tag === 'th' || tag === 'td' || tag === 'caption';
    if (tableTag && !ctx.opts.allowTables) {
      if (tag === 'tr' || tag === 'table') build(el, into, ctx);
      else build(el, into, ctx);
      return;
    }
    if (tag === 'img' && !ctx.opts.allowImages) return;
    if (!INLINE_TAGS.has(tag) && !BLOCK_TAGS.has(tag)) {
      build(el, into, ctx); // unknown tag: keep its content, lose the tag
      return;
    }
    const copy = doc.createElement(tag);
    if (!copyAttrs(el, copy, tag, ctx)) return;
    if (tag === 'span' && !copy.hasAttribute('style')) {
      build(el, into, ctx); // a span without a style is no formatting
      return;
    }
    if (tag === 'img' || tag === 'hr' || tag === 'br') {
      into.appendChild(copy);
      return;
    }
    build(el, copy, ctx);
    into.appendChild(copy);
  });
}

function settle(root: HTMLElement, doc: Document): void {
  // Table rows need a section; the HTML parser adds one on the way back in, so the output matches what a browser would make of it.
  root.querySelectorAll('table').forEach((t) => {
    if (!t.querySelector('td,th')) t.remove();
  });
  // Empty formatting elements carry nothing.
  root.querySelectorAll('strong,em,u,s,sub,sup,code,mark,span,a:not([href])').forEach((e) => {
    if (!e.firstChild && e.tagName.toLowerCase() !== 'a') e.remove();
  });
  // Anchors without an address are unwrapped.
  root.querySelectorAll('a').forEach((a) => {
    if (!a.hasAttribute('href')) a.replaceWith(...Array.from(a.childNodes));
  });
  // A list item holds its text directly: <li><p>x</p></li> (Google Docs) becomes <li>x</li>.
  root.querySelectorAll('li > p').forEach((p) => {
    const li = p.parentElement as Element;
    if (Array.from(li.children).filter((c) => c.tagName === 'P').length === 1) p.replaceWith(...Array.from(p.childNodes));
  });
  void doc;
}

function fallback(html: string): string {
  return tngEscapeHtml(html);
}

/**
 * Reduces HTML to a safe allow-list and returns it serialised. Scripts, frames, forms, svg, event handlers, `style` other than
 * colour, background, font size and alignment, and `javascript:` or other unlisted URL schemes never survive. Links keep
 * `rel="noopener noreferrer"`. Where no DOM exists (server rendering without a DOM) every character is escaped instead, so the result
 * is plain text, never markup.
 */
export function tngSanitizeHtml(html: string | null | undefined, options: TngSanitizeOptions = {}): string {
  if (html === null || html === undefined || html === '') return '';
  const text = String(html);
  if (typeof DOMParser === 'undefined') return fallback(text);
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><body>${text}</body></html>`, 'text/html');
  return sanitizeBody(doc, options, false);
}

/**
 * Quill 1 and 2 HTML: bullet and numbered lists are one `<ol>` with `data-list` on each `<li>` (and `ql-indent-N` for depth),
 * alignment is a `ql-align-*` class, and code is a `ql-code-block-container` of one `div` per line. Turns that into plain
 * `ul`/`ol` (nested by indent, task lists with `data-task`), `text-align` and `pre`.
 */
function quillNormalize(doc: Document): void {
  doc.querySelectorAll('.ql-ui, .ql-cursor').forEach((e) => e.remove());
  const cls = (el: Element, re: RegExp): RegExpMatchArray | null => re.exec(el.getAttribute('class') ?? '');
  doc.querySelectorAll('.ql-code-block-container').forEach((box) => {
    const pre = doc.createElement('pre');
    pre.textContent = Array.from(box.querySelectorAll('.ql-code-block')).map((l) => l.textContent ?? '').join('\n');
    box.replaceWith(pre);
  });
  doc.querySelectorAll('ol, ul').forEach((list) => {
    if (!list.isConnected || !list.querySelector(':scope > li[data-list]')) return;
    const out = doc.createDocumentFragment();
    const stack: { el: HTMLElement; kind: string }[] = [];
    for (const li of Array.from(list.children)) {
      if (li.tagName !== 'LI') continue;
      const kind = li.getAttribute('data-list') ?? 'bullet';
      const depth = +(cls(li, /\bql-indent-(\d)\b/)?.[1] ?? 0);
      const listKind = kind === 'ordered' ? 'ol' : kind === 'bullet' ? 'ul' : 'task';
      while (stack.length > depth + 1) stack.pop();
      if (stack.length === depth + 1 && stack[depth].kind !== listKind) stack.pop();
      while (stack.length < depth + 1) {
        const el = doc.createElement(listKind === 'ol' ? 'ol' : 'ul');
        if (listKind === 'task') el.setAttribute('data-task', '');
        const parentList = stack.length ? stack[stack.length - 1].el : null;
        const parentLi = parentList?.lastElementChild;
        if (parentLi) parentLi.appendChild(el);
        else (parentList ?? out).appendChild(el);
        stack.push({ el, kind: listKind });
      }
      const item = doc.createElement('li');
      if (listKind === 'task') item.setAttribute('data-checked', String(kind === 'checked'));
      while (li.firstChild) item.appendChild(li.firstChild);
      stack[stack.length - 1].el.appendChild(item);
    }
    list.replaceWith(out);
  });
  doc.querySelectorAll('[class*="ql-align-"]').forEach((el) => {
    const m = cls(el, /\bql-align-(center|right|justify)\b/);
    if (m && !el.getAttribute('style')) el.setAttribute('style', `text-align: ${m[1]}`);
  });
}

function sanitizeBody(doc: Document, options: TngSanitizeOptions, paste: boolean): string {
  quillNormalize(doc);
  const ctx: Ctx = {
    doc,
    opts: {
      allowDataImages: options.allowDataImages ?? false,
      allowImages: options.allowImages ?? true,
      allowTables: options.allowTables ?? true,
      allowStyles: options.allowStyles ?? true,
      allowedProtocols: options.allowedProtocols ?? DEFAULT_PROTOCOLS,
    },
    styleKeys: paste ? ALIGN_ONLY : STYLE_KEYS,
  };
  const out = doc.createElement('div');
  build(doc.body, out, ctx);
  settle(out, doc);
  return out.innerHTML;
}

// ----------------------------------------------------------------------------------------------------------------------------------
// Paste cleaning
// ----------------------------------------------------------------------------------------------------------------------------------

function styleOf(el: Element, prop: string): string {
  const raw = el.getAttribute('style');
  if (!raw) return '';
  for (const decl of raw.split(';')) {
    const i = decl.indexOf(':');
    if (i > 0 && decl.slice(0, i).trim().toLowerCase() === prop) return decl.slice(i + 1).trim().toLowerCase();
  }
  return '';
}

function wrapContents(el: Element, tag: string): void {
  const w = el.ownerDocument.createElement(tag);
  while (el.firstChild) w.appendChild(el.firstChild);
  el.appendChild(w);
}

/** Turns Word / Google Docs presentation into structure: styled spans become `strong`, `em`, `u`, `s`, `sub`, `sup`. */
function structureFromStyles(doc: Document): void {
  doc.querySelectorAll('[style]').forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'img' || tag === 'table' || tag === 'td' || tag === 'th' || tag === 'tr') return;
    const weight = styleOf(el, 'font-weight');
    const guid = (el.getAttribute('id') ?? '').startsWith('docs-internal-guid');
    // Google Docs wraps the whole clip in <b style="font-weight:normal" id="docs-internal-guid-...">: it is not bold.
    if (tag === 'b' && (guid || weight === 'normal' || weight === '400')) {
      el.replaceWith(...Array.from(el.childNodes));
      return;
    }
    if (tag === 'b' || tag === 'strong' || tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      // headings are bold by nature; nothing to add
    } else if (weight === 'bold' || weight === 'bolder' || (/^\d+$/.test(weight) && +weight >= 600)) {
      wrapContents(el, 'strong');
    }
    if (styleOf(el, 'font-style') === 'italic' && tag !== 'i' && tag !== 'em') wrapContents(el, 'em');
    const deco = styleOf(el, 'text-decoration') + ' ' + styleOf(el, 'text-decoration-line');
    if (/underline/.test(deco) && tag !== 'a' && tag !== 'u') wrapContents(el, 'u');
    if (/line-through/.test(deco) && tag !== 's') wrapContents(el, 's');
    const va = styleOf(el, 'vertical-align');
    if (va === 'super') wrapContents(el, 'sup');
    else if (va === 'sub') wrapContents(el, 'sub');
  });
}

/** Converts Word's `MsoListParagraph` runs into real lists and removes the typed bullet characters. */
function wordLists(doc: Document): void {
  const isListP = (e: Element | null): e is Element => !!e && e.tagName === 'P' && /MsoListParagraph/i.test(e.getAttribute('class') ?? '');
  const ps = Array.from(doc.querySelectorAll('p')).filter((p) => isListP(p));
  let i = 0;
  while (i < ps.length) {
    const first = ps[i];
    const run: Element[] = [first];
    let next = first.nextElementSibling;
    while (isListP(next)) {
      run.push(next);
      next = next.nextElementSibling;
    }
    i += run.length;
    const lead = (run[0].textContent ?? '').trim();
    const ordered = /^(?:\d+|[a-z]|[ivx]+)[.)]/i.test(lead);
    const list = doc.createElement(ordered ? 'ol' : 'ul');
    run[0].before(list);
    for (const p of run) {
      p.querySelectorAll('[style*="mso-list:Ignore" i], [style*="mso-list: Ignore" i]').forEach((s) => s.remove());
      const li = doc.createElement('li');
      while (p.firstChild) li.appendChild(p.firstChild);
      // A bullet typed as text ("·", "o", "§", "1.") when the ignorable span was absent.
      li.innerHTML = li.innerHTML.replace(/^\s*(?:[·•o§–-]|\d+[.)]|[a-z][.)])(?:&nbsp;|\s|\u00a0)+/i, '');
      list.appendChild(li);
      p.remove();
    }
  }
}

/**
 * Cleans HTML pasted from Word, Google Docs, web pages or mail clients: keeps structure (headings, paragraphs, lists, tables, links, bold, italic,
 * underline, strike, sub and superscript, images) and discards fonts, sizes, colours, classes, ids, conditional comments, `mso-*` styles and the
 * wrapper Google Docs adds. The result is also passed through {@link tngSanitizeHtml}.
 */
export function tngCleanPastedHtml(html: string | null | undefined, options: TngSanitizeOptions = {}): string {
  if (!html) return '';
  const text = String(html);
  if (typeof DOMParser === 'undefined') return fallback(text);
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><body>${text}</body></html>`, 'text/html');
  // Clipboard HTML from Windows wraps the fragment in <!--StartFragment--> comments; comments never reach the output anyway.
  doc.querySelectorAll('o\\:p, style, script, meta, link, xml').forEach((e) => e.remove());
  wordLists(doc);
  structureFromStyles(doc);
  const clean = sanitizeBody(doc, { ...options, allowStyles: true }, true);
  // Paragraphs that only hold a non-breaking space, left by Word between blocks, are dropped.
  return clean.replace(/<p>(?:&nbsp;|\s|<br>)*<\/p>/g, '');
}

/** Turns plain text into paragraphs of sanitised HTML (blank line = new paragraph, single line break = `<br>`). */
export function tngTextToHtml(text: string): string {
  const paras = text.replace(/\r\n?/g, '\n').split(/\n{2,}/);
  return paras
    .filter((p) => p.length > 0)
    .map((p) => `<p>${p.split('\n').map(tngEscapeHtml).join('<br>')}</p>`)
    .join('');
}

/** Returns the visible text of a node: blocks and line breaks become line breaks, zero-width spaces are ignored. */
export function tngNodeText(node: Node): string {
  const parts: string[] = [];
  const walk = (n: Node): void => {
    n.childNodes.forEach((c) => {
      if (c.nodeType === 3) parts.push((c.textContent ?? '').replace(/[\u200b\ufeff]/g, ''));
      else if (c.nodeType === 1) {
        const t = (c as Element).tagName.toLowerCase();
        const block = BLOCK_TAGS.has(t);
        if (block || t === 'br') parts.push('\n');
        walk(c);
        if (block) parts.push('\n');
      }
    });
  };
  walk(node);
  return parts.join('').replace(/[ \t\u00a0]+/g, ' ').replace(/\n[ \t]+/g, '\n').replace(/\n{2,}/g, '\n').trim();
}

/** Returns the visible text of an HTML string. Without a DOM the tags are stripped. */
export function tngHtmlToText(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return tngNodeText(new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body);
}
