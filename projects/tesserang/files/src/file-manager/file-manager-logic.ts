/** One entry of the file manager's flat data set. */
export interface TngFileItem {
  /** Unique id. */
  id: string;
  /** File or folder name, including the extension for files. */
  name: string;
  type: 'file' | 'folder';
  /** Id of the containing folder, or null for the top level. */
  parentId: string | null;
  /** Size in bytes (files). */
  size?: number;
  modified?: Date;
  /** MIME type, used to pick the icon and the preview. */
  mime?: string;
  /** Address of the content, used for the preview and the download. */
  url?: string;
  /** Short text shown next to the name, such as a category or state. */
  badge?: string;
  /** Shows an on/off switch on the file row; the value is its state. Changes are emitted by `itemToggle`. */
  toggle?: boolean;
  /** Accessible name of the switch (default: the file name). */
  toggleLabel?: string;
  /** Upload state. The manager tracks it itself while `uploadHandler` runs; you may also set it on items you load. */
  status?: 'uploading' | 'error';
  /** Upload progress 0 to 100 shown next to the "Uploading" chip. The handler can also report it with `event.progress(id, percent)`. */
  progress?: number;
  /** Address of a small picture of the file, shown instead of the type icon in the list and the grid (use it for PDFs, videos, or smaller copies of images). */
  thumbnailUrl?: string;
}

export type TngFileSortKey = 'name' | 'size' | 'modified';
export type TngFileSortDir = 'asc' | 'desc';

/** A folder with its sub folders, as shown in the tree. */
export interface TngFolderNode {
  id: string | null;
  name: string;
  children: TngFolderNode[];
}

export type TngFileKind =
  | 'folder'
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'text'
  | 'code'
  | 'archive'
  | 'sheet'
  | 'slides'
  | 'doc'
  | 'file';

export type TngMoveFailure =
  | 'empty'
  | 'target-missing'
  | 'target-not-folder'
  | 'into-self'
  | 'into-descendant'
  | 'already-there'
  | 'name-conflict';

export interface TngMoveCheck {
  ok: boolean;
  reason?: TngMoveFailure;
  /** The ids that would move: already placed items and children of a moved folder are left out. */
  movable: string[];
}

export type TngNameProblem = 'empty' | 'invalid' | 'conflict';

/** Folders first, then files; `name` sorts naturally and without case, `size` and `modified` fall back to the name. */
export function sortItems(list: readonly TngFileItem[], key: TngFileSortKey, dir: TngFileSortDir): TngFileItem[] {
  const sign = dir === 'asc' ? 1 : -1;
  const byName = (a: TngFileItem, b: TngFileItem) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  return [...list].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    let c = 0;
    if (key === 'size' && a.type === 'file') c = (a.size ?? 0) - (b.size ?? 0);
    else if (key === 'modified') c = (a.modified?.getTime() ?? 0) - (b.modified?.getTime() ?? 0);
    else if (key === 'name') c = byName(a, b);
    if (c !== 0) return c * sign;
    return byName(a, b) * (key === 'name' ? sign : 1);
  });
}

/** Items whose name contains the text (no case). An empty query keeps everything. */
export function filterItems(list: readonly TngFileItem[], query: string): TngFileItem[] {
  const q = query.trim().toLocaleLowerCase();
  return q ? list.filter((i) => i.name.toLocaleLowerCase().includes(q)) : [...list];
}

function folderIds(items: readonly TngFileItem[]): Set<string> {
  return new Set(items.filter((i) => i.type === 'folder').map((i) => i.id));
}

/** The items inside a folder (null is the top level). Items that point at a missing folder show at the top level. */
export function childrenOf(items: readonly TngFileItem[], parentId: string | null): TngFileItem[] {
  const folders = folderIds(items);
  return items.filter((i) => {
    const p = i.parentId !== null && folders.has(i.parentId) ? i.parentId : null;
    return p === parentId;
  });
}

/** The folders as a tree, each level sorted by name. */
export function buildFolderTree(items: readonly TngFileItem[], rootName = ''): TngFolderNode {
  const make = (id: string | null, name: string, seen: Set<string>): TngFolderNode => {
    const kids = sortItems(childrenOf(items, id).filter((i) => i.type === 'folder' && !seen.has(i.id)), 'name', 'asc');
    return {
      id,
      name,
      children: kids.map((k) => make(k.id, k.name, new Set(seen).add(k.id))),
    };
  };
  return make(null, rootName, new Set());
}

/** The folders from the top down to `id` (inclusive). Safe against cycles and missing parents. */
export function ancestors(items: readonly TngFileItem[], id: string | null): TngFileItem[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const out: TngFileItem[] = [];
  const seen = new Set<string>();
  let cur = id !== null ? byId.get(id) : undefined;
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.unshift(cur);
    cur = cur.parentId !== null ? byId.get(cur.parentId) : undefined;
  }
  return out;
}

/** Ids of everything below a folder, at any depth. */
export function descendantIds(items: readonly TngFileItem[], id: string): Set<string> {
  const out = new Set<string>();
  const walk = (pid: string) => {
    for (const c of items) {
      if (c.parentId === pid && !out.has(c.id) && c.id !== id) {
        out.add(c.id);
        if (c.type === 'folder') walk(c.id);
      }
    }
  };
  walk(id);
  return out;
}

const INVALID_NAME = /[\\/:*?"<>|\u0000-\u001f]/;

/** The item in a folder that already uses this name (no case), ignoring `excludeId`. */
export function findNameConflict(
  items: readonly TngFileItem[],
  parentId: string | null,
  name: string,
  excludeId?: string,
): TngFileItem | undefined {
  const n = name.trim().toLocaleLowerCase();
  return childrenOf(items, parentId).find((i) => i.id !== excludeId && i.name.toLocaleLowerCase() === n);
}

/** Why a name cannot be used, or null when it is fine. `id` is the item being renamed (null for a new one). */
export function validateName(items: readonly TngFileItem[], id: string | null, parentId: string | null, name: string): TngNameProblem | null {
  const n = name.trim();
  if (!n) return 'empty';
  if (n === '.' || n === '..' || INVALID_NAME.test(n)) return 'invalid';
  if (findNameConflict(items, parentId, n, id ?? undefined)) return 'conflict';
  return null;
}

/** A name that is free in the folder: `photo.png` becomes `photo (2).png`. */
export function uniqueName(items: readonly TngFileItem[], parentId: string | null, name: string): string {
  if (!findNameConflict(items, parentId, name)) return name;
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  for (let i = 2; i < 10000; i++) {
    const candidate = `${stem} (${i})${ext}`;
    if (!findNameConflict(items, parentId, candidate)) return candidate;
  }
  return `${stem} (${Date.now()})${ext}`;
}

/** Checks whether the items can move into the target folder (null is the top level). */
export function canMove(items: readonly TngFileItem[], ids: readonly string[], targetId: string | null): TngMoveCheck {
  const byId = new Map(items.map((i) => [i.id, i]));
  const fail = (reason: TngMoveFailure, movable: string[] = []): TngMoveCheck => ({ ok: false, reason, movable });
  const picked = [...new Set(ids)].filter((id) => byId.has(id));
  if (!picked.length) return fail('empty');
  if (targetId !== null) {
    const t = byId.get(targetId);
    if (!t) return fail('target-missing');
    if (t.type !== 'folder') return fail('target-not-folder');
  }
  const pickedSet = new Set(picked);
  // A folder moves together with its content, so a picked item below a picked folder is left out.
  const top = picked.filter((id) => !ancestors(items, byId.get(id)!.parentId).some((a) => pickedSet.has(a.id)));
  for (const id of top) {
    if (id === targetId) return fail('into-self');
    if (targetId !== null && descendantIds(items, id).has(targetId)) return fail('into-descendant');
  }
  const folders = folderIds(items);
  const norm = (p: string | null) => (p !== null && folders.has(p) ? p : null);
  const movable = top.filter((id) => norm(byId.get(id)!.parentId) !== targetId);
  if (!movable.length) return fail('already-there');
  const names = new Set<string>();
  for (const id of movable) {
    const item = byId.get(id)!;
    const key = item.name.toLocaleLowerCase();
    if (names.has(key) || findNameConflict(items, targetId, item.name, id)) return fail('name-conflict', movable);
    names.add(key);
  }
  return { ok: true, movable };
}

/** A new array with the given items under the target folder. Call `canMove` first. */
export function moveItems(items: readonly TngFileItem[], ids: readonly string[], targetId: string | null): TngFileItem[] {
  const set = new Set(ids);
  return items.map((i) => (set.has(i.id) ? { ...i, parentId: targetId } : i));
}

/** A new array without the given items and everything below the folders among them. */
export function removeItems(items: readonly TngFileItem[], ids: readonly string[]): TngFileItem[] {
  const gone = new Set(ids);
  for (const id of ids) descendantIds(items, id).forEach((d) => gone.add(d));
  return items.filter((i) => !gone.has(i.id));
}

export interface TngSelectionResult {
  selection: string[];
  anchor: string | null;
}

/**
 * The selection after a click. `order` is the visible order. A plain click selects one item, Ctrl (or Cmd)
 * toggles it, Shift selects the range from the anchor, Ctrl+Shift adds the range to the current selection.
 */
export function nextSelection(
  order: readonly string[],
  current: readonly string[],
  anchor: string | null,
  id: string,
  mods: { ctrl?: boolean; shift?: boolean } = {},
): TngSelectionResult {
  if (!order.includes(id)) return { selection: [...current], anchor };
  if (mods.shift && anchor !== null && order.includes(anchor)) {
    const a = order.indexOf(anchor);
    const b = order.indexOf(id);
    const range = order.slice(Math.min(a, b), Math.max(a, b) + 1);
    const selection = mods.ctrl ? [...new Set([...current.filter((c) => order.includes(c)), ...range])] : range;
    return { selection, anchor };
  }
  if (mods.ctrl) {
    const selection = current.includes(id) ? current.filter((c) => c !== id) : [...current, id];
    return { selection, anchor: id };
  }
  return { selection: [id], anchor: id };
}

const EXT_KIND: Record<string, TngFileKind> = {
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image', bmp: 'image', avif: 'image', ico: 'image',
  mp4: 'video', mov: 'video', webm: 'video', mkv: 'video', avi: 'video',
  mp3: 'audio', wav: 'audio', ogg: 'audio', flac: 'audio', m4a: 'audio',
  pdf: 'pdf',
  txt: 'text', md: 'text', log: 'text', rtf: 'text',
  js: 'code', ts: 'code', json: 'code', html: 'code', css: 'code', scss: 'code', xml: 'code', yml: 'code', yaml: 'code', cs: 'code', py: 'code', java: 'code', sh: 'code', sql: 'code',
  zip: 'archive', rar: 'archive', '7z': 'archive', tar: 'archive', gz: 'archive',
  xls: 'sheet', xlsx: 'sheet', csv: 'sheet', ods: 'sheet',
  ppt: 'slides', pptx: 'slides', key: 'slides', odp: 'slides',
  doc: 'doc', docx: 'doc', odt: 'doc',
};

/** The file's extension in lower case, without the dot. */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
}

/** The kind of icon for an item, chosen from the MIME type first and the extension second. */
export function fileKind(item: Pick<TngFileItem, 'type' | 'name' | 'mime'>): TngFileKind {
  if (item.type === 'folder') return 'folder';
  const mime = (item.mime ?? '').toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.includes('zip') || mime.includes('compressed') || mime.includes('tar')) return 'archive';
  if (mime.includes('spreadsheet') || mime.includes('excel') || mime === 'text/csv') return 'sheet';
  if (mime.includes('presentation') || mime.includes('powerpoint')) return 'slides';
  if (mime.includes('wordprocessing') || mime === 'application/msword') return 'doc';
  if (mime === 'application/json' || mime.includes('javascript') || mime.includes('xml') || mime === 'text/html' || mime === 'text/css') return 'code';
  if (mime.startsWith('text/')) {
    const byExt = EXT_KIND[extensionOf(item.name)];
    return byExt === 'code' ? 'code' : 'text';
  }
  return EXT_KIND[extensionOf(item.name)] ?? 'file';
}

/** Whether the preview can show the content as text. */
export function isTextual(item: Pick<TngFileItem, 'type' | 'name' | 'mime'>): boolean {
  const k = fileKind(item);
  return item.type === 'file' && (k === 'text' || k === 'code' || (item.mime ?? '').startsWith('text/')) && !(item.mime ?? '').includes('spreadsheet');
}

/** `1536` becomes `1.5 KB`. */
export function formatSize(bytes: number | undefined): string {
  if (bytes === undefined || bytes === null || isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = bytes / 1024;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10} ${units[u]}`;
}

/** Only addresses that cannot run script: relative, http(s), blob and data images. */
export function safeFileUrl(url: string | undefined): string | null {
  if (!url) return null;
  const t = url.trim();
  // eslint-disable-next-line no-control-regex
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(t.replace(/[\u0000-\u001f\u007f\s]/g, ''));
  if (!m) return t;
  const scheme = m[1].toLowerCase();
  if (scheme === 'http' || scheme === 'https' || scheme === 'blob') return t;
  if (scheme === 'data' && /^data:image\/(png|jpe?g|gif|webp|avif|bmp)[;,]/i.test(t.replace(/\s/g, ''))) return t;
  return null;
}
