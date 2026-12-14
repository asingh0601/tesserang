import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TngI18n, tngText } from 'tesserang';
import {
  TngMindBox,
  tngMindAddChild,
  tngMindAddSibling,
  tngMindCanMove,
  tngMindFind,
  tngMindIndent,
  tngMindLayout,
  TngMindLayoutMode,
  tngMindMove,
  tngMindNewId,
  TngMindNode,
  tngMindOutdent,
  tngMindRemove,
  tngMindRename,
  tngMindSetAllCollapsed,
  tngMindSetCollapsed,
  tngMindShift,
} from './mind-map-tree';

/** Every text of the mind map. `{text}` and `{target}` are replaced in the announcements. */
export interface TngMindMapLabels {
  /** Accessible name of the tree. */
  tree: string;
  /** Accessible name of the toolbar. */
  toolbar: string;
  /** Text of a new idea. */
  newIdea: string;
  /** Zoom in button. */
  zoomIn: string;
  /** Zoom out button. */
  zoomOut: string;
  /** Fit button. */
  fit: string;
  /** Undo button. */
  undo: string;
  /** Redo button. */
  redo: string;
  /** Expand button of a collapsed node, followed by its text. */
  expand: string;
  /** Collapse button of an expanded node, followed by its text. */
  collapse: string;
  /** Accessible name of the rename field. */
  rename: string;
  /** Announced after adding. */
  added: string;
  /** Announced after renaming. */
  renamed: string;
  /** Announced after deleting. */
  removed: string;
  /** Announced after moving. */
  moved: string;
  /** Announced after expanding. */
  expanded: string;
  /** Announced after collapsing. */
  collapsed: string;
  /** Announced after undo. */
  undone: string;
  /** Announced after redo. */
  redone: string;
}

const DEFAULT_LABELS: TngMindMapLabels = {
  tree: 'Mind map',
  toolbar: 'Map controls',
  newIdea: 'New idea',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  undo: 'Undo',
  redo: 'Redo',
  expand: 'Expand',
  collapse: 'Collapse',
  rename: 'Idea text',
  added: 'Added {text}',
  renamed: 'Renamed to {text}',
  removed: 'Removed {text}',
  moved: 'Moved {text} under {target}',
  expanded: 'Expanded {text}',
  collapsed: 'Collapsed {text}',
  undone: 'Undone',
  redone: 'Redone',
};

const MIN_ZOOM = 0.2;
/** Smallest scale `fit()` picks, so labels stay legible; wider maps overflow and are panned. */
export const MIND_MAP_MIN_FIT = 0.7;
const MIN_FIT = MIND_MAP_MIN_FIT;
const MAX_ZOOM = 2.5;
const HISTORY = 100;
const PALETTE = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `var(--tng-viz-${i})`);

/**
 * A mind map: a branching tree of ideas drawn around a central idea. Branches expand and collapse, the map pans and zooms
 * (drag, wheel, buttons), and ideas are edited in place: F2 or double click renames, Tab adds a child, Enter adds a sibling,
 * Delete removes, dragging a node onto another moves it, Ctrl+arrows move it from the keyboard. It follows the ARIA tree
 * pattern: arrow keys walk the tree and the changes are announced.
 *
 * @example
 * ```html
 * <tng-mind-map [root]="outline" mode="right" [readonly]="true" [height]="360"
 *   [labels]="{ tree: 'Course outline' }" />
 * ```
 */
@Component({
  selector: 'tng-mind-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './mind-map.scss',
  host: { class: 'tng-mm', '[class.tng-mm--readonly]': 'readonly()' },
  template: `
    <div
      #vp
      class="tng-mm__viewport"
      role="tree"
      [attr.aria-label]="L().tree"
      [attr.aria-readonly]="readonly() || null"
      [class.is-panning]="panning()"
      [style.height.px]="height()"
      (pointerdown)="onDown($event)"
      (pointermove)="onMove($event)"
      (pointerup)="onUp($event)"
      (pointercancel)="onUp($event)"
      (wheel)="onWheel($event)"
      (keydown)="onKey($event)"
    >
      <div class="tng-mm__stage" [style.transform]="transform()">
        <svg class="tng-mm__edges" width="1" height="1" aria-hidden="true" focusable="false">
          @for (e of layout().edges; track e.id) {
            <path class="tng-mm__edge" [attr.d]="e.d" [style.stroke]="e.color || palette(e.branch)" />
          }
        </svg>
        @for (b of layout().boxes; track b.id) {
          <div
            class="tng-mm__node"
            role="treeitem"
            [class.is-root]="b.depth === 0"
            [class.is-selected]="b.id === selectedId()"
            [class.is-drop]="b.id === dropId()"
            [class.is-drag]="drag()?.active && drag()?.id === b.id"
            [class.is-editing]="b.id === editingId()"
            [attr.data-id]="b.id"
            [attr.aria-level]="b.depth + 1"
            [attr.aria-setsize]="b.setSize"
            [attr.aria-posinset]="b.pos"
            [attr.aria-expanded]="b.hasChildren ? !b.collapsed : null"
            [attr.aria-selected]="b.id === selectedId()"
            [attr.tabindex]="b.id === tabId() ? 0 : -1"
            [attr.title]="b.truncated && b.id !== editingId() ? b.node.text : null"
            [style.left.px]="b.x"
            [style.top.px]="b.y"
            [style.width.px]="b.w"
            [style.height.px]="b.h"
            [style.--mm-c]="b.depth === 0 ? null : b.color || palette(b.branch)"
            (focus)="onNodeFocus(b)"
            (dblclick)="startEdit(b.id)"
          >
            @if (b.id === editingId()) {
              <input
                class="tng-mm__input"
                type="text"
                autocomplete="off"
                [attr.aria-label]="L().rename"
                [value]="draft()"
                (input)="draft.set($any($event.target).value)"
                (keydown)="onEditKey($event, b.id)"
                (blur)="commitEdit(b.id, false)"
              />
            } @else {
              <span class="tng-mm__text">{{ b.node.text }}</span>
            }
            @if (b.hasChildren && b.depth > 0) {
              <button
                type="button"
                class="tng-mm__toggle"
                [class.is-left]="b.side < 0"
                tabindex="-1"
                aria-hidden="true"
                [attr.aria-label]="(b.collapsed ? L().expand : L().collapse) + ' ' + b.node.text"
                (pointerdown)="$event.stopPropagation()"
                (click)="toggle($event, b)"
              >{{ b.collapsed ? b.node.children!.length : '−' }}</button>
            }
          </div>
        }
      </div>
      @if (ghost(); as g) {
        <div class="tng-mm__ghost" [style.left.px]="g.x" [style.top.px]="g.y">{{ g.text }}</div>
      }
    </div>
    <div class="tng-mm__toolbar" role="toolbar" [attr.aria-label]="L().toolbar">
      @if (!readonly()) {
        <button type="button" class="tng-mm__btn" [disabled]="!past().length" [attr.aria-label]="L().undo" [attr.title]="L().undo" (click)="undo()">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a3.5 3.5 0 010 7H7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <button type="button" class="tng-mm__btn" [disabled]="!future().length" [attr.aria-label]="L().redo" [attr.title]="L().redo" (click)="redo()">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3l3.5 3.5L10 10M13 6.5H6.5a3.5 3.5 0 000 7H9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
      }
      <button type="button" class="tng-mm__btn" [attr.aria-label]="L().zoomOut" [attr.title]="L().zoomOut" (click)="zoomOut()">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 8h9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
      </button>
      <button type="button" class="tng-mm__btn" [attr.aria-label]="L().zoomIn" [attr.title]="L().zoomIn" (click)="zoomIn()">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
      </button>
      <button type="button" class="tng-mm__btn" [attr.aria-label]="L().fit" [attr.title]="L().fit" (click)="fit()">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </div>
    <div class="tng-mm__sr" aria-live="polite" role="status">{{ live() }}</div>
  `,
})
export class TngMindMap {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly vp = viewChild.required<ElementRef<HTMLElement>>('vp');

  /** The tree of ideas. Edits produce a new tree and write it back (two-way binding with `[(root)]`). */
  readonly root = model<TngMindNode>({ id: 'root', text: 'Central idea', children: [] });
  /** Grow branches to both sides of the centre (`balanced`), or only to the right or left. */
  readonly mode = input<TngMindLayoutMode>('balanced');
  /** Turns editing off; the map can still be explored, panned and collapsed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Height of the map in pixels. */
  readonly height = input(520);
  /** Height of one node in pixels. */
  readonly nodeHeight = input(36);
  /** Horizontal space between a node and its children in pixels. */
  readonly levelGap = input(48);
  /** Vertical space between sibling branches in pixels. */
  readonly siblingGap = input(10);
  /** Widest a node may be in pixels; longer text is cut off with an ellipsis. */
  readonly maxNodeWidth = input(220);
  /** Zooms with the mouse wheel when true. */
  readonly wheelZoom = input(true);
  /** Replaces any of the built-in English texts. */
  readonly labels = input<Partial<TngMindMapLabels>>({});
  /** Fires when a node becomes the selected one. */
  readonly nodeSelect = output<TngMindNode>();

  private readonly i18n = inject(TngI18n);
  protected readonly L = computed<TngMindMapLabels>(() => {
    const own = this.labels();
    const out = { ...DEFAULT_LABELS };
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngMindMapLabels)[]) out[k] = tngText(this.i18n, `tng.mindMap.labels.${k}`, own[k], DEFAULT_LABELS[k]);
    return out;
  });
  protected readonly selectedId = signal<string>('');
  protected readonly editingId = signal<string | null>(null);
  protected readonly draft = signal('');
  protected readonly live = signal('');
  protected readonly past = signal<TngMindNode[]>([]);
  protected readonly future = signal<TngMindNode[]>([]);
  protected readonly dropId = signal<string | null>(null);
  protected readonly ghost = signal<{ x: number; y: number; text: string } | null>(null);
  protected readonly panning = signal(false);
  protected readonly drag = signal<{ id: string; active: boolean } | null>(null);

  private readonly tx = signal(0);
  private readonly ty = signal(0);
  private readonly scale = signal(1);
  private readonly size = signal({ w: 0, h: 0 });
  private userMoved = false;
  private gesture: { kind: 'pan'; x: number; y: number; tx: number; ty: number; id: number; moved: boolean } | { kind: 'drag'; id: string; x: number; y: number; pointer: number } | null = null;

  protected readonly transform = computed(() => `translate(${this.tx()}px, ${this.ty()}px) scale(${this.scale()})`);

  protected readonly layout = computed(() =>
    tngMindLayout(this.root(), {
      mode: this.mode(),
      nodeHeight: this.nodeHeight(),
      hGap: this.levelGap(),
      vGap: this.siblingGap(),
      minWidth: 72,
      maxWidth: this.maxNodeWidth(),
    }),
  );

  /** The node in the tab order: the selected one when it is visible, else the root. */
  protected readonly tabId = computed(() => {
    const id = this.selectedId();
    return id && this.layout().byId.has(id) ? id : this.root().id;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.vp().nativeElement;
      const apply = (w: number, h: number): void => {
        if (w <= 0 || h <= 0) return;
        const first = this.size().w === 0;
        this.size.set({ w, h });
        if (first || !this.userMoved) this.fit();
      };
      apply(el.clientWidth, el.clientHeight);
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver((entries) => {
        const r = entries[0]?.contentRect;
        if (r) apply(r.width, r.height);
      });
      ro.observe(el);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  protected palette(branch: number): string {
    return PALETTE[Math.max(0, branch) % PALETTE.length];
  }

  private say(key: keyof TngMindMapLabels, text = '', target = ''): void {
    this.live.set(this.L()[key].replace('{text}', text).replace('{target}', target));
  }

  // ---------- history ----------

  private commit(next: TngMindNode): boolean {
    if (next === this.root()) return false;
    this.past.set([...this.past(), this.root()].slice(-HISTORY));
    this.future.set([]);
    this.root.set(next);
    return true;
  }

  /** Undoes the last edit. */
  undo(): void {
    const p = this.past();
    if (!p.length) return;
    this.future.set([this.root(), ...this.future()]);
    this.past.set(p.slice(0, -1));
    this.root.set(p[p.length - 1]);
    this.afterHistory('undone');
  }

  /** Repeats the last undone edit. */
  redo(): void {
    const f = this.future();
    if (!f.length) return;
    this.past.set([...this.past(), this.root()]);
    this.future.set(f.slice(1));
    this.root.set(f[0]);
    this.afterHistory('redone');
  }

  private afterHistory(key: 'undone' | 'redone'): void {
    this.editingId.set(null);
    if (!this.layout().byId.has(this.selectedId())) this.selectedId.set(this.root().id);
    this.say(key);
    this.focusNode(this.selectedId());
  }

  // ---------- selection and focus ----------

  /** Selects a node and moves focus to it. */
  select(id: string): void {
    const b = this.layout().byId.get(id);
    if (!b) return;
    this.focusNode(id);
  }

  protected onNodeFocus(b: TngMindBox): void {
    if (this.selectedId() !== b.id) {
      this.selectedId.set(b.id);
      this.nodeSelect.emit(b.node);
    }
  }

  private nodeEl(id: string): HTMLElement | null {
    const els = this.vp().nativeElement.querySelectorAll<HTMLElement>('[data-id]');
    for (const e of Array.from(els)) if (e.getAttribute('data-id') === id) return e;
    return null;
  }

  private focusNode(id: string): void {
    const go = (): void => {
      this.nodeEl(id)?.focus({ preventScroll: true });
      this.ensureVisible(id);
    };
    if (this.nodeEl(id)) go();
    else afterNextRender(go, { injector: this.injector });
  }

  private ensureVisible(id: string): void {
    const b = this.layout().byId.get(id);
    const { w, h } = this.size();
    if (!b || !w) return;
    const s = this.scale();
    const m = 16;
    const l = b.x * s + this.tx();
    const r = (b.x + b.w) * s + this.tx();
    const t = b.y * s + this.ty();
    const bt = (b.y + b.h) * s + this.ty();
    let dx = 0;
    let dy = 0;
    if (l < m) dx = m - l;
    else if (r > w - m) dx = w - m - r;
    if (t < m) dy = m - t;
    else if (bt > h - m) dy = h - m - bt;
    if (dx || dy) {
      this.tx.set(this.tx() + dx);
      this.ty.set(this.ty() + dy);
      this.userMoved = true;
    }
  }

  // ---------- view ----------

  /** Scales and centres the whole map in the view. */
  fit(): void {
    const { w, h } = this.size();
    if (!w || !h) return;
    const b = this.layout().bounds;
    const bw = Math.max(1, b.x1 - b.x0);
    const bh = Math.max(1, b.y1 - b.y0);
    const pad = 20;
    // a narrow view would shrink the text to a few pixels: keep it readable and let the user pan to the rest
    const s = Math.max(MIN_FIT, Math.min(1.2, (w - pad * 2) / bw, (h - pad * 2) / bh));
    this.scale.set(s);
    this.tx.set(w / 2 - ((b.x0 + b.x1) / 2) * s);
    this.ty.set(h / 2 - ((b.y0 + b.y1) / 2) * s);
    this.userMoved = false;
  }

  /** Zooms in around the centre of the view. */
  zoomIn(): void {
    this.zoomAt(this.size().w / 2, this.size().h / 2, 1.25);
  }

  /** Zooms out around the centre of the view. */
  zoomOut(): void {
    this.zoomAt(this.size().w / 2, this.size().h / 2, 1 / 1.25);
  }

  private zoomAt(px: number, py: number, factor: number): void {
    const s = this.scale();
    const n = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, s * factor));
    if (n === s) return;
    this.tx.set(px - ((px - this.tx()) * n) / s);
    this.ty.set(py - ((py - this.ty()) * n) / s);
    this.scale.set(n);
    this.userMoved = true;
  }

  protected onWheel(e: WheelEvent): void {
    if (!this.wheelZoom()) return;
    e.preventDefault();
    const r = this.vp().nativeElement.getBoundingClientRect();
    this.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }

  /** Expands every branch. */
  expandAll(): void {
    this.commit(tngMindSetAllCollapsed(this.root(), false));
  }

  /** Collapses every branch below the first level. */
  collapseAll(): void {
    this.commit(tngMindSetAllCollapsed(this.root(), true));
    if (!this.layout().byId.has(this.selectedId())) this.selectedId.set(this.root().id);
  }

  // ---------- pointer: pan and drag to reparent ----------

  protected onDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t.closest('input')) return;
    const nodeEl = t.closest<HTMLElement>('[data-id]');
    const id = nodeEl?.getAttribute('data-id') ?? null;
    if (id && !this.readonly() && e.pointerType !== 'touch' && id !== this.root().id) {
      this.gesture = { kind: 'drag', id, x: e.clientX, y: e.clientY, pointer: e.pointerId };
      return;
    }
    this.gesture = { kind: 'pan', x: e.clientX, y: e.clientY, tx: this.tx(), ty: this.ty(), id: e.pointerId, moved: false };
    if (!id) {
      this.capture(e.pointerId);
      this.panning.set(true);
    }
  }

  private capture(id: number): void {
    try {
      this.vp().nativeElement.setPointerCapture(id);
    } catch {
      /* the pointer is gone or synthetic: dragging still works without capture */
    }
  }

  protected onMove(e: PointerEvent): void {
    const g = this.gesture;
    if (!g) return;
    const vp = this.vp().nativeElement;
    if (g.kind === 'pan') {
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (!g.moved && Math.hypot(dx, dy) < 4) return;
      if (!g.moved) {
        g.moved = true;
        this.capture(g.id);
        this.panning.set(true);
      }
      this.tx.set(g.tx + dx);
      this.ty.set(g.ty + dy);
      this.userMoved = true;
      return;
    }
    if (!this.drag()?.active) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return;
      this.drag.set({ id: g.id, active: true });
      this.capture(g.pointer);
    }
    const r = vp.getBoundingClientRect();
    const node = this.layout().byId.get(g.id);
    this.ghost.set({ x: e.clientX - r.left + 14, y: e.clientY - r.top + 10, text: node?.node.text ?? '' });
    const over = this.doc.elementFromPoint(e.clientX, e.clientY)?.closest('[data-id]')?.getAttribute('data-id') ?? null;
    this.dropId.set(over && tngMindCanMove(this.root(), g.id, over) ? over : null);
  }

  protected onUp(e: PointerEvent): void {
    const g = this.gesture;
    this.gesture = null;
    this.panning.set(false);
    const vp = this.vp().nativeElement;
    if (vp.hasPointerCapture?.(e.pointerId)) vp.releasePointerCapture(e.pointerId);
    if (g?.kind === 'drag' && this.drag()?.active) {
      const target = this.dropId();
      this.drag.set(null);
      this.dropId.set(null);
      this.ghost.set(null);
      if (target && e.type === 'pointerup') this.moveNode(g.id, target);
    }
  }

  private moveNode(id: string, target: string): void {
    const f = tngMindFind(this.root(), id);
    const t = tngMindFind(this.root(), target);
    if (!f || !t) return;
    if (this.commit(tngMindMove(this.root(), id, target))) {
      this.say('moved', f.node.text, t.node.text);
      this.focusNode(id);
    }
  }

  // ---------- editing ----------

  /** Starts renaming a node in place. */
  startEdit(id: string): void {
    if (this.readonly()) return;
    const f = tngMindFind(this.root(), id);
    if (!f) return;
    this.draft.set(f.node.text);
    this.editingId.set(id);
    afterNextRender(
      () => {
        const input = this.nodeEl(id)?.querySelector('input');
        input?.focus();
        input?.select();
      },
      { injector: this.injector },
    );
  }

  protected onEditKey(e: KeyboardEvent, id: string): void {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      this.commitEdit(id, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.editingId.set(null);
      this.focusNode(id);
    } else if (e.key === 'Tab') {
      this.commitEdit(id, false);
    }
  }

  /** Ends the rename of a node and keeps the text. */
  commitEdit(id: string, refocus: boolean): void {
    if (this.editingId() !== id) return;
    const text = this.draft().trim();
    this.editingId.set(null);
    const f = tngMindFind(this.root(), id);
    if (f && text && text !== f.node.text && this.commit(tngMindRename(this.root(), id, text))) this.say('renamed', text);
    if (refocus) this.focusNode(id);
  }

  /** Adds a child below a node (the selected one by default) and starts renaming it. */
  addChild(parentId: string = this.selectedId() || this.root().id): void {
    if (this.readonly() || !tngMindFind(this.root(), parentId)) return;
    const node: TngMindNode = { id: tngMindNewId(this.root()), text: this.L().newIdea };
    if (this.commit(tngMindAddChild(this.root(), parentId, node))) this.afterAdd(node);
  }

  /** Adds a sibling after a node (the selected one by default); the root gets a child instead. */
  addSibling(id: string = this.selectedId() || this.root().id): void {
    if (this.readonly()) return;
    if (id === this.root().id) return this.addChild(id);
    const node: TngMindNode = { id: tngMindNewId(this.root()), text: this.L().newIdea };
    if (this.commit(tngMindAddSibling(this.root(), id, node))) this.afterAdd(node);
  }

  private afterAdd(node: TngMindNode): void {
    this.selectedId.set(node.id);
    this.say('added', node.text);
    this.startEdit(node.id);
    afterNextRender(() => this.ensureVisible(node.id), { injector: this.injector });
  }

  /** Removes a node (the selected one by default). The root cannot be removed. */
  remove(id: string = this.selectedId()): void {
    if (this.readonly() || id === this.root().id) return;
    const f = tngMindFind(this.root(), id);
    if (!f) return;
    const sibs = f.parent?.children ?? [];
    const next = sibs[f.index + 1]?.id ?? sibs[f.index - 1]?.id ?? f.parent?.id ?? this.root().id;
    if (this.commit(tngMindRemove(this.root(), id))) {
      this.selectedId.set(next);
      this.say('removed', f.node.text);
      this.focusNode(next);
    }
  }

  protected toggle(e: Event, b: TngMindBox): void {
    e.stopPropagation();
    this.setCollapsed(b.id, !b.collapsed);
    this.focusNode(b.id);
  }

  private setCollapsed(id: string, collapsed: boolean): void {
    const f = tngMindFind(this.root(), id);
    if (!f?.node.children?.length) return;
    if (collapsed && this.selectedId() !== id && tngMindFind(f.node, this.selectedId())) this.selectedId.set(id);
    if (this.commit(tngMindSetCollapsed(this.root(), id, collapsed))) this.say(collapsed ? 'collapsed' : 'expanded', f.node.text);
  }

  // ---------- keyboard ----------

  /** Key that moves toward the children of a node: right for the right side and the root, left for the left side. */
  private childKey(b: TngMindBox): string {
    return b.side < 0 ? 'ArrowLeft' : 'ArrowRight';
  }

  protected onKey(e: KeyboardEvent): void {
    const target = e.target as HTMLElement;
    if (target.closest('input')) return;
    const el = target.closest<HTMLElement>('[data-id]');
    const id = el?.getAttribute('data-id');
    const L = this.layout();
    const b = id ? L.byId.get(id) : undefined;
    if (!b) return;
    const ro = this.readonly();
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key;

    if (mod && !e.altKey) {
      const k = key.toLowerCase();
      if (k === 'z' && !ro) {
        e.preventDefault();
        e.shiftKey ? this.redo() : this.undo();
        return;
      }
      if (k === 'y' && !ro) {
        e.preventDefault();
        this.redo();
        return;
      }
      if (key.startsWith('Arrow') && !ro && b.depth > 0) {
        e.preventDefault();
        const root = this.root();
        let next = root;
        if (key === 'ArrowUp') next = tngMindShift(root, b.id, -1);
        else if (key === 'ArrowDown') next = tngMindShift(root, b.id, 1);
        else if (key === this.childKey(b)) next = tngMindIndent(root, b.id);
        else next = tngMindOutdent(root, b.id);
        if (this.commit(next)) {
          const parent = tngMindFind(next, b.id)?.parent;
          this.say('moved', b.node.text, parent?.text ?? '');
          this.afterMove(b.id);
        }
        return;
      }
      return;
    }

    const first = (side: -1 | 1): TngMindBox | undefined => L.boxes.find((x) => x.parentId === b.id && x.side === side);
    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        const sibs = L.boxes.filter((x) => x.parentId === b.parentId && x.side === b.side);
        const i = sibs.indexOf(b) + (key === 'ArrowDown' ? 1 : -1);
        if (b.depth > 0 && sibs[i]) this.select(sibs[i].id);
        else if (b.depth === 0) {
          const kids = L.boxes.filter((x) => x.parentId === b.id);
          if (kids.length) this.select(kids[key === 'ArrowDown' ? 0 : kids.length - 1].id);
        }
        return;
      }
      case 'ArrowRight':
      case 'ArrowLeft': {
        e.preventDefault();
        if (b.depth === 0) {
          if (b.collapsed) this.setCollapsed(b.id, false);
          const c = first(key === 'ArrowRight' ? 1 : -1);
          if (c) this.select(c.id);
          return;
        }
        if (key === this.childKey(b)) {
          if (b.hasChildren && b.collapsed) this.setCollapsed(b.id, false);
          else {
            const c = L.boxes.find((x) => x.parentId === b.id);
            if (c) this.select(c.id);
          }
        } else if (b.hasChildren && !b.collapsed) this.setCollapsed(b.id, true);
        else if (b.parentId) this.select(b.parentId);
        return;
      }
      case 'Home':
        e.preventDefault();
        this.select(this.root().id);
        return;
      case 'End': {
        e.preventDefault();
        const last = [...L.boxes].reverse().find((x) => x.depth > 0) ?? b;
        this.select(last.id);
        return;
      }
      case ' ':
        e.preventDefault();
        if (b.hasChildren) this.setCollapsed(b.id, !b.collapsed);
        return;
      case 'F2':
        if (!ro) {
          e.preventDefault();
          this.startEdit(b.id);
        }
        return;
      case 'Tab':
        if (!ro && !e.shiftKey) {
          e.preventDefault();
          this.addChild(b.id);
        }
        return;
      case 'Enter':
        if (!ro) {
          e.preventDefault();
          this.addSibling(b.id);
        }
        return;
      case 'Delete':
      case 'Backspace':
        if (!ro && b.depth > 0) {
          e.preventDefault();
          this.remove(b.id);
        }
        return;
      case 'Escape': {
        e.preventDefault();
        this.host.nativeElement.querySelector<HTMLElement>('.tng-mm__toolbar button:not(:disabled)')?.focus();
        return;
      }
      case '+':
      case '=':
        e.preventDefault();
        this.zoomIn();
        return;
      case '-':
        e.preventDefault();
        this.zoomOut();
        return;
      case '0':
        e.preventDefault();
        this.fit();
        return;
    }
  }

  private afterMove(id: string): void {
    this.selectedId.set(id);
    this.focusNode(id);
  }
}
