import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { tngFullDate, tngRelativeTime, TngI18n, tngText, TngTimeValue } from 'tesserang';
import { tngParseMarkdown, tngRenderMarkdown } from '../markdown-editor/markdown-parser';
import { tngUid } from 'tesserang';
import {
  TNG_CHANGELOG_TYPES,
  TngChangelogChange,
  TngChangelogEntry,
  tngChangelogAnchor,
  tngChangelogDate,
  tngChangelogIsNew,
  tngChangelogParseVersion,
  tngChangelogSort,
  TngChangelogType,
} from './changelog-logic';

export * from './changelog-logic';

const GLYPH: Record<TngChangelogType, string> = { added: '+', changed: '↻', deprecated: '!', removed: '×', fixed: '✓', security: '◆' };
const DEFAULT_TYPE_LABELS: Record<TngChangelogType, string> = {
  added: 'Added',
  changed: 'Changed',
  deprecated: 'Deprecated',
  removed: 'Removed',
  fixed: 'Fixed',
  security: 'Security',
};

/** The changes of one type inside a release, ready to show. */
interface Group {
  type: TngChangelogType;
  label: string;
  glyph: string;
  items: TngChangelogChange[];
}

/** One release as shown. */
interface Release {
  key: string;
  id: string;
  entry: TngChangelogEntry;
  groups: Group[];
  count: number;
  summary: string;
  isNew: boolean;
  pre: boolean;
  absolute: string;
  relative: string;
  iso: string | null;
  full: string;
  index: number;
}

/**
 * Renders a string of markdown-lite (bold, italic, code, links, lists) inside the host element with the safe renderer
 * from the Markdown editor: DOM nodes are built from a parsed tree, raw HTML stays visible as text, and links pass a
 * protocol allowlist. Used by `tng-changelog` when `markdown` is on.
 *
 * @example
 * ```html
 * <span [tngChangelogMd]="'Fixed **crash** on `save`'"></span>
 * ```
 */
@Directive({ selector: '[tngChangelogMd]', host: { class: 'tng-cl__md' } })
export class TngChangelogMarkdown {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  /** The markdown text to render. */
  readonly text = input<string>('', { alias: 'tngChangelogMd' });

  constructor() {
    effect(() => {
      const src = this.text() ?? '';
      tngRenderMarkdown(this.doc, tngParseMarkdown(String(src)), this.el.nativeElement);
    });
  }
}

/**
 * A release notes timeline. Entries are sorted newest first by semver, grouped by change type with an icon and a text
 * label, and can be filtered by type, searched, collapsed (older releases start closed), linked to by version, and
 * flagged NEW since a last seen version or date. Change text is plain text unless `markdown` is on (then it goes through
 * the safe markdown renderer). Dates show in absolute and relative form with Intl.
 *
 * @example
 * ```html
 * <tng-changelog [entries]="releases" lastSeen="2.3.0" [collapseAfter]="2" />
 * ```
 */
@Component({
  selector: 'tng-changelog',
  imports: [TngChangelogMarkdown],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './changelog.scss',
  host: { class: 'tng-cl' },
  template: `
    <section class="tng-cl__root" [attr.aria-label]="txt().label">
      @if (searchable() || filterable()) {
        <div class="tng-cl__tools">
          @if (searchable()) {
            <input
              class="tng-cl__search"
              type="search"
              autocomplete="off"
              [value]="query()"
              [attr.aria-label]="txt().searchLabel"
              [placeholder]="txt().searchPlaceholder"
              (input)="query.set($any($event.target).value)"
              (keydown.escape)="query.set('')"
            />
          }
          @if (filterable()) {
            <div class="tng-cl__chips" role="group" [attr.aria-label]="txt().filterLabel">
              @for (t of types; track t) {
                @if (typeCounts()[t]) {
                  <button
                    type="button"
                    class="tng-cl__chip is-{{ t }}"
                    [attr.aria-pressed]="active().has(t)"
                    (click)="toggleType(t)"
                  >
                    <span class="tng-cl__glyph" aria-hidden="true">{{ glyph(t) }}</span>
                    <span>{{ typeLabel(t) }}</span>
                    <span class="tng-cl__chipcount">{{ typeCounts()[t] }}</span>
                  </button>
                }
              }
              @if (active().size || query()) {
                <button type="button" class="tng-cl__clear" (click)="clear()">{{ txt().clearLabel }}</button>
              }
            </div>
          }
        </div>
      }
      <p class="tng-cl__sr" role="status" aria-live="polite">{{ status() }}</p>

      @if (!entries().length) {
        <p class="tng-cl__empty">{{ txt().emptyLabel }}</p>
      } @else if (!releases().length) {
        <div class="tng-cl__empty">
          <p>{{ txt().noMatchLabel }}</p>
          <button type="button" class="tng-cl__clear" (click)="clear()">{{ txt().clearLabel }}</button>
        </div>
      } @else {
        <ol class="tng-cl__list">
          @for (r of releases(); track r.key) {
            <li class="tng-cl__item" [class.is-new]="r.isNew" [class.is-breaking]="!!r.entry.breaking" [id]="r.id">
              <div class="tng-cl__head">
                <h3 class="tng-cl__heading">
                  <button type="button" class="tng-cl__toggle" [attr.aria-expanded]="isOpen(r)" [attr.aria-controls]="uid + '-' + r.key" (click)="toggle(r)">
                    <span class="tng-cl__chev" aria-hidden="true"></span>
                    <span class="tng-cl__version">{{ r.entry.version }}</span>
                    @if (r.entry.title) {
                      <span class="tng-cl__title">{{ r.entry.title }}</span>
                    }
                  </button>
                </h3>
                <span class="tng-cl__badges">
                  @if (r.isNew) {
                    <span class="tng-cl__badge is-new">{{ txt().newLabel }}</span>
                  }
                  @if (r.entry.breaking) {
                    <span class="tng-cl__badge is-breaking">{{ txt().breakingLabel }}</span>
                  }
                  @if (r.pre) {
                    <span class="tng-cl__badge">{{ txt().preReleaseLabel }}</span>
                  }
                </span>
                @if (r.iso) {
                  <time class="tng-cl__date" [attr.datetime]="r.iso" [attr.title]="r.full">{{ dateText(r) }}</time>
                }
                <button type="button" class="tng-cl__copy" [attr.aria-label]="txt().copyLinkLabel + ': ' + r.entry.version" (click)="copy(r)">{{ txt().copyLinkLabel }}</button>
              </div>
              @if (!isOpen(r)) {
                <p class="tng-cl__summary">{{ r.summary }}</p>
              } @else {
                <div class="tng-cl__body" [id]="uid + '-' + r.key">
                  @if (breakingText(r); as b) {
                    <p class="tng-cl__breaking"><strong>{{ txt().breakingLabel }}</strong> @if (markdown()) {<span [tngChangelogMd]="b"></span>} @else { {{ b }} }</p>
                  }
                  @for (g of r.groups; track g.type) {
                    <section class="tng-cl__group is-{{ g.type }}">
                      <h4 class="tng-cl__grouphead">
                        <span class="tng-cl__glyph" aria-hidden="true">{{ g.glyph }}</span>
                        <span>{{ g.label }}</span>
                        <span class="tng-cl__chipcount">{{ g.items.length }}</span>
                      </h4>
                      <ul class="tng-cl__changes">
                        @for (c of g.items; track $index) {
                          <li>
                            @if (markdown()) {
                              <span [tngChangelogMd]="c.text"></span>
                            } @else {
                              {{ c.text }}
                            }
                          </li>
                        }
                      </ul>
                    </section>
                  } @empty {
                    <p class="tng-cl__nochanges">{{ txt().noChangesLabel }}</p>
                  }
                </div>
              }
            </li>
          }
        </ol>
      }
    </section>
  `,
})
export class TngChangelog {
  /** The releases, in any order; they are sorted newest first. */
  readonly entries = input<readonly TngChangelogEntry[]>([]);
  /** The last version (`'2.3.0'`) or date the user has seen; newer releases get a NEW badge. */
  readonly lastSeen = input<TngTimeValue | null>(null);
  /** How many of the newest releases start open; older ones start collapsed. 0 opens every release. */
  readonly collapseAfter = input(3, { transform: numberAttribute });
  /** Renders change text as markdown-lite through the safe renderer instead of plain text. */
  readonly markdown = input(false, { transform: booleanAttribute });
  /** How dates show: absolute (Mar 4, 2026), relative (2 months ago) or both. */
  readonly dateMode = input<'absolute' | 'relative' | 'both'>('both');
  /** Locale for dates and relative times, for example en-GB. */
  readonly locale = input<string | undefined>(undefined);
  /** Shows the search box. */
  readonly searchable = input(true, { transform: booleanAttribute });
  /** Shows the change type filter chips. */
  readonly filterable = input(true, { transform: booleanAttribute });
  /** Prefix of the element id of each release (`release-2-4-0`), used by the copy link buttons and the URL hash. */
  readonly idPrefix = input('release-');
  /** Accessible name of the changelog. */
  readonly label = input('Release notes');
  /** Names of the change types; give only the ones you want to translate. */
  readonly typeLabels = input<Partial<Record<TngChangelogType, string>>>({});
  /** Accessible name of the search box. */
  readonly searchLabel = input('Search releases');
  /** Placeholder of the search box. */
  readonly searchPlaceholder = input('Search versions and changes');
  /** Accessible name of the type filter group. */
  readonly filterLabel = input('Filter by change type');
  /** Label of the button that resets the search and the filters. */
  readonly clearLabel = input('Clear filters');
  /** Text of the badge on releases newer than `lastSeen`. */
  readonly newLabel = input('NEW');
  /** Text of the badge on releases with breaking changes. */
  readonly breakingLabel = input('Breaking');
  /** Text of the badge on pre-releases such as `1.0.0-beta.1`. */
  readonly preReleaseLabel = input('Pre-release');
  /** Label of the copy link button. */
  readonly copyLinkLabel = input('Copy link');
  /** Screen reader text after a link was copied. */
  readonly linkCopiedLabel = input('Link copied');
  /** Screen reader text when copying failed. */
  readonly copyFailedLabel = input('Could not copy the link');
  /** Text shown when there are no releases. */
  readonly emptyLabel = input('No releases yet.');
  /** Text shown when the search and filters match nothing. */
  readonly noMatchLabel = input('No releases match your search.');
  /** Text shown inside a release that lists no changes. */
  readonly noChangesLabel = input('No changes listed.');
  /** Screen reader text for the result count; `{count}` is replaced. */
  readonly matchCountLabel = input('{count} releases shown');

  /** Emits the URL after a release link was copied. */
  readonly linkCopied = output<string>();

  private readonly i18n = inject(TngI18n);

  /** The texts shown, each from its input or the translation layer. */
  protected readonly txt = computed(() => {
    const i = this.i18n;
    return {
      label: tngText(i, 'tng.changelog.label', this.label(), 'Release notes'),
      searchLabel: tngText(i, 'tng.changelog.searchLabel', this.searchLabel(), 'Search releases'),
      searchPlaceholder: tngText(i, 'tng.changelog.searchPlaceholder', this.searchPlaceholder(), 'Search versions and changes'),
      filterLabel: tngText(i, 'tng.changelog.filterLabel', this.filterLabel(), 'Filter by change type'),
      clearLabel: tngText(i, 'tng.changelog.clearLabel', this.clearLabel(), 'Clear filters'),
      newLabel: tngText(i, 'tng.changelog.newLabel', this.newLabel(), 'NEW'),
      breakingLabel: tngText(i, 'tng.changelog.breakingLabel', this.breakingLabel(), 'Breaking'),
      preReleaseLabel: tngText(i, 'tng.changelog.preReleaseLabel', this.preReleaseLabel(), 'Pre-release'),
      copyLinkLabel: tngText(i, 'tng.changelog.copyLinkLabel', this.copyLinkLabel(), 'Copy link'),
      linkCopiedLabel: tngText(i, 'tng.changelog.linkCopiedLabel', this.linkCopiedLabel(), 'Link copied'),
      copyFailedLabel: tngText(i, 'tng.changelog.copyFailedLabel', this.copyFailedLabel(), 'Could not copy the link'),
      emptyLabel: tngText(i, 'tng.changelog.emptyLabel', this.emptyLabel(), 'No releases yet.'),
      noMatchLabel: tngText(i, 'tng.changelog.noMatchLabel', this.noMatchLabel(), 'No releases match your search.'),
      noChangesLabel: tngText(i, 'tng.changelog.noChangesLabel', this.noChangesLabel(), 'No changes listed.'),
      matchCountLabel: tngText(i, 'tng.changelog.matchCountLabel', this.matchCountLabel(), '{count} releases shown'),
    };
  });
  /** Names of the change types: the app's own, else the translation, else English. */
  protected readonly typeTexts = computed<Record<TngChangelogType, string>>(() => {
    const i = this.i18n;
    const own = this.typeLabels();
    const D = DEFAULT_TYPE_LABELS;
    return {
      added: tngText(i, 'tng.changelog.typeLabels.added', own.added, D.added),
      changed: tngText(i, 'tng.changelog.typeLabels.changed', own.changed, D.changed),
      deprecated: tngText(i, 'tng.changelog.typeLabels.deprecated', own.deprecated, D.deprecated),
      removed: tngText(i, 'tng.changelog.typeLabels.removed', own.removed, D.removed),
      fixed: tngText(i, 'tng.changelog.typeLabels.fixed', own.fixed, D.fixed),
      security: tngText(i, 'tng.changelog.typeLabels.security', own.security, D.security),
    };
  });

  protected readonly types = TNG_CHANGELOG_TYPES;
  protected readonly uid = tngUid('tng-cl');
  protected readonly query = signal('');
  protected readonly active = signal<ReadonlySet<TngChangelogType>>(new Set());
  private readonly toggled = signal<ReadonlySet<string>>(new Set());
  private readonly now = signal(Date.now());
  private readonly copied = signal('');
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  private readonly sorted = computed(() => tngChangelogSort(this.entries().filter((e) => !!e && typeof e === 'object')));
  /** Releases that pass the search and filters, each with its keys and grouped changes. */
  protected readonly releases = computed<Release[]>(() => {
    const q = this.query().trim().toLowerCase();
    const types = this.active();
    const seen = this.lastSeen();
    const locale = this.locale();
    const mode = this.dateMode();
    const used = new Map<string, number>();
    const out: Release[] = [];
    this.sorted().forEach((entry, index) => {
      const base = tngChangelogAnchor(String(entry.version ?? ''), this.idPrefix());
      const n = used.get(base) ?? 0;
      used.set(base, n + 1);
      const id = n ? `${base}-${n + 1}` : base;
      const heading = `${entry.version ?? ''} ${entry.title ?? ''}`.toLowerCase();
      const headingHit = !!q && heading.includes(q);
      let changes = (Array.isArray(entry.changes) ? entry.changes : []).filter((c) => !!c && typeof c.text === 'string');
      if (types.size) changes = changes.filter((c) => types.has(c.type));
      if (q && !headingHit) changes = changes.filter((c) => c.text.toLowerCase().includes(q));
      if ((q && !headingHit && !changes.length) || (types.size && !changes.length)) return;
      const groups: Group[] = TNG_CHANGELOG_TYPES.map((type) => ({
        type,
        label: this.typeLabel(type),
        glyph: GLYPH[type],
        items: changes.filter((c) => c.type === type),
      })).filter((g) => g.items.length);
      const d = tngChangelogDate(entry.date);
      out.push({
        key: id,
        id,
        entry,
        groups,
        count: changes.length,
        summary: groups.map((g) => `${g.items.length} ${g.label.toLowerCase()}`).join(', '),
        isNew: tngChangelogIsNew(entry, seen),
        pre: (tngChangelogParseVersion(entry.version)?.pre.length ?? 0) > 0,
        absolute: d ? this.formatAbsolute(d.ms, d.dateOnly, locale) : '',
        relative: d && mode !== 'absolute' ? tngRelativeTime(d.ms, this.now(), locale) : '',
        iso: d ? (d.dateOnly ? new Date(d.ms).toISOString().slice(0, 10) : new Date(d.ms).toISOString()) : null,
        full: d ? (d.dateOnly ? this.formatAbsolute(d.ms, true, locale) : tngFullDate(d.ms, locale)) : '',
        index,
      });
    });
    return out;
  });

  /** How many changes of each type there are over all releases (so a chip is not shown for a type nobody used). */
  protected readonly typeCounts = computed(() => {
    const c: Record<TngChangelogType, number> = { added: 0, changed: 0, fixed: 0, removed: 0, security: 0, deprecated: 0 };
    for (const e of this.entries()) for (const ch of Array.isArray(e?.changes) ? e.changes : []) if (ch && ch.type in c) c[ch.type]++;
    return c;
  });

  protected readonly status = computed(() => {
    if (this.copied()) return this.copied();
    return this.query() || this.active().size ? this.txt().matchCountLabel.replace('{count}', String(this.releases().length)) : '';
  });

  constructor() {
    afterNextRender(() => {
      const t = setInterval(() => this.now.set(Date.now()), 60000);
      this.destroyRef.onDestroy(() => clearInterval(t));
      const win = this.doc.defaultView;
      if (!win) return;
      const open = () => this.openHash(win.location.hash);
      open();
      win.addEventListener('hashchange', open);
      this.destroyRef.onDestroy(() => win.removeEventListener('hashchange', open));
    });
  }

  /** The name of a change type (the default English word or the one from `typeLabels`). */
  protected typeLabel(t: TngChangelogType): string {
    return this.typeTexts()[t];
  }

  protected glyph(t: TngChangelogType): string {
    return GLYPH[t];
  }

  protected toggleType(t: TngChangelogType): void {
    this.active.update((s) => {
      const n = new Set(s);
      if (n.has(t)) n.delete(t);
      else n.add(t);
      return n;
    });
  }

  protected clear(): void {
    this.query.set('');
    this.active.set(new Set());
  }

  /** A release is open when it is among the newest `collapseAfter`, unless the user toggled it; during a search all matches are open. */
  protected isOpen(r: Release): boolean {
    const searching = !!this.query().trim() || this.active().size > 0;
    const byDefault = searching || this.collapseAfter() <= 0 || r.index < this.collapseAfter();
    return this.toggled().has(r.key) ? !byDefault : byDefault;
  }

  protected toggle(r: Release): void {
    this.toggled.update((s) => {
      const n = new Set(s);
      if (n.has(r.key)) n.delete(r.key);
      else n.add(r.key);
      return n;
    });
  }

  protected breakingText(r: Release): string {
    return typeof r.entry.breaking === 'string' ? r.entry.breaking : '';
  }

  protected dateText(r: Release): string {
    const mode = this.dateMode();
    if (mode === 'absolute') return r.absolute;
    if (mode === 'relative') return r.relative || r.absolute;
    return r.relative ? `${r.absolute} · ${r.relative}` : r.absolute;
  }

  /** Copies the link to a release (page address plus `#id`) and announces it. */
  protected async copy(r: Release): Promise<void> {
    const loc = this.doc.defaultView?.location;
    const url = (loc ? loc.href.split('#')[0] : '') + '#' + r.id;
    try {
      await this.doc.defaultView!.navigator.clipboard.writeText(url);
      this.copied.set(this.txt().linkCopiedLabel);
      this.linkCopied.emit(url);
    } catch {
      this.copied.set(this.txt().copyFailedLabel);
    }
    setTimeout(() => this.copied.set(''), 3000);
  }

  private openHash(hash: string): void {
    const id = decodeURIComponent(hash.replace(/^#/, ''));
    const r = id ? this.releases().find((x) => x.id === id) : undefined;
    if (!r) return;
    if (!this.isOpen(r)) this.toggle(r);
    setTimeout(() => this.doc.getElementById(id)?.scrollIntoView?.({ block: 'start' }), 0);
  }

  private formatAbsolute(ms: number, dateOnly: boolean, locale: string | undefined): string {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', ...(dateOnly ? { timeZone: 'UTC' } : {}) }).format(ms);
  }
}
