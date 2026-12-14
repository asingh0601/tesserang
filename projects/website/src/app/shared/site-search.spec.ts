import { COMPONENTS } from '../nav';
import { API } from './api.generated';
import { SEARCH_INDEX, SearchHeading } from './search-index.generated';
import { SELECTOR_CLASSES } from './selectors.generated';
import { buildMembers, headingId, queryWords, rankSearch, SearchComponent, SearchSource } from './site-search';

const components: SearchComponent[] = [
  { label: 'Select', link: '/select', desc: 'Single select and autocomplete.', tags: ['tng-select'], keywords: 'dropdown combobox', badge: 'Form' },
  { label: 'Checkbox', link: '/choice', desc: 'Binary and grouped choices.', tags: ['tng-checkbox'], keywords: 'tick toggle', badge: 'Form' },
  { label: 'Tag input', link: '/tag-input', desc: 'Multi value entry.', tags: ['tng-tag-input'], keywords: 'chips emails dismissible', badge: 'Form' },
];
const headings: SearchHeading[] = [
  { l: '/select', h: 'Select', a: '', t: 1 },
  { l: '/select', h: 'Disabled options', a: 'disabled-options', t: 2 },
  { l: '/choice', h: 'Disabled and read-only', a: 'disabled-and-read-only', t: 4 },
  { l: '/tag-input', h: 'Limits', a: '', t: 3 },
];
const members = [
  { cls: 'TngSelect', name: 'disabled', kind: 'input' as const, description: 'Disables the control.', link: '/select' },
  { cls: 'TngCheckbox', name: 'disabled', kind: 'input' as const, description: 'Disables the box.', link: '/choice' },
  { cls: 'TngTagInput', name: 'maxItems', kind: 'input' as const, description: 'Most tags allowed.', link: '/tag-input' },
  { cls: 'TngTagInput', name: 'dismissible', kind: 'input' as const, description: 'Show a remove button on every tag.', link: '/tag-input' },
  { cls: 'TngTagInput', name: 'tagAdded', kind: 'output' as const, description: 'Emits a tag after it was added.', link: '/tag-input' },
];
const source: SearchSource = { components, headings, members };

describe('rankSearch', () => {
  it('returns nothing for an empty query', () => {
    expect(rankSearch('', source)).toEqual([]);
    expect(rankSearch('   ', source)).toEqual([]);
  });

  it('puts component names first, then synonyms, then headings, then API members', () => {
    const r = rankSearch('select', source);
    expect(r[0]).toMatchObject({ label: 'Select', link: '/select', icon: 'grid' });
    const kinds = r.map((x) => x.icon);
    expect(kinds).toEqual([...kinds].sort((a, b) => ['grid', 'file', 'code'].indexOf(a!) - ['grid', 'file', 'code'].indexOf(b!)));
  });

  it('finds a component by synonym after the name matches', () => {
    const r = rankSearch('dropdown', source);
    expect(r[0].label).toBe('Select');
  });

  it('finds API members by name with the component, kind and anchor', () => {
    const r = rankSearch('maxItems', source);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ label: 'maxItems', badge: 'API', link: '/tag-input#api-TngTagInput--maxItems' });
    expect(r[0].description).toContain('Tag input · input');
  });

  it('finds a member through its description and shows outputs and models in template syntax', () => {
    expect(rankSearch('dismissible', source).some((x) => x.label === 'dismissible')).toBe(true);
    expect(rankSearch('tagAdded', source)[0].label).toBe('(tagAdded)');
  });

  it('narrows a member search with the component name', () => {
    const r = rankSearch('checkbox disabled', source);
    const member = r.filter((x) => x.badge === 'API');
    expect(member).toHaveLength(1);
    expect(member[0].link).toBe('/choice#api-TngCheckbox--disabled');
  });

  it('finds headings and demo titles and links to their anchor', () => {
    const r = rankSearch('disabled', source);
    const heads = r.filter((x) => x.icon === 'file');
    expect(heads.map((x) => x.link)).toEqual(['/select#disabled-options', '/choice#disabled-and-read-only']);
    expect(heads[1].badge).toBe('Demo');
    expect(heads[0].description).toBe('Select');
  });

  it('uses a slug of the heading when the index has no element id', () => {
    expect(rankSearch('limits', source).find((x) => x.icon === 'file')?.link).toBe('/tag-input#limits');
  });

  it('does not repeat a page as a heading result', () => {
    const r = rankSearch('select', source);
    expect(r.filter((x) => x.label === 'Select')).toHaveLength(1);
  });

  it('ignores a plural s like the plain search always did', () => {
    expect(queryWords('Checkboxes tags')).toEqual(['checkboxe', 'tag']);
    expect(rankSearch('tags', source)[0].label).toBe('Tag input');
  });

  it('caps the list and keeps room for headings and members', () => {
    const many: SearchComponent[] = Array.from({ length: 30 }, (_v, i) => ({ label: `Disabled thing ${i}`, link: `/t${i}`, tags: [], badge: 'Form' }));
    const r = rankSearch('disabled', { components: many, headings, members });
    expect(r).toHaveLength(10);
    expect(r.some((x) => x.badge === 'API')).toBe(true);
    expect(r.some((x) => x.icon === 'file')).toBe(true);
    expect(r[0].icon).toBe('grid');
  });
});

describe('buildMembers on the generated API', () => {
  const real = buildMembers(API, COMPONENTS, SELECTOR_CLASSES);

  it('lists members of real components with their page', () => {
    expect(real.length).toBeGreaterThan(500);
    expect(real.some((m) => m.name === 'disabled' && m.link === '/select')).toBe(true);
  });

  it('is found by the ranking against the real data', () => {
    const r = rankSearch('disabled', { components: [], headings: [], members: real });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((x) => x.badge === 'API' && x.link?.includes('#api-'))).toBe(true);
  });
});

describe('generated search index', () => {
  // every indexed page is a component page or one of the guide pages (the router table is not imported: it would pull in every page)
  const paths = new Set([...COMPONENTS.map((c) => c.link), '/theming', '/layout', '/variants', '/shell', '/components', '/installation', '/playground', '/ai']);

  it('is not empty and has the expected shape', () => {
    expect(SEARCH_INDEX.length).toBeGreaterThan(200);
    for (const h of SEARCH_INDEX) {
      expect(h.l.startsWith('/')).toBe(true);
      expect([1, 2, 3, 4]).toContain(h.t);
      expect(h.h.length).toBeGreaterThan(0);
      expect(h.h.length).toBeLessThanOrEqual(120);
      expect(/[<>{}]|\{\{/.test(h.h), `markup left in "${h.h}"`).toBe(false);
      expect(/^[a-z0-9]+(-[a-z0-9]+)*$|^$/.test(h.a), `bad anchor "${h.a}"`).toBe(true);
    }
  });

  it('only points at real routes', () => {
    for (const l of new Set(SEARCH_INDEX.map((h) => h.l))) expect(paths.has(l), `no route for ${l}`).toBe(true);
  });

  it('gives demo titles and h2 headings an anchor equal to their slug', () => {
    for (const h of SEARCH_INDEX.filter((x) => x.t === 4)) expect(h.a).toBe(headingId(h.h));
    expect(SEARCH_INDEX.filter((x) => x.t === 2 && x.a).length).toBeGreaterThan(20);
  });

  it('has no duplicate heading on a page', () => {
    const keys = SEARCH_INDEX.map((h) => `${h.l}|${h.t === 4 ? 'd' : 'h'}|${h.h.toLowerCase()}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('covers the pages that have demos, such as select and the data grid', () => {
    expect(SEARCH_INDEX.some((h) => h.l === '/select' && h.t === 4)).toBe(true);
    expect(SEARCH_INDEX.some((h) => h.l === '/grid')).toBe(true);
  });
});
