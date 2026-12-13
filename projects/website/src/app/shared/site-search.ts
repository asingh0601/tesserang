import type { TngSearchItem } from 'tesserang';
import type { ApiEntry } from './api.generated';
import type { SearchHeading } from './search-index.generated';

/** A page that can be found by name. */
export interface SearchComponent {
  label: string;
  link: string;
  desc?: string;
  /** Component and directive names, e.g. `tng-select`. */
  tags: string[];
  /** Synonyms and extra words (not shown). */
  keywords?: string;
  badge?: string;
}

/** One input, output, model, slot or method of a component. */
export interface SearchMember {
  cls: string;
  name: string;
  kind: 'input' | 'output' | 'model' | 'slot' | 'method';
  description: string;
  /** Page that documents the component. */
  link: string;
}

/** Everything the search looks through. */
export interface SearchSource {
  components: SearchComponent[];
  headings: readonly SearchHeading[];
  members: readonly SearchMember[];
  /** Result badges and member kinds in the active language; English when left out. */
  labels?: SearchLabels;
}

/** The fixed words the results carry besides the page names. */
export interface SearchLabels {
  demo: string;
  section: string;
  api: string;
  kinds: Record<SearchMember['kind'], string>;
}

/** The tier of a result: 1 component name, 2 synonym or description, 3 heading, 4 API member. */
export type SearchTier = 1 | 2 | 3 | 4;

export const SEARCH_LIMIT = 10;

/** Words of a query: lower case, plural s dropped ('bells' finds 'bell'), as the plain component search always did. */
export function queryWords(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));
}

/** The id the docs give a heading (same rule as the table of contents and the demo block). */
export function headingId(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Flattens the generated API into searchable members, one per input, output, model, slot and method. */
export function buildMembers(
  api: Record<string, ApiEntry>,
  components: { link: string; tags: string[] }[],
  selectorClasses: Record<string, string>,
  extraTags: Record<string, string[]> = {},
): SearchMember[] {
  const members: SearchMember[] = [];
  const seen = new Set<string>();
  const pages = [...components.map((c) => ({ link: c.link, tags: c.tags })), ...Object.entries(extraTags).map(([link, tags]) => ({ link, tags }))];
  for (const page of pages) {
    for (const tag of page.tags) {
      const cls = selectorClasses[tag];
      const entry = cls ? api[cls] : undefined;
      if (!cls || !entry || seen.has(`${page.link}|${cls}`)) continue;
      seen.add(`${page.link}|${cls}`);
      const add = (kind: SearchMember['kind'], rows: { name: string; description: string }[]) => {
        for (const r of rows) members.push({ cls, name: r.name, kind, description: r.description, link: page.link });
      };
      add('input', entry.inputs);
      add('model', entry.models);
      add('output', entry.outputs);
      add('slot', entry.templates);
      add('method', entry.methods);
    }
  }
  return members;
}

const rank = (text: string, q: string): number => (text.startsWith(q) ? 0 : text.includes(q) ? 1 : 2);

/**
 * Ranks the site search: component names first, then synonyms and descriptions, then headings, then API members.
 * Each tier keeps its own best matches; spare room goes to the earlier tiers first, so a plain component search
 * behaves as before and the lower tiers still show up when they are the only matches.
 */
export function rankSearch(query: string, source: SearchSource, limit = SEARCH_LIMIT): TngSearchItem[] {
  const q = query.trim().toLowerCase();
  const words = queryWords(q);
  if (!words.length) return [];
  const pageLabel = new Map(source.components.map((c) => [c.link, c.label]));
  const tiers: { score: number; item: TngSearchItem }[][] = [[], [], [], []];
  const hit = new Set<string>();
  const L = source.labels;

  // tiers 1 and 2: pages, by name and then by synonyms, tags, description and category
  for (const c of source.components) {
    const label = c.label.toLowerCase();
    const name = `${label} ${c.tags.join(' ')} ${c.link}`.toLowerCase();
    const hay = `${name} ${c.desc ?? ''} ${c.keywords ?? ''} ${c.badge ?? ''}`.toLowerCase();
    const nameHit = words.every((w) => name.includes(w));
    if (!nameHit && !words.every((w) => hay.includes(w))) continue;
    hit.add(c.link);
    tiers[nameHit ? 0 : 1].push({
      score: rank(label, q),
      item: { label: c.label, description: c.desc, link: c.link, icon: 'grid', badge: c.badge, keywords: c.keywords },
    });
  }

  // tier 3: headings and demo titles inside pages
  for (const h of source.headings) {
    if (h.t === 1 && hit.has(h.l)) continue; // the page itself is already a result
    const text = h.h.toLowerCase();
    const page = (pageLabel.get(h.l) ?? '').toLowerCase();
    if (!words.some((w) => text.includes(w)) || !words.every((w) => `${text} ${page}`.includes(w))) continue;
    const anchor = h.t === 1 ? '' : h.a || headingId(h.h);
    tiers[2].push({
      score: rank(text, q) * 4 + (h.t === 4 ? 1 : 0),
      item: {
        label: h.h,
        description: pageLabel.get(h.l) ?? h.l.slice(1),
        link: anchor ? `${h.l}#${anchor}` : h.l,
        icon: 'file',
        badge: h.t === 4 ? (L?.demo ?? 'Demo') : (L?.section ?? 'Section'),
      },
    });
  }

  // tier 4: API members, by name; a description alone counts only when every word is long enough to mean something
  for (const m of source.members) {
    const name = m.name.toLowerCase();
    const page = `${pageLabel.get(m.link) ?? ''} ${m.cls}`.toLowerCase();
    const inName = words.some((w) => name.includes(w));
    let score: number;
    if (inName && words.every((w) => `${name} ${page}`.includes(w))) score = name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : 3;
    else if (!inName && words.length === 1 && words[0].length >= 4 && m.description.toLowerCase().includes(words[0])) score = 5;
    else continue;
    const where = pageLabel.get(m.link) ?? m.cls;
    tiers[3].push({
      score,
      item: {
        label: m.kind === 'output' ? `(${m.name})` : m.kind === 'model' ? `[(${m.name})]` : m.name,
        description: `${where} · ${L?.kinds[m.kind] ?? m.kind}${m.description ? ' · ' + m.description : ''}`,
        link: `${m.link}#api-${m.cls}--${m.name}`,
        icon: 'code',
        badge: L?.api ?? 'API',
      },
    });
  }

  // fill: headings and API members first get a small reserve, then the earlier tiers take what they need and spare room goes down the list
  const sorted = tiers.map((t) => t.map((x, i) => ({ ...x, i })).sort((a, b) => a.score - b.score || a.i - b.i));
  const taken = [0, 0, Math.min(sorted[2].length, 2), Math.min(sorted[3].length, 2)];
  for (let t = 0; t < 4; t++) {
    const room = limit - taken.reduce((a, b) => a + b, 0);
    taken[t] += Math.max(0, Math.min(sorted[t].length - taken[t], room));
  }
  return sorted.flatMap((list, t) => list.slice(0, taken[t]).map((x) => x.item));
}
