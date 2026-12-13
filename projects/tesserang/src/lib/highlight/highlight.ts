import { ChangeDetectionStrategy, Component, computed, input, Pipe, PipeTransform, ViewEncapsulation, booleanAttribute } from '@angular/core';

/** One piece of a highlighted text: `match` is true for the parts that matched the query. */
export interface TngHighlightPart {
  /** The text of the piece, exactly as in the source. */
  text: string;
  /** Whether this piece matched the query. */
  match: boolean;
}

/** Options of the highlight pipe and `tngHighlightParts`. */
export interface TngHighlightOptions {
  /** Match upper and lower case separately. Default false. */
  caseSensitive?: boolean;
  /** Treat letters with accents as different from the plain letter (`e` does not match `é`). Default false. */
  diacriticSensitive?: boolean;
}

const MARKS = /\p{M}/u;

interface Folded {
  text: string;
  /** For each folded UTF-16 unit, where its source character starts in the original text. */
  start: number[];
  /** For each folded UTF-16 unit, where its source character ends (exclusive). */
  end: number[];
}

/** Folds text for comparison (lower case, accents removed) and remembers where each folded unit came from. */
function fold(text: string, opts: TngHighlightOptions): Folded {
  const start: number[] = [];
  const end: number[] = [];
  let out = '';
  let i = 0;
  for (const ch of text) {
    const from = i;
    const to = i + ch.length;
    i = to;
    let f = ch;
    if (!opts.diacriticSensitive) f = f.normalize('NFD').replace(/\p{M}/gu, '');
    if (!opts.caseSensitive) f = f.toLowerCase();
    if (f === '' && MARKS.test(ch) && end.length) {
      // a loose combining mark belongs to the character before it
      end[end.length - 1] = to;
      continue;
    }
    for (let k = 0; k < f.length; k++) {
      out += f[k];
      start.push(from);
      end.push(to);
    }
  }
  return { text: out, start, end };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
}

/** Splits a query into its non-empty terms. A string is split on whitespace; an array is used as it is. */
export function tngHighlightTerms(query: string | readonly string[] | null | undefined): string[] {
  if (query == null) return [];
  const list = typeof query === 'string' ? query.split(/\s+/) : Array.isArray(query) ? query : [String(query)];
  return list.map((t) => String(t ?? '').trim()).filter((t) => t.length > 0);
}

/**
 * Splits `text` into parts and marks the parts that match any term of `query`. The query is matched literally: characters
 * such as `.`, `*` or `(` have no special meaning. Overlapping and adjacent matches merge into one part.
 */
export function tngHighlightParts(
  text: string | null | undefined,
  query: string | readonly string[] | null | undefined,
  options: TngHighlightOptions = {},
): TngHighlightPart[] {
  const source = text == null ? '' : String(text);
  if (!source) return [];
  const terms = tngHighlightTerms(query);
  if (!terms.length) return [{ text: source, match: false }];

  const folded = fold(source, options);
  const patterns = [...new Set(terms.map((t) => fold(t, options).text).filter((t) => t.length > 0))]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (!patterns.length) return [{ text: source, match: false }];
  const re = new RegExp(patterns.join('|'), 'g');

  const ranges: [number, number][] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(folded.text))) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    const s = folded.start[m.index];
    const e = folded.end[m.index + m[0].length - 1];
    const last = ranges[ranges.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else ranges.push([s, e]);
  }
  if (!ranges.length) return [{ text: source, match: false }];

  const parts: TngHighlightPart[] = [];
  let pos = 0;
  for (const [s, e] of ranges) {
    if (s > pos) parts.push({ text: source.slice(pos, s), match: false });
    parts.push({ text: source.slice(s, e), match: true });
    pos = e;
  }
  if (pos < source.length) parts.push({ text: source.slice(pos), match: false });
  return parts;
}

/**
 * `{{ text | tngHighlight: query }}` returns an array of `{ text, match }` parts; render them with `@for` and a `<mark>` for
 * the matches. No HTML is produced, so nothing needs sanitising. The query may be one string (split on spaces) or an array of terms.
 *
 * @example
 * ```html
 * <!-- parts is an array of { text, match }; wrap the matching parts in <mark> -->
 * {{ name | tngHighlight: query() }}
 * ```
 */
@Pipe({ name: 'tngHighlight' })
export class TngHighlight implements PipeTransform {
  transform(
    value: string | null | undefined,
    query?: string | readonly string[] | null,
    options?: TngHighlightOptions,
  ): TngHighlightPart[] {
    return tngHighlightParts(value, query, options);
  }
}

/**
 * Shows `text` with the parts that match `query` wrapped in `<mark>`. Built from DOM nodes, never from HTML.
 * Style the marks with `--tng-mark-bg` and `--tng-mark-fg`.
 *
 * @example
 * ```html
 * <tng-highlight-text [text]="c.name" [query]="query()" />
 * ```
 */
@Component({
  selector: 'tng-highlight-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@for (p of parts(); track $index) {@if (p.match) {<mark class="tng-mark">{{ p.text }}</mark>} @else {<ng-container>{{ p.text }}</ng-container>}}`,
  styles: `
    mark.tng-mark {
      padding: 0 0.1em;
      margin: 0 -0.1em;
      border-radius: 3px;
      background: var(--tng-mark-bg, color-mix(in srgb, var(--tng-warning) 38%, transparent));
      color: var(--tng-mark-fg, inherit);
    }
  `,
})
export class TngHighlightText {
  /** The text to show. */
  readonly text = input<string | null | undefined>('');
  /** What to highlight: one string (split on spaces into terms) or an array of terms. */
  readonly query = input<string | readonly string[] | null | undefined>('');
  /** Match upper and lower case separately. */
  readonly caseSensitive = input(false, { transform: booleanAttribute });
  /** Treat letters with accents as different from the plain letter. */
  readonly diacriticSensitive = input(false, { transform: booleanAttribute });

  protected readonly parts = computed(() =>
    tngHighlightParts(this.text(), this.query(), {
      caseSensitive: this.caseSensitive(),
      diacriticSensitive: this.diacriticSensitive(),
    }),
  );
}
