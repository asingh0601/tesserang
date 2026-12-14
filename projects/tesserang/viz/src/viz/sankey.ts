import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import {
  tngClampTip,
  tngObserveSize,
  tngSankeyLayout,
  tngVizFormat,
  TNG_VIZ_PALETTE,
  TngSankeyLink,
  TngSankeyLinkLayout,
  TngSankeyNode,
  TngSankeyNodeLayout,
} from './viz-utils';

/** How the colour of a link is chosen. */
export type TngSankeyLinkColor = 'source' | 'target' | 'gradient';

type Hot = { kind: 'node' | 'link'; i: number } | null;

let sankeyUid = 0;

/**
 * A Sankey diagram drawn as SVG. Columns are computed from the links (a link that would close a cycle is ignored),
 * links are curved bands whose thickness is their value, and hovering or focusing a node or link highlights what it
 * connects. Nodes can be focused: Up and Down move within a column, Left and Right follow the flow.
 *
 * @example
 * ```html
 * <tng-sankey [nodes]="skNodes" [links]="skLinks" [height]="340" label="Where visitors go" />
 * ```
 */
@Component({
  selector: 'tng-sankey',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './sankey.scss',
  host: {
    class: 'tng-sankey',
    '(pointerleave)': 'onLeave()',
  },
  template: `
    @if (layout().nodes.length) {
      <svg
        class="tng-sankey__svg"
        role="group"
        [attr.aria-label]="label() || null"
        [attr.width]="width()"
        [attr.height]="height()"
        [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
        (keydown)="onKey($event)"
      >
        @if (linkColor() === 'gradient') {
          <defs>
            @for (l of layout().links; track l.index) {
              <linearGradient [attr.id]="uid + '-' + l.index" gradientUnits="userSpaceOnUse" [attr.x1]="l.x0" [attr.x2]="l.x1" y1="0" y2="0">
                <stop offset="0" [style.stop-color]="colorOf(l.source)" />
                <stop offset="1" [style.stop-color]="colorOf(l.target)" />
              </linearGradient>
            }
          </defs>
        }
        <g class="tng-sankey__links">
          @for (l of layout().links; track l.index) {
            <path
              class="tng-sankey__link"
              [class.is-hot]="isHotLink(l.index)"
              [class.is-dim]="hot() !== null && !isHotLink(l.index)"
              [attr.d]="l.path"
              [style.fill]="linkFill(l)"
              (pointerenter)="onLinkHover($event, l)"
              (pointermove)="onLinkHover($event, l)"
            />
          }
        </g>
        <g class="tng-sankey__nodes">
          @for (n of layout().nodes; track n.index) {
            <g
              class="tng-sankey__node"
              role="img"
              [class.is-hot]="isHotNode(n.index)"
              [class.is-dim]="hot() !== null && !isHotNode(n.index)"
              [attr.data-i]="n.index"
              [attr.tabindex]="n.index === active() ? 0 : -1"
              [attr.aria-label]="nodeAria(n)"
              (focus)="onNodeFocus(n)"
              (blur)="onLeave()"
              (pointerenter)="onNodeHover($event, n)"
              (pointermove)="onNodeHover($event, n)"
            >
              <rect class="tng-sankey__bar" [attr.x]="n.x0" [attr.y]="n.y0" [attr.width]="nodeWidth()" [attr.height]="Math.max(1, n.y1 - n.y0)" rx="2" [style.fill]="colorOf(n.index)" />
              @if (n.y1 - n.y0 >= 9) {
                <text
                  class="tng-sankey__label"
                  [attr.x]="n.layer === layout().layers - 1 && layout().layers > 1 ? n.x0 - 6 : n.x1 + 6"
                  [attr.y]="(n.y0 + n.y1) / 2 + 4"
                  [attr.text-anchor]="n.layer === layout().layers - 1 && layout().layers > 1 ? 'end' : 'start'"
                >{{ n.label }} <tspan class="tng-sankey__val">{{ format()(n.value) }}</tspan></text>
              }
            </g>
          }
        </g>
      </svg>
    }
    @if (tip(); as p) {
      <div class="tng-sankey__tip" [class.tng-sankey__tip--below]="p.below" [style.left.px]="p.left" [style.top.px]="p.y">{{ p.text }}</div>
    }
  `,
})
export class TngSankey {
  protected readonly Math = Math;
  protected readonly uid = `tng-sk${++sankeyUid}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);

  /** The nodes. Nodes that only appear in `links` are created with their id as label. */
  readonly nodes = input<TngSankeyNode[]>([]);
  /** The flows between nodes. */
  readonly links = input<TngSankeyLink[]>([]);
  /** Width of the node bars in pixels. */
  readonly nodeWidth = input(14);
  /** Vertical gap between nodes of a column in pixels. */
  readonly nodePadding = input(14);
  /** Height of the diagram in pixels. */
  readonly height = input(360);
  /** Colour of links: that of the source node, the target node, or a gradient between them. */
  readonly linkColor = input<TngSankeyLinkColor>('gradient');
  /** Formats values in labels and tooltips. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Accessible name of the diagram. */
  readonly label = input('');
  /** Text between source and target in a link tooltip. */
  readonly arrowText = input('→');
  /** Words before the outgoing list in a node's accessible name. */
  readonly outText = input('to');
  /** Words before the incoming list in a node's accessible name. */
  readonly inText = input('from');

  protected readonly width = signal(640);
  protected readonly hot = signal<Hot>(null);
  protected readonly active = signal(0);
  protected readonly tip = signal<{ left: number; y: number; text: string; below: boolean } | null>(null);

  protected readonly layout = computed(() => {
    const W = this.width();
    return tngSankeyLayout(this.nodes(), this.links(), { width: W, height: this.height(), nodeWidth: this.nodeWidth(), nodePadding: this.nodePadding() });
  });

  private readonly hotSets = computed(() => {
    const h = this.hot();
    const links = new Set<number>();
    const nodes = new Set<number>();
    if (!h) return { links, nodes };
    const L = this.layout().links;
    if (h.kind === 'link') {
      links.add(h.i);
      nodes.add(L[h.i].source);
      nodes.add(L[h.i].target);
    } else {
      nodes.add(h.i);
      for (const l of L) {
        if (l.source === h.i || l.target === h.i) {
          links.add(l.index);
          nodes.add(l.source);
          nodes.add(l.target);
        }
      }
    }
    return { links, nodes };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => tngObserveSize(this.host.nativeElement, destroyRef, (w) => w > 0 && this.width.set(Math.round(w))));
  }

  protected colorOf(i: number): string {
    return this.layout().nodes[i]?.color ?? TNG_VIZ_PALETTE[i % TNG_VIZ_PALETTE.length];
  }

  protected linkFill(l: TngSankeyLinkLayout): string {
    const m = this.linkColor();
    return m === 'gradient' ? `url(#${this.uid}-${l.index})` : this.colorOf(m === 'source' ? l.source : l.target);
  }

  protected isHotLink(i: number): boolean {
    return this.hotSets().links.has(i);
  }

  protected isHotNode(i: number): boolean {
    return this.hotSets().nodes.has(i);
  }

  protected nodeAria(n: TngSankeyNodeLayout): string {
    const L = this.layout();
    const f = this.format();
    const outs = L.links.filter((l) => l.source === n.index).map((l) => `${L.nodes[l.target].label} ${f(l.value)}`);
    const ins = L.links.filter((l) => l.target === n.index).map((l) => `${L.nodes[l.source].label} ${f(l.value)}`);
    let t = `${n.label}: ${f(n.value)}`;
    if (ins.length) t += `, ${tngText(this.i18n, 'tng.sankey.inText', this.inText(), 'from')} ${ins.join(', ')}`;
    if (outs.length) t += `, ${tngText(this.i18n, 'tng.sankey.outText', this.outText(), 'to')} ${outs.join(', ')}`;
    return t;
  }

  private place(x: number, y: number, text: string): void {
    const below = y < 30;
    this.tip.set({ left: tngClampTip(x, text.length, this.width()), y: below ? y + 28 : y - 6, text, below });
  }

  private local(e: PointerEvent): { x: number; y: number } | null {
    const box = this.host.nativeElement.querySelector('svg')?.getBoundingClientRect();
    return box ? { x: e.clientX - box.left, y: e.clientY - box.top } : null;
  }

  protected onNodeHover(e: PointerEvent, n: TngSankeyNodeLayout): void {
    const p = this.local(e);
    this.hot.set({ kind: 'node', i: n.index });
    if (p) this.place(p.x, p.y, `${n.label}: ${this.format()(n.value)}`);
  }

  protected onLinkHover(e: PointerEvent, l: TngSankeyLinkLayout): void {
    const p = this.local(e);
    const N = this.layout().nodes;
    this.hot.set({ kind: 'link', i: l.index });
    if (p) this.place(p.x, p.y, `${N[l.source].label} ${this.arrowText()} ${N[l.target].label}: ${this.format()(l.value)}`);
  }

  protected onNodeFocus(n: TngSankeyNodeLayout): void {
    this.active.set(n.index);
    this.hot.set({ kind: 'node', i: n.index });
    this.place((n.x0 + n.x1) / 2, n.y0, `${n.label}: ${this.format()(n.value)}`);
  }

  protected onLeave(): void {
    this.hot.set(null);
    this.tip.set(null);
  }

  protected onKey(e: KeyboardEvent): void {
    const L = this.layout();
    const cur = L.nodes[this.active()];
    if (!cur) return;
    let next: TngSankeyNodeLayout | undefined;
    const column = L.nodes.filter((n) => n.layer === cur.layer).sort((a, b) => a.y0 - b.y0);
    const at = column.indexOf(cur);
    switch (e.key) {
      case 'ArrowDown':
        next = column[at + 1];
        break;
      case 'ArrowUp':
        next = column[at - 1];
        break;
      case 'ArrowRight': {
        const l = L.links.filter((x) => x.source === cur.index).sort((a, b) => b.value - a.value)[0];
        next = l ? L.nodes[l.target] : undefined;
        break;
      }
      case 'ArrowLeft': {
        const l = L.links.filter((x) => x.target === cur.index).sort((a, b) => b.value - a.value)[0];
        next = l ? L.nodes[l.source] : undefined;
        break;
      }
      case 'Home':
        next = L.nodes[0];
        break;
      case 'End':
        next = L.nodes[L.nodes.length - 1];
        break;
      case 'Escape':
        this.onLeave();
        return;
      default:
        return;
    }
    e.preventDefault();
    if (next) {
      this.active.set(next.index);
      this.host.nativeElement.querySelector<SVGGElement>(`.tng-sankey__node[data-i="${next.index}"]`)?.focus();
    }
  }
}
