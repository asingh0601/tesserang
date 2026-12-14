import { booleanAttribute, ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, isDevMode, ViewEncapsulation } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TngIconNode, TngIconRegistry } from '../icons/icon-registry';

const SVG_NS = 'http://www.w3.org/2000/svg';
const warned = new Set<string>();

function draw(doc: Document, node: TngIconNode): Element {
  const el = doc.createElementNS(SVG_NS, node.tag);
  for (const [k, v] of Object.entries(node.attrs)) el.setAttribute(k, v);
  for (const c of node.children) el.appendChild(draw(doc, c));
  return el;
}

/**
 * An icon drawn as SVG in the current text colour. `name` is an icon of the built-in TesseraNG pack (`search`, `home`,
 * `arrow-right`, ...), or `prefix:name` for any registered icon set (`lucide:home`, `tabler:bell`; see `provideTngIcons()`).
 * A name that no set knows is treated as an icon font class (for example `bi bi-gear`), so existing icon fonts keep working.
 *
 * @example
 * ```html
 * <tng-icon name="search" />
 * <tng-icon name="lucide:home" size="1.5rem" />
 * <tng-icon name="bell" label="Notifications" />
 * ```
 */
@Component({
  selector: 'tng-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-icon',
    '[class.tng-icon--block]': 'block()',
    '[class.tng-icon--spin]': 'spin()',
    '[attr.aria-hidden]': 'label() ? null : "true"',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[style.width]': 'sizeCss()',
    '[style.height]': 'sizeCss()',
  },
  template: `
    @if (!icon() && name()) {
      <i [class]="name()"></i>
    }
  `,
  styles: `
    .tng-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.15rem;
      height: 1.15rem;
      flex: none;
    }
    .tng-icon--block {
      display: flex;
      margin-inline: auto;
    }
    .tng-icon--spin > svg,
    .tng-icon--spin > i {
      animation: tng-icon-spin 0.8s linear infinite;
    }
    @keyframes tng-icon-spin {
      to { transform: rotate(360deg); }
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-icon--spin > svg,
      .tng-icon--spin > i { animation-duration: 2.4s; }
    }
    .tng-icon > svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
  `,
})
export class TngIcon {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly registry = inject(TngIconRegistry);

  /** Name of the icon: `search` for the built-in pack, `prefix:name` for another registered set, or an icon font class. */
  readonly name = input<string | undefined>();
  /** Width and height: a CSS length (`1.5rem`) or a number of pixels. Default is 1.15rem. */
  readonly size = input<string | number | undefined>();
  /** Shows the icon as a block centred in its container (large state icons); it stays inline by default. */
  readonly block = input(false, { transform: booleanAttribute });
  /**
   * Draws the solid (filled) style of the icon: `<tng-icon name="lock" filled />` shows `lock-fill` when the set has it and the normal icon when it does
   * not. You can also write the name yourself (`lock-fill`, or `tng-plus:lock-fill`). The solid icons are in the `tng-plus` set of `tesserang-icons`.
   */
  readonly filled = input(false, { transform: booleanAttribute });
  /** Turns the icon round and round, for a busy state (use it with a `loader`/`refresh` style icon). Slower under reduced motion. */
  readonly spin = input(false, { transform: booleanAttribute });
  /** Accessible name. Without it the icon is decorative and hidden from screen readers; with it the icon is an image with this name. */
  readonly label = input<string | undefined>();

  protected readonly sizeCss = computed(() => {
    const s = this.size();
    if (s === undefined || s === '') return null;
    return typeof s === 'number' ? `${s}px` : /^\d+(\.\d+)?$/.test(s) ? `${s}px` : s;
  });

  protected readonly icon = computed(() => {
    const n = this.name();
    if (!n) return null;
    if (this.filled() && !n.endsWith('-fill')) {
      const solid = this.registry.resolve(`${n}-fill`);
      if (solid) return solid;
    }
    return this.registry.resolve(n);
  });

  constructor() {
    effect(() => {
      const icon = this.icon();
      const name = (this.name() ?? '') + (this.filled() ? '+fill' : '');
      const old = Array.from(this.host.children).filter((c) => c.tagName.toLowerCase() === 'svg');
      if (!icon) {
        // The set is still loading. An svg already there for this very name (drawn on the server) stays until the client can draw its own,
        // so the icon does not vanish and come back one network round trip later.
        for (const c of old) if (c.getAttribute('data-tng-icon') !== name || !name) c.remove();
        this.warnIfUnknown();
        return;
      }
      for (const c of old) c.remove();
      const svg = this.doc.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('data-tng-icon', name);
      svg.setAttribute('viewBox', icon.viewBox);
      svg.setAttribute('focusable', 'false');
      for (const n of icon.nodes) svg.appendChild(draw(this.doc, n));
      // After the template's nodes, never before: hydration expects the template's own first node (the @if anchor comment) to be the
      // first child, so an svg in front of it made every server-rendered pack icon fail with NG0500.
      this.host.appendChild(svg);
    });
  }

  /**
   * Development only: a name that no icon set knows is drawn as an icon font class, and when no font is loaded that is an empty box. After the
   * sets had time to load, log the name once if it still draws nothing (for example a Font Awesome 4 name such as `fa fa-dashboard`).
   */
  private warnIfUnknown(): void {
    const name = this.name();
    const view = this.doc.defaultView;
    if (!name || !isDevMode() || !view || warned.has(name)) return;
    view.setTimeout(() => {
      if (this.name() !== name || this.icon() || warned.has(name)) return;
      const glyph = this.host.querySelector('i');
      const content = glyph ? view.getComputedStyle(glyph, '::before').content : 'none';
      if (content && content !== 'none' && content !== 'normal' && content !== '""') return; // an icon font draws it
      warned.add(name);
      console.warn(`tng-icon: no icon named "${name}" in any registered icon set and no icon font draws it. Use a name from the TesseraNG pack or write "set:name" (for example "lucide:home").`);
    }, 3000);
  }
}
