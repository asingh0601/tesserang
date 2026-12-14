import { booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { TngCitation, tngChatCitationNumber, tngChatHost, tngChatSafeLink } from './chat-logic';

let nextId = 0;

/** Payload of {@link TngCitations.pick}. */
export interface TngCitationSelect {
  /** The chosen source. */
  citation: TngCitation;
  /** The number it is shown with. */
  number: number;
}

/**
 * Numbered source chips (or a list) for an assistant answer. Each chip shows the number, title and site, links to the
 * source when its address is `http` or `https`, and opens a popover with the snippet on hover or focus. Inline `[1]`
 * markers in a {@link TngAiMessage} point at these items.
 *
 * @example
 * ```html
 * <tng-citations [items]="sources" (pick)="log($event.citation)" />
 * ```
 */
@Component({
  selector: 'tng-citations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './citations.scss',
  host: {
    class: 'tng-citations',
    '[class.tng-citations--list]': "variant() === 'list'",
    '[class.tng-citations--empty]': '!items().length',
    '(keydown.escape)': 'closePopover()',
  },
  template: `
    @if (items().length) {
      @if (labelText()) {
        <p class="tng-citations__label" [id]="id + '-l'">{{ labelText() }}</p>
      }
      <ol class="tng-citations__list" [attr.aria-labelledby]="labelText() ? id + '-l' : null" [attr.aria-label]="labelText() ? null : sourcesName()">
        @for (c of items(); track $index) {
          <li
            class="tng-citations__item"
            [class.tng-citations__item--open]="open() === $index"
            [attr.data-tng-cite-item]="num(c, $index)"
            (mouseenter)="hover($index)"
            (mouseleave)="leave($index, $event)"
            (focusin)="show($index)"
            (focusout)="onFocusOut($event, $index)"
          >
            @if (link(c); as href) {
              <a
                class="tng-citations__chip"
                [href]="href"
                target="_blank"
                rel="noopener noreferrer"
                [attr.aria-describedby]="open() === $index && c.snippet ? id + '-p' + $index : null"
                (click)="pick.emit({ citation: c, number: num(c, $index) })"
              >
                <span class="tng-citations__num" aria-hidden="true">{{ num(c, $index) }}</span>
                <span class="tng-citations__title">{{ c.title }}</span>
                @if (site(c)) {
                  <span class="tng-citations__site">{{ site(c) }}</span>
                }
                <span class="tng-citations__sr">{{ newTabText() }}</span>
              </a>
            } @else {
              <button
                type="button"
                class="tng-citations__chip"
                [attr.aria-describedby]="open() === $index && c.snippet ? id + '-p' + $index : null"
                (click)="pick.emit({ citation: c, number: num(c, $index) })"
              >
                <span class="tng-citations__num" aria-hidden="true">{{ num(c, $index) }}</span>
                <span class="tng-citations__title">{{ c.title }}</span>
                @if (site(c)) {
                  <span class="tng-citations__site">{{ site(c) }}</span>
                }
              </button>
            }
            @if (c.snippet && (variant() === 'list' || (popover() && open() === $index))) {
              <p
                class="tng-citations__snippet"
                [class.tng-citations__snippet--pop]="variant() !== 'list'"
                [attr.role]="variant() === 'list' ? null : 'tooltip'"
                [id]="id + '-p' + $index"
              >{{ c.snippet }}</p>
            }
          </li>
        }
      </ol>
    }
  `,
})
export class TngCitations {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer: ReturnType<typeof setTimeout> | undefined;
  protected readonly id = `tng-cite-${++nextId}`;
  protected readonly open = signal(-1);

  /** The sources, in display order. */
  readonly items = input<readonly TngCitation[]>([]);
  /** `chips` (compact, wrapping row) or `list` (one source per line with its snippet). */
  readonly variant = input<'chips' | 'list'>('chips');
  /** Opens a popover with the snippet when a chip is hovered or focused (chips variant). */
  readonly popover = input(true, { transform: booleanAttribute });
  /** Heading above the sources; an empty string hides it. */
  readonly label = input('Sources');
  /** Screen-reader text added to links that open in a new tab. */
  readonly newTabLabel = input('(opens in a new tab)');
  /** Emits when a source is clicked or activated with the keyboard. */
  readonly pick = output<TngCitationSelect>();

  private readonly i18n = inject(TngI18n);
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.citations.label', this.label(), 'Sources'));
  protected readonly sourcesName = computed(() => tngText(this.i18n, 'tng.citations.label', undefined, 'Sources'));
  protected readonly newTabText = computed(() => tngText(this.i18n, 'tng.citations.newTabLabel', this.newTabLabel(), '(opens in a new tab)'));

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Moves focus to the chip of a source number and flashes it; returns false when there is no such source. */
  focusNumber(n: number): boolean {
    const li = this.host.nativeElement.querySelector<HTMLElement>(`[data-tng-cite-item="${n}"]`);
    const chip = li?.querySelector<HTMLElement>('.tng-citations__chip');
    if (!li || !chip) return false;
    chip.focus();
    li.classList.add('tng-citations__item--flash');
    setTimeout(() => li.classList.remove('tng-citations__item--flash'), 1400);
    return true;
  }

  /** Closes the snippet popover. */
  closePopover(): void {
    clearTimeout(this.timer);
    this.open.set(-1);
  }

  protected num(c: TngCitation, i: number): number {
    return tngChatCitationNumber(c, i);
  }
  protected link(c: TngCitation): string | null {
    return tngChatSafeLink(c.url);
  }
  protected site(c: TngCitation): string {
    return c.source ?? tngChatHost(c.url);
  }
  protected show(i: number): void {
    clearTimeout(this.timer);
    if (this.popover() && this.variant() === 'chips') this.open.set(i);
  }
  protected hover(i: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.show(i), 120);
  }
  protected leave(i: number, e: Event): void {
    clearTimeout(this.timer);
    if (this.open() === i && !(e.currentTarget as HTMLElement).matches(':focus-within')) this.open.set(-1);
  }
  protected onFocusOut(e: FocusEvent, i: number): void {
    const li = e.currentTarget as HTMLElement;
    if (!li.contains(e.relatedTarget as Node | null) && this.open() === i) this.open.set(-1);
  }
}
