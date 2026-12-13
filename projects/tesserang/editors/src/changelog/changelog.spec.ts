import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  TngChangelog,
  TngChangelogEntry,
  tngChangelogAnchor,
  tngChangelogCompare,
  tngChangelogIsNew,
  tngChangelogParseVersion,
  tngChangelogSort,
} from './changelog';

const v = (list: { version: string; date?: string | null }[], order: 'desc' | 'asc' = 'desc') => tngChangelogSort(list, order).map((e) => e.version);

describe('changelog versions', () => {
  it('parses normal, prefixed, short and pre-release versions', () => {
    expect(tngChangelogParseVersion('1.2.3')).toEqual({ major: 1, minor: 2, patch: 3, pre: [] });
    expect(tngChangelogParseVersion('v2.0')).toEqual({ major: 2, minor: 0, patch: 0, pre: [] });
    expect(tngChangelogParseVersion('1.0.0-beta.2+build5')).toEqual({ major: 1, minor: 0, patch: 0, pre: ['beta', 2] });
  });

  it('rejects malformed versions', () => {
    for (const bad of ['', '1', 'latest', '1.2.3.4', '1.x.0', '1.0.0-', '1.0.0-a..b', 'a.b.c', '2026-01-02', ' ', '99999999999999999999.1.1']) {
      expect(tngChangelogParseVersion(bad)).toBeNull();
    }
    expect(tngChangelogParseVersion(null)).toBeNull();
    expect(tngChangelogParseVersion(undefined)).toBeNull();
    expect(tngChangelogParseVersion(5 as unknown as string)).toBeNull();
  });

  it('compares numbers as numbers, not text', () => {
    expect(tngChangelogCompare('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(tngChangelogCompare('2.0.0', '10.0.0')).toBeLessThan(0);
    expect(tngChangelogCompare('v1.0.0', '1.0.0')).toBe(0);
  });

  it('puts a pre-release before its release and orders identifiers', () => {
    expect(tngChangelogCompare('1.0.0-rc.1', '1.0.0')).toBeLessThan(0);
    expect(tngChangelogCompare('1.0.0-alpha', '1.0.0-alpha.1')).toBeLessThan(0);
    expect(tngChangelogCompare('1.0.0-alpha.1', '1.0.0-alpha.beta')).toBeLessThan(0);
    expect(tngChangelogCompare('1.0.0-beta.2', '1.0.0-beta.11')).toBeLessThan(0);
    expect(tngChangelogCompare('1.0.0-beta', '1.0.0-alpha')).toBeGreaterThan(0);
  });

  it('sorts newest first and keeps malformed versions last', () => {
    const list = [{ version: '1.0.0' }, { version: 'nightly', date: '2026-05-01' }, { version: '1.10.0' }, { version: '1.2.0' }, { version: '2.0.0-rc.1' }, { version: '2.0.0' }, { version: 'old', date: '2020-01-01' }];
    expect(v(list)).toEqual(['2.0.0', '2.0.0-rc.1', '1.10.0', '1.2.0', '1.0.0', 'nightly', 'old']);
    expect(v(list, 'asc').slice(0, 5)).toEqual(['1.0.0', '1.2.0', '1.10.0', '2.0.0-rc.1', '2.0.0']);
  });

  it('breaks ties by date, then keeps the given order, and does not change the input', () => {
    const input = [
      { version: '1.0.0', date: '2025-01-01' },
      { version: '1.0.0', date: '2026-01-01' },
      { version: 'v1.0.0' },
      { version: '1.0.0' },
    ];
    const copy = JSON.stringify(input);
    expect(tngChangelogSort(input).map((e) => e.date ?? null)).toEqual(['2026-01-01', '2025-01-01', null, null]);
    expect(JSON.stringify(input)).toBe(copy);
    expect(tngChangelogSort([])).toEqual([]);
  });

  it('decides what is new from a version or a date', () => {
    expect(tngChangelogIsNew({ version: '2.1.0' }, '2.0.0')).toBe(true);
    expect(tngChangelogIsNew({ version: '2.0.0' }, '2.0.0')).toBe(false);
    expect(tngChangelogIsNew({ version: '1.9.0' }, '2.0.0')).toBe(false);
    expect(tngChangelogIsNew({ version: 'nightly' }, '2.0.0')).toBe(false);
    expect(tngChangelogIsNew({ version: '1.0.0', date: '2026-03-01' }, '2026-02-01')).toBe(true);
    expect(tngChangelogIsNew({ version: '1.0.0', date: '2026-01-01' }, new Date('2026-02-01'))).toBe(false);
    expect(tngChangelogIsNew({ version: '1.0.0' }, '2026-02-01')).toBe(false);
    expect(tngChangelogIsNew({ version: '1.0.0', date: '2026-03-01' }, null)).toBe(false);
    expect(tngChangelogIsNew({ version: '1.0.0', date: '2026-03-01' }, 'not a date')).toBe(false);
  });

  it('makes safe anchors', () => {
    expect(tngChangelogAnchor('1.2.0-beta.1')).toBe('release-1-2-0-beta-1');
    expect(tngChangelogAnchor('<script>')).toBe('release-script');
    expect(tngChangelogAnchor('')).toBe('release-untitled');
  });
});

const data = (): TngChangelogEntry[] => [
  {
    version: '1.0.0',
    date: '2026-01-10',
    title: 'First release',
    changes: [{ type: 'added', text: 'Everything' }],
  },
  {
    version: '2.1.0',
    date: '2026-06-02',
    title: 'Faster <b>grid</b>',
    breaking: 'The `rows` input was renamed.',
    changes: [
      { type: 'added', text: 'Column pinning' },
      { type: 'fixed', text: 'Crash on **empty** data' },
      { type: 'security', text: 'Escape cell text' },
    ],
  },
  { version: '2.0.0', date: '2026-04-01', changes: [{ type: 'removed', text: 'Old API' }, { type: 'changed', text: 'New defaults' }] },
  { version: '1.5.0-beta.1', date: 'not a date', changes: [{ type: 'deprecated', text: 'Legacy mode' }] },
  { version: 'weird', changes: [] },
];

@Component({
  imports: [TngChangelog],
  template: `<tng-changelog [entries]="entries()" [lastSeen]="seen()" [collapseAfter]="collapse()" [markdown]="md()" locale="en" (linkCopied)="copied.push($event)" />`,
})
class Host {
  entries = signal<TngChangelogEntry[]>(data());
  seen = signal<string | null>(null);
  collapse = signal(2);
  md = signal(false);
  copied: string[] = [];
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const flush = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, el, host: f.componentInstance, flush };
}

describe('TngChangelog', () => {
  it('lists releases newest first with malformed ones last', () => {
    const { el } = setup();
    const versions = [...el.querySelectorAll('.tng-cl__version')].map((e) => e.textContent!.trim());
    expect(versions).toEqual(['2.1.0', '2.0.0', '1.5.0-beta.1', '1.0.0', 'weird']);
  });

  it('opens the newest releases and collapses older ones with a summary', async () => {
    const { el, flush } = setup();
    const toggles = el.querySelectorAll<HTMLButtonElement>('.tng-cl__toggle');
    expect(toggles[0].getAttribute('aria-expanded')).toBe('true');
    expect(toggles[1].getAttribute('aria-expanded')).toBe('true');
    expect(toggles[2].getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelectorAll('.tng-cl__summary')[0].textContent).toContain('1 deprecated');
    toggles[2].click();
    await flush();
    expect(el.querySelectorAll<HTMLButtonElement>('.tng-cl__toggle')[2].getAttribute('aria-expanded')).toBe('true');
    el.querySelectorAll<HTMLButtonElement>('.tng-cl__toggle')[0].click();
    await flush();
    expect(el.querySelectorAll<HTMLButtonElement>('.tng-cl__toggle')[0].getAttribute('aria-expanded')).toBe('false');
  });

  it('groups changes by type with an icon and a text label', () => {
    const { el } = setup();
    const first = el.querySelector('.tng-cl__item')!;
    const heads = [...first.querySelectorAll('.tng-cl__grouphead')].map((h) => h.textContent!.replace(/\s+/g, ' ').trim());
    expect(heads[0]).toContain('Added');
    expect(heads[1]).toContain('Fixed');
    expect(heads[2]).toContain('Security');
    expect(first.querySelectorAll('.tng-cl__grouphead [aria-hidden=true]').length).toBe(3);
  });

  it('shows hostile text as text, and breaking and pre-release badges', () => {
    const { el } = setup();
    expect(el.querySelector('.tng-cl__title b')).toBeNull();
    expect(el.textContent).toContain('Faster <b>grid</b>');
    expect(el.querySelector('.tng-cl__badge.is-breaking')).not.toBeNull();
    expect(el.querySelector('.tng-cl__breaking')!.textContent).toContain('renamed');
    expect(el.textContent).toContain('Pre-release');
  });

  it('renders markdown through the safe renderer only when asked', async () => {
    const { el, host, flush } = setup();
    expect(el.querySelector('.tng-cl__md')).toBeNull();
    expect(el.textContent).toContain('**empty**');
    host.md.set(true);
    host.entries.update((e) => [...e, { version: '9.0.0', changes: [{ type: 'added', text: '<img src=x onerror=alert(1)> [x](javascript:alert(1))' }] }]);
    await flush();
    expect(el.querySelector('.tng-cl__md strong')!.textContent).toBe('empty');
    expect(el.querySelector('.tng-cl__md img')).toBeNull();
    expect(el.querySelector('.tng-cl__md a[href^="javascript"]')).toBeNull();
  });

  it('marks releases newer than lastSeen', async () => {
    const { el, host, flush } = setup();
    expect(el.querySelector('.tng-cl__badge.is-new')).toBeNull();
    host.seen.set('2.0.0');
    await flush();
    expect(el.querySelectorAll('.tng-cl__badge.is-new').length).toBe(1);
    expect(el.querySelector('.tng-cl__item.is-new .tng-cl__version')!.textContent).toBe('2.1.0');
  });

  it('filters by type chips and clears', async () => {
    const { el, flush } = setup();
    const chips = [...el.querySelectorAll<HTMLButtonElement>('.tng-cl__chip')];
    expect(chips.length).toBe(6);
    chips.find((c) => c.textContent!.includes('Fixed'))!.click();
    await flush();
    expect(el.querySelectorAll('.tng-cl__item').length).toBe(1);
    expect(el.querySelector('.tng-cl__chip[aria-pressed=true]')).not.toBeNull();
    expect(el.querySelector('.tng-cl__sr')!.textContent).toContain('1 releases shown');
    (el.querySelector('.tng-cl__clear') as HTMLButtonElement).click();
    await flush();
    expect(el.querySelectorAll('.tng-cl__item').length).toBe(5);
  });

  it('searches versions, titles and change text, and shows a no-match state', async () => {
    const { el, flush } = setup();
    const input = el.querySelector<HTMLInputElement>('.tng-cl__search')!;
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await flush();
    };
    await type('pinning');
    expect(el.querySelectorAll('.tng-cl__item').length).toBe(1);
    expect(el.querySelectorAll('.tng-cl__changes li').length).toBe(1);
    await type('first release');
    expect(el.querySelector('.tng-cl__version')!.textContent).toBe('1.0.0');
    await type('zzzz');
    expect(el.querySelector('.tng-cl__item')).toBeNull();
    expect(el.textContent).toContain('No releases match');
  });

  it('shows the empty state and survives malformed entries', async () => {
    const { el, host, flush } = setup();
    host.entries.set([]);
    await flush();
    expect(el.textContent).toContain('No releases yet.');
    host.entries.set([null as never, { version: 'x', changes: null as never }, { version: 'y', date: 'garbage', changes: [{ type: 'bogus' as never, text: 'q' }, null as never] }]);
    await flush();
    expect(el.querySelectorAll('.tng-cl__item').length).toBe(2);
    expect(el.querySelector('time')).toBeNull();
  });

  it('formats dates as absolute plus relative, date-only strings on their own day', () => {
    const { el } = setup();
    const t = [...el.querySelectorAll('time')].map((x) => x.textContent!);
    expect(t[0]).toContain('Jun 2, 2026');
    expect(el.querySelector('time')!.getAttribute('datetime')).toBe('2026-06-02');
  });

  it('copies a link to a release and announces it', async () => {
    const { el, host, flush, f } = setup();
    const write = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true });
    (el.querySelector('.tng-cl__copy') as HTMLButtonElement).click();
    await flush();
    expect(write.mock.calls[0][0]).toMatch(/#release-2-1-0$/);
    expect(host.copied.length).toBe(1);
    expect(el.querySelector('.tng-cl__sr')!.textContent).toBe('Link copied');
    write.mockRejectedValue(new Error('denied'));
    (el.querySelector('.tng-cl__copy') as HTMLButtonElement).click();
    await flush();
    expect(el.querySelector('.tng-cl__sr')!.textContent).toBe('Could not copy the link');
    f.destroy();
  });

  it('handles a few thousand releases', async () => {
    const { el, host, flush } = setup();
    host.collapse.set(1);
    host.entries.set(Array.from({ length: 1500 }, (_, i) => ({ version: `1.${i}.0`, changes: [{ type: 'added' as const, text: 'x' + i }] })));
    await flush();
    expect(el.querySelectorAll('.tng-cl__item').length).toBe(1500);
    expect(el.querySelector('.tng-cl__version')!.textContent).toBe('1.1499.0');
  });
});
