import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngJsonViewer } from './json-viewer';
import {
  tngJsonAdd,
  tngJsonAncestorIds,
  tngJsonContainerIds,
  tngJsonCopyText,
  tngJsonDisplay,
  tngJsonGet,
  tngJsonParse,
  tngJsonPath,
  tngJsonRemove,
  tngJsonRows,
  tngJsonSearch,
  tngJsonSet,
  tngJsonSplit,
  tngJsonType,
} from './json-viewer-logic';

const summary = (t: string, n: number) => `${t}:${n}`;
const doc = { name: 'Ada', tags: ['x', 'y'], nested: { ok: true, n: 3, none: null }, 'odd key': 1 };

describe('json viewer logic', () => {
  it('classifies values and never throws', () => {
    expect(tngJsonType('a')).toBe('string');
    expect(tngJsonType(1)).toBe('number');
    expect(tngJsonType(10n)).toBe('number');
    expect(tngJsonType(null)).toBe('null');
    expect(tngJsonType([])).toBe('array');
    expect(tngJsonType({})).toBe('object');
    expect(tngJsonType(new Date())).toBe('other');
    expect(tngJsonType(undefined)).toBe('other');
    expect(tngJsonType(() => 1)).toBe('other');
    expect(tngJsonType(Symbol('s'))).toBe('other');
  });

  it('parses valid JSON and reports bad input without throwing', () => {
    expect(tngJsonParse('{"a":[1,2]}')).toEqual({ ok: true, value: { a: [1, 2] } });
    expect(tngJsonParse('')).toEqual({ ok: false, error: 'Empty input' });
    expect(tngJsonParse('   ').ok).toBe(false);
    const bad = tngJsonParse('{"a":');
    expect(bad.ok).toBe(false);
    expect(tngJsonParse('{a:1}').ok).toBe(false);
    expect(tngJsonParse(undefined as any).ok).toBe(false);
    expect(tngJsonParse('[1,]').ok).toBe(false);
  });

  it('writes JSONPath-like paths', () => {
    expect(tngJsonPath([])).toBe('$');
    expect(tngJsonPath(['users', 0, 'name'])).toBe('$.users[0].name');
    expect(tngJsonPath(['odd key', 'a"b'])).toBe('$["odd key"]["a\\"b"]');
    expect(tngJsonPath(['1abc'])).toBe('$["1abc"]');
    expect(tngJsonPath(['_ok$'])).toBe('$._ok$');
  });

  it('shows scalars and cuts very long strings', () => {
    expect(tngJsonDisplay('a')).toBe('"a"');
    expect(tngJsonDisplay(null)).toBe('null');
    expect(tngJsonDisplay(12)).toBe('12');
    const long = tngJsonDisplay('x'.repeat(5000));
    expect(long.length).toBeLessThan(450);
    expect(long.endsWith('…')).toBe(true);
    expect(tngJsonCopyText('plain')).toBe('plain');
    expect(tngJsonCopyText({ a: 1 })).toBe('{\n  "a": 1\n}');
    expect(tngJsonCopyText(7)).toBe('7');
  });

  it('flattens only the open part of the tree', () => {
    const closed = tngJsonRows(doc, { open: new Set(), maxDepth: 10, summary });
    expect(closed).toHaveLength(1);
    expect(closed[0].text).toBe('object:4');
    const open = tngJsonRows(doc, { open: new Set(['[]']), maxDepth: 10, summary });
    expect(open.map((r) => r.key)).toEqual([null, 'name', 'tags', 'nested', 'odd key']);
    expect(open[1].parentIndex).toBe(0);
    expect(open[2].expandable).toBe(true);
    expect(open[2].open).toBe(false);
    expect(open[4].pos).toBe(4);
    expect(open[4].size).toBe(4);
  });

  it('opens nested containers and keeps document order', () => {
    const { ids } = tngJsonContainerIds(doc, 10);
    const rows = tngJsonRows(doc, { open: ids, maxDepth: 10, summary });
    expect(rows.map((r) => r.depth)).toEqual([0, 1, 1, 2, 2, 1, 2, 2, 2, 1]);
    expect(rows[3].path).toEqual(['tags', 0]);
  });

  it('respects the depth limit and handles empty containers', () => {
    const deep = { a: { b: { c: { d: 1 } } }, e: {}, f: [] };
    const { ids } = tngJsonContainerIds(deep, 2);
    expect(ids.size).toBe(2);
    const rows = tngJsonRows(deep, { open: ids, maxDepth: 2, summary });
    expect(rows.find((r) => r.key === 'a')!.expandable).toBe(true);
    expect(rows.find((r) => r.key === 'b')!.expandable).toBe(false);
    expect(rows.find((r) => r.key === 'c')).toBeUndefined();
    expect(rows.find((r) => r.key === 'e')!.expandable).toBe(false);
  });

  it('survives a self-referencing value because expansion is bounded', () => {
    const loop: any = { name: 'loop' };
    loop.self = loop;
    const started = Date.now();
    const { ids, truncated } = tngJsonContainerIds(loop, 30, 5000);
    expect(ids.size).toBeLessThanOrEqual(30);
    expect(truncated).toBe(false);
    const rows = tngJsonRows(loop, { open: ids, maxDepth: 30, summary });
    expect(rows.length).toBeLessThan(100);
    const wide: any = { a: null, b: null };
    wide.a = wide;
    wide.b = wide;
    const res = tngJsonContainerIds(wide, 60, 2000);
    expect(res.truncated).toBe(true);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('adds an inline add row below the children', () => {
    const rows = tngJsonRows({ a: 1 }, { open: new Set(['[]']), maxDepth: 5, summary, adding: '[]' });
    expect(rows.map((r) => r.kind)).toEqual(['node', 'node', 'add']);
    const empty = tngJsonRows({}, { open: new Set(), maxDepth: 5, summary, adding: '[]' });
    expect(empty.map((r) => r.kind)).toEqual(['node', 'add']);
  });

  it('searches keys and values in document order', () => {
    expect(tngJsonSearch(doc, 'tag').paths).toEqual([['tags']]);
    expect(tngJsonSearch(doc, 'ADA').paths).toEqual([['name']]);
    expect(tngJsonSearch(doc, 'ADA', { caseSensitive: true }).paths).toEqual([]);
    expect(tngJsonSearch(doc, 'true').paths).toEqual([['nested', 'ok']]);
    expect(tngJsonSearch(doc, 'odd').paths).toEqual([['odd key']]);
    expect(tngJsonSearch(doc, '').paths).toEqual([]);
    expect(tngJsonSearch(doc, 'zzz').paths).toEqual([]);
    expect(tngJsonSearch(doc, 'null').paths).toEqual([['nested', 'none']]);
  });

  it('stops searching at the match limit and reports it', () => {
    const big = Array.from({ length: 100 }, () => 'hit');
    const r = tngJsonSearch(big, 'hit', { maxMatches: 10 });
    expect(r.paths).toHaveLength(10);
    expect(r.truncated).toBe(true);
    expect(tngJsonSearch(big, 'hit', { maxNodes: 5 }).truncated).toBe(true);
  });

  it('lists ancestors of matches', () => {
    const ids = tngJsonAncestorIds([['nested', 'ok']]);
    expect([...ids].sort()).toEqual(['["nested"]', '[]']);
  });

  it('splits text for highlighting without changing it', () => {
    expect(tngJsonSplit('Banana', 'an')).toEqual([
      { t: 'B', hit: false },
      { t: 'an', hit: true },
      { t: 'an', hit: true },
      { t: 'a', hit: false },
    ]);
    expect(tngJsonSplit('abc', '')).toEqual([{ t: 'abc', hit: false }]);
    expect(tngJsonSplit('', 'a')).toEqual([{ t: '', hit: false }]);
    expect(tngJsonSplit('abc', 'zz')).toEqual([{ t: 'abc', hit: false }]);
    expect(tngJsonSplit('<b>', '<').map((p) => p.t).join('')).toBe('<b>');
  });

  it('reads, sets and removes without mutating the input', () => {
    const copy = JSON.parse(JSON.stringify(doc));
    expect(tngJsonGet(doc, ['nested', 'n'])).toBe(3);
    expect(tngJsonGet(doc, ['nope', 'n'])).toBeUndefined();
    const next = tngJsonSet(doc, ['nested', 'n'], 4) as any;
    expect(next.nested.n).toBe(4);
    expect(next.tags).toBe(doc.tags);
    expect(doc).toEqual(copy);
    expect(tngJsonSet(doc, ['missing', 'x'], 1)).toBe(doc);
    expect(tngJsonSet(doc, [], 5)).toBe(5);
    const removed = tngJsonRemove(doc, ['tags', 0]) as any;
    expect(removed.tags).toEqual(['y']);
    expect(tngJsonRemove(doc, ['name']) as any).not.toHaveProperty('name');
    expect(tngJsonRemove(doc, ['nope'])).toBe(doc);
    expect(tngJsonRemove(doc, [])).toBe(doc);
    expect(doc).toEqual(copy);
  });

  it('adds keys and items and rejects duplicates and unsafe keys', () => {
    const a = tngJsonAdd(doc, ['nested'], 'extra', 1);
    expect(a.ok && (a.root as any).nested.extra).toBe(1);
    expect(tngJsonAdd(doc, ['nested'], 'ok', 1)).toEqual({ ok: false, error: 'duplicate' });
    expect(tngJsonAdd(doc, ['nested'], '__proto__', {})).toEqual({ ok: false, error: 'badKey' });
    expect(tngJsonAdd(doc, ['name'], 'x', 1)).toEqual({ ok: false, error: 'notContainer' });
    const arr = tngJsonAdd(doc, ['tags'], '', 'z');
    expect(arr.ok && (arr.root as any).tags).toEqual(['x', 'y', 'z']);
    expect(arr.ok && arr.path).toEqual(['tags', 2]);
    const hostile = JSON.parse('{"__proto__": {"polluted": true}}');
    const set = tngJsonSet(hostile, ['__proto__'], 1) as any;
    expect(({} as any).polluted).toBeUndefined();
    expect(Object.keys(set)).toEqual(['__proto__']);
  });

  it('handles 50,000 nodes quickly', () => {
    const big = Array.from({ length: 6000 }, (_, i) => ({ id: i, name: 'item ' + i, tags: ['a', 'b'], ok: i % 2 === 0, note: null, n: i * 2 }));
    const start = performance.now();
    const { ids } = tngJsonContainerIds(big, 50);
    const rows = tngJsonRows(big, { open: ids, maxDepth: 50, summary });
    expect(rows.length).toBeGreaterThan(50000);
    const found = tngJsonSearch(big, 'item 4999');
    expect(found.paths).toEqual([[4999, 'name']]);
    expect(performance.now() - start).toBeLessThan(3000);
  });

  it('handles hostile keys and empty documents', () => {
    expect(tngJsonRows(undefined, { open: new Set(), maxDepth: 5, summary })).toHaveLength(1);
    const rows = tngJsonRows({ '<img src=x onerror=alert(1)>': '<script>' }, { open: new Set(['[]']), maxDepth: 5, summary });
    expect(rows[1].key).toBe('<img src=x onerror=alert(1)>');
    expect(rows[1].text).toBe('"<script>"');
  });
});

@Component({
  imports: [TngJsonViewer],
  template: `<tng-json-viewer [(value)]="doc" [editable]="editable()" [expandDepth]="2" height="20rem" (edited)="edits.push($event)" />`,
})
class Host {
  doc = signal<unknown>({ name: 'Ada', tags: ['x', 'y'], nested: { ok: true } });
  editable = signal(false);
  edits: any[] = [];
}

describe('TngJsonViewer', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const rowsOf = (f: any): HTMLElement[] => Array.from(f.nativeElement.querySelectorAll('.tng-json__row'));

  it('renders the open rows as tree items with levels', async () => {
    const f = await render();
    const rows = rowsOf(f);
    expect(rows.length).toBe(7);
    expect(rows[0].getAttribute('role')).toBe('treeitem');
    expect(rows[0].getAttribute('aria-expanded')).toBe('true');
    expect(rows[1].getAttribute('aria-level')).toBe('2');
    expect(f.nativeElement.querySelector('[role=tree]')).toBeTruthy();
  });

  it('has one tab stop (roving tabindex)', async () => {
    const f = await render();
    const stops = rowsOf(f).filter((r) => r.getAttribute('tabindex') === '0');
    expect(stops).toHaveLength(1);
  });

  it('moves with the arrow keys and collapses with ArrowLeft', async () => {
    const f = await render();
    const rows = rowsOf(f);
    rows[0].focus();
    rows[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    f.detectChanges();
    expect(rowsOf(f)).toHaveLength(1);
    expect(rowsOf(f)[0].getAttribute('aria-expanded')).toBe('false');
    rowsOf(f)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    f.detectChanges();
    expect(rowsOf(f).length).toBe(7);
  });

  it('filters nothing but marks matches and opens parents on search', async () => {
    const f = await render();
    const input = f.nativeElement.querySelector('.tng-json__search-input') as HTMLInputElement;
    input.value = 'ok';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.nativeElement.querySelector('.tng-json__count').textContent).toContain('1 of');
    expect(f.nativeElement.querySelectorAll('.tng-json__row--current').length).toBe(1);
    expect(f.nativeElement.querySelectorAll('mark').length).toBeGreaterThan(0);
  });

  it('shows an empty message for an undefined value', async () => {
    const f = await render();
    f.componentInstance.doc.set(undefined);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.querySelector('.tng-json__empty')).toBeTruthy();
  });

  it('edits a scalar and writes the model, rejecting invalid JSON', async () => {
    const f = await render();
    f.componentInstance.editable.set(true);
    f.detectChanges();
    const nameRow = rowsOf(f).find((r) => r.textContent!.includes('"Ada"'))!;
    nameRow.focus();
    nameRow.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const edit = f.nativeElement.querySelector('input[data-edit]') as HTMLInputElement;
    expect(edit).toBeTruthy();
    edit.value = 'not json';
    edit.dispatchEvent(new Event('input'));
    edit.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('.tng-json__error')).toBeTruthy();
    expect((f.componentInstance.doc() as any).name).toBe('Ada');
    const edit2 = f.nativeElement.querySelector('input[data-edit]') as HTMLInputElement;
    edit2.value = '"Grace"';
    edit2.dispatchEvent(new Event('input'));
    edit2.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    f.detectChanges();
    expect((f.componentInstance.doc() as any).name).toBe('Grace');
    expect(f.componentInstance.edits[0]).toEqual({ action: 'update', path: ['name'] });
  });

  it('removes an entry with Delete only in edit mode', async () => {
    const f = await render();
    const row = () => rowsOf(f).find((r) => r.textContent!.includes('"Ada"'))!;
    row().dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    f.detectChanges();
    expect((f.componentInstance.doc() as any).name).toBe('Ada');
    f.componentInstance.editable.set(true);
    f.detectChanges();
    row().dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    f.detectChanges();
    expect((f.componentInstance.doc() as any).name).toBeUndefined();
  });

  it('renders only a window of rows for 50,000 nodes', async () => {
    const f = await render();
    const big = Array.from({ length: 5000 }, (_, i) => ({ id: i, name: 'n' + i, tags: ['a', 'b'], ok: true, note: null, n: i }));
    f.componentInstance.doc.set(big);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const viewer = f.debugElement.children[0].componentInstance as TngJsonViewer;
    const t0 = performance.now();
    viewer.expandAll();
    f.detectChanges();
    expect(performance.now() - t0).toBeLessThan(3000);
    expect(rowsOf(f).length).toBeLessThan(120);
    expect(rowsOf(f).length).toBeGreaterThan(5);
    const sizer = f.nativeElement.querySelector('.tng-json__sizer') as HTMLElement;
    expect(parseInt(sizer.style.height, 10)).toBeGreaterThan(50000 * 20);
  });
});
