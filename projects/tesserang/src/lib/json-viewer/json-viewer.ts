import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  tngJsonAdd,
  tngJsonAncestorIds,
  tngJsonContainerIds,
  tngJsonCopyText,
  tngJsonGet,
  tngJsonParseLiteral,
  tngJsonPath,
  tngJsonPathId,
  tngJsonRemove,
  tngJsonRows,
  tngJsonSearch,
  tngJsonSet,
  tngJsonSplit,
  TngJsonPath,
  TngJsonRow,
} from './json-viewer-logic';
import { TngI18n, tngText } from '../i18n/i18n';

export * from './json-viewer-logic';

/** Every text the JSON viewer shows. Pass a partial object to `texts` to translate or reword. Texts with placeholders say which in their own comment. */
export interface TngJsonViewerTexts {
  /** Accessible name of the tree. */
  treeLabel: string;
  /** Placeholder of the search box. */
  search: string;
  /** Accessible name of the search box. */
  searchLabel: string;
  /** Button: go to the next match. */
  next: string;
  /** Button: go to the previous match. */
  previous: string;
  /** Button: expand every node. */
  expandAll: string;
  /** Button: collapse every node. */
  collapseAll: string;
  /** Button: copy a value. */
  copyValue: string;
  /** Button: copy the path of a value. */
  copyPath: string;
  /** Announced after a value was copied. */
  copiedValue: string;
  /** Announced after a path was copied. */
  copiedPath: string;
  /** Announced when copying failed. */
  copyFailed: string;
  /** Position in the search results. Placeholders: `{current}` (1-based) and `{total}`. */
  matchCount: string;
  /** Shown when the search finds nothing. */
  noMatches: string;
  /** Shown when more matches exist than are listed. */
  limited: string;
  /** Shown when there is no data. */
  empty: string;
  /** Summary of a collapsed object. Placeholder: `{n}` (number of keys). */
  keys: string;
  /** Summary of a collapsed array. Placeholder: `{n}` (number of items). */
  items: string;
  /** Button: edit a value. */
  edit: string;
  /** Button: remove an entry. */
  remove: string;
  /** Button: add an entry. */
  add: string;
  /** Announced after an entry was removed. */
  removed: string;
  /** Announced after an entry was added. */
  added: string;
  /** Announced after a value was changed. */
  updated: string;
  /** Label and placeholder of the key field when adding. */
  keyLabel: string;
  /** Label and placeholder of the value field (the value is typed as JSON). */
  valueLabel: string;
  /** Button: confirm adding. */
  confirmAdd: string;
  /** Button: cancel editing. */
  cancel: string;
  /** Error for a value that is not JSON. Placeholder: `{error}` (the parser message). */
  invalidJson: string;
  /** Error when the key already exists. */
  duplicateKey: string;
  /** Error when the key is not allowed. */
  badKey: string;
  /** Error when the value field is empty. */
  emptyValue: string;
}

/** English defaults of {@link TngJsonViewerTexts}. */
export const TNG_JSON_VIEWER_TEXTS: TngJsonViewerTexts = {
  treeLabel: 'JSON tree',
  search: 'Search',
  searchLabel: 'Search keys and values',
  next: 'Next match',
  previous: 'Previous match',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  copyValue: 'Copy value',
  copyPath: 'Copy path',
  copiedValue: 'Value copied',
  copiedPath: 'Path copied',
  copyFailed: 'Copy failed',
  matchCount: '{current} of {total}',
  noMatches: 'No matches',
  limited: 'Results limited',
  empty: 'Nothing to show',
  keys: '{n} keys',
  items: '{n} items',
  edit: 'Edit value',
  remove: 'Remove',
  add: 'Add',
  removed: 'Removed',
  added: 'Added',
  updated: 'Value updated',
  keyLabel: 'Key',
  valueLabel: 'Value as JSON',
  confirmAdd: 'Add',
  cancel: 'Cancel',
  invalidJson: 'Not valid JSON: {error}',
  duplicateKey: 'That key already exists',
  badKey: 'That key is not allowed',
  emptyValue: 'Enter a JSON value, for example "text", 12 or true',
};

/** What changed when the user edits the tree. */
export interface TngJsonEdit {
  /** Kind of change. */
  action: 'update' | 'add' | 'remove';
  /** Location that changed. */
  path: TngJsonPath;
}

/** What was copied. */
export interface TngJsonCopy {
  /** Whether the value or its path was copied. */
  kind: 'value' | 'path';
  /** The text that went to the clipboard. */
  text: string;
}

type Row = TngJsonRow & { index: number };

const fmt = (t: string, p: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(p[k] ?? ''));

/**
 * A collapsible JSON tree with type-coloured values, search, copy value and path, keyboard navigation and an optional edit mode.
 * Only the rows in view are in the DOM, so documents of tens of thousands of nodes stay fast.
 *
 * @example
 * ```html
 * <tng-json-viewer [(value)]="doc" [editable]="true" [expandDepth]="2" />
 * ```
 */
@Component({
  selector: 'tng-json-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './json-viewer.scss',
  host: { class: 'tng-json' },
  template: `
    @if (showToolbar()) {
      <div class="tng-json__bar">
        @if (searchable()) {
          <div class="tng-json__search">
            <input
              type="search"
              class="tng-json__search-input"
              [placeholder]="t().search"
              [attr.aria-label]="t().searchLabel"
              [value]="query()"
              (input)="setQuery($any($event.target).value)"
              (keydown)="onSearchKey($event)"
            />
            @if (query()) {
              <span class="tng-json__count">{{ matchLabel() }}</span>
              <button type="button" class="tng-json__btn" [attr.aria-label]="t().previous" [title]="t().previous" [disabled]="!matches().ids.length" (click)="step(-1)">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
              </button>
              <button type="button" class="tng-json__btn" [attr.aria-label]="t().next" [title]="t().next" [disabled]="!matches().ids.length" (click)="step(1)">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
              </button>
            }
          </div>
        }
        <div class="tng-json__bar-actions">
          <button type="button" class="tng-json__btn tng-json__btn--text" (click)="expandAll()">{{ t().expandAll }}</button>
          <button type="button" class="tng-json__btn tng-json__btn--text" (click)="collapseAll()">{{ t().collapseAll }}</button>
        </div>
      </div>
    }
    <div
      #viewport
      class="tng-json__viewport"
      role="tree"
      [attr.aria-label]="ariaLabel() || t().treeLabel"
      [style.max-height]="height()"
      [attr.tabindex]="tabStopRendered() ? null : 0"
      (scroll)="onScroll()"
      (focus)="onViewportFocus($event)"
    >
      @if (rows().length === 0) {
        <p class="tng-json__empty">{{ t().empty }}</p>
      } @else {
        <div class="tng-json__sizer" [style.height.px]="rows().length * rowHeight()">
          @for (r of visible(); track r.id) {
            @if (r.kind === 'node') {
              <div
                class="tng-json__row"
                role="treeitem"
                [class.tng-json__row--active]="r.id === active()"
                [class.tng-json__row--match]="matchSet().has(r.id)"
                [class.tng-json__row--current]="r.id === currentId()"
                [attr.data-rid]="r.id"
                [attr.aria-level]="r.depth + 1"
                [attr.aria-expanded]="r.expandable ? r.open : null"
                [attr.aria-setsize]="r.size"
                [attr.aria-posinset]="r.pos"
                [attr.aria-selected]="r.id === active()"
                [attr.tabindex]="r.id === tabStop() ? 0 : -1"
                [style.top.px]="r.index * rowHeight()"
                [style.height.px]="rowHeight()"
                [style.padding-inline-start.rem]="0.35 + r.depth * 1.15"
                (click)="select(r)"
                (dblclick)="onDouble(r)"
                (keydown)="onKey($event, r)"
              >
                <span class="tng-json__toggle" [class.tng-json__toggle--open]="r.open" aria-hidden="true" (click)="toggleClick($event, r)">
                  @if (r.expandable) {
                    <svg viewBox="0 0 16 16"><path d="M6 3.5l5 4.5-5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  }
                </span>
                @if (r.key !== null) {
                  <span class="tng-json__key" [class.tng-json__key--index]="isIndex(r.key)">
                    @for (p of split(String(r.key)); track $index) {
                      @if (p.hit) { <mark class="tng-json__mark">{{ p.t }}</mark> } @else { {{ p.t }} }
                    }
                  </span>
                  <span class="tng-json__colon" aria-hidden="true">:</span>
                }
                @if (editing()?.id === r.id) {
                  <input
                    class="tng-json__edit"
                    data-edit
                    [value]="editing()!.text"
                    [attr.aria-label]="t().valueLabel"
                    [attr.aria-invalid]="editing()!.error ? true : null"
                    (input)="editInput($any($event.target).value)"
                    (keydown)="onEditKey($event)"
                    (click)="$event.stopPropagation()"
                  />
                  @if (editing()!.error) { <span class="tng-json__error" role="alert">{{ editing()!.error }}</span> }
                } @else {
                  <span class="tng-json__value tng-json__value--{{ r.type }}" [attr.title]="r.type === 'object' || r.type === 'array' ? null : r.text">
                    @for (p of split(r.text); track $index) {
                      @if (p.hit) { <mark class="tng-json__mark">{{ p.t }}</mark> } @else { {{ p.t }} }
                    }
                  </span>
                }
                <span class="tng-json__actions" (click)="$event.stopPropagation()">
                  <button type="button" tabindex="-1" class="tng-json__btn tng-json__btn--mini" [attr.aria-label]="t().copyValue" [title]="t().copyValue + ' (c)'" (click)="copy(r, 'value')">
                    <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4" /><path d="M10.5 3.5v-.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" fill="none" stroke="currentColor" stroke-width="1.4" /></svg>
                  </button>
                  <button type="button" tabindex="-1" class="tng-json__btn tng-json__btn--mini tng-json__btn--path" [attr.aria-label]="t().copyPath" [title]="t().copyPath + ' (p)'" (click)="copy(r, 'path')">$</button>
                  @if (editable()) {
                    @if (r.type === 'object' || r.type === 'array') {
                      <button type="button" tabindex="-1" class="tng-json__btn tng-json__btn--mini" [attr.aria-label]="t().add" [title]="t().add" (click)="startAdd(r)">+</button>
                    } @else {
                      <button type="button" tabindex="-1" class="tng-json__btn tng-json__btn--mini" [attr.aria-label]="t().edit" [title]="t().edit + ' (F2)'" (click)="startEdit(r)">
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13l.6-3L11 2.6 13.4 5 6 12.4 3 13z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" /></svg>
                      </button>
                    }
                    @if (r.depth > 0) {
                      <button type="button" tabindex="-1" class="tng-json__btn tng-json__btn--mini tng-json__btn--danger" [attr.aria-label]="t().remove" [title]="t().remove + ' (Delete)'" (click)="removeRow(r)">&times;</button>
                    }
                  }
                </span>
              </div>
            } @else {
              <div
                class="tng-json__row tng-json__row--add"
                role="treeitem"
                [attr.aria-level]="r.depth + 1"
                [attr.aria-setsize]="r.size"
                [attr.aria-posinset]="r.pos"
                tabindex="-1"
                [attr.data-rid]="r.id"
                [style.top.px]="r.index * rowHeight()"
                [style.height.px]="rowHeight()"
                [style.padding-inline-start.rem]="0.35 + r.depth * 1.15"
                (keydown)="onAddKey($event)"
              >
                @if (addIsObject()) {
                  <input class="tng-json__edit tng-json__edit--key" data-add-key [placeholder]="t().keyLabel" [attr.aria-label]="t().keyLabel" [value]="adding()!.key" (input)="addInput('key', $any($event.target).value)" />
                }
                <input class="tng-json__edit" data-add-value [placeholder]="t().valueLabel" [attr.aria-label]="t().valueLabel" [value]="adding()!.text" (input)="addInput('text', $any($event.target).value)" />
                <button type="button" class="tng-json__btn tng-json__btn--text" (click)="commitAdd()">{{ t().confirmAdd }}</button>
                <button type="button" class="tng-json__btn tng-json__btn--text" (click)="cancelAdd()">{{ t().cancel }}</button>
                @if (adding()!.error) { <span class="tng-json__error" role="alert">{{ adding()!.error }}</span> }
              </div>
            }
          }
        </div>
      }
    </div>
    <div class="tng-json__sr" role="status" aria-live="polite">{{ announcement() }}</div>
  `,
})
export class TngJsonViewer {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  protected readonly String = String;
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');

  /** The JSON value to show. Two-way: edits made in edit mode are written back as a new value. */
  readonly value = model<unknown>(undefined);
  /** Lets the user edit scalar values and add or remove entries. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** How many levels are open when a new value arrives (1 opens only the root). */
  readonly expandDepth = input(1, { transform: numberAttribute });
  /** Containers deeper than this cannot be opened, which also bounds "expand all" on hostile or self-referencing values. */
  readonly maxDepth = input(100, { transform: numberAttribute });
  /** Shows the search box. */
  readonly searchable = input(true, { transform: booleanAttribute });
  /** Shows the toolbar with search and expand/collapse buttons. */
  readonly showToolbar = input(true, { transform: booleanAttribute });
  /** Match case when searching. */
  readonly caseSensitive = input(false, { transform: booleanAttribute });
  /** Maximum height of the tree (any CSS length); the tree scrolls inside it. */
  readonly height = input('24rem');
  /** Height of one row in pixels. */
  readonly rowHeight = input(26, { transform: numberAttribute });
  /** Accessible name of the tree. */
  readonly ariaLabel = input<string>();
  /** Overrides any of the texts the viewer shows. */
  readonly texts = input<Partial<TngJsonViewerTexts>>({});

  /** Emits after text was copied (value or path). */
  readonly copied = output<TngJsonCopy>();
  /** Emits after an edit, an added entry or a removed entry. */
  readonly edited = output<TngJsonEdit>();

  protected readonly t = computed<TngJsonViewerTexts>(() => {
    const own = this.texts() ?? {};
    const out = { ...TNG_JSON_VIEWER_TEXTS };
    for (const k of Object.keys(TNG_JSON_VIEWER_TEXTS) as (keyof TngJsonViewerTexts)[]) {
      out[k] = tngText(this.i18n, 'tng.jsonViewer.texts.' + k, own[k], TNG_JSON_VIEWER_TEXTS[k]);
    }
    return out;
  });
  protected readonly open = signal<ReadonlySet<string>>(new Set());
  protected readonly query = signal('');
  protected readonly matchIdx = signal(0);
  protected readonly active = signal<string | null>(null);
  protected readonly announcement = signal('');
  protected readonly editing = signal<{ id: string; path: TngJsonPath; text: string; error: string } | null>(null);
  protected readonly adding = signal<{ id: string; path: TngJsonPath; key: string; text: string; error: string; isObject: boolean } | null>(null);
  private readonly scrollTop = signal(0);
  private readonly viewH = signal(600);
  private ownValue: unknown = Symbol('none');

  protected readonly rows = computed<Row[]>(() => {
    const t = this.t();
    const a = this.adding();
    if (this.value() === undefined) return [];
    const list =tngJsonRows(this.value(), {
      open: this.open(),
      maxDepth: Math.max(0, this.maxDepth()),
      adding: a?.id ?? null,
      summary: (type, n) => fmt(type === 'array' ? t.items : t.keys, { n }),
    }) as Row[];
    for (let i = 0; i < list.length; i++) list[i].index = i;
    return list;
  });
  private readonly indexById = computed(() => {
    const m = new Map<string, number>();
    for (const r of this.rows()) m.set(r.id, r.index);
    return m;
  });
  private readonly range = computed(() => {
    const rh = Math.max(8, this.rowHeight());
    const n = this.rows().length;
    const start = Math.max(0, Math.floor(this.scrollTop() / rh) - 8);
    const end = Math.min(n, Math.ceil((this.scrollTop() + this.viewH()) / rh) + 8);
    return { start, end };
  });
  protected readonly visible = computed(() => {
    const { start, end } = this.range();
    return this.rows().slice(start, end);
  });
  protected readonly tabStop = computed(() => {
    const a = this.active();
    if (a !== null && this.indexById().has(a)) return a;
    return this.rows()[0]?.id ?? null;
  });
  protected readonly tabStopRendered = computed(() => {
    const id = this.tabStop();
    if (id === null) return true;
    const i = this.indexById().get(id) ?? -1;
    const { start, end } = this.range();
    return i >= start && i < end;
  });

  protected readonly matches = computed(() => tngJsonSearch(this.value(), this.query(), { caseSensitive: this.caseSensitive(), maxDepth: this.maxDepth() }));
  protected readonly matchSet = computed(() => new Set(this.matches().ids));
  protected readonly currentId = computed(() => (this.query() ? (this.matches().ids[this.matchIdx()] ?? null) : null));
  protected readonly matchLabel = computed(() => {
    const m = this.matches();
    const t = this.t();
    if (m.ids.length === 0) return t.noMatches;
    return fmt(t.matchCount, { current: this.matchIdx() + 1, total: m.ids.length }) + (m.truncated ? ' +' : '');
  });
  protected readonly addIsObject = computed(() => !!this.adding()?.isObject);

  constructor() {
    effect(() => {
      const v = this.value();
      const depth = this.expandDepth();
      untracked(() => {
        if (v === this.ownValue) return;
        this.open.set(tngJsonContainerIds(v, Math.min(depth, this.maxDepth())).ids);
        this.active.set(null);
        this.editing.set(null);
        this.adding.set(null);
      });
    });
    afterNextRender(() => {
      const el = this.viewport().nativeElement;
      this.measure();
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => this.measure());
        ro.observe(el);
        this.destroyRef.onDestroy(() => ro.disconnect());
      }
    });
  }

  private measure(): void {
    const el = this.viewport().nativeElement;
    if (el.clientHeight > 0) this.viewH.set(el.clientHeight);
    this.scrollTop.set(el.scrollTop);
  }

  protected onScroll(): void {
    this.scrollTop.set(this.viewport().nativeElement.scrollTop);
  }

  protected isIndex(k: string | number): boolean {
    return typeof k === 'number';
  }

  protected split(text: string): { t: string; hit: boolean }[] {
    return tngJsonSplit(text, this.query(), this.caseSensitive());
  }

  private say(text: string): void {
    this.announcement.set('');
    queueMicrotask(() => this.announcement.set(text));
  }

  // ---- open / close ----

  /** Opens or closes the container of a row. */
  protected toggle(r: TngJsonRow): void {
    if (!r.expandable) return;
    const next = new Set(this.open());
    if (r.open) next.delete(r.id);
    else next.add(r.id);
    this.open.set(next);
  }

  protected toggleClick(e: Event, r: TngJsonRow): void {
    e.stopPropagation();
    this.active.set(r.id);
    this.toggle(r);
  }

  /** Opens every container (up to `maxDepth` and an internal node limit). */
  expandAll(): void {
    const res = tngJsonContainerIds(this.value(), Math.max(0, this.maxDepth()));
    this.open.set(res.ids);
    if (res.truncated) this.say(this.t().limited);
  }

  /** Closes every container except the root. */
  collapseAll(): void {
    const root = tngJsonPathId([]);
    this.open.set(this.rows().length && this.rows()[0].expandable ? new Set([root]) : new Set());
    this.scrollToIndex(0);
    this.active.set(root);
  }

  // ---- search ----

  protected setQuery(q: string): void {
    this.query.set(q);
    this.matchIdx.set(0);
    if (q) this.goto(0, false);
  }

  protected onSearchKey(e: KeyboardEvent): void {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.step(e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape' && this.query()) {
      e.preventDefault();
      this.setQuery('');
      (e.target as HTMLInputElement).value = '';
    }
  }

  /** Jumps to the next (1) or previous (-1) search match, opening its parents. */
  step(dir: 1 | -1): void {
    const n = this.matches().ids.length;
    if (!n) return;
    this.goto((this.matchIdx() + dir + n) % n, true);
  }

  private goto(i: number, announce: boolean): void {
    const m = this.matches();
    const id = m.ids[i];
    if (id === undefined) return;
    this.matchIdx.set(i);
    const anc = tngJsonAncestorIds([m.paths[i]]);
    const cur = this.open();
    let missing = false;
    for (const a of anc) if (!cur.has(a)) missing = true;
    if (missing) this.open.set(new Set([...cur, ...anc]));
    this.active.set(id);
    const idx = this.indexById().get(id);
    if (idx !== undefined) this.scrollToIndex(idx);
    if (announce) this.say(this.matchLabel());
  }

  // ---- selection and keyboard ----

  protected select(r: TngJsonRow): void {
    this.active.set(r.id);
  }

  protected onDouble(r: TngJsonRow): void {
    if (r.expandable) this.toggle(r);
    else if (this.editable() && r.type !== 'object' && r.type !== 'array') this.startEdit(r);
  }

  protected onViewportFocus(e: FocusEvent): void {
    if (e.target !== this.viewport().nativeElement) return;
    const id = this.tabStop();
    if (id !== null) this.activate(id);
  }

  private scrollToIndex(i: number): void {
    const el = this.viewport().nativeElement;
    const rh = Math.max(8, this.rowHeight());
    const h = el.clientHeight || this.viewH();
    if (i * rh < el.scrollTop) el.scrollTop = i * rh;
    else if ((i + 1) * rh > el.scrollTop + h) el.scrollTop = (i + 1) * rh - h;
    this.scrollTop.set(el.scrollTop);
  }

  private activate(id: string): void {
    this.active.set(id);
    const idx = this.indexById().get(id);
    if (idx !== undefined) this.scrollToIndex(idx);
    afterNextRender(() => this.rowEl(id)?.focus({ preventScroll: true }), { injector: this.injector });
  }

  private rowEl(id: string): HTMLElement | undefined {
    const all = this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-json__row');
    for (let i = 0; i < all.length; i++) if (all[i].dataset['rid'] === id) return all[i];
    return undefined;
  }

  private moveTo(index: number): void {
    const rows = this.rows();
    if (!rows.length) return;
    const i = Math.max(0, Math.min(rows.length - 1, index));
    this.activate(rows[i].id);
  }

  protected onKey(e: KeyboardEvent, r: Row): void {
    if (e.target !== e.currentTarget) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const page = Math.max(1, Math.floor((this.viewport().nativeElement.clientHeight || this.viewH()) / Math.max(8, this.rowHeight())) - 1);
    const scalar = r.type !== 'object' && r.type !== 'array';
    let handled = true;
    switch (e.key) {
      case 'ArrowDown':
        this.moveTo(r.index + 1);
        break;
      case 'ArrowUp':
        this.moveTo(r.index - 1);
        break;
      case 'Home':
        this.moveTo(0);
        break;
      case 'End':
        this.moveTo(this.rows().length - 1);
        break;
      case 'PageDown':
        this.moveTo(r.index + page);
        break;
      case 'PageUp':
        this.moveTo(r.index - page);
        break;
      case 'ArrowRight':
        if (r.expandable && !r.open) this.toggle(r);
        else if (r.open) this.moveTo(r.index + 1);
        break;
      case 'ArrowLeft':
        if (r.open) this.toggle(r);
        else if (r.parentIndex >= 0) this.moveTo(r.parentIndex);
        break;
      case 'Enter':
      case ' ':
        if (r.expandable) this.toggle(r);
        else if (this.editable() && scalar && e.key === 'Enter') this.startEdit(r);
        break;
      case 'F2':
        if (this.editable() && scalar) this.startEdit(r);
        break;
      case '*':
        this.expandSiblings(r);
        break;
      case 'c':
        this.copy(r, 'value');
        break;
      case 'p':
        this.copy(r, 'path');
        break;
      case 'Delete':
        if (this.editable() && r.depth > 0) this.removeRow(r);
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  }

  private expandSiblings(r: TngJsonRow): void {
    const next = new Set(this.open());
    if (r.depth === 0) {
      next.add(r.id);
    } else {
      const parentPath = r.path.slice(0, -1);
      const parent = tngJsonGet(this.value(), parentPath) as any;
      const keys = Array.isArray(parent) ? parent.map((_: unknown, i: number) => i) : Object.keys(parent ?? {});
      for (const k of keys) {
        const child = parent[k];
        if (child !== null && typeof child === 'object') next.add(tngJsonPathId([...parentPath, k]));
      }
    }
    this.open.set(next);
  }

  // ---- copy ----

  protected async copy(r: TngJsonRow, kind: 'value' | 'path'): Promise<void> {
    const text = kind === 'path' ? tngJsonPath(r.path) : tngJsonCopyText(tngJsonGet(this.value(), r.path));
    const ok = await writeClipboard(text);
    this.say(ok ? (kind === 'path' ? this.t().copiedPath : this.t().copiedValue) : this.t().copyFailed);
    if (ok) this.copied.emit({ kind, text });
  }

  // ---- editing ----

  private commit(root: unknown): void {
    this.ownValue = root;
    this.value.set(root);
  }

  protected startEdit(r: TngJsonRow): void {
    if (!this.editable()) return;
    const v = tngJsonGet(this.value(), r.path);
    let text = '';
    try {
      text = typeof v === 'string' ? JSON.stringify(v) : String(v);
    } catch {
      text = '';
    }
    this.active.set(r.id);
    this.editing.set({ id: r.id, path: r.path, text, error: '' });
    this.focusSoon('[data-edit]');
  }

  protected editInput(text: string): void {
    const e = this.editing();
    if (e) this.editing.set({ ...e, text, error: '' });
  }

  protected onEditKey(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      this.commitEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const id = this.editing()?.id;
      this.editing.set(null);
      if (id) this.activate(id);
    }
  }

  private parseInput(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
    if (text.trim() === '') return { ok: false, error: this.t().emptyValue };
    const res = tngJsonParseLiteral(text);
    if (!res.ok) return { ok: false, error: fmt(this.t().invalidJson, { error: res.error }) };
    return res;
  }

  private commitEdit(): void {
    const e = this.editing();
    if (!e) return;
    const res = this.parseInput(e.text);
    if (!res.ok) {
      this.editing.set({ ...e, error: res.error });
      return;
    }
    this.commit(tngJsonSet(this.value(), e.path, res.value));
    this.editing.set(null);
    this.edited.emit({ action: 'update', path: e.path });
    this.say(this.t().updated);
    this.activate(e.id);
  }

  protected removeRow(r: TngJsonRow): void {
    if (!this.editable() || r.depth === 0) return;
    const parent = r.parentIndex >= 0 ? this.rows()[r.parentIndex] : undefined;
    this.commit(tngJsonRemove(this.value(), r.path));
    this.edited.emit({ action: 'remove', path: r.path });
    this.say(this.t().removed);
    if (parent) this.activate(parent.id);
  }

  protected startAdd(r: TngJsonRow): void {
    if (!this.editable()) return;
    const next = new Set(this.open());
    next.add(r.id);
    this.open.set(next);
    this.active.set(r.id);
    this.adding.set({ id: r.id, path: r.path, key: '', text: '', error: '', isObject: r.type === 'object' });
    this.focusSoon(r.type === 'object' ? '[data-add-key]' : '[data-add-value]');
  }

  protected addInput(field: 'key' | 'text', v: string): void {
    const a = this.adding();
    if (a) this.adding.set({ ...a, [field]: v, error: '' });
  }

  protected onAddKey(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
      e.preventDefault();
      this.commitAdd();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.cancelAdd();
    }
  }

  protected cancelAdd(): void {
    const a = this.adding();
    this.adding.set(null);
    if (a) this.activate(a.id);
  }

  protected commitAdd(): void {
    const a = this.adding();
    if (!a) return;
    const res = this.parseInput(a.text);
    if (!res.ok) {
      this.adding.set({ ...a, error: res.error });
      return;
    }
    const out = tngJsonAdd(this.value(), a.path, a.key, res.value);
    if (!out.ok) {
      const t = this.t();
      this.adding.set({ ...a, error: out.error === 'duplicate' ? t.duplicateKey : out.error === 'badKey' ? t.badKey : t.emptyValue });
      return;
    }
    this.commit(out.root);
    this.adding.set(null);
    this.edited.emit({ action: 'add', path: out.path });
    this.say(this.t().added);
    const id = tngJsonPathId(out.path);
    afterNextRender(() => this.activate(id), { injector: this.injector });
  }

  private focusSoon(selector: string): void {
    afterNextRender(
      () => {
        const el = this.host.nativeElement.querySelector<HTMLInputElement>(selector);
        el?.focus({ preventScroll: true });
        el?.select?.();
      },
      { injector: this.injector },
    );
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  if (typeof document === 'undefined') return false;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
