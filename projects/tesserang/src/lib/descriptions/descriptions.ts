import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  inject,
  input,
  numberAttribute,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngCopyButton } from '../copy-button/copy-button';
import { TngI18n, tngText } from '../i18n/i18n';

/** One label and value pair of a {@link TngDescriptions} given as data. */
export interface TngDescriptionItem {
  /** The label (the term). */
  label: string;
  /** The value; plain text, never HTML. An empty value shows `emptyValue`. */
  value?: string | number | null;
  /** Shows a copy button for this value (overrides the list's `copyable`). */
  copyable?: boolean;
  /** How many columns the pair spans (default 1; a larger number than `columns` is cut to `columns`). */
  span?: number;
  /** Leaves the pair out. */
  hidden?: boolean;
}

/**
 * One label and value pair written in the template, for values that need markup (a link, a tag, an avatar). Use it inside `tng-descriptions`.
 *
 * @example
 * ```html
 * <tng-description label="Status"><tng-tag severity="success">Paid</tng-tag></tng-description>
 * ```
 */
@Component({
  selector: 'tng-description',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: none' },
  template: `<ng-template #body><ng-content /></ng-template>`,
})
export class TngDescription {
  /** The label (the term). */
  readonly label = input.required<string>();
  /** How many columns the pair spans (default 1). */
  readonly span = input(1, { transform: numberAttribute });
  /** Shows a copy button; give the text to copy in `copy`. */
  readonly copyable = input(false, { transform: booleanAttribute });
  /** The text the copy button copies. */
  readonly copy = input<string | null>(null);
  /** Leaves the pair out. */
  readonly hidden = input(false, { transform: booleanAttribute });
  /** @internal The projected content. */
  readonly body = viewChild.required<TemplateRef<unknown>>('body');
}

interface Row {
  key: string;
  label: string;
  text: string;
  empty: boolean;
  tpl: TemplateRef<unknown> | null;
  span: number;
  copy: string | null;
}

/**
 * A description list: label and value pairs laid out in columns. Give the pairs as `items` data, as `<tng-description>` children, or both
 * (children come after the items). Three layouts: `horizontal` (label beside the value), `vertical` (label above the value, in columns) and `stacked`
 * (one pair per line with a divider). It collapses to one column on a phone. Markup is a real `<dl>`.
 *
 * @example
 * ```html
 * <tng-descriptions title="Case" [columns]="2" bordered [items]="[{ label: 'Reference', value: 'DV-1042', copyable: true }, { label: 'Court', value: 'Kings County' }]">
 *   <tng-description label="Status"><tng-tag severity="success">Paid</tng-tag></tng-description>
 * </tng-descriptions>
 * ```
 */
@Component({
  selector: 'tng-descriptions',
  imports: [NgTemplateOutlet, TngCopyButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './descriptions.scss',
  host: {
    class: 'tng-desc',
    '[class.tng-desc--horizontal]': "layout() === 'horizontal'",
    '[class.tng-desc--vertical]': "layout() === 'vertical'",
    '[class.tng-desc--stacked]': "layout() === 'stacked'",
    '[class.tng-desc--bordered]': 'bordered()',
    '[class.tng-desc--sm]': "size() === 'sm'",
    '[style.--tng-desc-cols]': 'cols()',
    '[style.--tng-desc-label-width]': 'labelWidth() || null',
  },
  template: `
    @if (title()) {
      <h3 class="tng-desc__title">{{ title() }}</h3>
    }
    <dl class="tng-desc__list" [attr.aria-label]="title() ? null : ariaLabel() || null">
      @for (r of rows(); track r.key) {
        <div class="tng-desc__row" [style.grid-column]="r.span > 1 ? 'span ' + r.span : null">
          <dt class="tng-desc__label">{{ r.label }}</dt>
          <dd class="tng-desc__value" [class.tng-desc__value--empty]="r.empty">
            @if (r.tpl) {
              <ng-container [ngTemplateOutlet]="r.tpl" />
            } @else {
              {{ r.text }}
            }
            @if (r.copy) {
              <tng-copy-button class="tng-desc__copy" size="sm" [value]="r.copy" [label]="copyText()" [copiedLabel]="copiedText()" [ariaLabel]="copyText() + ': ' + r.label" />
            }
          </dd>
        </div>
      }
    </dl>
  `,
})
export class TngDescriptions {
  private readonly i18n = inject(TngI18n);

  /** The pairs as data. */
  readonly items = input<readonly TngDescriptionItem[]>([]);
  /** A heading above the list; without it set `ariaLabel`. */
  readonly title = input('');
  /** Accessible name of the list when there is no `title`. */
  readonly ariaLabel = input('');
  /** Columns of pairs, 1 to 6 (default 2). Below 560px the list always has one column. */
  readonly columns = input(2, { transform: numberAttribute });
  /** `horizontal`: label beside the value. `vertical`: label above the value. `stacked`: one pair per line, label above the value, with dividers. */
  readonly layout = input<'horizontal' | 'vertical' | 'stacked'>('horizontal');
  /** Draws a border around the list and between pairs. */
  readonly bordered = input(false, { transform: booleanAttribute });
  /** Density: `md` (default) or `sm`. */
  readonly size = input<'sm' | 'md'>('md');
  /** Width of the label column in `horizontal` layout, as a CSS length (default 10rem). */
  readonly labelWidth = input('');
  /** Shows a copy button beside every text value. */
  readonly copyable = input(false, { transform: booleanAttribute });
  /** Shown for a pair without a value. */
  readonly emptyValue = input('-');
  /** Accessible name of the copy buttons (the pair's label is added). */
  readonly copyLabel = input('Copy');
  /** Text shown on a copy button after copying. */
  readonly copiedLabel = input('Copied');

  private readonly children = contentChildren(TngDescription);

  protected readonly cols = computed(() => Math.min(6, Math.max(1, Math.floor(this.columns()) || 1)));
  protected readonly copyText = computed(() => tngText(this.i18n, 'tng.descriptions.copyLabel', this.copyLabel(), 'Copy'));
  protected readonly copiedText = computed(() => tngText(this.i18n, 'tng.descriptions.copiedLabel', this.copiedLabel(), 'Copied'));

  protected readonly rows = computed<Row[]>(() => {
    const cols = this.cols();
    const empty = this.emptyValue();
    const out: Row[] = [];
    const list = Array.isArray(this.items()) ? this.items() : [];
    list.forEach((it, i) => {
      if (!it || it.hidden) return;
      const v = it.value;
      const has = v !== null && v !== undefined && String(v).trim() !== '';
      const text = has ? String(v) : empty;
      const copy = has && (it.copyable ?? this.copyable()) ? text : null;
      out.push({ key: `i${i}`, label: it.label, text, empty: !has, tpl: null, span: Math.min(cols, Math.max(1, Math.floor(it.span ?? 1))), copy });
    });
    this.children().forEach((c, i) => {
      if (c.hidden()) return;
      out.push({
        key: `c${i}`,
        label: c.label(),
        text: '',
        empty: false,
        tpl: c.body(),
        span: Math.min(cols, Math.max(1, Math.floor(c.span()) || 1)),
        copy: (c.copyable() || this.copyable()) && c.copy() ? c.copy() : null,
      });
    });
    return out;
  });
}
