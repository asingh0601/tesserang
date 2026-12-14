import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { TngAccordion, TngAccordionKey, TngAccordionPanel, TngI18n, TngTextPipe, tngText } from 'tesserang';
import { TngHighlightText, tngHighlightParts } from 'tesserang';
import { tngUid } from 'tesserang';
import { TngHeadingLevel, TngSiteHeading } from './site-heading';

/** One question of a {@link TngFaq}. */
export interface TngFaqItem {
  /** The question. */
  question: string;
  /** The answer: plain text (blank lines start new paragraphs) or a template that renders the answer. */
  answer: string | TemplateRef<{ $implicit: TngFaqItem }>;
  /** Stable id used for the deep link hash. Defaults to `q1`, `q2` and so on. */
  id?: string;
  /** Plain text of the answer for the JSON-LD output, needed when `answer` is a template. */
  text?: string;
}

/** The FAQPage structured data object produced by {@link tngFaqJsonLd}. */
export interface TngFaqJsonLd {
  '@context': 'https://schema.org';
  '@type': 'FAQPage';
  mainEntity: { '@type': 'Question'; name: string; acceptedAnswer: { '@type': 'Answer'; text: string } }[];
}

function plainAnswer(item: TngFaqItem): string {
  return typeof item.answer === 'string' ? item.answer : (item.text ?? '');
}

/**
 * Builds the schema.org FAQPage object for `items`. The app puts it into the page, for example
 * `<script type="application/ld+json">{{ json }}</script>` through `Renderer2` or a meta service. Items whose answer is a
 * template and that have no `text` are left out. No HTML is produced.
 */
export function tngFaqJsonLd(items: readonly TngFaqItem[]): TngFaqJsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items
      .filter((i) => i.question.trim() && plainAnswer(i).trim())
      .map((i) => ({
        '@type': 'Question' as const,
        name: i.question,
        acceptedAnswer: { '@type': 'Answer' as const, text: plainAnswer(i) },
      })),
  };
}

/**
 * Keeps the items that match every word of `query` in the question or in a plain text answer. Case and accents
 * are ignored. An empty query keeps all items.
 */
export function tngFaqFilter(items: readonly TngFaqItem[], query: string | null | undefined): TngFaqItem[] {
  const terms = (query ?? '').split(/\s+/).filter(Boolean);
  if (!terms.length) return [...items];
  return items.filter((i) => {
    const hay = [i.question, typeof i.answer === 'string' ? i.answer : (i.text ?? '')];
    return terms.every((t) => hay.some((h) => tngHighlightParts(h, t).some((p) => p.match)));
  });
}

interface Row {
  item: TngFaqItem;
  key: string;
  paragraphs: string[];
}

/**
 * Searchable FAQ built on the accordion. Matches are highlighted, the open question follows the URL hash
 * and `tngFaqJsonLd(items)` gives structured data for search engines.
 *
 *     <tng-faq heading="Questions" [items]="faqs" />
 *
 * @example
 * ```html
 * <tng-faq heading="Frequently asked questions" [items]="faqs" />
 * ```
 */
@Component({
  selector: 'tng-faq',
  imports: [TngAccordion, TngAccordionPanel, TngHighlightText, NgTemplateOutlet, TngSiteHeading, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './faq.scss',
  host: { class: 'tng-faq' },
  template: `
    <section class="tng-faq__section" [attr.aria-labelledby]="heading() ? uid + '-h' : null" [attr.aria-label]="heading() ? null : ariaLabel() || null">
      @if (heading()) {
        <tng-site-heading [level]="headingLevel()" [text]="heading()" [headingId]="uid + '-h'" headingClass="tng-faq__heading" />
      }
      @if (searchable()) {
        <div class="tng-faq__search" role="search">
          <svg class="tng-faq__search-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a7 7 0 1014 0 7 7 0 10-14 0M20 20l-4-4" /></svg>
          <input
            class="tng-faq__input"
            type="search"
            autocomplete="off"
            [attr.id]="uid + '-s'"
            [attr.aria-label]="searchLabel() | tngText: 'tng.faq.searchLabel' : 'Search questions'"
            [attr.placeholder]="searchPlaceholder() | tngText: 'tng.faq.searchPlaceholder' : 'Search questions'"
            [attr.aria-controls]="uid + '-list'"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            (keydown.escape)="query.set('')"
          />
        </div>
        <p class="tng-faq__status" role="status" aria-live="polite">{{ status() }}</p>
      }
      <div [attr.id]="uid + '-list'">
        @if (rows().length) {
          <tng-accordion class="tng-faq__accordion" [multiple]="allowMultiple()" [value]="open()" (valueChange)="onOpen($event)">
            @for (r of rows(); track r.key) {
              <tng-accordion-panel [value]="r.key" [attr.id]="r.key">
                <span tngAccordionHeader><tng-highlight-text [text]="r.item.question" [query]="query()" /></span>
                <div class="tng-faq__answer">
                  @if (isTemplate(r.item.answer)) {
                    <ng-container *ngTemplateOutlet="$any(r.item.answer); context: { $implicit: r.item }" />
                  } @else if (answerTpl(); as tpl) {
                    <ng-container *ngTemplateOutlet="tpl; context: { $implicit: r.item }" />
                  } @else {
                    @for (p of r.paragraphs; track $index) {
                      <p><tng-highlight-text [text]="p" [query]="query()" /></p>
                    }
                  }
                </div>
              </tng-accordion-panel>
            }
          </tng-accordion>
        } @else {
          <p class="tng-faq__empty">{{ noResultsText() | tngText: 'tng.faq.noResultsText' : 'No questions match your search.' }}</p>
        }
      </div>
    </section>
  `,
})
export class TngFaq {
  protected readonly uid = tngUid('tng-faq');
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TngI18n);

  /** The questions and answers. */
  readonly items = input<readonly TngFaqItem[]>([]);
  /** Optional heading above the list. */
  readonly heading = input('');
  /** Heading level of `heading`. */
  readonly headingLevel = input<TngHeadingLevel>(2);
  /** Accessible name of the section when there is no heading. */
  readonly ariaLabel = input('');
  /** Show the search box. */
  readonly searchable = input(true, { transform: booleanAttribute });
  /** Allow several answers open at once. */
  readonly allowMultiple = input(false, { transform: booleanAttribute });
  /** Keep the URL hash in step with the open question and open the question named by the hash. */
  readonly syncHash = input(true, { transform: booleanAttribute });
  /** Accessible name of the search box. */
  readonly searchLabel = input('Search questions');
  /** Placeholder of the search box. */
  readonly searchPlaceholder = input('Search questions');
  /** Message shown when no question matches. */
  readonly noResultsText = input('No questions match your search.');
  /** Live region text for the number of matches; `{count}` is replaced. */
  readonly resultsText = input('Questions found: {count}');
  /** Emits the id of a question when it is opened. */
  readonly opened = output<string>();
  /** Template for all answers, with the item as implicit context. Used when an item's answer is not a template. */
  readonly answerTpl = contentChild<TemplateRef<{ $implicit: TngFaqItem }>>('answer');

  /** The search text. */
  protected readonly query = signal('');
  /** Keys of the open questions. */
  protected readonly open = signal<TngAccordionKey[]>([]);

  private readonly allRows = computed<Row[]>(() => {
    const used = new Set<string>();
    return this.items().map((item, i) => {
      let key = item.id || `q${i + 1}`;
      while (used.has(key)) key += '-' + i;
      used.add(key);
      const paragraphs = typeof item.answer === 'string' ? item.answer.split(/\n{2,}/).filter((p) => p.trim()) : [];
      return { item, key, paragraphs };
    });
  });

  protected readonly rows = computed<Row[]>(() => {
    const kept = new Set(tngFaqFilter(this.items(), this.query()));
    return this.allRows().filter((r) => kept.has(r.item));
  });

  protected readonly status = computed(() => (this.query().trim() ? tngText(this.i18n, 'tng.faq.resultsText', this.resultsText(), 'Questions found: {count}', { count: this.rows().length }) : ''));

  constructor() {
    afterNextRender(() => {
      this.applyHash();
      const win = this.doc.defaultView;
      if (!win) return;
      const fn = () => this.applyHash();
      win.addEventListener('hashchange', fn);
      this.destroyRef.onDestroy(() => win.removeEventListener('hashchange', fn));
    });
  }

  protected isTemplate(a: unknown): boolean {
    return a instanceof TemplateRef;
  }

  protected onOpen(keys: TngAccordionKey[]): void {
    const before = this.open();
    this.open.set(keys);
    const added = keys.find((k) => !before.includes(k));
    if (added !== undefined) {
      this.opened.emit(String(added));
      if (this.syncHash()) this.writeHash('#' + added);
    } else if (this.syncHash() && before.length && this.doc.defaultView?.location.hash === '#' + before[0] && !keys.length) {
      this.writeHash('');
    }
  }

  private writeHash(hash: string): void {
    const win = this.doc.defaultView;
    if (!win) return;
    const url = win.location.pathname + win.location.search + hash;
    win.history.replaceState(win.history.state, '', url);
  }

  private applyHash(): void {
    if (!this.syncHash()) return;
    const win = this.doc.defaultView;
    const id = decodeURIComponent((win?.location.hash ?? '').replace(/^#/, ''));
    if (!id) return;
    const row = this.allRows().find((r) => r.key === id);
    if (!row) return;
    if (this.query()) this.query.set('');
    this.open.set(this.allowMultiple() ? [...new Set([...this.open(), id])] : [id]);
    this.opened.emit(id);
    // wait for the panel to render and open before scrolling to it
    setTimeout(() => this.doc.getElementById(id)?.scrollIntoView({ block: 'start' }), 0);
  }
}
