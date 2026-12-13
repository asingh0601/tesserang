/**
 * Document model of the email builder: types, block factories, pure tree operations, merge-tag helpers and a
 * bounded undo history. Everything here is framework free so it can be tested and reused on a server.
 */

/** Block types a user can add. `column` is internal: it only exists as a child of a `columns` block. */
export type TngEmailBlockType =
  | 'heading'
  | 'text'
  | 'image'
  | 'button'
  | 'divider'
  | 'spacer'
  | 'columns'
  | 'social'
  | 'menu'
  | 'footer'
  | 'column';

/** Block types offered in the palette (every type except the internal `column`). */
export const TNG_EMAIL_PALETTE_TYPES: readonly TngEmailBlockType[] = [
  'heading',
  'text',
  'image',
  'button',
  'divider',
  'spacer',
  'columns',
  'social',
  'menu',
  'footer',
];

/** One block of an email. `props` holds plain JSON values; `children` is used by `columns` (column blocks) and `column` (content blocks). */
export interface TngEmailBlock {
  /** Unique id of the block inside the design. */
  id: string;
  /** What kind of block this is. */
  type: TngEmailBlockType;
  /** Block settings: plain JSON values, validated again whenever the design is exported. */
  props: Record<string, unknown>;
  /** Child blocks (columns of a `columns` block, or the content of a `column`). */
  children?: TngEmailBlock[];
}

/** Email-wide settings. */
export interface TngEmailSettings {
  /** Width of the email body in pixels. */
  width: number;
  /** Colour of the page behind the email. */
  background: string;
  /** Colour of the email body. */
  contentBackground: string;
  /** Font stack used for all text. */
  fontFamily: string;
  /** Default text colour. */
  textColor: string;
  /** Default link colour. */
  linkColor: string;
  /** Preview text that mail apps show next to the subject. */
  preheader: string;
  /** Optional document title (used for the HTML `<title>`). */
  title?: string;
}

/** The whole design document: settings plus the list of blocks. */
export interface TngEmailDesign {
  /** Email-wide settings. */
  settings: TngEmailSettings;
  /** Top-level blocks, in order. */
  blocks: TngEmailBlock[];
}

/** A placeholder the sending system replaces per recipient. */
export interface TngEmailMergeTag {
  /** Name shown to the author. */
  label: string;
  /** The placeholder text inserted into the email, for example `{{first_name}}`. */
  value: string;
  /** Example value shown in previews instead of the placeholder. */
  sample?: string;
}

/** A run of text with optional formatting. A newline inside `text` is a line break. */
export interface TngEmailInline {
  /** Plain text of the run (never HTML). */
  text: string;
  /** Bold. */
  bold?: boolean;
  /** Italic. */
  italic?: boolean;
  /** Underlined. */
  underline?: boolean;
  /** Link target; checked against the URL allowlist on export. */
  href?: string;
}

/** A paragraph or list of the rich text subset. A paragraph has exactly one item. */
export interface TngEmailRichBlock {
  /** `p` paragraph, `ul` bullet list, `ol` numbered list. */
  kind: 'p' | 'ul' | 'ol';
  /** Paragraphs hold one item; lists hold one item per list entry. */
  items: TngEmailInline[][];
}

/** A social network offered by the social block. */
export interface TngEmailPlatform {
  /** Machine name stored in the design. */
  id: string;
  /** Display name. */
  label: string;
  /** Short text used inside the exported badge. */
  short: string;
  /** Badge colour (white text on it keeps at least 4.5:1 contrast). */
  color: string;
}

/** Social networks the social block knows. */
export const TNG_EMAIL_PLATFORMS: readonly TngEmailPlatform[] = [
  { id: 'facebook', label: 'Facebook', short: 'f', color: '#1565c0' },
  { id: 'x', label: 'X', short: 'X', color: '#111111' },
  { id: 'instagram', label: 'Instagram', short: 'Ig', color: '#b02a75' },
  { id: 'linkedin', label: 'LinkedIn', short: 'in', color: '#0a66c2' },
  { id: 'youtube', label: 'YouTube', short: 'Yt', color: '#c4160a' },
  { id: 'github', label: 'GitHub', short: 'Gh', color: '#24292f' },
  { id: 'tiktok', label: 'TikTok', short: 'Tt', color: '#1f1f1f' },
  { id: 'pinterest', label: 'Pinterest', short: 'Pi', color: '#b5071a' },
  { id: 'whatsapp', label: 'WhatsApp', short: 'Wa', color: '#0b7a6d' },
  { id: 'website', label: 'Website', short: 'Web', color: '#475569' },
  { id: 'email', label: 'Email', short: '@', color: '#475569' },
];

let counter = 0;

/** Creates a short unique block id. */
export function tngEmailId(): string {
  counter = (counter + 1) % 1_000_000;
  return `eb${Math.random().toString(36).slice(2, 8)}${counter.toString(36)}`;
}

/** The default email settings. */
export function tngEmailDefaultSettings(): TngEmailSettings {
  return {
    width: 600,
    background: '#f1f5f9',
    contentBackground: '#ffffff',
    fontFamily: 'Arial, Helvetica, sans-serif',
    textColor: '#1f2937',
    linkColor: '#2563eb',
    preheader: '',
  };
}

/** An empty design with default settings. */
export function tngEmailEmptyDesign(): TngEmailDesign {
  return { settings: tngEmailDefaultSettings(), blocks: [] };
}

function validBlock(b: unknown): boolean {
  const x = b as Partial<TngEmailBlock> | null;
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || typeof x.type !== 'string') return false;
  if (!x.props || typeof x.props !== 'object' || Array.isArray(x.props)) return false;
  return x.children === undefined || (Array.isArray(x.children) && x.children.every(validBlock));
}

/**
 * Makes a design that came from outside (a model binding, saved JSON) safe to render: a missing design, settings or block list
 * becomes an empty one and malformed blocks are dropped. A design that is already sound is returned as it is.
 */
export function tngEmailNormalize(raw: unknown): TngEmailDesign {
  const d = raw as Partial<TngEmailDesign> | null;
  if (!d || typeof d !== 'object') return tngEmailEmptyDesign();
  const settingsOk = !!d.settings && typeof d.settings === 'object';
  const blocksOk = Array.isArray(d.blocks) && d.blocks.every(validBlock);
  if (settingsOk && blocksOk) return d as TngEmailDesign;
  const blocks = Array.isArray(d.blocks) ? d.blocks.filter(validBlock).map((b) => (b.children ? { ...b, children: b.children.filter(validBlock) } : b)) : [];
  return { settings: settingsOk ? (d.settings as TngEmailSettings) : tngEmailDefaultSettings(), blocks };
}

/** Plain paragraph helper for rich text. */
export function tngEmailParagraph(text: string, extra: Partial<TngEmailInline> = {}): TngEmailRichBlock {
  return { kind: 'p', items: [[{ text, ...extra }]] };
}

/** Options for {@link tngEmailCreateBlock}. */
export interface TngEmailCreateOptions {
  /** Use tighter padding because the block sits inside a column. */
  nested?: boolean;
  /** Overrides for the default props. */
  props?: Record<string, unknown>;
  /** Texts used in new blocks (so apps can translate the defaults). */
  texts?: Partial<Record<'heading' | 'text' | 'button' | 'footerAddress' | 'footerLegal' | 'unsubscribe', string>>;
}

/** Creates a new block of a type with sensible defaults. */
export function tngEmailCreateBlock(type: TngEmailBlockType, options: TngEmailCreateOptions = {}): TngEmailBlock {
  const t = options.texts ?? {};
  const px = options.nested ? 8 : 24;
  const pad = (py: number) => ({ paddingY: py, paddingX: px });
  let props: Record<string, unknown>;
  let children: TngEmailBlock[] | undefined;
  switch (type) {
    case 'heading':
      props = { text: t.heading ?? 'Your headline', level: 1, align: 'left', color: '', fontSize: 0, ...pad(12) };
      break;
    case 'text':
      props = {
        rich: [tngEmailParagraph(t.text ?? 'Write your message here. Select this block to edit the text and format it.')],
        align: 'left',
        color: '',
        fontSize: 16,
        lineHeight: 1.5,
        ...pad(8),
      };
      break;
    case 'image':
      props = { url: '', alt: '', link: '', width: 0, align: 'center', ...pad(8) };
      break;
    case 'button':
      props = {
        label: t.button ?? 'Click here',
        url: 'https://example.com',
        background: '#2563eb',
        color: '#ffffff',
        radius: 6,
        align: 'center',
        fullWidth: false,
        fontSize: 16,
        ...pad(12),
      };
      break;
    case 'divider':
      props = { color: '#e2e8f0', thickness: 1, width: 100, ...pad(12) };
      break;
    case 'spacer':
      props = { height: 24 };
      break;
    case 'columns':
      props = { count: 2, gap: 16, stack: true, ...pad(8) };
      children = [tngEmailCreateColumn(), tngEmailCreateColumn()];
      break;
    case 'social':
      props = {
        items: [
          { platform: 'facebook', url: 'https://facebook.com/' },
          { platform: 'x', url: 'https://x.com/' },
          { platform: 'instagram', url: 'https://instagram.com/' },
        ],
        align: 'center',
        size: 32,
        gap: 8,
        style: 'brand',
        color: '#334155',
        ...pad(12),
      };
      break;
    case 'menu':
      props = {
        items: [
          { label: 'Home', url: 'https://example.com' },
          { label: 'Blog', url: 'https://example.com/blog' },
          { label: 'Contact', url: 'https://example.com/contact' },
        ],
        align: 'center',
        color: '',
        fontSize: 14,
        gap: 16,
        ...pad(12),
      };
      break;
    case 'footer':
      props = {
        address: t.footerAddress ?? 'Your Company, 123 Main Street, City',
        legal: t.footerLegal ?? 'You are receiving this email because you subscribed to our updates.',
        unsubscribeLabel: t.unsubscribe ?? 'Unsubscribe',
        unsubscribeUrl: '{{unsubscribe_url}}',
        align: 'center',
        color: '#64748b',
        fontSize: 12,
        ...pad(16),
      };
      break;
    case 'column':
      props = {};
      children = [];
      break;
  }
  const block: TngEmailBlock = { id: tngEmailId(), type, props: { ...props, ...(options.props ?? {}) } };
  if (children) block.children = children;
  return block;
}

/** Creates an empty column block. */
export function tngEmailCreateColumn(): TngEmailBlock {
  return { id: tngEmailId(), type: 'column', props: {}, children: [] };
}

// ---------------------------------------------------------------------------------------------------------------------
// Tree operations (all pure: they return a new design, or the same object when nothing changed)
// ---------------------------------------------------------------------------------------------------------------------

/** Where a block sits in the design. */
export interface TngEmailLocation {
  /** The block itself. */
  block: TngEmailBlock;
  /** The parent block (a `columns` block for a column, a `column` for a content block) or null for the top level. */
  parent: TngEmailBlock | null;
  /** The list the block belongs to. */
  siblings: TngEmailBlock[];
  /** Index inside that list. */
  index: number;
}

/** Finds a block by id. */
export function tngEmailFind(design: TngEmailDesign, id: string | null | undefined): TngEmailLocation | null {
  if (!id) return null;
  const walk = (list: TngEmailBlock[], parent: TngEmailBlock | null): TngEmailLocation | null => {
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.id === id) return { block: b, parent, siblings: list, index: i };
      if (b.children) {
        const hit = walk(b.children, b);
        if (hit) return hit;
      }
    }
    return null;
  };
  return walk(design.blocks, null);
}

/** Ids of all blocks in reading order (a `columns` block, then its columns and their content). */
export function tngEmailFlatten(design: TngEmailDesign): string[] {
  const out: string[] = [];
  const walk = (list: TngEmailBlock[]) => {
    for (const b of list) {
      out.push(b.id);
      if (b.children) walk(b.children);
    }
  };
  walk(design.blocks);
  return out;
}

function mapTree(list: TngEmailBlock[], fn: (b: TngEmailBlock) => TngEmailBlock | null): TngEmailBlock[] {
  const out: TngEmailBlock[] = [];
  for (const b of list) {
    const next = fn(b);
    if (next === null) continue;
    out.push(next.children ? { ...next, children: mapTree(next.children, fn) } : next);
  }
  return out;
}

function isDescendant(block: TngEmailBlock, id: string): boolean {
  return !!block.children?.some((c) => c.id === id || isDescendant(c, id));
}

/** True when a block of `type` may live inside the container (`null` is the top level). */
export function tngEmailCanContain(parent: TngEmailBlock | null, type: TngEmailBlockType): boolean {
  if (type === 'column') return parent?.type === 'columns';
  if (!parent) return true;
  if (parent.type === 'column') return type !== 'columns';
  return false;
}

/** Inserts a block into the top level (`parentId` null) or into a column, at `index` (clamped). */
export function tngEmailInsert(design: TngEmailDesign, block: TngEmailBlock, parentId: string | null, index: number): TngEmailDesign {
  const parent = parentId ? (tngEmailFind(design, parentId)?.block ?? null) : null;
  if (parentId && !parent) return design;
  if (!tngEmailCanContain(parent, block.type)) return design;
  const put = (list: TngEmailBlock[]) => {
    const i = Math.max(0, Math.min(index, list.length));
    return [...list.slice(0, i), block, ...list.slice(i)];
  };
  if (!parent) return { ...design, blocks: put(design.blocks) };
  return { ...design, blocks: mapTree(design.blocks, (b) => (b.id === parent.id ? { ...b, children: put(b.children ?? []) } : b)) };
}

/** Removes a block (and its children). Columns cannot be removed on their own. */
export function tngEmailRemove(design: TngEmailDesign, id: string): TngEmailDesign {
  const loc = tngEmailFind(design, id);
  if (!loc || loc.block.type === 'column') return design;
  return { ...design, blocks: mapTree(design.blocks, (b) => (b.id === id ? null : b)) };
}

/**
 * Moves a block into a container at `index` (an index in the destination list as it is before the move, which is what
 * a drop indicator shows). Refuses to move a block into itself or to put columns inside columns.
 */
export function tngEmailMove(design: TngEmailDesign, id: string, parentId: string | null, index: number): TngEmailDesign {
  const from = tngEmailFind(design, id);
  if (!from || from.block.type === 'column') return design;
  const dest = parentId ? (tngEmailFind(design, parentId)?.block ?? null) : null;
  if (parentId && !dest) return design;
  if (dest && (dest.id === id || isDescendant(from.block, dest.id))) return design;
  if (!tngEmailCanContain(dest, from.block.type)) return design;
  let at = index;
  if ((from.parent?.id ?? null) === (dest?.id ?? null) && from.index < index) at = index - 1;
  if ((from.parent?.id ?? null) === (dest?.id ?? null) && at === from.index) return design;
  return tngEmailInsert(tngEmailRemove(design, id), from.block, parentId, at);
}

/** Moves a block one step up or down inside its own list. */
export function tngEmailMoveBy(design: TngEmailDesign, id: string, delta: -1 | 1): TngEmailDesign {
  const loc = tngEmailFind(design, id);
  if (!loc || loc.block.type === 'column') return design;
  const target = loc.index + delta;
  if (target < 0 || target >= loc.siblings.length) return design;
  return tngEmailMove(design, id, loc.parent?.id ?? null, delta > 0 ? target + 1 : target);
}

/** Deep copy of a block with fresh ids. */
export function tngEmailCloneBlock(block: TngEmailBlock): TngEmailBlock {
  return {
    ...structuredCloneJson(block),
    id: tngEmailId(),
    ...(block.children ? { children: block.children.map(tngEmailCloneBlock) } : {}),
  };
}

function structuredCloneJson<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Duplicates a block right after the original; returns the new design and the id of the copy. */
export function tngEmailDuplicate(design: TngEmailDesign, id: string): { design: TngEmailDesign; id: string | null } {
  const loc = tngEmailFind(design, id);
  if (!loc || loc.block.type === 'column') return { design, id: null };
  const copy = tngEmailCloneBlock(loc.block);
  return { design: tngEmailInsert(design, copy, loc.parent?.id ?? null, loc.index + 1), id: copy.id };
}

/** Shallow-merges `patch` into a block's props. */
export function tngEmailUpdateProps(design: TngEmailDesign, id: string, patch: Record<string, unknown>): TngEmailDesign {
  if (!tngEmailFind(design, id)) return design;
  return { ...design, blocks: mapTree(design.blocks, (b) => (b.id === id ? { ...b, props: { ...b.props, ...patch } } : b)) };
}

/** Merges `patch` into the email settings. */
export function tngEmailUpdateSettings(design: TngEmailDesign, patch: Partial<TngEmailSettings>): TngEmailDesign {
  return { ...design, settings: { ...design.settings, ...patch } };
}

/**
 * Changes the number of columns (2 to 4). Content of removed trailing columns is moved to the end of the last kept
 * column, so no block is lost.
 */
export function tngEmailSetColumnCount(design: TngEmailDesign, id: string, count: number): TngEmailDesign {
  const loc = tngEmailFind(design, id);
  if (!loc || loc.block.type !== 'columns') return design;
  const n = Math.max(2, Math.min(4, Math.round(count)));
  const cols = [...(loc.block.children ?? [])];
  if (cols.length === n) return tngEmailUpdateProps(design, id, { count: n });
  let next: TngEmailBlock[];
  if (cols.length < n) {
    next = [...cols];
    while (next.length < n) next.push(tngEmailCreateColumn());
  } else {
    const kept = cols.slice(0, n);
    const spill = cols.slice(n).flatMap((c) => c.children ?? []);
    const last = kept[n - 1];
    kept[n - 1] = { ...last, children: [...(last.children ?? []), ...spill] };
    next = kept;
  }
  return {
    ...design,
    blocks: mapTree(design.blocks, (b) => (b.id === id ? { ...b, props: { ...b.props, count: n }, children: next } : b)),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Prop readers: designs may come from JSON of unknown origin, so every read is coerced.
// ---------------------------------------------------------------------------------------------------------------------

/** Reads a string prop. */
export function tngStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : fallback;
}

/** Reads a number prop clamped to a range. */
export function tngNum(v: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/** Reads a boolean prop. */
export function tngBool(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

/** Coerces unknown data to a valid rich text structure (anything unexpected is dropped, never kept as markup). */
export function tngEmailNormalizeRich(value: unknown): TngEmailRichBlock[] {
  if (!Array.isArray(value)) return [];
  const out: TngEmailRichBlock[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as { kind?: unknown; items?: unknown };
    const kind = r.kind === 'ul' || r.kind === 'ol' ? r.kind : 'p';
    if (!Array.isArray(r.items)) continue;
    const items: TngEmailInline[][] = [];
    for (const it of r.items) {
      if (!Array.isArray(it)) continue;
      const runs: TngEmailInline[] = [];
      for (const run of it) {
        if (!run || typeof run !== 'object') continue;
        const x = run as Record<string, unknown>;
        const text = typeof x['text'] === 'string' ? x['text'] : '';
        if (!text) continue;
        const inline: TngEmailInline = { text };
        if (x['bold'] === true) inline.bold = true;
        if (x['italic'] === true) inline.italic = true;
        if (x['underline'] === true) inline.underline = true;
        if (typeof x['href'] === 'string' && x['href']) inline.href = x['href'];
        runs.push(inline);
      }
      items.push(runs);
    }
    if (kind === 'p' && items.length === 0) items.push([]);
    if (items.length) out.push({ kind, items: kind === 'p' ? [items[0]] : items });
  }
  return out;
}

/** The plain text of a rich text structure. */
export function tngEmailRichText(rich: TngEmailRichBlock[]): string {
  return rich.map((b) => b.items.map((it) => it.map((r) => r.text).join('')).join('\n')).join('\n');
}

// ---------------------------------------------------------------------------------------------------------------------
// Merge tags
// ---------------------------------------------------------------------------------------------------------------------

/** A piece of text that is either plain or a merge tag. */
export interface TngEmailSegment {
  /** True when `text` is a merge tag. */
  tag: boolean;
  /** The text of the piece. */
  text: string;
}

const GENERIC_TAG = String.raw`\{\{\s*[\w.\- |]{1,60}?\s*\}\}`;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tagRegex(tags: readonly TngEmailMergeTag[] = []): RegExp {
  const custom = tags
    .map((t) => t.value)
    .filter((v) => v)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex);
  return new RegExp([...custom, GENERIC_TAG].join('|'), 'g');
}

/** Splits text into plain pieces and merge tags (`{{name}}` style plus any custom tag values). */
export function tngEmailSegments(text: string, tags: readonly TngEmailMergeTag[] = []): TngEmailSegment[] {
  const out: TngEmailSegment[] = [];
  const re = tagRegex(tags);
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ tag: false, text: text.slice(last, m.index) });
    out.push({ tag: true, text: m[0] });
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  if (last < text.length) out.push({ tag: false, text: text.slice(last) });
  return out;
}

/** Replaces merge tags that have a `sample` with that sample. Tags without a sample stay as they are. */
export function tngEmailApplySamples(text: string, tags: readonly TngEmailMergeTag[] = []): string {
  if (!text || !tags.length) return text;
  const map = new Map(tags.filter((t) => t.sample !== undefined).map((t) => [t.value.replace(/\s+/g, ''), t.sample as string]));
  if (!map.size) return text;
  return tngEmailSegments(text, tags)
    .map((s) => (s.tag ? (map.get(s.text.replace(/\s+/g, '')) ?? s.text) : s.text))
    .join('');
}

// ---------------------------------------------------------------------------------------------------------------------
// Undo history
// ---------------------------------------------------------------------------------------------------------------------

/** A bounded undo/redo history of immutable snapshots. */
export class TngEmailHistory<T> {
  private past: T[] = [];
  private future: T[] = [];
  private lastKey = '';
  private lastAt = 0;

  /** @param limit maximum number of undo steps kept. */
  constructor(private limit = 100) {}

  /** Changes the limit and trims the oldest steps. */
  setLimit(limit: number): void {
    this.limit = Math.max(1, Math.floor(limit));
    this.trim();
  }

  /** Number of undo steps available. */
  get undoCount(): number {
    return this.past.length;
  }

  /** Number of redo steps available. */
  get redoCount(): number {
    return this.future.length;
  }

  /**
   * Records `previous` (the state before a change). Changes that share a `key` and come within `windowMs` of each other
   * count as one step, so typing in a field is a single undo.
   */
  record(previous: T, key = '', now = Date.now(), windowMs = 800): void {
    const merge = key !== '' && key === this.lastKey && now - this.lastAt < windowMs && this.past.length > 0;
    this.lastKey = key;
    this.lastAt = now;
    this.future = [];
    if (merge) return;
    this.past.push(previous);
    this.trim();
  }

  /** Steps back; returns the state to show, or undefined when there is nothing to undo. */
  undo(current: T): T | undefined {
    const prev = this.past.pop();
    if (prev === undefined) return undefined;
    this.future.push(current);
    this.lastKey = '';
    return prev;
  }

  /** Steps forward again. */
  redo(current: T): T | undefined {
    const next = this.future.pop();
    if (next === undefined) return undefined;
    this.past.push(current);
    this.trim();
    this.lastKey = '';
    return next;
  }

  /** Forgets all history. */
  clear(): void {
    this.past = [];
    this.future = [];
    this.lastKey = '';
  }

  private trim(): void {
    if (this.past.length > this.limit) this.past.splice(0, this.past.length - this.limit);
  }
}

/** Index a dragged block would be inserted at, given the vertical midpoints of the blocks of a list and the pointer position. */
export function tngEmailDropIndex(midpoints: readonly number[], y: number): number {
  let i = 0;
  while (i < midpoints.length && midpoints[i] < y) i++;
  return i;
}
