import { NgTemplateOutlet } from '@angular/common';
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
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TngColorPicker, TngI18n, tngText } from 'tesserang';
import { TngInputNumber } from 'tesserang';
import { TngInputText } from 'tesserang';
import { tngUid } from 'tesserang';
import { TngSegmented } from 'tesserang';
import { TngSelect } from 'tesserang';
import { TngSlider } from 'tesserang';
import { TngTextarea } from 'tesserang';
import { TngToggleSwitch } from 'tesserang';
import { TngEmailExportOptions, tngEmailCleanSettings, tngEmailSafeUrl, tngEmailToHtml, tngEmailToText } from './email-export';
import {
  TNG_EMAIL_BLOCK_FIELDS,
  TNG_EMAIL_BLOCK_ICONS,
  TNG_EMAIL_DEFAULT_LABELS,
  TNG_EMAIL_PLATFORM_ICONS,
  TNG_EMAIL_SETTINGS_FIELDS,
  TngEmailField,
  TngEmailLabelKey,
  TngEmailLabels,
} from './email-fields';
import { TngEmailLintIssue, tngEmailLint } from './email-lint';
import { TngEmailMergeMenu } from './email-merge-menu';
import {
  TNG_EMAIL_PALETTE_TYPES,
  TNG_EMAIL_PLATFORMS,
  TngEmailBlock,
  TngEmailBlockType,
  TngEmailDesign,
  TngEmailHistory,
  TngEmailMergeTag,
  TngEmailRichBlock,
  TngEmailSegment,
  tngBool,
  tngEmailCreateBlock,
  tngEmailDropIndex,
  tngEmailDuplicate,
  tngEmailEmptyDesign,
  tngEmailFind,
  tngEmailFlatten,
  tngEmailInsert,
  tngEmailMove,
  tngEmailMoveBy,
  tngEmailNormalizeRich,
  tngEmailNormalize,
  tngEmailRemove,
  tngEmailRichText,
  tngEmailSegments,
  tngEmailSetColumnCount,
  tngEmailUpdateProps,
  tngEmailUpdateSettings,
  tngNum,
  tngStr,
} from './email-model';
import { TngEmailRichEditor } from './email-rich-editor';

/** Result of an export: the HTML document and its plain-text alternative. */
export interface TngEmailExport {
  /** Email-client-safe HTML. */
  html: string;
  /** Plain-text alternative. */
  text: string;
}

interface DragSession {
  kind: 'palette' | 'block';
  type: TngEmailBlockType;
  id: string | null;
  pointerId: number;
  startX: number;
  startY: number;
  active: boolean;
}

interface DropTarget {
  parentId: string | null;
  index: number;
  top: number;
  left: number;
  width: number;
}

const SWATCHES = ['#111827', '#1f2937', '#ffffff', '#f1f5f9', '#2563eb', '#0d9488', '#dc2626', '#f59e0b', '#16a34a', '#7c3aed'];

/**
 * A drag-and-drop email designer that outputs email-safe HTML.
 *
 * The design is plain JSON (`settings` plus a tree of `blocks`); `toHtml()` and `toText()` turn it into a table based,
 * inline-styled HTML email and a plain-text alternative. It never sends anything and makes no network requests.
 * Text is stored as structured data and there is deliberately no raw HTML block, so a design cannot carry script or
 * unreviewed markup into an email.
 *
 * @example
 * ```html
 * <tng-email-builder [(design)]="design" [mergeTags]="tags" (exported)="save($event)" />
 * ```
 */
@Component({
  selector: 'tng-email-builder',
  imports: [
    NgTemplateOutlet,
    FormsModule,
    TngColorPicker,
    TngEmailMergeMenu,
    TngEmailRichEditor,
    TngInputNumber,
    TngInputText,
    TngSegmented,
    TngSelect,
    TngSlider,
    TngTextarea,
    TngToggleSwitch,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './email-builder.html',
  styleUrl: './email-builder.scss',
  host: {
    class: 'tng-eb-host',
    '[class.is-dragging]': 'dragging()',
    '(keydown)': 'onHostKey($event)',
  },
})
export class TngEmailBuilder {
  private readonly injector = inject(Injector);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly history = new TngEmailHistory<TngEmailDesign>(100);
  private lastCommitted: TngEmailDesign | null = null;
  private session: DragSession | null = null;
  private suppressClick = false;
  private flip = false;
  private measureTimer: ReturnType<typeof setTimeout> | undefined;
  private cleanupDrag: (() => void) | null = null;
  protected readonly uid = tngUid('tng-eb');

  /** The email design (JSON). Two-way bindable. */
  readonly design = model<TngEmailDesign>(tngEmailEmptyDesign());
  /** Id of the selected block, or null when the email settings are shown. Two-way bindable. */
  readonly selectedId = model<string | null>(null);
  /** `edit` shows the designer, `preview` shows the rendered email. Two-way bindable. */
  readonly mode = model<'edit' | 'preview'>('edit');
  /** Preview frame: full width or a 375px phone. Two-way bindable. */
  readonly device = model<'desktop' | 'mobile'>('desktop');
  /** Simulated colour scheme of the preview. Two-way bindable. */
  readonly scheme = model<'light' | 'dark'>('light');
  /** Merge tags offered in text fields; the preview replaces them with their `sample`. */
  readonly mergeTags = input<readonly TngEmailMergeTag[]>([]);
  /** Show only the preview (no palette, panels or editing). */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Block types offered in the palette. */
  readonly palette = input<readonly TngEmailBlockType[]>(TNG_EMAIL_PALETTE_TYPES);
  /** Maximum number of undo steps kept. */
  readonly historyLimit = input(100, { transform: numberAttribute });
  /** Shows the Export button in the toolbar. */
  readonly showExport = input(true, { transform: booleanAttribute });
  /** Accessible name of the whole editor. */
  readonly ariaLabel = input('Email builder');
  /** Texts of the editor; any key left out keeps its English default. */
  readonly labels = input<TngEmailLabels>({});

  /** Emits the block that was selected (or null when the selection was cleared). */
  readonly blockSelect = output<TngEmailBlock | null>();
  /** Emits the HTML and plain text when the Export button is used or `exportNow()` is called. */
  readonly exported = output<TngEmailExport>();

  protected readonly tab = signal<'blocks' | 'design' | 'checks'>('design');
  protected readonly live = signal('');
  protected readonly histVersion = signal(0);
  protected readonly dragging = signal(false);
  protected readonly dragId = signal<string | null>(null);
  protected readonly ghost = signal<{ x: number; y: number; label: string }>({ x: 0, y: 0, label: '' });
  protected readonly drop = signal<DropTarget | null>(null);
  protected readonly frameHeight = signal(640);
  protected readonly swatches = SWATCHES;

  private readonly i18n = inject(TngI18n);
  protected readonly L = computed<Record<string, string>>(() => {
    const user = this.labels() as Record<string, string | undefined>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(TNG_EMAIL_DEFAULT_LABELS as Record<string, string>)) out[k] = tngText(this.i18n, 'tng.emailBuilder.labels.' + k, user[k], v);
    for (const [k, v] of Object.entries(user)) if (!(k in out) && v != null) out[k] = v;
    return out;
  });
  /** Settings with every value coerced to a safe one, used to paint the canvas. */
  /** The bound design, made safe to render (a null or malformed value becomes an empty design). */
  private readonly dsg = computed(() => tngEmailNormalize(this.design()));
  protected readonly cs = computed(() => tngEmailCleanSettings(this.dsg().settings));
  protected readonly effectiveMode = computed(() => (this.readonly() ? 'preview' : this.mode()));
  protected readonly selected = computed(() => tngEmailFind(this.dsg(), this.selectedId()));
  protected readonly issues = computed<TngEmailLintIssue[]>(() => tngEmailLint(this.dsg(), { mergeTags: this.mergeTags() }));
  protected readonly flat = computed(() => tngEmailFlatten(this.dsg()));
  protected readonly tabStop = computed(() => {
    const id = this.selectedId();
    const flat = this.flat();
    return id && flat.includes(id) ? id : (flat[0] ?? null);
  });
  /** True when there is something to undo. */
  readonly canUndo = computed(() => (this.histVersion(), this.history.undoCount > 0));
  /** True when there is something to redo. */
  readonly canRedo = computed(() => (this.histVersion(), this.history.redoCount > 0));
  protected readonly previewHtml = computed<SafeHtml | null>(() => {
    if (this.effectiveMode() !== 'preview') return null;
    const html = tngEmailToHtml(this.dsg(), { mergeMode: 'sample', mergeTags: this.mergeTags(), forceDark: this.scheme() === 'dark' });
    // The exporter escapes all text and attributes, allowlists URLs and emits no script, and the frame is sandboxed
    // without `allow-scripts`, so the document is safe to show in the frame.
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });
  protected readonly panelFields = computed<TngEmailField[]>(() => {
    const sel = this.selected();
    return sel ? TNG_EMAIL_BLOCK_FIELDS[sel.block.type] : TNG_EMAIL_SETTINGS_FIELDS;
  });
  protected readonly alignOptions = computed(() => [
    { label: this.L()['o.left'], value: 'left' },
    { label: this.L()['o.center'], value: 'center' },
    { label: this.L()['o.right'], value: 'right' },
  ]);
  protected readonly modeOptions = computed(() => [
    { label: this.L()['edit'], value: 'edit' as const },
    { label: this.L()['preview'], value: 'preview' as const },
  ]);
  protected readonly deviceOptions = computed(() => [
    { label: this.L()['desktop'], value: 'desktop' as const },
    { label: this.L()['mobile'], value: 'mobile' as const },
  ]);
  protected readonly schemeOptions = computed(() => [
    { label: this.L()['light'], value: 'light' as const },
    { label: this.L()['dark'], value: 'dark' as const },
  ]);
  protected readonly paletteItems = computed(() => this.palette().filter((t) => t !== 'column'));

  private readonly optionCache = new WeakMap<TngEmailField, { labels: Record<string, string>; opts: { label: string; value: unknown }[] }>();

  constructor() {
    effect(() => this.history.setLimit(this.historyLimit()));
    effect(() => {
      const d = this.dsg();
      untracked(() => {
        if (d !== this.lastCommitted) {
          // The design was replaced from outside: it has no history of its own.
          this.history.clear();
          this.lastCommitted = d;
          this.histVersion.update((v) => v + 1);
          const id = this.selectedId();
          if (id && !tngEmailFind(d, id)) this.selectedId.set(null);
        }
      });
    });
    effect(() => {
      this.device();
      this.scheme();
      if (this.effectiveMode() === 'preview') untracked(() => this.scheduleMeasure());
    });
    inject(DestroyRef).onDestroy(() => {
      this.cleanupDrag?.();
      clearTimeout(this.measureTimer);
    });
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------------------------------------------------

  /** Exports email-client-safe HTML (merge tags stay in place unless `mergeMode` is `sample`). */
  toHtml(options: TngEmailExportOptions = {}): string {
    return tngEmailToHtml(this.dsg(), { mergeTags: this.mergeTags(), ...options });
  }

  /** Exports the plain-text alternative. */
  toText(options: TngEmailExportOptions = {}): string {
    return tngEmailToText(this.dsg(), { mergeTags: this.mergeTags(), ...options });
  }

  /** Exports both forms and emits `exported`. */
  exportNow(): TngEmailExport {
    const out = { html: this.toHtml(), text: this.toText() };
    this.exported.emit(out);
    this.announce(this.L()['exportDone']);
    return out;
  }

  /** Steps back in the history. */
  undo(): void {
    const prev = this.history.undo(this.dsg());
    if (prev) this.apply(prev, this.L()['undone']);
  }

  /** Steps forward in the history. */
  redo(): void {
    const next = this.history.redo(this.dsg());
    if (next) this.apply(next, this.L()['redone']);
  }

  /** Selects a block by id (or clears the selection with null). */
  select(id: string | null): void {
    if (id === this.selectedId()) return;
    this.selectedId.set(id);
    const loc = tngEmailFind(this.dsg(), id);
    this.blockSelect.emit(loc?.block ?? null);
  }

  /**
   * Adds a new block. Without a target it goes into the selected column, or after the selected block, or at the end.
   * Returns the id of the new block, or null when it could not be placed.
   */
  addBlock(type: TngEmailBlockType, parentId?: string | null, index?: number): string | null {
    let parent: string | null;
    let at: number;
    const d = this.dsg();
    if (parentId !== undefined) {
      parent = parentId;
      at = index ?? Number.MAX_SAFE_INTEGER;
    } else {
      const sel = this.selected();
      if (!sel) {
        parent = null;
        at = d.blocks.length;
      } else if (sel.block.type === 'column') {
        parent = sel.block.id;
        at = sel.block.children?.length ?? 0;
      } else {
        parent = sel.parent?.id ?? null;
        at = sel.index + 1;
      }
    }
    if (type === 'columns' && parent) {
      // columns cannot nest: place after the columns block that holds the target column
      const col = tngEmailFind(d, parent);
      const outer = col?.parent ? tngEmailFind(d, col.parent.id) : null;
      parent = null;
      at = outer ? outer.index + 1 : d.blocks.length;
    }
    const block = tngEmailCreateBlock(type, { nested: parent !== null, texts: this.defaults() });
    const next = tngEmailInsert(d, block, parent, at);
    if (next === d) return null;
    this.commit(next);
    this.select(block.id);
    this.announce(this.fmt('added', { type: this.typeName(type) }));
    this.focusBlockSoon(block.id, false);
    return block.id;
  }

  /** Moves the selected block one step; at the edge of a column it leaves the column. */
  moveSelected(delta: -1 | 1): void {
    const sel = this.selected();
    if (!sel || sel.block.type === 'column') return;
    const d = this.dsg();
    let next = tngEmailMoveBy(d, sel.block.id, delta);
    if (next === d && sel.parent?.type === 'column') {
      const cols = tngEmailFind(d, sel.parent.id)?.parent;
      const outer = cols ? tngEmailFind(d, cols.id) : null;
      if (outer) next = tngEmailMove(d, sel.block.id, null, delta < 0 ? outer.index : outer.index + 1);
    }
    if (next === d) return;
    this.commit(next);
    const now = tngEmailFind(next, sel.block.id);
    this.announce(this.fmt('moved', { type: this.typeName(sel.block.type), n: (now?.index ?? 0) + 1, total: now?.siblings.length ?? 1 }));
    this.focusBlockSoon(sel.block.id, true);
  }

  /** Duplicates the selected block. */
  duplicateSelected(): void {
    const sel = this.selected();
    if (!sel || sel.block.type === 'column') return;
    const r = tngEmailDuplicate(this.dsg(), sel.block.id);
    if (!r.id) return;
    this.commit(r.design);
    this.select(r.id);
    this.announce(this.fmt('duplicated', { type: this.typeName(sel.block.type) }));
    this.focusBlockSoon(r.id, true);
  }

  /** Deletes the selected block and selects its neighbour. */
  deleteSelected(): void {
    const sel = this.selected();
    if (!sel || sel.block.type === 'column') return;
    const near = sel.siblings[sel.index + 1] ?? sel.siblings[sel.index - 1] ?? sel.parent;
    this.commit(tngEmailRemove(this.dsg(), sel.block.id));
    this.selectedId.set(null);
    this.select(near?.id ?? null);
    this.announce(this.fmt('removed', { type: this.typeName(sel.block.type) }));
    if (near) this.focusBlockSoon(near.id, true);
  }

  // -------------------------------------------------------------------------------------------------------------------
  // State helpers
  // -------------------------------------------------------------------------------------------------------------------

  private commit(next: TngEmailDesign, key = ''): void {
    const cur = this.dsg();
    if (next === cur) return;
    this.history.record(cur, key);
    this.lastCommitted = next;
    this.design.set(next);
    this.histVersion.update((v) => v + 1);
  }

  private apply(d: TngEmailDesign, message: string): void {
    this.lastCommitted = d;
    this.design.set(d);
    this.histVersion.update((v) => v + 1);
    const id = this.selectedId();
    if (id && !tngEmailFind(d, id)) {
      this.selectedId.set(null);
      this.blockSelect.emit(null);
    }
    this.announce(message);
  }

  private announce(message: string): void {
    this.flip = !this.flip;
    this.live.set(message + (this.flip ? '' : '​'));
  }

  private defaults() {
    const l = this.L();
    return {
      heading: l['new.heading'],
      text: l['new.text'],
      button: l['new.button'],
      footerAddress: l['new.footerAddress'],
      footerLegal: l['new.footerLegal'],
      unsubscribe: l['new.unsubscribe'],
    };
  }

  /** Looks a text up and fills `{name}` placeholders. */
  protected fmt(key: TngEmailLabelKey | string, vars: Record<string, string | number> = {}): string {
    let s = this.L()[key] ?? key;
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  }

  protected typeName(type: TngEmailBlockType): string {
    return this.L()[`type.${type}`] ?? type;
  }

  protected icon(type: TngEmailBlockType): string {
    return TNG_EMAIL_BLOCK_ICONS[type];
  }

  protected platformIcon(id: unknown): string {
    return TNG_EMAIL_PLATFORM_ICONS[tngStr(id)] ?? TNG_EMAIL_PLATFORM_ICONS['website'];
  }

  protected platform(id: unknown) {
    return TNG_EMAIL_PLATFORMS.find((p) => p.id === id) ?? TNG_EMAIL_PLATFORMS[9];
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Block readers for the canvas
  // -------------------------------------------------------------------------------------------------------------------

  protected str(b: TngEmailBlock, key: string, d = ''): string {
    return tngStr(b.props[key], d);
  }

  protected num(b: TngEmailBlock, key: string, d: number, min = -Infinity, max = Infinity): number {
    return tngNum(b.props[key], d, min, max);
  }

  protected flag(b: TngEmailBlock, key: string): boolean {
    return tngBool(b.props[key]);
  }

  protected list(b: TngEmailBlock, key: string): Record<string, unknown>[] {
    const v = b.props[key];
    return Array.isArray(v) ? (v as Record<string, unknown>[]) : [];
  }

  protected rich(b: TngEmailBlock): TngEmailRichBlock[] {
    return tngEmailNormalizeRich(b.props['rich']);
  }

  protected pad(b: TngEmailBlock): string {
    return `${this.num(b, 'paddingY', 12, 0, 80)}px ${this.num(b, 'paddingX', 24, 0, 80)}px`;
  }

  protected headingSize(b: TngEmailBlock): number {
    return this.num(b, 'fontSize', 0, 0, 72) || [0, 28, 22, 18][this.num(b, 'level', 1, 1, 3)];
  }

  protected color(b: TngEmailBlock, key: string, fallback: string): string {
    const v = this.str(b, key);
    return /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s,.]+\)|transparent)$/.test(v) ? v : fallback;
  }

  protected imgSrc(b: TngEmailBlock): string | null {
    const u = tngEmailSafeUrl(this.str(b, 'url'), this.mergeTags());
    return u && /^https?:/i.test(u) ? u : null;
  }

  protected segs(text: string): TngEmailSegment[] {
    return tngEmailSegments(text, this.mergeTags());
  }

  protected chip(tag: string): string {
    const norm = tag.replace(/\s+/g, '');
    return this.mergeTags().find((t) => t.value.replace(/\s+/g, '') === norm)?.label ?? tag;
  }

  protected summary(b: TngEmailBlock): string {
    let s = '';
    switch (b.type) {
      case 'heading':
        s = this.str(b, 'text');
        break;
      case 'text':
        s = tngEmailRichText(this.rich(b));
        break;
      case 'button':
        s = this.str(b, 'label');
        break;
      case 'image':
        s = this.str(b, 'alt');
        break;
      default:
        break;
    }
    s = s.replace(/\s+/g, ' ').trim();
    return s.length > 60 ? `${s.slice(0, 57)}...` : s;
  }

  protected blockLabel(b: TngEmailBlock): string {
    if (b.type === 'column') {
      const loc = tngEmailFind(this.dsg(), b.id);
      return this.fmt('columnLabel', { n: (loc?.index ?? 0) + 1, total: loc?.siblings.length ?? 1 });
    }
    const s = this.summary(b);
    return s ? `${this.typeName(b.type)}: ${s}` : this.typeName(b.type);
  }

  protected level(b: TngEmailBlock): number {
    const loc = tngEmailFind(this.dsg(), b.id);
    return b.type === 'column' ? 2 : loc?.parent ? 3 : 1;
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Properties panel
  // -------------------------------------------------------------------------------------------------------------------

  protected label(key: TngEmailLabelKey): string {
    return this.L()[key] ?? key;
  }

  protected value(f: TngEmailField): unknown {
    const sel = this.selected();
    return sel ? sel.block.props[f.key] : (this.dsg().settings as unknown as Record<string, unknown>)[f.key];
  }

  protected setter(f: TngEmailField): (v: unknown) => void {
    return (v) => this.setField(f, v);
  }

  protected listSetter(f: TngEmailField, index: number, key: string): (v: unknown) => void {
    return (v) => {
      const cur = this.list(this.selected()!.block, f.key);
      this.setField(f, cur.map((it, i) => (i === index ? { ...it, [key]: v } : it)), `${f.key}.${index}.${key}`);
    };
  }

  protected addListItem(f: TngEmailField): void {
    const sel = this.selected();
    if (!sel) return;
    this.setField(f, [...this.list(sel.block, f.key), { ...(f.itemDefault ?? {}) }]);
  }

  protected removeListItem(f: TngEmailField, index: number): void {
    const sel = this.selected();
    if (!sel) return;
    this.setField(f, this.list(sel.block, f.key).filter((_, i) => i !== index));
  }

  protected setField(f: TngEmailField, v: unknown, key?: string): void {
    const sel = this.selected();
    const k = key ?? f.key;
    if (typeof v === 'number' && !Number.isFinite(v)) return;
    if (v === null || v === undefined) v = '';
    if (!sel) {
      this.commit(tngEmailUpdateSettings(this.dsg(), { [f.key]: v } as never), `settings.${k}`);
      return;
    }
    const d = this.dsg();
    if (sel.block.type === 'columns' && f.key === 'count') {
      this.commit(tngEmailSetColumnCount(d, sel.block.id, Number(v)), `${sel.block.id}.${k}`);
      return;
    }
    this.commit(tngEmailUpdateProps(d, sel.block.id, { [f.key]: v }), `${sel.block.id}.${k}`);
  }

  protected options(f: TngEmailField): { label: string; value: unknown }[] {
    const labels = this.L();
    const hit = this.optionCache.get(f);
    if (hit && hit.labels === labels) return hit.opts;
    const opts = (f.options ?? []).map((o) => ({ label: o.raw ? o.label : (labels[o.label] ?? o.label), value: o.value }));
    this.optionCache.set(f, { labels, opts });
    return opts;
  }

  protected fallbackColor(): string {
    const s = this.dsg().settings;
    return this.selected()?.block.type === 'menu' ? s.linkColor : s.textColor;
  }

  protected insertTag(input: HTMLInputElement | HTMLTextAreaElement, set: (v: unknown) => void, tag: string): void {
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const next = input.value.slice(0, start) + tag + input.value.slice(end);
    input.value = next;
    set(next);
    input.focus();
    const caret = start + tag.length;
    input.setSelectionRange?.(caret, caret);
  }

  protected inputValue(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected idFor(f: TngEmailField, i?: number): string {
    return `${this.uid}-${f.key}${i === undefined ? '' : `-${i}`}`;
  }

  protected fieldContext(f: TngEmailField) {
    return { $implicit: f, value: this.value(f), set: this.setter(f), id: this.idFor(f), index: -1 };
  }

  protected itemContext(f: TngEmailField, sub: TngEmailField, item: Record<string, unknown>, i: number) {
    return { $implicit: sub, value: item[sub.key], set: this.listSetter(f, i, sub.key), id: `${this.idFor(f, i)}-${sub.key}`, index: i };
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Canvas interaction
  // -------------------------------------------------------------------------------------------------------------------

  protected onBlockClick(e: Event, b: TngEmailBlock): void {
    e.stopPropagation();
    this.select(b.id);
    (e.currentTarget as HTMLElement).focus({ preventScroll: true });
  }

  protected onStageClick(): void {
    this.select(null);
  }

  protected onPaletteClick(type: TngEmailBlockType): void {
    if (this.suppressClick) return;
    this.addBlock(type);
  }

  /** Moves focus to the first control of the properties panel. */
  protected edit(): void {
    this.tab.set('design');
    afterNextRender(
      () => {
        const panel = this.hostEl.nativeElement.querySelector<HTMLElement>('.tng-eb__panel');
        panel?.querySelector<HTMLElement>('[contenteditable="true"], input:not([type="hidden"]), textarea, button, [tabindex]:not([tabindex="-1"])')?.focus();
      },
      { injector: this.injector },
    );
  }

  protected goIssue(issue: TngEmailLintIssue): void {
    if (!issue.blockId) return;
    this.select(issue.blockId);
    this.focusBlockSoon(issue.blockId, true);
  }

  private focusBlockSoon(id: string, focus: boolean): void {
    afterNextRender(
      () => {
        const el = this.hostEl.nativeElement.querySelector<HTMLElement>(`[data-block-id="${id}"]`);
        if (!el) return;
        if (focus) el.focus({ preventScroll: true });
        el.scrollIntoView?.({ block: 'nearest' });
      },
      { injector: this.injector },
    );
  }

  protected onTreeKey(e: KeyboardEvent): void {
    const el = e.target as HTMLElement;
    const id = el.getAttribute?.('data-block-id');
    if (!id) return;
    const key = e.key;
    const mod = e.ctrlKey || e.metaKey;
    const flat = this.flat();
    const at = flat.indexOf(id);
    if (e.altKey && (key === 'ArrowUp' || key === 'ArrowDown')) {
      e.preventDefault();
      this.select(id);
      this.moveSelected(key === 'ArrowUp' ? -1 : 1);
    } else if (mod && key.toLowerCase() === 'd') {
      e.preventDefault();
      this.select(id);
      this.duplicateSelected();
    } else if (key === 'Delete' || key === 'Backspace') {
      e.preventDefault();
      this.select(id);
      this.deleteSelected();
    } else if (key === 'Enter') {
      e.preventDefault();
      this.select(id);
      this.edit();
    } else if ((key === 'ArrowUp' || key === 'ArrowDown') && !e.altKey) {
      e.preventDefault();
      const next = flat[at + (key === 'ArrowUp' ? -1 : 1)];
      if (next) this.goTo(next);
    } else if (key === 'Home' || key === 'End') {
      e.preventDefault();
      this.goTo(key === 'Home' ? flat[0] : flat[flat.length - 1]);
    } else if (key === 'Escape') {
      this.select(null);
    }
  }

  private goTo(id: string): void {
    this.select(id);
    const b = tngEmailFind(this.dsg(), id)?.block;
    if (b) this.announce(this.fmt('selected', { type: this.typeName(b.type) }));
    this.focusBlockSoon(id, true);
  }

  protected onHostKey(e: KeyboardEvent): void {
    const t = e.target as HTMLElement;
    if (t?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault();
      this.undo();
    } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
      e.preventDefault();
      this.redo();
    }
  }

  protected focusBlockFromPanel(id: string): void {
    this.focusBlockSoon(id, true);
  }

  /** Arrow keys, Home and End move between the panel tabs. */
  protected onTabKey(e: KeyboardEvent): void {
    const tabs = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]')).filter((t) => t.offsetParent !== null || t.getClientRects().length > 0);
    const at = tabs.indexOf(e.target as HTMLButtonElement);
    if (at < 0 || !tabs.length) return;
    let next = at;
    if (e.key === 'ArrowRight') next = (at + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (at - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    tabs[next].focus();
    tabs[next].click();
  }

  protected onPanelKey(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const id = this.selectedId();
    if (id) this.focusBlockSoon(id, true);
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Drag and drop (pointer events)
  // -------------------------------------------------------------------------------------------------------------------

  protected startDrag(e: PointerEvent, kind: 'palette' | 'block', type: TngEmailBlockType, id: string | null = null): void {
    if (this.readonly()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // A palette item on a touch screen only adds on tap, so the palette can still be scrolled.
    if (kind === 'palette' && e.pointerType === 'touch') return;
    this.cleanupDrag?.();
    if (kind === 'block') e.stopPropagation();
    this.session = { kind, type, id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, active: false };
    const doc = this.hostEl.nativeElement.ownerDocument;
    const move = (ev: PointerEvent) => this.onDragMove(ev);
    const up = (ev: PointerEvent) => this.endDrag(ev, true);
    const cancel = (ev: PointerEvent) => this.endDrag(ev, false);
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') this.endDrag(null, false);
    };
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
    doc.addEventListener('pointercancel', cancel);
    doc.addEventListener('keydown', key);
    this.cleanupDrag = () => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', cancel);
      doc.removeEventListener('keydown', key);
      this.cleanupDrag = null;
    };
  }

  private onDragMove(e: PointerEvent): void {
    const s = this.session;
    if (!s || e.pointerId !== s.pointerId) return;
    if (!s.active) {
      if (Math.hypot(e.clientX - s.startX, e.clientY - s.startY) < 5) return;
      s.active = true;
      this.dragging.set(true);
      this.dragId.set(s.id);
      this.announce(this.fmt('dragStart', { type: this.typeName(s.type) }));
    }
    e.preventDefault();
    this.ghost.set({ x: e.clientX, y: e.clientY, label: this.typeName(s.type) });
    const sc = this.scroller()?.nativeElement;
    if (sc) {
      const r = sc.getBoundingClientRect();
      if (e.clientY < r.top + 40) sc.scrollTop -= 14;
      else if (e.clientY > r.bottom - 40) sc.scrollTop += 14;
    }
    this.drop.set(this.locate(e.clientX, e.clientY, s));
  }

  private endDrag(e: PointerEvent | null, commit: boolean): void {
    const s = this.session;
    const target = this.drop();
    this.cleanupDrag?.();
    this.session = null;
    if (!s) return;
    this.dragging.set(false);
    this.dragId.set(null);
    this.drop.set(null);
    if (!s.active) return;
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false), 0);
    if (!commit || !target || !e) return;
    if (s.kind === 'palette') {
      const id = this.addBlock(s.type, target.parentId, target.index);
      if (id) this.announce(this.fmt('dropped', { type: this.typeName(s.type) }));
    } else if (s.id) {
      const d = this.dsg();
      const next = tngEmailMove(d, s.id, target.parentId, target.index);
      if (next !== d) {
        this.commit(next);
        this.select(s.id);
        this.announce(this.fmt('dropped', { type: this.typeName(s.type) }));
        this.focusBlockSoon(s.id, false);
      }
    }
  }

  /** Finds the container and index under the pointer and where to draw the drop line. */
  private locate(x: number, y: number, s: DragSession): DropTarget | null {
    const stage = this.stage()?.nativeElement;
    if (!stage) return null;
    const zones = Array.from(stage.querySelectorAll<HTMLElement>('[data-zone]'));
    const inside = (r: DOMRect) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    let best: HTMLElement | null = null;
    let area = Infinity;
    for (const z of zones) {
      const r = z.getBoundingClientRect();
      if (!inside(r)) continue;
      if (z.dataset['zone'] !== 'root' && s.type === 'columns') continue;
      const a = r.width * r.height;
      if (a < area) {
        area = a;
        best = z;
      }
    }
    const root = zones.find((z) => z.dataset['zone'] === 'root') ?? null;
    if (!best) {
      const sr = stage.getBoundingClientRect();
      if (!root || x < sr.left || x > sr.right || y < sr.top || y > sr.bottom) return null;
      best = root;
    }
    // Never drop a block into one of its own columns.
    if (s.kind === 'block' && s.id && best !== root && best.closest(`[data-block-id="${s.id}"]`)) best = root;
    if (!best) return null;
    const kids = Array.from(best.children).filter((c) => c.hasAttribute('data-block-id')) as HTMLElement[];
    const mids = kids.map((k) => {
      const r = k.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    const index = tngEmailDropIndex(mids, y);
    const zr = best.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    let top: number;
    if (!kids.length) top = zr.top + 14 - sr.top;
    else if (index < kids.length) top = kids[index].getBoundingClientRect().top - sr.top - 1;
    else top = kids[kids.length - 1].getBoundingClientRect().bottom - sr.top + 1;
    const zone = best.dataset['zone'] ?? 'root';
    return { parentId: zone === 'root' ? null : zone, index, top, left: zr.left - sr.left, width: zr.width };
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Preview frame
  // -------------------------------------------------------------------------------------------------------------------

  protected onFrameLoad(e: Event): void {
    this.measure(e.target as HTMLIFrameElement);
  }

  private measure(frame: HTMLIFrameElement | null): void {
    try {
      const h = frame?.contentDocument?.documentElement?.scrollHeight;
      if (h) this.frameHeight.set(Math.max(320, h));
    } catch {
      /* a frame that cannot be read keeps its previous height */
    }
  }

  private scheduleMeasure(): void {
    clearTimeout(this.measureTimer);
    this.measureTimer = setTimeout(() => this.measure(this.hostEl.nativeElement.querySelector<HTMLIFrameElement>('.tng-eb__preview')), 120);
  }
}
