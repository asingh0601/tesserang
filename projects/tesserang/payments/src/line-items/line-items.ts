import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { tngCurrencyDecimals } from 'tesserang';
import { tngUid, TngI18n, tngText } from 'tesserang';
import {
  TngDiscountType,
  TngLineItem,
  tngLineItemProblems,
  TngLineItemProblem,
  tngLineTotals,
  TngLineTotalsResult,
  tngMinorToMajor,
  TngOrderDiscount,
  tngParseLooseNumber,
  TngTaxMode,
} from './line-items-math';

/** The texts of the line items table. `{n}`, `{rate}` and `{base}` are replaced. Pass a partial object to `labels` to translate or reword. */
export interface TngLineItemsLabels {
  /** Column header and field name of the description. */
  description: string;
  /** Column header of the quantity. */
  quantity: string;
  /** Column header of the unit price. */
  unitPrice: string;
  /** Column header of the tax rate. */
  tax: string;
  /** Column header of the line discount. */
  discount: string;
  /** Column header of the line total. */
  lineTotal: string;
  /** Hidden header of the actions column. */
  actions: string;
  /** Text of the add button. */
  addRow: string;
  /** Name of one row for assistive technology; `{n}` is the row number. */
  row: string;
  /** Remove button name. */
  remove: string;
  /** Duplicate button name. */
  duplicate: string;
  /** Move up button name. */
  moveUp: string;
  /** Move down button name. */
  moveDown: string;
  /** Text of the empty table. */
  empty: string;
  /** Summary: subtotal. */
  subtotal: string;
  /** Summary: order discount. */
  orderDiscount: string;
  /** Summary: shipping. */
  shipping: string;
  /** Summary: tax of one rate; `{rate}` is the percentage and `{base}` the amount it applies to. */
  taxLine: string;
  /** Summary: tax when prices include tax; `{rate}` and `{base}`. */
  taxLineIncluded: string;
  /** Summary: amount to pay. */
  total: string;
  /** Name of the percent choice of a discount. */
  percent: string;
  /** Name of the amount choice of a discount. */
  amount: string;
  /** Announced after a row was added; `{n}` is its number. */
  announceAdded: string;
  /** Announced after a row was removed; `{n}` is its number. */
  announceRemoved: string;
  /** Announced after a row moved; `{n}` is its new number. */
  announceMoved: string;
}

/** The validation messages of the line items table. */
export interface TngLineItemsMessages {
  /** Description is empty. */
  description: string;
  /** Quantity is empty, zero or negative. */
  quantity: string;
  /** Unit price is empty or negative. */
  unitPrice: string;
  /** Tax rate is outside 0 to 100. */
  taxRate: string;
  /** Discount is negative, above 100 % or above the line amount. */
  discount: string;
}

/** The English default labels. */
export const TNG_LINE_ITEMS_LABELS: Readonly<TngLineItemsLabels> = {
  description: 'Description',
  quantity: 'Qty',
  unitPrice: 'Unit price',
  tax: 'Tax %',
  discount: 'Discount',
  lineTotal: 'Amount',
  actions: 'Actions',
  addRow: 'Add item',
  row: 'item {n}',
  remove: 'Remove',
  duplicate: 'Duplicate',
  moveUp: 'Move up',
  moveDown: 'Move down',
  empty: 'No items yet.',
  subtotal: 'Subtotal',
  orderDiscount: 'Discount',
  shipping: 'Shipping',
  taxLine: 'Tax {rate}% on {base}',
  taxLineIncluded: 'Includes tax {rate}% on {base}',
  total: 'Total',
  percent: '%',
  amount: 'Amount',
  announceAdded: 'Item {n} added',
  announceRemoved: 'Item {n} removed',
  announceMoved: 'Moved to position {n}',
};

/** The English default validation messages. */
export const TNG_LINE_ITEMS_MESSAGES: Readonly<TngLineItemsMessages> = {
  description: 'Enter a description.',
  quantity: 'Enter a quantity above zero.',
  unitPrice: 'Enter a price of zero or more.',
  taxRate: 'Tax must be between 0 and 100.',
  discount: 'The discount is too high.',
};

type Field = 'description' | 'quantity' | 'unitPrice' | 'taxRate' | 'discount';
type EditField = Field | 'shipping' | 'orderDiscount';

function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

/**
 * An invoice style editable table of line items: description, quantity, unit price, tax rate, discount and line total, with
 * add, remove, duplicate and reorder, and a summary of subtotal, order discount, tax by rate, shipping and total. All
 * money is computed in integer minor units (see `tngLineTotals` for the rounding rules). Below 40rem of width each row is
 * shown as a card. Bind `[(items)]`.
 *
 * @example
 * ```html
 * <tng-line-items [(items)]="rows" currency="EUR" locale="de-DE" [taxRates]="[0, 7, 19]" />
 * ```
 */
@Component({
  selector: 'tng-line-items',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './line-items.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngLineItems), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TngLineItems), multi: true },
  ],
  host: { class: 'tng-li', '[class.tng-li--readonly]': 'isReadonly()', '[class.tng-disabled]': 'isDisabled()' },
  template: `
    <div class="tng-li__scroll">
      <table class="tng-li__table" [attr.aria-label]="tableLabel() || null">
        <thead>
          <tr>
            <th scope="col" class="tng-li__h-desc">{{ L().description }}</th>
            <th scope="col" class="tng-li__h-num">{{ L().quantity }}</th>
            <th scope="col" class="tng-li__h-num">{{ L().unitPrice }}</th>
            @if (showTax()) {
              <th scope="col" class="tng-li__h-num">{{ L().tax }}</th>
            }
            @if (showDiscount()) {
              <th scope="col" class="tng-li__h-disc">{{ L().discount }}</th>
            }
            <th scope="col" class="tng-li__h-num">{{ L().lineTotal }}</th>
            @if (!isReadonly()) {
              <th scope="col" class="tng-li__h-act"><span class="tng-li__sr">{{ L().actions }}</span></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (it of items(); track key(it); let i = $index) {
            <tr class="tng-li__row" [attr.data-key]="key(it)" [class.tng-li__row--bad]="shown(it, i).length > 0">
              <td class="tng-li__cell tng-li__cell--desc" [attr.data-label]="L().description">
                @if (isReadonly()) {
                  <span class="tng-li__text">{{ it.description }}</span>
                } @else {
                  <input
                    class="tng-li__input"
                    type="text"
                    autocomplete="off"
                    data-field="description"
                    [value]="it.description"
                    [attr.aria-label]="L().description + ', ' + rowName(i)"
                    [attr.aria-invalid]="bad(it, i, 'description') ? 'true' : null"
                    [attr.aria-describedby]="bad(it, i, 'description') ? errId(it, 'description') : null"
                    [disabled]="isDisabled()"
                    (input)="setText(it, $event)"
                    (keydown)="onDescKey($event, it, i)"
                    (blur)="touch(it)"
                  />
                  @if (bad(it, i, 'description')) {
                    <span class="tng-li__err" [id]="errId(it, 'description')">{{ M().description }}</span>
                  }
                }
              </td>
              <td class="tng-li__cell tng-li__cell--num" [attr.data-label]="L().quantity">
                @if (isReadonly()) {
                  <span class="tng-li__text">{{ fmtQty(it.quantity) }}</span>
                } @else {
                  <input
                    class="tng-li__input tng-li__input--num"
                    type="text"
                    inputmode="decimal"
                    autocomplete="off"
                    [value]="cell(it, 'quantity')"
                    [attr.aria-label]="L().quantity + ', ' + rowName(i)"
                    [attr.aria-invalid]="bad(it, i, 'quantity') ? 'true' : null"
                    [attr.aria-describedby]="bad(it, i, 'quantity') ? errId(it, 'quantity') : null"
                    [disabled]="isDisabled()"
                    (focus)="startEdit(it, 'quantity')"
                    (input)="typeNum(it, 'quantity', $event)"
                    (blur)="endEdit(it)"
                  />
                  @if (bad(it, i, 'quantity')) {
                    <span class="tng-li__err" [id]="errId(it, 'quantity')">{{ M().quantity }}</span>
                  }
                }
              </td>
              <td class="tng-li__cell tng-li__cell--num" [attr.data-label]="L().unitPrice">
                @if (isReadonly()) {
                  <span class="tng-li__text">{{ fmtPrice(it.unitPrice) }}</span>
                } @else {
                  <input
                    class="tng-li__input tng-li__input--num"
                    type="text"
                    inputmode="decimal"
                    autocomplete="off"
                    [value]="cell(it, 'unitPrice')"
                    [attr.aria-label]="L().unitPrice + ', ' + rowName(i)"
                    [attr.aria-invalid]="bad(it, i, 'unitPrice') ? 'true' : null"
                    [attr.aria-describedby]="bad(it, i, 'unitPrice') ? errId(it, 'unitPrice') : null"
                    [disabled]="isDisabled()"
                    (focus)="startEdit(it, 'unitPrice')"
                    (input)="typeNum(it, 'unitPrice', $event)"
                    (blur)="endEdit(it)"
                  />
                  @if (bad(it, i, 'unitPrice')) {
                    <span class="tng-li__err" [id]="errId(it, 'unitPrice')">{{ M().unitPrice }}</span>
                  }
                }
              </td>
              @if (showTax()) {
                <td class="tng-li__cell tng-li__cell--num" [attr.data-label]="L().tax">
                  @if (isReadonly()) {
                    <span class="tng-li__text">{{ fmtQty(it.taxRate) }}</span>
                  } @else if (taxChoices(it).length) {
                    <select
                      class="tng-li__input tng-li__input--num"
                      [attr.aria-label]="L().tax + ', ' + rowName(i)"
                      [disabled]="isDisabled()"
                      (change)="setTaxChoice(it, $event)"
                    >
                      @for (r of taxChoices(it); track r) {
                        <option [value]="r" [selected]="r === (it.taxRate ?? 0)">{{ r }}%</option>
                      }
                    </select>
                  } @else {
                    <input
                      class="tng-li__input tng-li__input--num"
                      type="text"
                      inputmode="decimal"
                      autocomplete="off"
                      [value]="cell(it, 'taxRate')"
                      [attr.aria-label]="L().tax + ', ' + rowName(i)"
                      [attr.aria-invalid]="bad(it, i, 'taxRate') ? 'true' : null"
                      [attr.aria-describedby]="bad(it, i, 'taxRate') ? errId(it, 'taxRate') : null"
                      [disabled]="isDisabled()"
                      (focus)="startEdit(it, 'taxRate')"
                      (input)="typeNum(it, 'taxRate', $event)"
                      (blur)="endEdit(it)"
                    />
                  }
                  @if (bad(it, i, 'taxRate')) {
                    <span class="tng-li__err" [id]="errId(it, 'taxRate')">{{ M().taxRate }}</span>
                  }
                </td>
              }
              @if (showDiscount()) {
                <td class="tng-li__cell tng-li__cell--disc" [attr.data-label]="L().discount">
                  @if (isReadonly()) {
                    <span class="tng-li__text">{{ it.discount ? (it.discountType === 'amount' ? fmtPrice(it.discount) : fmtQty(it.discount) + '%') : '' }}</span>
                  } @else {
                    <span class="tng-li__pair">
                      <input
                        class="tng-li__input tng-li__input--num"
                        type="text"
                        inputmode="decimal"
                        autocomplete="off"
                        [value]="cell(it, 'discount')"
                        [attr.aria-label]="L().discount + ', ' + rowName(i)"
                        [attr.aria-invalid]="bad(it, i, 'discount') ? 'true' : null"
                        [attr.aria-describedby]="bad(it, i, 'discount') ? errId(it, 'discount') : null"
                        [disabled]="isDisabled()"
                        (focus)="startEdit(it, 'discount')"
                        (input)="typeNum(it, 'discount', $event)"
                        (blur)="endEdit(it)"
                      />
                      <select class="tng-li__input tng-li__unit" [attr.aria-label]="L().discount + ', ' + rowName(i)" [disabled]="isDisabled()" (change)="setDiscountType(it, $event)">
                        <option value="percent" [selected]="it.discountType !== 'amount'">{{ L().percent }}</option>
                        <option value="amount" [selected]="it.discountType === 'amount'">{{ currencySymbol() }}</option>
                      </select>
                    </span>
                    @if (bad(it, i, 'discount')) {
                      <span class="tng-li__err" [id]="errId(it, 'discount')">{{ M().discount }}</span>
                    }
                  }
                </td>
              }
              <td class="tng-li__cell tng-li__cell--total" [attr.data-label]="L().lineTotal">
                <output class="tng-li__total">{{ money(totals().lines[i]?.total ?? 0) }}</output>
              </td>
              @if (!isReadonly()) {
                <td class="tng-li__cell tng-li__cell--act">
                  <span class="tng-li__actions" role="group" [attr.aria-label]="L().actions + ', ' + rowName(i)">
                    @if (reorderable()) {
                      <button type="button" class="tng-li__btn" data-act="up" [class.tng-li__btn--off]="i === 0" [attr.aria-disabled]="i === 0 ? 'true' : null" [attr.aria-label]="L().moveUp + ', ' + rowName(i)" [disabled]="isDisabled()" (click)="move(it, -1)">
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" /></svg>
                      </button>
                      <button type="button" class="tng-li__btn" data-act="down" [class.tng-li__btn--off]="i === items().length - 1" [attr.aria-disabled]="i === items().length - 1 ? 'true' : null" [attr.aria-label]="L().moveDown + ', ' + rowName(i)" [disabled]="isDisabled()" (click)="move(it, 1)">
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" /></svg>
                      </button>
                    }
                    @if (allowDuplicate()) {
                      <button type="button" class="tng-li__btn" data-act="dup" [class.tng-li__btn--off]="atMax()" [attr.aria-disabled]="atMax() ? 'true' : null" [attr.aria-label]="L().duplicate + ', ' + rowName(i)" [disabled]="isDisabled()" (click)="duplicate(it)">
                        <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H3.5A1.5 1.5 0 0 0 2 3v5.5A1.5 1.5 0 0 0 3.5 10H4" /></svg>
                      </button>
                    }
                    <button type="button" class="tng-li__btn tng-li__btn--danger" data-act="del" [class.tng-li__btn--off]="items().length <= minItems()" [attr.aria-disabled]="items().length <= minItems() ? 'true' : null" [attr.aria-label]="L().remove + ', ' + rowName(i)" [disabled]="isDisabled()" (click)="remove(it)">
                      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.8 7v4M9.2 7v4" /></svg>
                    </button>
                  </span>
                </td>
              }
            </tr>
          } @empty {
            <tr class="tng-li__empty"><td [attr.colspan]="colCount()">{{ L().empty }}</td></tr>
          }
        </tbody>
      </table>
    </div>

    @if (!isReadonly()) {
      <button type="button" class="tng-li__add" [class.tng-li__btn--off]="atMax()" [attr.aria-disabled]="atMax() ? 'true' : null" [disabled]="isDisabled()" (click)="addRow()">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
        {{ L().addRow }}
      </button>
    }

    <dl class="tng-li__summary">
      <div class="tng-li__sum">
        <dt>{{ L().subtotal }}</dt>
        <dd>{{ money(totals().subtotal) }}</dd>
      </div>
      @if (showOrderDiscount() && (!isReadonly() || totals().discount > 0)) {
        <div class="tng-li__sum">
          <dt>
            <label [for]="odId">{{ L().orderDiscount }}</label>
            @if (!isReadonly()) {
              <span class="tng-li__pair tng-li__pair--sum">
                <input
                  class="tng-li__input tng-li__input--num"
                  [id]="odId"
                  type="text"
                  inputmode="decimal"
                  autocomplete="off"
                  [value]="sumCell('orderDiscount')"
                  [disabled]="isDisabled()"
                  (focus)="startSum('orderDiscount')"
                  (input)="typeSum('orderDiscount', $event)"
                  (blur)="endSum()"
                />
                <select class="tng-li__input tng-li__unit" [attr.aria-label]="L().orderDiscount" [disabled]="isDisabled()" (change)="setOrderDiscountType($event)">
                  <option value="percent" [selected]="orderDiscount().type !== 'amount'">{{ L().percent }}</option>
                  <option value="amount" [selected]="orderDiscount().type === 'amount'">{{ currencySymbol() }}</option>
                </select>
              </span>
            }
          </dt>
          <dd>{{ totals().discount > 0 ? '−' + money(totals().discount) : money(0) }}</dd>
        </div>
      }
      @if (showShipping() && (!isReadonly() || totals().shipping !== 0)) {
        <div class="tng-li__sum">
          <dt>
            <label [for]="shipId">{{ L().shipping }}</label>
            @if (!isReadonly()) {
              <input
                class="tng-li__input tng-li__input--num"
                [id]="shipId"
                type="text"
                inputmode="decimal"
                autocomplete="off"
                [value]="sumCell('shipping')"
                [disabled]="isDisabled()"
                (focus)="startSum('shipping')"
                (input)="typeSum('shipping', $event)"
                (blur)="endSum()"
              />
            }
          </dt>
          <dd>{{ money(totals().shipping) }}</dd>
        </div>
      }
      @for (t of totals().taxLines; track t.rate) {
        @if (t.rate > 0 || t.tax > 0) {
          <div class="tng-li__sum tng-li__sum--tax">
            <dt>{{ taxText(t.rate, t.base) }}</dt>
            <dd>{{ money(t.tax) }}</dd>
          </div>
        }
      }
      <div class="tng-li__sum tng-li__sum--grand">
        <dt>{{ L().total }}</dt>
        <dd>{{ money(totals().total) }}</dd>
      </div>
    </dl>
    <span class="tng-li__sr" role="status" aria-live="polite">{{ announce() }}</span>
  `,
})
export class TngLineItems implements ControlValueAccessor, Validator {
  private readonly injector = inject(Injector);
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly odId = tngUid('tng-li-od');
  protected readonly shipId = tngUid('tng-li-ship');

  /** The rows (two-way). Every change replaces the array, so signals and `OnPush` parents see it. */
  readonly items = model<TngLineItem[]>([]);
  /** ISO 4217 currency code of every amount. */
  readonly currency = input('USD');
  /** Locale tag for number and money formats. Defaults to the `lang` of the page, then `en-US`. */
  readonly locale = input<string | null | undefined>();
  /** Whether prices include tax (`inclusive`) or tax is added on top (`exclusive`). */
  readonly taxMode = input<TngTaxMode>('exclusive');
  /** Tax rates offered in each row's tax list. Leave empty to type the rate. A rate not in the list is kept and shown. */
  readonly taxRates = input<readonly number[]>([0, 5, 10, 20]);
  /** Tax rate given to a new row. */
  readonly defaultTaxRate = input(0, { transform: numberAttribute });
  /** Shows the tax column and the tax breakdown. */
  readonly showTax = input(true, { transform: booleanAttribute });
  /** Shows the discount column. */
  readonly showDiscount = input(true, { transform: booleanAttribute });
  /** Shows the order discount line of the summary. */
  readonly showOrderDiscount = input(true, { transform: booleanAttribute });
  /** Shows the shipping line of the summary. */
  readonly showShipping = input(true, { transform: booleanAttribute });
  /** The order level discount (two-way). */
  readonly orderDiscount = model<TngOrderDiscount>({ type: 'percent', value: null });
  /** Shipping in major units (two-way). */
  readonly shipping = model<number | null>(null);
  /** Tax rate in percent applied to shipping. */
  readonly shippingTaxRate = input(0, { transform: numberAttribute });
  /** Shows the table without editing controls. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables all controls. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the buttons that move a row up or down. */
  readonly reorderable = input(true, { transform: booleanAttribute });
  /** Shows the duplicate button. */
  readonly allowDuplicate = input(true, { transform: booleanAttribute });
  /** Allows negative quantities and prices (credit lines). */
  readonly allowNegative = input(false, { transform: booleanAttribute });
  /** Largest number of rows; the add and duplicate buttons stop there. 0 means no limit. */
  readonly maxItems = input(0, { transform: numberAttribute });
  /** Fewest rows; the remove buttons stop there. */
  readonly minItems = input(0, { transform: numberAttribute });
  /** When to show validation messages: after a row was left (`touched`) or at once (`always`). */
  readonly showErrors = input<'touched' | 'always'>('touched');
  /** Accessible name of the table. */
  readonly ariaLabel = input<string | null | undefined>('Line items');
  /** Replaces some of the texts (partial object). */
  readonly labels = input<Partial<TngLineItemsLabels>>({});
  /** Replaces some of the validation messages (partial object). */
  readonly messages = input<Partial<TngLineItemsMessages>>({});
  /** Emits the totals (minor units) whenever an item, the discount or the shipping changes. */
  readonly totalsChange = output<TngLineTotalsResult>();

  private readonly i18n = inject(TngI18n);
  protected readonly L = computed<TngLineItemsLabels>(() => {
    const user = this.labels();
    const out = { ...TNG_LINE_ITEMS_LABELS } as Record<string, string>;
    for (const k of Object.keys(TNG_LINE_ITEMS_LABELS) as (keyof TngLineItemsLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.lineItems.labels.' + k, user[k], TNG_LINE_ITEMS_LABELS[k]);
    }
    return out as unknown as TngLineItemsLabels;
  });
  protected readonly M = computed<TngLineItemsMessages>(() => {
    const user = this.messages();
    const out = { ...TNG_LINE_ITEMS_MESSAGES } as Record<string, string>;
    for (const k of Object.keys(TNG_LINE_ITEMS_MESSAGES) as (keyof TngLineItemsMessages)[]) {
      out[k] = tngText(this.i18n, 'tng.lineItems.messages.' + k, user[k], TNG_LINE_ITEMS_MESSAGES[k]);
    }
    return out as unknown as TngLineItemsMessages;
  });
  protected readonly tableLabel = computed(() => {
    const v = this.ariaLabel();
    return v == null ? '' : tngText(this.i18n, 'tng.lineItems.ariaLabel', v, 'Line items');
  });
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly isReadonly = computed(() => this.readonly());
  protected readonly announce = signal('');

  private readonly loc = computed(() => this.locale() || this.doc.documentElement?.lang || 'en-US');
  private readonly decimals = computed(() => tngCurrencyDecimals(this.currency(), this.loc()));

  /** The totals of the current rows in minor units (cents), see `tngLineTotals`. */
  readonly totals = computed<TngLineTotalsResult>(() =>
    tngLineTotals(this.items(), {
      currency: this.currency(),
      decimals: this.decimals(),
      taxMode: this.taxMode(),
      orderDiscount: this.orderDiscount(),
      shipping: this.shipping(),
      shippingTaxRate: this.shippingTaxRate(),
    }),
  );

  private readonly moneyFmt = computed(() => {
    try {
      return new Intl.NumberFormat(this.loc(), { style: 'currency', currency: this.currency() });
    } catch {
      return new Intl.NumberFormat('en-US', { minimumFractionDigits: this.decimals(), maximumFractionDigits: this.decimals() });
    }
  });
  private readonly priceFmt = computed(() => new Intl.NumberFormat(this.loc(), { minimumFractionDigits: this.decimals(), maximumFractionDigits: Math.max(this.decimals(), 6) }));
  private readonly qtyFmt = computed(() => new Intl.NumberFormat(this.loc(), { maximumFractionDigits: 6 }));
  protected readonly currencySymbol = computed(() => {
    try {
      return new Intl.NumberFormat(this.loc(), { style: 'currency', currency: this.currency(), currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency')?.value ?? this.currency();
    } catch {
      return this.currency();
    }
  });

  private readonly problems = computed(() => this.items().map((it) => tngLineItemProblems(it, this.allowNegative())));
  private readonly touchedKeys = signal<ReadonlySet<string>>(new Set());
  private readonly edit = signal<{ key: string; field: EditField; text: string } | null>(null);
  protected readonly atMax = computed(() => this.maxItems() > 0 && this.items().length >= this.maxItems());
  protected readonly colCount = computed(() => 3 + (this.showTax() ? 1 : 0) + (this.showDiscount() ? 1 : 0) + 1 + (this.isReadonly() ? 0 : 1));
  protected readonly taxChoices = (it: TngLineItem): number[] => {
    const base = [...this.taxRates()];
    if (!base.length) return [];
    const cur = it.taxRate ?? 0;
    if (!base.includes(cur)) base.push(cur);
    return base.sort((a, b) => a - b);
  };

  private readonly ids = new WeakMap<object, string>();
  private seq = 0;
  private onModelChange: (v: TngLineItem[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  constructor() {
    effect(() => this.totalsChange.emit(this.totals()));
  }

  // ---- forms API ------------------------------------------------------------------------------

  writeValue(v: unknown): void {
    this.items.set(Array.isArray(v) ? (v as TngLineItem[]) : []);
  }
  registerOnChange(fn: (v: TngLineItem[]) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
  /** Reports `lineItems` with the rows that have problems: `{ rows: [{ index, fields }] }`. */
  validate(control: AbstractControl): ValidationErrors | null {
    const v = control.value;
    if (!Array.isArray(v)) return null;
    const rows = (v as TngLineItem[])
      .map((it, index) => ({ index, fields: tngLineItemProblems(it, this.allowNegative()) }))
      .filter((r) => r.fields.length > 0);
    return rows.length ? { lineItems: { rows } } : null;
  }

  // ---- helpers --------------------------------------------------------------------------------

  protected key(it: TngLineItem): string {
    if (it.id !== undefined && it.id !== null) return 'i' + String(it.id);
    let k = this.ids.get(it);
    if (!k) {
      k = 'r' + ++this.seq;
      this.ids.set(it, k);
    }
    return k;
  }
  protected errId(it: TngLineItem, f: string): string {
    return `${this.odId}-${this.key(it)}-${f}`;
  }
  protected rowName(i: number): string {
    return fill(this.L().row, { n: i + 1 });
  }
  protected money(minor: number): string {
    return this.moneyFmt().format(tngMinorToMajor(minor, this.decimals()));
  }
  protected fmtQty(n: number | null | undefined): string {
    return n === null || n === undefined ? '' : this.qtyFmt().format(n);
  }
  protected fmtPrice(n: number | null | undefined): string {
    return n === null || n === undefined ? '' : this.priceFmt().format(n);
  }
  protected taxText(rate: number, base: number): string {
    const t = this.taxMode() === 'inclusive' ? this.L().taxLineIncluded : this.L().taxLine;
    return fill(t, { rate: this.qtyFmt().format(rate), base: this.money(base) });
  }
  protected shown(it: TngLineItem, i: number): TngLineItemProblem[] {
    return this.showErrors() === 'always' || this.touchedKeys().has(this.key(it)) ? (this.problems()[i] ?? []) : [];
  }
  protected bad(it: TngLineItem, i: number, f: TngLineItemProblem): boolean {
    return this.shown(it, i).includes(f);
  }
  protected touch(it: TngLineItem): void {
    const k = this.key(it);
    if (!this.touchedKeys().has(k)) this.touchedKeys.update((s) => new Set(s).add(k));
    this.onTouched();
  }

  /** Text of a numeric cell: what the user is typing, or the formatted value. */
  protected cell(it: TngLineItem, f: Field): string {
    const e = this.edit();
    if (e && e.field === f && e.key === this.key(it)) return e.text;
    const v = it[f as 'quantity'];
    if (f === 'unitPrice') return this.fmtPrice(v as number | null);
    return this.fmtQty(v as number | null);
  }
  protected sumCell(f: 'shipping' | 'orderDiscount'): string {
    const e = this.edit();
    if (e && e.field === f) return e.text;
    const v = f === 'shipping' ? this.shipping() : this.orderDiscount().value;
    return v === null || v === undefined ? '' : f === 'shipping' ? this.fmtPrice(v) : this.fmtQty(v);
  }

  // ---- row editing ----------------------------------------------------------------------------

  private commit(next: TngLineItem[]): void {
    this.items.set(next);
    this.onModelChange(next);
    this.onValidatorChange();
  }
  private patch(it: TngLineItem, p: Partial<TngLineItem>): void {
    const k = this.key(it);
    const upd = { ...it, ...p };
    if (it.id === undefined || it.id === null) this.ids.set(upd, k);
    this.commit(this.items().map((x) => (x === it ? upd : x)));
  }

  protected setText(it: TngLineItem, e: Event): void {
    this.patch(it, { description: (e.target as HTMLInputElement).value });
  }
  protected startEdit(it: TngLineItem, f: Field): void {
    const v = it[f as 'quantity'] as number | null;
    this.edit.set({ key: this.key(it), field: f, text: v === null || v === undefined ? '' : String(v) });
  }
  protected typeNum(it: TngLineItem, f: Field, e: Event): void {
    const text = (e.target as HTMLInputElement).value;
    this.edit.set({ key: this.key(it), field: f, text });
    if (text.trim() === '') this.patch(it, { [f]: null });
    else {
      const n = tngParseLooseNumber(text);
      if (n !== null) this.patch(it, { [f]: n });
    }
  }
  protected endEdit(it: TngLineItem): void {
    this.edit.set(null);
    this.touch(it);
  }
  protected setTaxChoice(it: TngLineItem, e: Event): void {
    this.patch(it, { taxRate: Number((e.target as HTMLSelectElement).value) });
  }
  protected setDiscountType(it: TngLineItem, e: Event): void {
    this.patch(it, { discountType: (e.target as HTMLSelectElement).value as TngDiscountType });
  }

  // ---- summary editing ------------------------------------------------------------------------

  protected startSum(f: 'shipping' | 'orderDiscount'): void {
    const v = f === 'shipping' ? this.shipping() : this.orderDiscount().value;
    this.edit.set({ key: 'sum', field: f, text: v === null || v === undefined ? '' : String(v) });
  }
  protected typeSum(f: 'shipping' | 'orderDiscount', e: Event): void {
    const text = (e.target as HTMLInputElement).value;
    this.edit.set({ key: 'sum', field: f, text });
    const n = text.trim() === '' ? null : tngParseLooseNumber(text);
    if (text.trim() !== '' && n === null) return;
    if (f === 'shipping') this.shipping.set(n);
    else this.orderDiscount.set({ ...this.orderDiscount(), value: n });
  }
  protected endSum(): void {
    this.edit.set(null);
  }
  protected setOrderDiscountType(e: Event): void {
    this.orderDiscount.set({ ...this.orderDiscount(), type: (e.target as HTMLSelectElement).value as TngDiscountType });
  }

  // ---- add, remove, duplicate, move -----------------------------------------------------------

  private focusLater(key: string | null, sel: string): void {
    afterNextRender(
      () => {
        const rows = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('tr[data-key]'));
        const row = key === null ? null : rows.find((r) => r.getAttribute('data-key') === key);
        const target = key === null ? this.host.nativeElement.querySelector<HTMLElement>(sel) : row?.querySelector<HTMLElement>(sel);
        target?.focus();
      },
      { injector: this.injector },
    );
  }

  /** Adds an empty row at the end and moves focus to its description. */
  addRow(): void {
    if (this.isDisabled() || this.isReadonly() || this.atMax()) return;
    const it: TngLineItem = { description: '', quantity: 1, unitPrice: null, taxRate: this.defaultTaxRate(), discount: null };
    this.commit([...this.items(), it]);
    this.announce.set(fill(this.L().announceAdded, { n: this.items().length }));
    this.focusLater(this.key(it), '[data-field=description]');
  }

  /** Inserts a copy of the row below it. */
  duplicate(it: TngLineItem): void {
    if (this.isDisabled() || this.atMax()) return;
    const list = this.items();
    const at = list.indexOf(it);
    if (at < 0) return;
    const copy: TngLineItem = { ...it };
    delete copy.id;
    this.commit([...list.slice(0, at + 1), copy, ...list.slice(at + 1)]);
    this.announce.set(fill(this.L().announceAdded, { n: at + 2 }));
    this.focusLater(this.key(copy), '[data-act=dup]');
  }

  /** Removes the row and moves focus to the row that took its place. */
  remove(it: TngLineItem): void {
    const list = this.items();
    if (this.isDisabled() || list.length <= this.minItems()) return;
    const at = list.indexOf(it);
    if (at < 0) return;
    const next = list.filter((x) => x !== it);
    this.commit(next);
    this.announce.set(fill(this.L().announceRemoved, { n: at + 1 }));
    const nb = next[Math.min(at, next.length - 1)];
    if (nb) this.focusLater(this.key(nb), '[data-act=del]');
    else this.focusLater(null, '.tng-li__add');
  }

  /** Moves the row one place up (-1) or down (1). */
  move(it: TngLineItem, dir: -1 | 1): void {
    const list = [...this.items()];
    const at = list.indexOf(it);
    const to = at + dir;
    if (this.isDisabled() || at < 0 || to < 0 || to >= list.length) return;
    list.splice(at, 1);
    list.splice(to, 0, it);
    this.commit(list);
    this.announce.set(fill(this.L().announceMoved, { n: to + 1 }));
    this.focusLater(this.key(it), dir < 0 ? '[data-act=up]' : '[data-act=down]');
  }

  protected onDescKey(e: KeyboardEvent, it: TngLineItem, i: number): void {
    if (e.altKey && this.reorderable() && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      this.move(it, e.key === 'ArrowUp' ? -1 : 1);
      this.focusLater(this.key(it), '[data-field=description]');
    }
    void i;
  }
}
