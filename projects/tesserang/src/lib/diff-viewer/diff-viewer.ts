import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  numberAttribute,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { TngI18n, tngText } from '../i18n/i18n';
import { tngDiffLinesDetailed, tngDiffStats, tngDiffWords, tngSplitLines, TngDiffType } from './diff-algorithm';

export * from './diff-algorithm';

/** Layout of the viewer: two columns side by side, or one column with removed and added lines stacked. */
export type TngDiffMode = 'side-by-side' | 'inline';

interface Seg {
  text: string;
  changed: boolean;
}

interface DiffLine {
  no: number;
  text: string;
  /** Pieces of the line; the changed words are flagged when the line has a similar partner. */
  segs: Seg[];
}

type Block =
  | { kind: 'equal'; lines: { a: DiffLine; b: DiffLine }[] }
  | { kind: 'change'; removed: DiffLine[]; added: DiffLine[] };

interface RowItem {
  t: 'row';
  kind: 'equal' | 'change';
  l: DiffLine | null;
  r: DiffLine | null;
}

interface GapItem {
  t: 'gap';
  key: number;
  count: number;
}

type Item = RowItem | GapItem;

function similar(a: string, b: string, parts: { type: TngDiffType; text: string }[]): boolean {
  let same = 0;
  for (const p of parts) if (p.type === 'equal' && p.text.trim()) same += p.text.length;
  const longest = Math.max(a.trim().length, b.trim().length);
  return longest > 0 && same / longest >= 0.35;
}

/**
 * Compares two texts and shows the result side by side or inline, with line numbers, word level highlights inside
 * changed lines, collapsed unchanged regions and a summary. Added and removed lines carry a + or - marker, so the
 * meaning never depends on colour alone. The diff engine is exported as `tngDiffLines` and `tngDiffWords`.
 *
 * @example
 * ```html
 * <tng-diff-viewer [original]="before" [modified]="after" mode="inline" [contextLines]="1" />
 * ```
 */
@Component({
  selector: 'tng-diff-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './diff-viewer.scss',
  host: { class: 'tng-diff-host' },
  template: `
    <div class="tng-diff" [class.tng-diff--inline]="effectiveMode() === 'inline'" [class.tng-diff--nonumbers]="!lineNumbers()">
      @if (summary(); as s) {
        <div class="tng-diff__summary" role="status">
          <span class="tng-diff__stat tng-diff__stat--add">+{{ s.added }} {{ tx().addedText }}</span>
          <span class="tng-diff__stat tng-diff__stat--del">&minus;{{ s.removed }} {{ tx().removedText }}</span>
          @if (hasChanges()) {
            <span class="tng-diff__stat">{{ s.unchanged }} {{ tx().unchangedText }}</span>
          }
        </div>
      }
      @if (notice(); as n) {
        <div class="tng-diff__notice" role="status">{{ n }}</div>
      }
      @if (!tooLarge()) {
        @if (!hasChanges()) {
          <div class="tng-diff__empty" role="status">{{ tx().identicalText }}</div>
        }
        <div class="tng-diff__scroll" role="group" [attr.aria-label]="tx().ariaLabel" tabindex="0">
          <div class="tng-diff__grid">
            @if (effectiveMode() === 'side-by-side') {
              <div class="tng-diff__head">
                <span class="tng-diff__head-cell tng-diff__head-cell--l">{{ tx().originalLabel }}</span>
                <span class="tng-diff__head-cell tng-diff__head-cell--r">{{ tx().modifiedLabel }}</span>
              </div>
            }
            @for (it of visible(); track $index) {
              @if (it.t === 'gap') {
                <div class="tng-diff__gap">
                  <button type="button" class="tng-diff__gap-btn" (click)="expand(it.key)">{{ fill(tx().showLinesText, it.count) }}</button>
                </div>
              } @else if (effectiveMode() === 'side-by-side') {
                <div class="tng-diff__row">
                  <span class="tng-diff__num" aria-hidden="true">{{ it.l?.no }}</span>
                  <span
                    class="tng-diff__mark"
                    [class.tng-diff__mark--del]="it.kind === 'change' && it.l"
                    [attr.role]="it.kind === 'change' && it.l ? 'img' : null"
                    [attr.aria-label]="it.kind === 'change' && it.l ? tx().removedLabel : null"
                    >{{ it.kind === 'change' && it.l ? '-' : '' }}</span
                  >
                  <span class="tng-diff__text tng-diff__text--l" [class.tng-diff__text--del]="it.kind === 'change' && it.l" [class.tng-diff__text--blank]="!it.l"
                    >@if (it.l) { @for (g of it.l.segs; track $index) {<span [class.tng-diff__w-del]="g.changed">{{ g.text }}</span>} }</span
                  >
                  <span class="tng-diff__num tng-diff__num--r" aria-hidden="true">{{ it.r?.no }}</span>
                  <span
                    class="tng-diff__mark"
                    [class.tng-diff__mark--add]="it.kind === 'change' && it.r"
                    [attr.role]="it.kind === 'change' && it.r ? 'img' : null"
                    [attr.aria-label]="it.kind === 'change' && it.r ? tx().addedLabel : null"
                    >{{ it.kind === 'change' && it.r ? '+' : '' }}</span
                  >
                  <span class="tng-diff__text tng-diff__text--r" [class.tng-diff__text--add]="it.kind === 'change' && it.r" [class.tng-diff__text--blank]="!it.r"
                    >@if (it.r) { @for (g of it.r.segs; track $index) {<span [class.tng-diff__w-add]="g.changed">{{ g.text }}</span>} }</span
                  >
                </div>
              } @else {
                <div class="tng-diff__row">
                  <span class="tng-diff__num" aria-hidden="true">{{ it.l?.no }}</span>
                  <span class="tng-diff__num tng-diff__num--r" aria-hidden="true">{{ it.r?.no }}</span>
                  <span
                    class="tng-diff__mark"
                    [class.tng-diff__mark--del]="it.kind === 'change' && !it.r"
                    [class.tng-diff__mark--add]="it.kind === 'change' && !it.l"
                    [attr.role]="it.kind === 'change' ? 'img' : null"
                    [attr.aria-label]="it.kind === 'change' ? (it.l ? tx().removedLabel : tx().addedLabel) : null"
                    >{{ it.kind === 'change' ? (it.l ? '-' : '+') : '' }}</span
                  >
                  <span class="tng-diff__text" [class.tng-diff__text--del]="it.kind === 'change' && !it.r" [class.tng-diff__text--add]="it.kind === 'change' && !it.l"
                    >@for (g of (it.l ?? it.r)!.segs; track $index) {<span [class.tng-diff__w-del]="g.changed && !it.r" [class.tng-diff__w-add]="g.changed && !it.l">{{ g.text }}</span>}</span
                  >
                </div>
              }
            }
          </div>
        </div>
        @if (hiddenRows() > 0) {
          <div class="tng-diff__more">
            <button type="button" class="tng-diff__gap-btn" (click)="showMore()">{{ fill(tx().showMoreText, hiddenRows()) }}</button>
          </div>
        }
      }
    </div>
  `,
})
export class TngDiffViewer {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The original text, as a string or an array of lines. */
  readonly original = input<string | readonly string[]>('');
  /** The modified text, as a string or an array of lines. */
  readonly modified = input<string | readonly string[]>('');
  /** Layout: `side-by-side` (two columns) or `inline` (one column). */
  readonly mode = input<TngDiffMode>('side-by-side');
  /** Switches a side-by-side viewer to inline when the screen is narrow (600px or less). */
  readonly responsive = input(true, { transform: booleanAttribute });
  /** Highlights the changed words inside changed lines. */
  readonly wordDiff = input(true, { transform: booleanAttribute });
  /** Shows the line numbers. */
  readonly lineNumbers = input(true, { transform: booleanAttribute });
  /** Collapses long unchanged regions behind a "Show N lines" button. */
  readonly collapseUnchanged = input(true, { transform: booleanAttribute });
  /** Unchanged lines kept visible around each change when collapsing. */
  readonly contextLines = input(3, { transform: numberAttribute });
  /** Most lines per side that are compared; longer inputs show a message instead. */
  readonly maxLines = input(20000, { transform: numberAttribute });
  /** Most rows drawn at once; a button reveals the rest in steps of this size. */
  readonly pageSize = input(1500, { transform: numberAttribute });
  /** Accessible name of the diff region. */
  readonly ariaLabel = input('Differences');
  /** Heading of the original column. */
  readonly originalLabel = input('Original');
  /** Heading of the modified column. */
  readonly modifiedLabel = input('Modified');
  /** Spoken name of the marker on an added line. */
  readonly addedLabel = input('added');
  /** Spoken name of the marker on a removed line. */
  readonly removedLabel = input('removed');
  /** Word in the summary after the number of added lines. */
  readonly addedText = input('added');
  /** Word in the summary after the number of removed lines. */
  readonly removedText = input('removed');
  /** Word in the summary after the number of unchanged lines. */
  readonly unchangedText = input('unchanged');
  /** Message shown when the two texts are identical. */
  readonly identicalText = input('No differences.');
  /** Label of the collapse button; `{n}` is replaced by the number of hidden lines. */
  readonly showLinesText = input('Show {n} lines');
  /** Label of the button that draws more rows; `{n}` is replaced by the number of rows left. */
  readonly showMoreText = input('Show {n} more rows');
  /** Message when a side has more than `maxLines` lines; `{max}` is replaced by the limit. */
  readonly tooLargeText = input('The texts are longer than {max} lines, so they are not compared.');
  /** Message when the texts differ so much that the line matching is approximate. */
  readonly approximateText = input('The texts differ a lot, so the changed region is shown as a whole replacement.');

  private readonly i18n = inject(TngI18n);
  /** The texts shown, each resolved through the translation layer (the input wins when the app set one). */
  protected readonly tx = computed(() => {
    const t = (key: string, value: string, fallback: string): string => tngText(this.i18n, `tng.diffViewer.${key}`, value, fallback);
    return {
      ariaLabel: t('ariaLabel', this.ariaLabel(), 'Differences'),
      originalLabel: t('originalLabel', this.originalLabel(), 'Original'),
      modifiedLabel: t('modifiedLabel', this.modifiedLabel(), 'Modified'),
      addedLabel: t('addedLabel', this.addedLabel(), 'added'),
      removedLabel: t('removedLabel', this.removedLabel(), 'removed'),
      addedText: t('addedText', this.addedText(), 'added'),
      removedText: t('removedText', this.removedText(), 'removed'),
      unchangedText: t('unchangedText', this.unchangedText(), 'unchanged'),
      identicalText: t('identicalText', this.identicalText(), 'No differences.'),
      showLinesText: t('showLinesText', this.showLinesText(), 'Show {n} lines'),
      showMoreText: t('showMoreText', this.showMoreText(), 'Show {n} more rows'),
      tooLargeText: t('tooLargeText', this.tooLargeText(), 'The texts are longer than {max} lines, so they are not compared.'),
      approximateText: t('approximateText', this.approximateText(), 'The texts differ a lot, so the changed region is shown as a whole replacement.'),
    };
  });

  private readonly narrow = signal(false);
  private readonly expanded = signal<ReadonlySet<number>>(new Set());
  private readonly extra = signal(0);

  protected readonly effectiveMode = computed<TngDiffMode>(() =>
    this.mode() === 'side-by-side' && this.responsive() && this.narrow() ? 'inline' : this.mode(),
  );

  private readonly lines = computed(() => {
    const o = this.original();
    const m = this.modified();
    const norm = (v: unknown): readonly string[] => (Array.isArray(v) ? v.map((x) => String(x ?? '')) : tngSplitLines(v === null || v === undefined ? '' : String(v)));
    return { a: norm(o), b: norm(m) };
  });

  protected readonly tooLarge = computed(() => {
    const { a, b } = this.lines();
    const max = this.maxLines();
    return a.length > max || b.length > max;
  });

  private readonly result = computed(() => {
    if (this.tooLarge()) return { blocks: [] as Block[], approximate: false, stats: { added: 0, removed: 0, unchanged: 0 } };
    const { a, b } = this.lines();
    const { ops, approximate } = tngDiffLinesDetailed(a, b);
    const blocks: Block[] = [];
    const words = this.wordDiff();
    let i = 0;
    while (i < ops.length) {
      if (ops[i].type === 'equal') {
        const lines: { a: DiffLine; b: DiffLine }[] = [];
        while (i < ops.length && ops[i].type === 'equal') {
          const o = ops[i++];
          const segs = [{ text: o.text, changed: false }];
          lines.push({ a: { no: o.aIndex + 1, text: o.text, segs }, b: { no: o.bIndex + 1, text: o.text, segs } });
        }
        blocks.push({ kind: 'equal', lines });
      } else {
        const removed: DiffLine[] = [];
        const added: DiffLine[] = [];
        while (i < ops.length && ops[i].type !== 'equal') {
          const o = ops[i++];
          const segs = [{ text: o.text, changed: false }];
          if (o.type === 'remove') removed.push({ no: o.aIndex + 1, text: o.text, segs });
          else added.push({ no: o.bIndex + 1, text: o.text, segs });
        }
        if (words) {
          for (let p = 0; p < Math.min(removed.length, added.length); p++) {
            const parts = tngDiffWords(removed[p].text, added[p].text);
            if (!similar(removed[p].text, added[p].text, parts)) continue;
            removed[p].segs = parts.filter((x) => x.type !== 'add').map((x) => ({ text: x.text, changed: x.type === 'remove' }));
            added[p].segs = parts.filter((x) => x.type !== 'remove').map((x) => ({ text: x.text, changed: x.type === 'add' }));
          }
        }
        blocks.push({ kind: 'change', removed, added });
      }
    }
    return { blocks, approximate, stats: tngDiffStats(ops) };
  });

  protected readonly summary = computed(() => (this.tooLarge() ? null : this.result().stats));
  protected readonly hasChanges = computed(() => {
    const s = this.result().stats;
    return s.added + s.removed > 0;
  });
  protected readonly notice = computed(() => {
    if (this.tooLarge()) return this.tx().tooLargeText.replace('{max}', String(this.maxLines()));
    return this.result().approximate ? this.tx().approximateText : '';
  });

  private readonly items = computed<Item[]>(() => {
    const { blocks } = this.result();
    const inline = this.effectiveMode() === 'inline';
    const ctx = Math.max(0, this.contextLines());
    const collapse = this.collapseUnchanged();
    const open = this.expanded();
    const out: Item[] = [];
    blocks.forEach((blk, bi) => {
      if (blk.kind === 'change') {
        if (inline) {
          for (const l of blk.removed) out.push({ t: 'row', kind: 'change', l, r: null });
          for (const r of blk.added) out.push({ t: 'row', kind: 'change', l: null, r });
        } else {
          const n = Math.max(blk.removed.length, blk.added.length);
          for (let k = 0; k < n; k++) out.push({ t: 'row', kind: 'change', l: blk.removed[k] ?? null, r: blk.added[k] ?? null });
        }
        return;
      }
      const total = blk.lines.length;
      const head = bi === 0 ? 0 : ctx;
      const tail = bi === blocks.length - 1 ? 0 : ctx;
      const hidden = total - head - tail;
      const show = (from: number, to: number): void => {
        for (let k = from; k < to; k++) out.push({ t: 'row', kind: 'equal', l: blk.lines[k].a, r: blk.lines[k].b });
      };
      if (!collapse || hidden <= 1 || open.has(bi)) {
        show(0, total);
      } else {
        show(0, head);
        out.push({ t: 'gap', key: bi, count: hidden });
        show(total - tail, total);
      }
    });
    return out;
  });

  protected readonly visible = computed(() => {
    const items = this.items();
    const limit = Math.max(1, this.pageSize()) + this.extra();
    return items.length > limit ? items.slice(0, limit) : items;
  });
  protected readonly hiddenRows = computed(() => Math.max(0, this.items().length - this.visible().length));

  constructor() {
    effect(() => {
      this.result();
      untracked(() => {
        this.expanded.set(new Set());
        this.extra.set(0);
      });
    });
    if (this.browser) {
      const mq = this.doc.defaultView?.matchMedia?.('(max-width: 600px)');
      if (mq) {
        this.narrow.set(mq.matches);
        const on = (e: MediaQueryListEvent): void => this.narrow.set(e.matches);
        mq.addEventListener('change', on);
        inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', on));
      }
    }
  }

  protected fill(template: string, n: number): string {
    return template.replace('{n}', String(n));
  }

  /** Shows every line of a collapsed unchanged region. */
  protected expand(key: number): void {
    this.expanded.update((s) => new Set([...s, key]));
  }

  /** Draws the next page of rows. */
  protected showMore(): void {
    this.extra.update((e) => e + Math.max(1, this.pageSize()));
  }
}
