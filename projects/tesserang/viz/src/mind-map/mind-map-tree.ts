/** One idea in a mind map. */
export interface TngMindNode {
  /** Unique id inside the map. */
  id: string;
  /** The text of the idea. */
  text: string;
  /** Child ideas. */
  children?: TngMindNode[];
  /** True when the children are hidden. */
  collapsed?: boolean;
  /** CSS colour of this branch; children inherit it. */
  color?: string;
}

/** Where the branches grow: both sides from the centre, or one side only. */
export type TngMindLayoutMode = 'balanced' | 'right' | 'left';

/** A node found in a tree. */
export interface TngMindFound {
  /** The node. */
  node: TngMindNode;
  /** Its parent, or null for the root. */
  parent: TngMindNode | null;
  /** Position among its siblings. */
  index: number;
  /** Number of ancestors. */
  depth: number;
}

/** Finds a node by id. */
export function tngMindFind(root: TngMindNode, id: string): TngMindFound | null {
  const walk = (n: TngMindNode, parent: TngMindNode | null, index: number, depth: number): TngMindFound | null => {
    if (n.id === id) return { node: n, parent, index, depth };
    const kids = n.children ?? [];
    for (let i = 0; i < kids.length; i++) {
      const f = walk(kids[i], n, i, depth + 1);
      if (f) return f;
    }
    return null;
  };
  return walk(root, null, 0, 0);
}

/** True when `id` is `ancestorId` or lies below it. */
export function tngMindIsWithin(root: TngMindNode, ancestorId: string, id: string): boolean {
  const a = tngMindFind(root, ancestorId);
  return !!a && !!tngMindFind(a.node, id);
}

/** Every id in the tree. */
export function tngMindIds(root: TngMindNode): Set<string> {
  const out = new Set<string>();
  const walk = (n: TngMindNode): void => {
    out.add(n.id);
    n.children?.forEach(walk);
  };
  walk(root);
  return out;
}

/** Makes an id that is not used in the tree. */
export function tngMindNewId(root: TngMindNode): string {
  const used = tngMindIds(root);
  let n = used.size + 1;
  while (used.has(`n${n}`)) n++;
  return `n${n}`;
}

/** Replaces a node with `fn(node)` (or removes it when `fn` returns null) and returns a new tree; unchanged parts are shared. */
function update(n: TngMindNode, id: string, fn: (x: TngMindNode) => TngMindNode | null): TngMindNode | null {
  if (n.id === id) return fn(n);
  if (!n.children?.length) return n;
  let changed = false;
  const kids: TngMindNode[] = [];
  for (const c of n.children) {
    const r = update(c, id, fn);
    if (r !== c) changed = true;
    if (r) kids.push(r);
  }
  return changed ? { ...n, children: kids } : n;
}

/** Changes the text of a node. Returns the same tree when nothing changes. */
export function tngMindRename(root: TngMindNode, id: string, text: string): TngMindNode {
  return update(root, id, (n) => (n.text === text ? n : { ...n, text })) ?? root;
}

/** Collapses or expands a node (toggles when `collapsed` is omitted). Nodes without children are left alone. */
export function tngMindSetCollapsed(root: TngMindNode, id: string, collapsed?: boolean): TngMindNode {
  return (
    update(root, id, (n) => {
      if (!n.children?.length) return n;
      const next = collapsed ?? !n.collapsed;
      return !!n.collapsed === next ? n : { ...n, collapsed: next };
    }) ?? root
  );
}

/** Collapses or expands every node that has children. */
export function tngMindSetAllCollapsed(root: TngMindNode, collapsed: boolean): TngMindNode {
  const walk = (n: TngMindNode, isRoot: boolean): TngMindNode => {
    const kids = n.children?.map((c) => walk(c, false));
    const flag = !!n.children?.length && !isRoot && collapsed;
    const same = (!kids || kids.every((k, i) => k === n.children![i])) && !!n.collapsed === !!flag;
    if (same) return n;
    const out: TngMindNode = { ...n };
    if (kids) out.children = kids;
    if (flag) out.collapsed = true;
    else delete out.collapsed;
    return out;
  };
  return walk(root, true);
}

/** Adds a child at `index` (default: last) and expands the parent. Returns the same tree when the parent is unknown. */
export function tngMindAddChild(root: TngMindNode, parentId: string, child: TngMindNode, index?: number): TngMindNode {
  return (
    update(root, parentId, (n) => {
      const kids = [...(n.children ?? [])];
      kids.splice(index === undefined ? kids.length : Math.max(0, Math.min(index, kids.length)), 0, child);
      const out: TngMindNode = { ...n, children: kids };
      delete out.collapsed;
      return out;
    }) ?? root
  );
}

/** Adds a sibling right after a node. The root has no siblings, so the tree is returned unchanged. */
export function tngMindAddSibling(root: TngMindNode, id: string, sibling: TngMindNode): TngMindNode {
  const f = tngMindFind(root, id);
  if (!f?.parent) return root;
  return tngMindAddChild(root, f.parent.id, sibling, f.index + 1);
}

/** Removes a node and everything below it. The root is never removed. */
export function tngMindRemove(root: TngMindNode, id: string): TngMindNode {
  if (root.id === id || !tngMindFind(root, id)) return root;
  return update(root, id, () => null) ?? root;
}

/** True when moving `id` below `targetId` is allowed: not the root, not into itself or its own subtree. */
export function tngMindCanMove(root: TngMindNode, id: string, targetId: string): boolean {
  if (id === root.id || id === targetId) return false;
  return !!tngMindFind(root, id) && !!tngMindFind(root, targetId) && !tngMindIsWithin(root, id, targetId);
}

/**
 * Moves a node (with its subtree) to be a child of `targetId` at `index` (default: last) and expands the target.
 * Returns the same tree when the move is not allowed or changes nothing.
 */
export function tngMindMove(root: TngMindNode, id: string, targetId: string, index?: number): TngMindNode {
  if (!tngMindCanMove(root, id, targetId)) return root;
  const from = tngMindFind(root, id)!;
  const sameParent = from.parent?.id === targetId;
  const siblings = (tngMindFind(root, targetId)!.node.children ?? []).length - (sameParent ? 1 : 0);
  const at = index === undefined ? siblings : Math.max(0, Math.min(index, siblings));
  if (sameParent && at === from.index) return root;
  const moving = from.node;
  const without = update(root, id, () => null) ?? root;
  return tngMindAddChild(without, targetId, moving, at);
}

/** Moves a node one place among its siblings (`-1` earlier, `1` later). */
export function tngMindShift(root: TngMindNode, id: string, delta: -1 | 1): TngMindNode {
  const f = tngMindFind(root, id);
  if (!f?.parent) return root;
  const to = f.index + delta;
  if (to < 0 || to >= (f.parent.children?.length ?? 0)) return root;
  return tngMindMove(root, id, f.parent.id, to);
}

/** Makes a node the last child of its previous sibling (Tab-style indent). */
export function tngMindIndent(root: TngMindNode, id: string): TngMindNode {
  const f = tngMindFind(root, id);
  if (!f?.parent || f.index === 0) return root;
  return tngMindMove(root, id, f.parent.children![f.index - 1].id);
}

/** Makes a node a sibling that follows its parent (outdent). */
export function tngMindOutdent(root: TngMindNode, id: string): TngMindNode {
  const f = tngMindFind(root, id);
  if (!f?.parent) return root;
  const g = tngMindFind(root, f.parent.id);
  if (!g?.parent) return root;
  return tngMindMove(root, id, g.parent.id, g.index + 1);
}

// ---------- layout ----------

/** Options of {@link tngMindLayout}. */
export interface TngMindLayoutOptions {
  /** Where the branches grow. */
  mode: TngMindLayoutMode;
  /** Height of a node box. */
  nodeHeight: number;
  /** Horizontal gap between a node and its children. */
  hGap: number;
  /** Vertical gap between sibling subtrees. */
  vGap: number;
  /** Narrowest node box. */
  minWidth: number;
  /** Widest node box; longer text is cut with an ellipsis. */
  maxWidth: number;
}

/** A positioned node. */
export interface TngMindBox {
  /** Node id. */
  id: string;
  /** The node. */
  node: TngMindNode;
  /** Id of the parent, or null. */
  parentId: string | null;
  /** Number of ancestors. */
  depth: number;
  /** -1 left of the centre, 1 right, 0 for the root. */
  side: -1 | 0 | 1;
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  w: number;
  /** Height. */
  h: number;
  /** Position among its siblings, from 1. */
  pos: number;
  /** Number of siblings including itself. */
  setSize: number;
  /** True when it has children, shown or hidden. */
  hasChildren: boolean;
  /** True when its children are hidden. */
  collapsed: boolean;
  /** The branch colour. */
  color: string | null;
  /** True when the text is longer than the box. */
  truncated: boolean;
  /** Index of the top-level branch it belongs to; -1 for the root. */
  branch: number;
}

/** A curved connection between a parent and a child. */
export interface TngMindEdge {
  /** Child id. */
  id: string;
  /** SVG path. */
  d: string;
  /** Branch colour. */
  color: string | null;
  /** Index of the top-level branch. */
  branch: number;
}

/** Result of {@link tngMindLayout}. */
export interface TngMindLayout {
  /** Boxes in tree order. */
  boxes: TngMindBox[];
  /** Edges to draw. */
  edges: TngMindEdge[];
  /** Bounds of everything. */
  bounds: { x0: number; y0: number; x1: number; y1: number };
  /** Id to box. */
  byId: Map<string, TngMindBox>;
}

/** Estimated width of a node box from its text (no DOM measuring, so it works during SSR). */
export function tngMindWidth(text: string, o: Pick<TngMindLayoutOptions, 'minWidth' | 'maxWidth'>, depth: number): { w: number; truncated: boolean } {
  const want = text.length * (depth === 0 ? 8.6 : 7.4) + 34;
  return { w: Math.max(o.minWidth, Math.min(o.maxWidth, Math.round(want))), truncated: want > o.maxWidth };
}

/**
 * Lays the tree out from the centre. In `balanced` mode the first-level branches are split between the right and the left
 * so that both sides have about the same height; `right` and `left` grow to one side only. Collapsed nodes hide their children.
 */
export function tngMindLayout(root: TngMindNode, o: TngMindLayoutOptions): TngMindLayout {
  const boxes: TngMindBox[] = [];
  const edges: TngMindEdge[] = [];
  const heights = new Map<TngMindNode, number>();
  const shown = (n: TngMindNode): TngMindNode[] => (n.collapsed ? [] : (n.children ?? []));
  const rootH = Math.round(o.nodeHeight * 1.25);
  const heightOf = (n: TngMindNode, depth: number): number => {
    const own = depth === 0 ? rootH : o.nodeHeight;
    const kids = shown(n);
    const h = kids.length ? Math.max(own, kids.reduce((s, c) => s + heightOf(c, depth + 1), 0) + (kids.length - 1) * o.vGap) : own;
    heights.set(n, h);
    return h;
  };
  heightOf(root, 0);
  const H = (n: TngMindNode): number => heights.get(n) ?? o.nodeHeight;

  const rw = tngMindWidth(root.text, o, 0);
  const rootBox: TngMindBox = {
    id: root.id, node: root, parentId: null, depth: 0, side: 0,
    x: -rw.w / 2, y: -rootH / 2, w: rw.w, h: rootH, pos: 1, setSize: 1,
    hasChildren: !!root.children?.length, collapsed: !!root.collapsed, color: root.color ?? null, truncated: rw.truncated, branch: -1,
  };
  boxes.push(rootBox);
  const byId = new Map<string, TngMindBox>([[root.id, rootBox]]);

  const edge = (p: TngMindBox, c: TngMindBox): void => {
    const side = c.side;
    const x0 = side > 0 ? p.x + p.w : p.x;
    const x1 = side > 0 ? c.x : c.x + c.w;
    const y0 = p.y + p.h / 2;
    const y1 = c.y + c.h / 2;
    const xm = (x0 + x1) / 2;
    edges.push({ id: c.id, d: `M${x0} ${y0}C${xm} ${y0} ${xm} ${y1} ${x1} ${y1}`, color: c.color, branch: c.branch });
  };

  const place = (n: TngMindNode, parent: TngMindBox, side: -1 | 1, cy: number, pos: number, setSize: number, depth: number, branch: number): void => {
    const w = tngMindWidth(n.text, o, depth);
    const x = side > 0 ? parent.x + parent.w + o.hGap : parent.x - o.hGap - w.w;
    const box: TngMindBox = {
      id: n.id, node: n, parentId: parent.id, depth, side,
      x, y: cy - o.nodeHeight / 2, w: w.w, h: o.nodeHeight, pos, setSize,
      hasChildren: !!n.children?.length, collapsed: !!n.collapsed, color: n.color ?? parent.color, truncated: w.truncated, branch,
    };
    boxes.push(box);
    byId.set(n.id, box);
    edge(parent, box);
    stack(shown(n), box, side, cy, depth + 1, branch);
  };

  const stack = (kids: TngMindNode[], parent: TngMindBox, side: -1 | 1, centre: number, depth: number, branch: number, firstBranch = 0): void => {
    if (!kids.length) return;
    const total = kids.reduce((s, c) => s + H(c), 0) + (kids.length - 1) * o.vGap;
    let y = centre - total / 2;
    kids.forEach((c, i) => {
      const h = H(c);
      place(c, parent, side, y + h / 2, 0, kids.length, depth, depth === 1 ? firstBranch + i : branch);
      y += h + o.vGap;
    });
  };

  // positions among siblings (pos) are filled after placing, from the node order
  const kids = shown(root);
  if (kids.length) {
    let rightKids = kids;
    let leftKids: TngMindNode[] = [];
    let leftFrom = kids.length;
    if (o.mode === 'left') {
      rightKids = [];
      leftKids = kids;
      leftFrom = 0;
    } else if (o.mode === 'balanced' && kids.length > 1) {
      const total = kids.reduce((s, c) => s + H(c), 0);
      let acc = 0;
      let k = 0;
      while (k < kids.length - 1 && acc + H(kids[k]) / 2 < total / 2) acc += H(kids[k++]);
      k = Math.max(1, k);
      rightKids = kids.slice(0, k);
      leftKids = kids.slice(k);
      leftFrom = k;
    }
    stack(rightKids, rootBox, 1, 0, 1, 0, 0);
    stack(leftKids, rootBox, -1, 0, 1, 0, leftFrom);
  }
  // fill pos and setSize from the real sibling lists
  const fill = (n: TngMindNode): void => {
    const list = shown(n);
    list.forEach((c, i) => {
      const b = byId.get(c.id);
      if (b) {
        b.pos = i + 1;
        b.setSize = list.length;
      }
      fill(c);
    });
  };
  fill(root);

  const bounds = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const b of boxes) {
    bounds.x0 = Math.min(bounds.x0, b.x);
    bounds.y0 = Math.min(bounds.y0, b.y);
    bounds.x1 = Math.max(bounds.x1, b.x + b.w);
    bounds.y1 = Math.max(bounds.y1, b.y + b.h);
  }
  return { boxes, edges, bounds, byId };
}
