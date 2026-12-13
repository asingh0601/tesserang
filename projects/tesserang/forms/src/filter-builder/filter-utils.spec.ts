import {
  TngFilterField,
  TngFilterGroup,
  tngCreateFilterGroup,
  tngCreateFilterRule,
  tngEvaluateFilter,
  tngFilterAddTo,
  tngFilterMoveAt,
  tngFilterRemoveAt,
  tngFilterToString,
  tngNormalizeFilter,
} from './filter-utils';

const fields: TngFilterField[] = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'age', label: 'Age', type: 'number' },
  { name: 'active', label: 'Active', type: 'boolean' },
  { name: 'joined', label: 'Joined', type: 'date' },
  { name: 'plan', label: 'Plan', type: 'select', options: [{ label: 'Free', value: 'free' }, { label: 'Pro', value: 'pro' }] },
];

const row = { name: 'Ann Lee', age: 34, active: true, joined: '2024-03-15', plan: 'pro', address: { city: 'Oslo' } };

const q = (...rules: TngFilterGroup['rules']): TngFilterGroup => ({ combinator: 'and', rules });
const ev = (rule: TngFilterGroup['rules'][number]) => tngEvaluateFilter(row, q(rule), { fields });

describe('tngEvaluateFilter', () => {
  it('matches everything for an empty or missing query', () => {
    expect(tngEvaluateFilter(row, null)).toBe(true);
    expect(tngEvaluateFilter(row, tngCreateFilterGroup())).toBe(true);
  });

  it('compares text without case and with it on request', () => {
    expect(ev({ field: 'name', operator: 'contains', value: 'ANN' })).toBe(true);
    expect(tngEvaluateFilter(row, q({ field: 'name', operator: 'contains', value: 'ANN' }), { fields, caseSensitive: true })).toBe(false);
    expect(ev({ field: 'name', operator: 'startsWith', value: 'ann' })).toBe(true);
    expect(ev({ field: 'name', operator: 'endsWith', value: 'lee' })).toBe(true);
    expect(ev({ field: 'name', operator: 'notContains', value: 'bob' })).toBe(true);
    expect(ev({ field: 'name', operator: 'equals', value: 'ann lee' })).toBe(true);
    expect(ev({ field: 'name', operator: 'notEquals', value: 'ann lee' })).toBe(false);
  });

  it('compares numbers, including between in either order', () => {
    expect(ev({ field: 'age', operator: 'gt', value: 30 })).toBe(true);
    expect(ev({ field: 'age', operator: 'gte', value: 34 })).toBe(true);
    expect(ev({ field: 'age', operator: 'lt', value: 34 })).toBe(false);
    expect(ev({ field: 'age', operator: 'lte', value: 34 })).toBe(true);
    expect(ev({ field: 'age', operator: 'between', value: [30, 40] })).toBe(true);
    expect(ev({ field: 'age', operator: 'between', value: [40, 30] })).toBe(true);
    expect(ev({ field: 'age', operator: 'between', value: [35, 40] })).toBe(false);
    expect(ev({ field: 'age', operator: 'equals', value: 0 })).toBe(false);
  });

  it('handles in, notIn and booleans', () => {
    expect(ev({ field: 'plan', operator: 'in', value: ['free', 'pro'] })).toBe(true);
    expect(ev({ field: 'plan', operator: 'notIn', value: ['free'] })).toBe(true);
    expect(ev({ field: 'age', operator: 'in', value: [30, 34] })).toBe(true);
    expect(ev({ field: 'active', operator: 'equals', value: true })).toBe(true);
    expect(ev({ field: 'active', operator: 'equals', value: false })).toBe(false);
    expect(ev({ field: 'active', operator: 'notEquals', value: false })).toBe(true);
  });

  it('compares dates by day, from strings or Date objects', () => {
    expect(ev({ field: 'joined', operator: 'after', value: '2024-01-01' })).toBe(true);
    expect(ev({ field: 'joined', operator: 'before', value: '2024-03-15' })).toBe(false);
    expect(ev({ field: 'joined', operator: 'equals', value: '2024-03-15' })).toBe(true);
    expect(ev({ field: 'joined', operator: 'between', value: ['2024-03-01', '2024-03-31'] })).toBe(true);
    expect(tngEvaluateFilter({ joined: new Date(2024, 2, 15, 18, 30) }, q({ field: 'joined', operator: 'equals', value: '2024-03-15' }), { fields })).toBe(true);
  });

  it('tests emptiness and dotted paths', () => {
    expect(tngEvaluateFilter({ a: '' }, q({ field: 'a', operator: 'isEmpty' }))).toBe(true);
    expect(tngEvaluateFilter({ a: null }, q({ field: 'a', operator: 'isEmpty' }))).toBe(true);
    expect(tngEvaluateFilter({ a: 'x' }, q({ field: 'a', operator: 'isNotEmpty' }))).toBe(true);
    expect(ev({ field: 'address.city', operator: 'equals', value: 'oslo' })).toBe(true);
  });

  it('missing numbers fail comparisons but pass notEquals', () => {
    expect(tngEvaluateFilter({}, q({ field: 'age', operator: 'gt', value: 1 }), { fields })).toBe(false);
    expect(tngEvaluateFilter({}, q({ field: 'age', operator: 'notEquals', value: 1 }), { fields })).toBe(true);
  });

  it('combines with and, or, not and nesting', () => {
    const yes = { field: 'age', operator: 'gt', value: 30 } as const;
    const no = { field: 'age', operator: 'lt', value: 30 } as const;
    expect(tngEvaluateFilter(row, { combinator: 'and', rules: [yes, no] }, { fields })).toBe(false);
    expect(tngEvaluateFilter(row, { combinator: 'or', rules: [yes, no] }, { fields })).toBe(true);
    expect(tngEvaluateFilter(row, { combinator: 'and', not: true, rules: [yes] }, { fields })).toBe(false);
    expect(tngEvaluateFilter(row, { combinator: 'and', rules: [yes, { combinator: 'or', rules: [no, { field: 'plan', operator: 'equals', value: 'pro' }] }] }, { fields })).toBe(true);
  });

  it('skips rules that are not filled in yet, but can be strict', () => {
    const blank = { field: 'name', operator: 'contains', value: '' } as const;
    expect(ev(blank)).toBe(true);
    expect(tngEvaluateFilter(row, q(blank), { fields, ignoreIncomplete: false })).toBe(true);
    expect(tngEvaluateFilter(row, q({ field: 'name', operator: 'equals', value: '' }), { fields, ignoreIncomplete: false })).toBe(false);
    expect(ev({ field: 'age', operator: 'between', value: [10, null] })).toBe(true);
    expect(ev({ field: 'plan', operator: 'in', value: [] })).toBe(true);
  });

  it('guesses the type from the row when no fields are given', () => {
    expect(tngEvaluateFilter({ n: 5 }, q({ field: 'n', operator: 'gt', value: 3 }))).toBe(true);
    expect(tngEvaluateFilter({ n: 5 }, q({ field: 'n', operator: 'gt', value: 30 }))).toBe(false);
  });
});

describe('tngFilterToString', () => {
  it('writes a readable summary with labels', () => {
    const query: TngFilterGroup = {
      combinator: 'and',
      rules: [
        { field: 'name', operator: 'contains', value: 'ann' },
        {
          combinator: 'or',
          rules: [
            { field: 'age', operator: 'between', value: [18, 30] },
            { field: 'plan', operator: 'in', value: ['pro', 'free'] },
          ],
        },
      ],
    };
    expect(tngFilterToString(query, { fields })).toBe('Name contains "ann" AND (Age is between 18 and 30 OR Plan is any of (Pro, Free))');
  });

  it('writes not groups, empty operators and skips incomplete rules', () => {
    const query: TngFilterGroup = {
      combinator: 'and',
      not: true,
      rules: [
        { field: 'name', operator: 'isEmpty' },
        { field: 'age', operator: 'gt', value: null },
      ],
    };
    expect(tngFilterToString(query, { fields })).toBe('NOT (Name is empty)');
    expect(tngFilterToString(tngCreateFilterGroup())).toBe('');
  });
});

describe('filter tree helpers', () => {
  it('adds, moves and removes immutably', () => {
    const a = tngCreateFilterRule(fields[0]);
    const b = tngCreateFilterRule(fields[1]);
    let root = tngFilterAddTo(tngCreateFilterGroup(), [], a);
    root = tngFilterAddTo(root, [], b);
    expect(root.rules.length).toBe(2);
    const moved = tngFilterMoveAt(root, [0], 1);
    expect((moved.rules[0] as { field: string }).field).toBe('age');
    expect((root.rules[0] as { field: string }).field).toBe('name');
    expect(tngFilterMoveAt(root, [0], -1)).toEqual(root);
    expect(tngFilterRemoveAt(root, [0]).rules.length).toBe(1);
  });

  it('creates rules with the first operator of the type and a fitting value', () => {
    expect(tngCreateFilterRule(fields[1])).toEqual({ field: 'age', operator: 'equals', value: null });
    expect(tngCreateFilterRule(fields[2])).toEqual({ field: 'active', operator: 'equals', value: true });
    expect(tngCreateFilterRule(fields[1], 'between').value).toEqual([null, null]);
  });

  it('normalizes junk into a group', () => {
    expect(tngNormalizeFilter(null)).toEqual({ combinator: 'and', rules: [] });
    expect(tngNormalizeFilter({ combinator: 'xor', rules: [null, { field: 'a', operator: 'equals', value: 1 }] })).toEqual({
      combinator: 'and',
      rules: [{ field: 'a', operator: 'equals', value: 1 }],
    });
  });
});

describe('tngEvaluateFilter hostile input', () => {
  it('does not read prototype members as row values', () => {
    const r = { name: 'x' };
    expect(tngEvaluateFilter(r, { combinator: 'and', rules: [{ field: 'constructor', operator: 'isNotEmpty' }] })).toBe(false);
    expect(tngEvaluateFilter(r, { combinator: 'and', rules: [{ field: '__proto__', operator: 'isNotEmpty' }] })).toBe(false);
    expect(tngEvaluateFilter(r, { combinator: 'and', rules: [{ field: 'name.constructor', operator: 'isNotEmpty' }] })).toBe(false);
  });
});
