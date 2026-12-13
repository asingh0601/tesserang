import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { tngInjectStyle, tngPrefersReducedMotion } from './inject-style';
import { optionDisabledOf, optionLabelOf, optionValueOf, resolveField, scrollIntoContainer, valuesEqual } from './list-utils';
import { tngDayDiff, tngFullDate, tngRelativeTime, tngStartOfDay, tngTimeMs } from './relative-time';
import { cssLengthToPx, VIRTUAL_BUFFER, virtualRange, virtualScrollTarget } from './virtual-list';

describe('tngInjectStyle', () => {
  afterEach(() => document.getElementById('spec-style')?.remove());

  it('adds one style element and does not duplicate it', () => {
    tngInjectStyle(document, 'spec-style', 'a{color:red}');
    tngInjectStyle(document, 'spec-style', 'b{color:blue}');
    const all = document.head.querySelectorAll('#spec-style');
    expect(all.length).toBe(1);
    expect(all[0].textContent).toBe('a{color:red}');
  });

  it('accepts an empty css string', () => {
    tngInjectStyle(document, 'spec-style', '');
    expect(document.getElementById('spec-style')?.textContent).toBe('');
  });
});

describe('tngPrefersReducedMotion', () => {
  it('is false when matchMedia is missing or has no match', () => {
    const doc = TestBed.inject(DOCUMENT);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = doc.defaultView as any;
    const original = win.matchMedia;
    win.matchMedia = undefined;
    expect(tngPrefersReducedMotion(doc)).toBe(false);
    win.matchMedia = () => ({ matches: false });
    expect(tngPrefersReducedMotion(doc)).toBe(false);
    win.matchMedia = original;
  });

  it('is true when the media query matches', () => {
    const doc = TestBed.inject(DOCUMENT);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = doc.defaultView as any;
    const original = win.matchMedia;
    win.matchMedia = (q: string) => ({ matches: q.includes('reduce') });
    expect(tngPrefersReducedMotion(doc)).toBe(true);
    win.matchMedia = original;
  });

  it('does not throw for a document without a window (server rendering)', () => {
    expect(tngPrefersReducedMotion({ defaultView: null } as unknown as Document)).toBe(false);
  });
});

describe('resolveField', () => {
  it('returns the object when no field is given', () => {
    const o = { a: 1 };
    expect(resolveField(o, undefined)).toBe(o);
    expect(resolveField(o, null)).toBe(o);
    expect(resolveField(o, '')).toBe(o);
  });
  it('reads dotted paths', () => {
    expect(resolveField({ a: { b: { c: 5 } } }, 'a.b.c')).toBe(5);
    expect(resolveField({ a: 0 }, 'a')).toBe(0);
  });
  it('gives undefined along a broken path instead of throwing', () => {
    expect(resolveField({ a: null }, 'a.b')).toBeUndefined();
    expect(resolveField({}, 'a.b.c')).toBeUndefined();
    expect(resolveField(null, 'a')).toBeUndefined();
    expect(resolveField(undefined, 'a')).toBeUndefined();
  });
});

describe('optionLabelOf', () => {
  it('uses the field, then label, then the value itself', () => {
    expect(optionLabelOf({ name: 'N', label: 'L' }, 'name')).toBe('N');
    expect(optionLabelOf({ label: 'L' }, null)).toBe('L');
    expect(optionLabelOf('plain', null)).toBe('plain');
    expect(optionLabelOf(42, undefined)).toBe('42');
  });
  it('turns null and undefined into an empty string', () => {
    expect(optionLabelOf(null, null)).toBe('');
    expect(optionLabelOf(undefined, null)).toBe('');
    expect(optionLabelOf({ name: null }, 'name')).toBe('');
    expect(optionLabelOf({}, 'missing.path')).toBe('');
  });
  it('keeps a falsy label of zero', () => {
    expect(optionLabelOf({ label: 0 }, null)).toBe('0');
  });
});

describe('optionValueOf', () => {
  it('uses the field, then value, then the option itself', () => {
    expect(optionValueOf({ id: 7, value: 1 }, 'id')).toBe(7);
    expect(optionValueOf({ value: 1 }, null)).toBe(1);
    const o = { other: 1 };
    expect(optionValueOf(o, null)).toBe(o);
    expect(optionValueOf(null, null)).toBeNull();
    expect(optionValueOf('x', null)).toBe('x');
  });
});

describe('optionDisabledOf', () => {
  it('reads the field or the disabled flag', () => {
    expect(optionDisabledOf({ off: true }, 'off')).toBe(true);
    expect(optionDisabledOf({ off: 0 }, 'off')).toBe(false);
    expect(optionDisabledOf({ disabled: true }, null)).toBe(true);
    expect(optionDisabledOf({}, null)).toBe(false);
  });
  it('is false for primitives and null', () => {
    expect(optionDisabledOf('a', null)).toBe(false);
    expect(optionDisabledOf(null, null)).toBe(false);
    expect(optionDisabledOf(undefined, 'x')).toBe(false);
  });
});

describe('valuesEqual', () => {
  it('compares primitives by identity', () => {
    expect(valuesEqual(1, 1)).toBe(true);
    expect(valuesEqual('a', 'b')).toBe(false);
    expect(valuesEqual(1, '1')).toBe(false);
    expect(valuesEqual(NaN, NaN)).toBe(false);
  });
  it('treats null and undefined as different from anything but themselves', () => {
    expect(valuesEqual(null, null)).toBe(true);
    expect(valuesEqual(null, undefined)).toBe(false);
    expect(valuesEqual(undefined, {})).toBe(false);
    expect(valuesEqual({}, null)).toBe(false);
  });
  it('compares objects by JSON, or by dataKey when given', () => {
    expect(valuesEqual({ a: 1 }, { a: 1 })).toBe(true);
    expect(valuesEqual({ a: 1 }, { a: 2 })).toBe(false);
    expect(valuesEqual({ id: 1, n: 'x' }, { id: 1, n: 'y' }, 'id')).toBe(true);
    expect(valuesEqual({ id: 1 }, { id: 2 }, 'id')).toBe(false);
  });
  it('does not throw for circular structures', () => {
    const a: Record<string, unknown> = {};
    a['self'] = a;
    const b: Record<string, unknown> = {};
    b['self'] = b;
    expect(valuesEqual(a, b)).toBe(false);
    expect(valuesEqual(a, a)).toBe(true);
  });
  it('does not equate an object with a primitive', () => {
    expect(valuesEqual({}, 'x')).toBe(false);
  });
});

describe('scrollIntoContainer', () => {
  function box(scrollTop: number, clientHeight: number, top: number, height: number) {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientHeight', { value: clientHeight });
    container.scrollTop = scrollTop;
    const el = document.createElement('div');
    Object.defineProperty(el, 'offsetTop', { value: top });
    Object.defineProperty(el, 'offsetHeight', { value: height });
    return { container, el };
  }
  it('does nothing when the row is visible', () => {
    const { container, el } = box(0, 100, 10, 20);
    scrollIntoContainer(container, el);
    expect(container.scrollTop).toBe(0);
  });
  it('scrolls up to a row above the window', () => {
    const { container, el } = box(100, 100, 40, 20);
    scrollIntoContainer(container, el);
    expect(container.scrollTop).toBe(40);
  });
  it('scrolls down to a row below the window', () => {
    const { container, el } = box(0, 100, 150, 20);
    scrollIntoContainer(container, el);
    expect(container.scrollTop).toBe(70);
  });
  it('ignores a missing container or element', () => {
    expect(() => scrollIntoContainer(null, document.createElement('div'))).not.toThrow();
    expect(() => scrollIntoContainer(document.createElement('div'), undefined)).not.toThrow();
  });
});

describe('relative time helpers', () => {
  const now = new Date(2026, 5, 15, 12, 0, 0).getTime();

  it('tngTimeMs reads dates, numbers and strings and gives NaN otherwise', () => {
    expect(tngTimeMs(new Date(5))).toBe(5);
    expect(tngTimeMs(7)).toBe(7);
    expect(tngTimeMs('2026-01-01T00:00:00Z')).toBe(Date.UTC(2026, 0, 1));
    expect(tngTimeMs(null)).toBeNaN();
    expect(tngTimeMs(undefined)).toBeNaN();
    expect(tngTimeMs('not a date')).toBeNaN();
    expect(tngTimeMs(new Date('x'))).toBeNaN();
  });

  it('tngRelativeTime picks the largest fitting unit', () => {
    expect(tngRelativeTime(now - 5 * 60_000, now, 'en')).toBe('5 minutes ago');
    expect(tngRelativeTime(now + 2 * 3600_000, now, 'en')).toBe('in 2 hours');
    expect(tngRelativeTime(now - 86400_000, now, 'en')).toBe('yesterday');
    expect(tngRelativeTime(now - 3 * 86400_000, now, 'en')).toBe('3 days ago');
    expect(tngRelativeTime(now - 14 * 86400_000, now, 'en')).toBe('2 weeks ago');
    expect(tngRelativeTime(now - 400 * 86400_000, now, 'en')).toBe('last year');
  });

  it('tngRelativeTime says "now" for the same instant and seconds for tiny differences', () => {
    expect(tngRelativeTime(now, now, 'en')).toBe('now');
    expect(tngRelativeTime(now - 30_000, now, 'en')).toBe('30 seconds ago');
  });

  it('tngRelativeTime and tngFullDate give an empty string for unreadable values', () => {
    expect(tngRelativeTime('garbage', now, 'en')).toBe('');
    expect(tngRelativeTime(NaN, now, 'en')).toBe('');
    expect(tngFullDate('garbage', 'en')).toBe('');
    expect(tngFullDate(new Date(NaN), 'en')).toBe('');
  });

  it('tngFullDate includes the year', () => {
    expect(tngFullDate(now, 'en')).toContain('2026');
  });

  it('tngStartOfDay is local midnight', () => {
    const d = new Date(tngStartOfDay(now));
    expect([d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()]).toEqual([0, 0, 0, 0]);
    expect(d.getDate()).toBe(15);
  });

  it('tngDayDiff counts calendar days, not 24-hour spans', () => {
    expect(tngDayDiff(new Date(2026, 5, 15, 0, 1), now)).toBe(0);
    expect(tngDayDiff(new Date(2026, 5, 14, 23, 59), now)).toBe(1);
    expect(tngDayDiff(new Date(2026, 5, 12, 8), now)).toBe(3);
    expect(tngDayDiff(new Date(2026, 5, 16, 8), now)).toBe(-1);
  });

  it('tngDayDiff is huge for unreadable values', () => {
    expect(tngDayDiff('nope', now)).toBe(Number.MAX_SAFE_INTEGER);
    expect(tngDayDiff(null as never, now)).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe('virtual list helpers', () => {
  it('cssLengthToPx converts px, rem and em and falls back for anything else', () => {
    expect(cssLengthToPx('220px')).toBe(220);
    expect(cssLengthToPx('14rem')).toBe(224);
    expect(cssLengthToPx(' 1.5em ')).toBe(24);
    expect(cssLengthToPx('100')).toBe(100);
    expect(cssLengthToPx('.5rem')).toBe(8);
    expect(cssLengthToPx('50%')).toBe(224);
    expect(cssLengthToPx('calc(100vh - 2rem)', 99)).toBe(99);
    expect(cssLengthToPx('')).toBe(224);
    expect(cssLengthToPx(null, 10)).toBe(10);
    expect(cssLengthToPx(undefined)).toBe(224);
    expect(cssLengthToPx('-5px', 7)).toBe(7);
    expect(cssLengthToPx('abc', 3)).toBe(3);
  });

  it('virtualRange covers the visible rows plus a buffer on both sides', () => {
    expect(VIRTUAL_BUFFER).toBe(6);
    expect(virtualRange(0, 100, 10, 1000)).toEqual({ start: 0, end: 10 + 1 + 6 });
    const r = virtualRange(500, 100, 10, 1000);
    expect(r).toEqual({ start: 50 - 6, end: 50 + 11 + 6 });
  });

  it('virtualRange never leaves [0, total] and survives bad numbers', () => {
    expect(virtualRange(-500, 100, 10, 5)).toEqual({ start: 0, end: 5 });
    expect(virtualRange(1e12, 100, 10, 20).end).toBe(20);
    expect(virtualRange(1e12, 100, 10, 20).start).toBe(20);
    expect(virtualRange(0, 100, 0, 20)).toEqual({ start: 0, end: 0 });
    expect(virtualRange(0, 100, -5, 20)).toEqual({ start: 0, end: 0 });
    expect(virtualRange(0, 100, 10, 0)).toEqual({ start: 0, end: 0 });
    expect(virtualRange(0, 0, 10, 3, 0)).toEqual({ start: 0, end: 1 });
  });

  it('virtualScrollTarget returns null when the row is already visible', () => {
    expect(virtualScrollTarget(2, 0, 100, 10)).toBeNull();
    expect(virtualScrollTarget(9, 0, 100, 10)).toBeNull();
  });

  it('virtualScrollTarget scrolls up or down just enough', () => {
    expect(virtualScrollTarget(2, 50, 100, 10)).toBe(20);
    expect(virtualScrollTarget(10, 0, 100, 10)).toBe(10);
    expect(virtualScrollTarget(25, 0, 100, 10)).toBe(160);
  });
});
