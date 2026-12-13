import {
  TngEmailDesign,
  TngEmailHistory,
  tngEmailApplySamples,
  tngEmailCreateBlock,
  tngEmailDefaultSettings,
  tngEmailDropIndex,
  tngEmailDuplicate,
  tngEmailFind,
  tngEmailFlatten,
  tngEmailInsert,
  tngEmailMove,
  tngEmailMoveBy,
  tngEmailNormalize,
  tngEmailNormalizeRich,
  tngEmailRemove,
  tngEmailSegments,
  tngEmailSetColumnCount,
  tngEmailUpdateProps,
} from './email-model';

const mk = (): TngEmailDesign => ({
  settings: tngEmailDefaultSettings(),
  blocks: [
    { id: 'a', type: 'heading', props: { text: 'A' } },
    { id: 'b', type: 'text', props: {} },
    {
      id: 'c',
      type: 'columns',
      props: { count: 2 },
      children: [
        { id: 'c1', type: 'column', props: {}, children: [{ id: 'x', type: 'button', props: {} }] },
        { id: 'c2', type: 'column', props: {}, children: [] },
      ],
    },
    { id: 'd', type: 'footer', props: {} },
  ],
});
const ids = (d: TngEmailDesign) => d.blocks.map((b) => b.id);

describe('email tree operations', () => {
  it('finds blocks at any depth', () => {
    const d = mk();
    expect(tngEmailFind(d, 'x')?.parent?.id).toBe('c1');
    expect(tngEmailFind(d, 'nope')).toBeNull();
    expect(tngEmailFlatten(d)).toEqual(['a', 'b', 'c', 'c1', 'x', 'c2', 'd']);
  });

  it('inserts at the top level and into a column, never columns into a column', () => {
    const d = mk();
    const n = tngEmailCreateBlock('divider');
    expect(ids(tngEmailInsert(d, n, null, 1))).toEqual(['a', n.id, 'b', 'c', 'd']);
    expect(tngEmailFind(tngEmailInsert(d, n, 'c2', 0), n.id)?.parent?.id).toBe('c2');
    const cols = tngEmailCreateBlock('columns');
    expect(tngEmailInsert(d, cols, 'c1', 0)).toBe(d);
    expect(tngEmailInsert(d, n, 'a', 0)).toBe(d);
    expect(tngEmailInsert(d, n, 'missing', 0)).toBe(d);
  });

  it('removes blocks but never a bare column', () => {
    const d = mk();
    expect(ids(tngEmailRemove(d, 'b'))).toEqual(['a', 'c', 'd']);
    expect(tngEmailFind(tngEmailRemove(d, 'x'), 'x')).toBeNull();
    expect(tngEmailRemove(d, 'c1')).toBe(d);
  });

  it('moves with drop-indicator indices', () => {
    const d = mk();
    expect(ids(tngEmailMove(d, 'a', null, 2))).toEqual(['b', 'a', 'c', 'd']);
    expect(ids(tngEmailMove(d, 'd', null, 0))).toEqual(['d', 'a', 'b', 'c']);
    expect(tngEmailMove(d, 'a', null, 0)).toBe(d);
    expect(tngEmailMove(d, 'a', null, 1)).toBe(d);
    const into = tngEmailMove(d, 'a', 'c2', 0);
    expect(tngEmailFind(into, 'a')?.parent?.id).toBe('c2');
    expect(ids(into)).toEqual(['b', 'c', 'd']);
  });

  it('refuses to move columns into themselves or into a column', () => {
    const d = mk();
    expect(tngEmailMove(d, 'c', 'c1', 0)).toBe(d);
    expect(tngEmailMove(d, 'c', 'c', 0)).toBe(d);
    expect(tngEmailMove(d, 'c1', null, 0)).toBe(d);
  });

  it('moves one step up or down inside the same list', () => {
    const d = mk();
    expect(ids(tngEmailMoveBy(d, 'b', -1))).toEqual(['b', 'a', 'c', 'd']);
    expect(ids(tngEmailMoveBy(d, 'b', 1))).toEqual(['a', 'c', 'b', 'd']);
    expect(tngEmailMoveBy(d, 'a', -1)).toBe(d);
    expect(tngEmailMoveBy(d, 'd', 1)).toBe(d);
  });

  it('duplicates with fresh ids, right after the original, children included', () => {
    const d = mk();
    const r = tngEmailDuplicate(d, 'c');
    expect(r.id).not.toBe('c');
    expect(ids(r.design)).toEqual(['a', 'b', 'c', r.id, 'd']);
    const copy = tngEmailFind(r.design, r.id)!.block;
    expect(copy.children!.map((c) => c.id)).not.toContain('c1');
    expect(copy.children![0].children![0].id).not.toBe('x');
    expect(copy.children![0].children![0].type).toBe('button');
    expect(tngEmailDuplicate(d, 'c1').id).toBeNull();
  });

  it('does not mutate the original design', () => {
    const d = mk();
    const snapshot = JSON.stringify(d);
    tngEmailRemove(d, 'a');
    tngEmailMove(d, 'a', 'c2', 0);
    tngEmailUpdateProps(d, 'a', { text: 'changed' });
    tngEmailDuplicate(d, 'x');
    expect(JSON.stringify(d)).toBe(snapshot);
  });

  it('updates props', () => {
    expect(tngEmailFind(tngEmailUpdateProps(mk(), 'x', { label: 'Hi' }), 'x')?.block.props['label']).toBe('Hi');
  });

  it('changes the number of columns without losing content', () => {
    const d = mk();
    const three = tngEmailSetColumnCount(d, 'c', 3);
    expect(tngEmailFind(three, 'c')!.block.children!.length).toBe(3);
    const withBlock = tngEmailInsert(three, tngEmailCreateBlock('divider'), tngEmailFind(three, 'c')!.block.children![2].id, 0);
    const two = tngEmailSetColumnCount(withBlock, 'c', 2);
    const cols = tngEmailFind(two, 'c')!.block.children!;
    expect(cols.length).toBe(2);
    expect(cols[1].children!.some((b) => b.type === 'divider')).toBe(true);
    expect(tngEmailFind(two, 'c')!.block.props['count']).toBe(2);
    expect(tngEmailFind(tngEmailSetColumnCount(d, 'c', 9), 'c')!.block.children!.length).toBe(4);
  });
});

describe('rich text normalisation', () => {
  it('keeps only known shapes and flags', () => {
    const r = tngEmailNormalizeRich([
      { kind: 'ul', items: [[{ text: 'a', bold: true, onclick: 'x', html: '<b>' }], 'junk'] },
      { kind: 'script', items: [[{ text: 'p' }]] },
      null,
      { kind: 'p' },
    ]);
    expect(r).toEqual([
      { kind: 'ul', items: [[{ text: 'a', bold: true }]] },
      { kind: 'p', items: [[{ text: 'p' }]] },
    ]);
    expect(tngEmailNormalizeRich('x')).toEqual([]);
  });
});

describe('merge tags', () => {
  it('splits text into plain and tag segments', () => {
    expect(tngEmailSegments('Hi {{first_name}}, {{ order.id }}!')).toEqual([
      { tag: false, text: 'Hi ' },
      { tag: true, text: '{{first_name}}' },
      { tag: false, text: ', ' },
      { tag: true, text: '{{ order.id }}' },
      { tag: false, text: '!' },
    ]);
  });

  it('supports custom tag syntax and samples', () => {
    const tags = [{ label: 'Name', value: '*|FNAME|*', sample: 'Ada' }, { label: 'City', value: '{{city}}' }];
    expect(tngEmailSegments('Hi *|FNAME|*', tags).filter((s) => s.tag).length).toBe(1);
    expect(tngEmailApplySamples('Hi *|FNAME|* from {{city}}', tags)).toBe('Hi Ada from {{city}}');
  });
});

describe('TngEmailHistory', () => {
  it('undoes and redoes', () => {
    const h = new TngEmailHistory<number>();
    h.record(1);
    h.record(2);
    expect(h.undo(3)).toBe(2);
    expect(h.undo(2)).toBe(1);
    expect(h.undo(1)).toBeUndefined();
    expect(h.redo(1)).toBe(2);
    expect(h.redoCount).toBe(1);
  });

  it('is bounded', () => {
    const h = new TngEmailHistory<number>(3);
    for (let i = 0; i < 10; i++) h.record(i);
    expect(h.undoCount).toBe(3);
    h.setLimit(2);
    expect(h.undoCount).toBe(2);
    expect(h.undo(10)).toBe(9);
  });

  it('a new change clears the redo stack', () => {
    const h = new TngEmailHistory<number>();
    h.record(1);
    h.undo(2);
    expect(h.redoCount).toBe(1);
    h.record(1);
    expect(h.redoCount).toBe(0);
  });

  it('merges quick changes with the same key into one step', () => {
    const h = new TngEmailHistory<string>();
    h.record('', 'k', 1000);
    h.record('a', 'k', 1100);
    h.record('ab', 'k', 1200);
    expect(h.undoCount).toBe(1);
    h.record('abc', 'k', 5000);
    expect(h.undoCount).toBe(2);
    h.record('abcd', 'other', 5050);
    expect(h.undoCount).toBe(3);
  });
});

describe('tngEmailDropIndex', () => {
  it('counts the blocks above the pointer', () => {
    expect(tngEmailDropIndex([10, 30, 50], 5)).toBe(0);
    expect(tngEmailDropIndex([10, 30, 50], 35)).toBe(2);
    expect(tngEmailDropIndex([10, 30, 50], 99)).toBe(3);
    expect(tngEmailDropIndex([], 5)).toBe(0);
  });
});

describe('tngEmailNormalize', () => {
  it('turns a missing or malformed design into a renderable one', () => {
    for (const bad of [null, undefined, 42, 'x', {}, { blocks: null }, { settings: null, blocks: 'no' }]) {
      const d = tngEmailNormalize(bad);
      expect(Array.isArray(d.blocks)).toBe(true);
      expect(typeof d.settings).toBe('object');
      expect(() => tngEmailFlatten(d)).not.toThrow();
    }
  });

  it('drops malformed blocks (also nested) and keeps good ones', () => {
    const d = tngEmailNormalize({
      settings: tngEmailDefaultSettings(),
      blocks: [{ id: 'a', type: 'text', props: {} }, { id: 'b', type: 'text', props: null }, null, 'x'],
    });
    expect(d.blocks.map((b) => b.id)).toEqual(['a']);
    const nested = tngEmailNormalize({ blocks: [{ id: 'c', type: 'columns', props: {}, children: [{ id: 'c1', type: 'column' }] }] });
    expect(nested.blocks).toEqual([]);
  });

  it('returns a sound design unchanged (same reference)', () => {
    const good = mk();
    expect(tngEmailNormalize(good)).toBe(good);
  });
});
