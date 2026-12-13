import {
  ancestors,
  buildFolderTree,
  canMove,
  childrenOf,
  descendantIds,
  fileKind,
  filterItems,
  findNameConflict,
  formatSize,
  moveItems,
  nextSelection,
  removeItems,
  safeFileUrl,
  sortItems,
  TngFileItem,
  uniqueName,
  validateName,
} from './file-manager-logic';

const d = (s: string) => new Date(s);
const data = (): TngFileItem[] => [
  { id: 'docs', name: 'Documents', type: 'folder', parentId: null },
  { id: 'work', name: 'Work', type: 'folder', parentId: 'docs' },
  { id: 'q1', name: 'Q1', type: 'folder', parentId: 'work' },
  { id: 'pics', name: 'Pictures', type: 'folder', parentId: null },
  { id: 'a', name: 'a.txt', type: 'file', parentId: 'docs', size: 300, modified: d('2025-01-03') },
  { id: 'b', name: 'B.pdf', type: 'file', parentId: 'docs', size: 100, modified: d('2025-01-01'), mime: 'application/pdf' },
  { id: 'c10', name: 'file10.png', type: 'file', parentId: 'pics', size: 2000, modified: d('2025-02-01') },
  { id: 'c2', name: 'file2.png', type: 'file', parentId: 'pics', size: 50, modified: d('2025-03-01') },
  { id: 'r', name: 'readme.md', type: 'file', parentId: null, size: 10 },
];

describe('tree building', () => {
  it('builds nested folders sorted by name, with the root first', () => {
    const t = buildFolderTree(data(), 'Files');
    expect(t.id).toBeNull();
    expect(t.name).toBe('Files');
    expect(t.children.map((c) => c.id)).toEqual(['docs', 'pics']);
    expect(t.children[0].children[0].id).toBe('work');
    expect(t.children[0].children[0].children[0].id).toBe('q1');
  });

  it('shows items of a missing parent at the top level and survives cycles', () => {
    const items: TngFileItem[] = [
      { id: 'x', name: 'Orphan', type: 'folder', parentId: 'ghost' },
      { id: 'p', name: 'P', type: 'folder', parentId: 'q' },
      { id: 'q', name: 'Q', type: 'folder', parentId: 'p' },
    ];
    expect(childrenOf(items, null).map((i) => i.id)).toEqual(['x']);
    expect(buildFolderTree(items).children.map((c) => c.id)).toEqual(['x']);
    expect(ancestors(items, 'p').map((i) => i.id)).toEqual(['q', 'p']);
  });

  it('lists ancestors from the top and all descendants', () => {
    expect(ancestors(data(), 'q1').map((i) => i.id)).toEqual(['docs', 'work', 'q1']);
    expect(ancestors(data(), null)).toEqual([]);
    expect([...descendantIds(data(), 'docs')].sort()).toEqual(['a', 'b', 'q1', 'work']);
  });
});

describe('sorting and filtering', () => {
  const docs = () => childrenOf(data(), 'docs');
  it('keeps folders first in both directions', () => {
    expect(sortItems(docs(), 'name', 'asc').map((i) => i.id)).toEqual(['work', 'a', 'b']);
    expect(sortItems(docs(), 'name', 'desc').map((i) => i.id)).toEqual(['work', 'b', 'a']);
  });
  it('sorts names naturally and without case', () => {
    expect(sortItems(childrenOf(data(), 'pics'), 'name', 'asc').map((i) => i.id)).toEqual(['c2', 'c10']);
  });
  it('sorts by size and by modified date', () => {
    expect(sortItems(docs(), 'size', 'asc').map((i) => i.id)).toEqual(['work', 'b', 'a']);
    expect(sortItems(docs(), 'size', 'desc').map((i) => i.id)).toEqual(['work', 'a', 'b']);
    expect(sortItems(docs(), 'modified', 'asc').map((i) => i.id)).toEqual(['work', 'b', 'a']);
  });
  it('does not change the input array', () => {
    const list = docs();
    const copy = [...list];
    sortItems(list, 'size', 'desc');
    expect(list).toEqual(copy);
  });
  it('filters by name without case', () => {
    expect(filterItems(docs(), 'PDF').map((i) => i.id)).toEqual(['b']);
    expect(filterItems(docs(), '  ').length).toBe(3);
    expect(filterItems(docs(), 'zzz')).toEqual([]);
  });
});

describe('selection logic', () => {
  const order = ['a', 'b', 'c', 'd', 'e'];
  it('selects one on a plain click', () => {
    expect(nextSelection(order, ['a', 'b'], 'a', 'c')).toEqual({ selection: ['c'], anchor: 'c' });
  });
  it('toggles with ctrl and moves the anchor', () => {
    const r1 = nextSelection(order, ['a'], 'a', 'c', { ctrl: true });
    expect(r1).toEqual({ selection: ['a', 'c'], anchor: 'c' });
    expect(nextSelection(order, r1.selection, r1.anchor, 'a', { ctrl: true }).selection).toEqual(['c']);
  });
  it('selects a range from the anchor with shift, in either direction', () => {
    expect(nextSelection(order, ['b'], 'b', 'd', { shift: true })).toEqual({ selection: ['b', 'c', 'd'], anchor: 'b' });
    expect(nextSelection(order, ['d'], 'd', 'b', { shift: true }).selection).toEqual(['b', 'c', 'd']);
  });
  it('adds the range to the selection with ctrl+shift', () => {
    expect(nextSelection(order, ['a'], 'c', 'e', { shift: true, ctrl: true }).selection).toEqual(['a', 'c', 'd', 'e']);
  });
  it('treats shift without an anchor as a plain click and ignores unknown ids', () => {
    expect(nextSelection(order, [], null, 'c', { shift: true })).toEqual({ selection: ['c'], anchor: 'c' });
    expect(nextSelection(order, ['a'], 'a', 'zzz')).toEqual({ selection: ['a'], anchor: 'a' });
  });
});

describe('move validation', () => {
  it('rejects moving a folder into itself', () => {
    const r = canMove(data(), ['work'], 'work');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('into-self');
  });
  it('rejects moving a folder into its own child or grandchild', () => {
    expect(canMove(data(), ['docs'], 'work').reason).toBe('into-descendant');
    expect(canMove(data(), ['docs'], 'q1').reason).toBe('into-descendant');
  });
  it('rejects a target that is a file or missing and an empty selection', () => {
    expect(canMove(data(), ['a'], 'b').reason).toBe('target-not-folder');
    expect(canMove(data(), ['a'], 'nope').reason).toBe('target-missing');
    expect(canMove(data(), [], 'docs').reason).toBe('empty');
    expect(canMove(data(), ['nope'], 'docs').reason).toBe('empty');
  });
  it('rejects items that are already in the target', () => {
    expect(canMove(data(), ['a', 'b'], 'docs').reason).toBe('already-there');
    expect(canMove(data(), ['r'], null).reason).toBe('already-there');
  });
  it('rejects a name clash in the target and clashes inside the batch', () => {
    const items = [...data(), { id: 'a2', name: 'A.TXT', type: 'file' as const, parentId: 'pics' }];
    expect(canMove(items, ['a2'], 'docs').reason).toBe('name-conflict');
    const two = [
      ...data(),
      { id: 'x1', name: 'same', type: 'file' as const, parentId: 'docs' },
      { id: 'x2', name: 'Same', type: 'file' as const, parentId: 'pics' },
    ];
    expect(canMove(two, ['x1', 'x2'], 'work').reason).toBe('name-conflict');
  });
  it('accepts a valid move, to a folder and to the top level', () => {
    expect(canMove(data(), ['a'], 'pics')).toEqual({ ok: true, movable: ['a'] });
    expect(canMove(data(), ['q1'], null).ok).toBe(true);
    expect(canMove(data(), ['work'], 'pics').ok).toBe(true);
  });
  it('leaves out items already inside a moved folder, and items already in place', () => {
    expect(canMove(data(), ['work', 'q1'], 'pics').movable).toEqual(['work']);
    expect(canMove(data(), ['a', 'c2'], 'docs').movable).toEqual(['c2']);
  });
  it('moves and removes without touching the input', () => {
    const src = data();
    const moved = moveItems(src, ['a'], 'pics');
    expect(moved.find((i) => i.id === 'a')!.parentId).toBe('pics');
    expect(src.find((i) => i.id === 'a')!.parentId).toBe('docs');
    const left = removeItems(src, ['docs']);
    expect(left.map((i) => i.id).sort()).toEqual(['c10', 'c2', 'pics', 'r']);
  });
});

describe('names and rename conflicts', () => {
  it('finds a clash in the same folder without case, ignoring the item itself', () => {
    expect(findNameConflict(data(), 'docs', 'A.TXT')?.id).toBe('a');
    expect(findNameConflict(data(), 'docs', 'a.txt', 'a')).toBeUndefined();
    expect(findNameConflict(data(), 'pics', 'a.txt')).toBeUndefined();
  });
  it('validates a new name', () => {
    expect(validateName(data(), 'a', 'docs', '   ')).toBe('empty');
    expect(validateName(data(), 'a', 'docs', 'a/b')).toBe('invalid');
    expect(validateName(data(), 'a', 'docs', '..')).toBe('invalid');
    expect(validateName(data(), 'a', 'docs', 'b.pdf')).toBe('conflict');
    expect(validateName(data(), 'a', 'docs', 'A.txt')).toBeNull();
    expect(validateName(data(), 'a', 'docs', 'notes.txt')).toBeNull();
  });
  it('makes a name unique', () => {
    expect(uniqueName(data(), 'docs', 'new.txt')).toBe('new.txt');
    expect(uniqueName(data(), 'docs', 'a.txt')).toBe('a (2).txt');
    expect(uniqueName(data(), null, 'Documents')).toBe('Documents (2)');
    const more = [...data(), { id: 'z', name: 'a (2).txt', type: 'file' as const, parentId: 'docs' }];
    expect(uniqueName(more, 'docs', 'a.txt')).toBe('a (3).txt');
  });
});

describe('icons, sizes, urls', () => {
  it('picks the kind from the mime type first, then the extension', () => {
    expect(fileKind({ type: 'folder', name: 'x' })).toBe('folder');
    expect(fileKind({ type: 'file', name: 'x.bin', mime: 'image/png' })).toBe('image');
    expect(fileKind({ type: 'file', name: 'x.pdf' })).toBe('pdf');
    expect(fileKind({ type: 'file', name: 'x.ZIP' })).toBe('archive');
    expect(fileKind({ type: 'file', name: 'x.ts', mime: 'text/plain' })).toBe('code');
    expect(fileKind({ type: 'file', name: 'x.txt', mime: 'text/plain' })).toBe('text');
    expect(fileKind({ type: 'file', name: 'x.csv', mime: 'text/csv' })).toBe('sheet');
    expect(fileKind({ type: 'file', name: 'x', mime: 'video/mp4' })).toBe('video');
    expect(fileKind({ type: 'file', name: 'noext' })).toBe('file');
  });
  it('formats sizes', () => {
    expect(formatSize(0)).toBe('0 B');
    expect(formatSize(1536)).toBe('1.5 KB');
    expect(formatSize(5 * 1024 * 1024)).toBe('5 MB');
    expect(formatSize(undefined)).toBe('');
  });
  it('allows only safe urls', () => {
    expect(safeFileUrl('https://x.test/a.png')).toBe('https://x.test/a.png');
    expect(safeFileUrl('blob:http://x/1')).toBe('blob:http://x/1');
    expect(safeFileUrl('/files/a.png')).toBe('/files/a.png');
    expect(safeFileUrl('javascript:alert(1)')).toBeNull();
    expect(safeFileUrl('java\tscript:alert(1)')).toBeNull();
    expect(safeFileUrl('data:text/html,<b>')).toBeNull();
    expect(safeFileUrl('data:image/png;base64,AAAA')).not.toBeNull();
    expect(safeFileUrl(undefined)).toBeNull();
  });
});
