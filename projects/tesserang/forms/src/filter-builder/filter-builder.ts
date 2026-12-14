import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngButton, TngI18n, tngText } from 'tesserang';
import { TngCheckbox } from 'tesserang';
import { TngChips } from 'tesserang';
import { TngDatepicker } from 'tesserang';
import { TngInputNumber } from 'tesserang';
import { TngInputText } from 'tesserang';
import { TngMultiSelect } from 'tesserang';
import { TngSelect } from 'tesserang';
import {
  TNG_FILTER_DEFAULT_OPERATORS,
  TNG_FILTER_OPERATOR_LABELS,
  tngCreateFilterGroup,
  tngCreateFilterRule,
  tngFilterAddTo,
  tngFilterArity,
  tngFilterDefaultValue,
  tngFilterMoveAt,
  tngFilterNodeAt,
  tngFilterRemoveAt,
  tngFilterToString,
  tngFilterUpdateAt,
  tngFromIsoDay,
  tngIsFilterGroup,
  tngNormalizeFilter,
  tngToIsoDay,
  TngFilterField,
  TngFilterFieldType,
  TngFilterGroup,
  TngFilterNode,
  TngFilterOperator,
  TngFilterOption,
  TngFilterRule,
} from './filter-utils';

interface Choice {
  label: string;
  value: string | number | boolean;
}

const TYPES: TngFilterFieldType[] = ['text', 'number', 'boolean', 'date', 'select'];

/**
 * An editor for a nested and/or query. The model is a tree `{ combinator, not?, rules: (rule | group)[] }`; rules are
 * `{ field, operator, value }`. Test rows with `tngEvaluateFilter(row, query)` and describe the query with
 * `tngFilterToString(query)`. Works with `[(value)]`, `ngModel`, reactive forms and Signal Forms.
 *
 * Keyboard: the query is an ARIA tree. Arrow keys move between groups and rules, Right enters a group, Left goes to
 * the parent, Enter edits the focused row, Escape returns to the row, Alt+Up / Alt+Down reorder and Delete removes.
 *
 * @example
 * ```html
 * <tng-filter-builder [fields]="fields" [formControl]="control" ariaLabel="Saved filter" />
 * ```
 */
@Component({
  selector: 'tng-filter-builder',
  imports: [NgTemplateOutlet, FormsModule, TngButton, TngCheckbox, TngChips, TngDatepicker, TngInputNumber, TngInputText, TngMultiSelect, TngSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './filter-builder.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngFilterBuilder), multi: true }],
  host: {
    class: 'tng-filter',
    '[class.tng-disabled]': 'isDisabled()',
  },
  template: `
    <div class="tng-filter__tree" role="tree" [attr.aria-label]="txt().ariaLabel" [attr.aria-disabled]="isDisabled() || null">
      <ng-container [ngTemplateOutlet]="groupTpl" [ngTemplateOutletContext]="{ $implicit: root(), path: [], depth: 1, pos: 1, size: 1 }" />
    </div>
    <span class="tng-filter__live" aria-live="polite" role="status">{{ announcement() }}</span>

    <ng-template #groupTpl let-g let-path="path" let-depth="depth" let-pos="pos" let-size="size">
      <div
        class="tng-filter__item tng-filter__group"
        role="treeitem"
        aria-expanded="true"
        [attr.data-path]="key(path)"
        [attr.aria-level]="depth"
        [attr.aria-posinset]="pos"
        [attr.aria-setsize]="size"
        [attr.aria-label]="groupName(g)"
        [class.tng-filter__group--alt]="depth % 2 === 0"
        [tabindex]="tabKey() === key(path) ? 0 : -1"
        (focus)="onItemFocus($event, path)"
        (keydown)="onItemKey($event, path)"
      >
        <div class="tng-filter__head">
          <div class="tng-filter__combinator" role="group" [attr.aria-label]="txt().combinatorLabel">
            <button type="button" class="tng-filter__seg" [class.is-on]="g.combinator === 'and'" [attr.aria-pressed]="g.combinator === 'and'" [disabled]="isDisabled()" (click)="setCombinator(path, 'and')">{{ txt().andLabel }}</button>
            <button type="button" class="tng-filter__seg" [class.is-on]="g.combinator === 'or'" [attr.aria-pressed]="g.combinator === 'or'" [disabled]="isDisabled()" (click)="setCombinator(path, 'or')">{{ txt().orLabel }}</button>
          </div>
          <button type="button" class="tng-filter__not" [class.is-on]="!!g.not" [attr.aria-pressed]="!!g.not" [disabled]="isDisabled()" (click)="setNot(path, !g.not)">{{ txt().notLabel }}</button>
          <span class="tng-filter__spacer"></span>
          <button tng-button type="button" variant="outline" size="sm" [disabled]="isDisabled()" (click)="addRule(path)">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
            {{ txt().addRuleLabel }}
          </button>
          @if (depth < maxDepth()) {
            <button tng-button type="button" variant="outline" size="sm" [disabled]="isDisabled()" (click)="addGroup(path)">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2.5 4.5h4l1.2 1.5h5.8v6.5h-11z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none" /></svg>
              {{ txt().addGroupLabel }}
            </button>
          }
          @if (depth > 1) {
            <ng-container [ngTemplateOutlet]="actionsTpl" [ngTemplateOutletContext]="{ path: path, pos: pos, size: size, what: txt().groupLabel }" />
          }
        </div>
        <div class="tng-filter__children" role="group">
          @for (child of g.rules; track $index; let i = $index) {
            @if (isGroup(child)) {
              <ng-container [ngTemplateOutlet]="groupTpl" [ngTemplateOutletContext]="{ $implicit: child, path: path.concat(i), depth: depth + 1, pos: i + 1, size: g.rules.length }" />
            } @else {
              <ng-container [ngTemplateOutlet]="ruleTpl" [ngTemplateOutletContext]="{ $implicit: child, path: path.concat(i), depth: depth + 1, pos: i + 1, size: g.rules.length }" />
            }
          } @empty {
            <p class="tng-filter__empty">{{ txt().emptyMessage }}</p>
          }
        </div>
      </div>
    </ng-template>

    <ng-template #ruleTpl let-r let-path="path" let-depth="depth" let-pos="pos" let-size="size">
      @let type = typeOf(r);
      @let arity = arityOf(r);
      <div
        class="tng-filter__item tng-filter__rule"
        role="treeitem"
        [attr.data-path]="key(path)"
        [attr.aria-level]="depth"
        [attr.aria-posinset]="pos"
        [attr.aria-setsize]="size"
        [attr.aria-label]="ruleName(r, pos)"
        [tabindex]="tabKey() === key(path) ? 0 : -1"
        (focus)="onItemFocus($event, path)"
        (keydown)="onItemKey($event, path)"
      >
        <div class="tng-filter__cell tng-filter__cell--field">
          <tng-select
            fluid
            [options]="fieldChoices()"
            optionLabel="label"
            optionValue="value"
            [placeholder]="txt().fieldPlaceholder"
            [ariaLabel]="txt().fieldLabel"
            [disabled]="isDisabled()"
            [ngModel]="r.field || null"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="setField(path, $event)"
          />
        </div>
        <div class="tng-filter__cell tng-filter__cell--op">
          <tng-select
            fluid
            [options]="operatorChoices()[type]"
            optionLabel="label"
            optionValue="value"
            [ariaLabel]="txt().operatorLabel"
            [disabled]="isDisabled() || !r.field"
            [ngModel]="r.operator"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="setOperator(path, $event)"
          />
        </div>
        <div class="tng-filter__cell tng-filter__cell--value">
          @if (r.field && arity !== 'none') {
            @if (arity === 'two') {
              <div class="tng-filter__range">
                <ng-container [ngTemplateOutlet]="valueTpl" [ngTemplateOutletContext]="{ rule: r, path: path, type: type, slot: 0, label: txt().fromLabel }" />
                <span class="tng-filter__and" aria-hidden="true">{{ txt().andLabel.toLowerCase() }}</span>
                <ng-container [ngTemplateOutlet]="valueTpl" [ngTemplateOutletContext]="{ rule: r, path: path, type: type, slot: 1, label: txt().toLabel }" />
              </div>
            } @else if (arity === 'list') {
              @if (type === 'select') {
                <tng-multi-select
                  fluid
                  [options]="optionsOf(r)"
                  optionLabel="label"
                  optionValue="value"
                  [showToggleAll]="false"
                  [placeholder]="txt().selectPlaceholder"
                  [ariaLabel]="txt().valueLabel"
                  [disabled]="isDisabled()"
                  [ngModel]="r.value"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="setValue(path, $event)"
                />
              } @else {
                <tng-chips
                  fluid
                  [addOnBlur]="true"
                  [placeholder]="txt().listPlaceholder"
                  [ariaLabel]="txt().valueLabel"
                  [disabled]="isDisabled()"
                  [ngModel]="strings(r.value)"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="setList(path, type, $event)"
                />
              }
            } @else {
              <ng-container [ngTemplateOutlet]="valueTpl" [ngTemplateOutletContext]="{ rule: r, path: path, type: type, slot: -1, label: txt().valueLabel }" />
            }
          }
        </div>
        <ng-container [ngTemplateOutlet]="actionsTpl" [ngTemplateOutletContext]="{ path: path, pos: pos, size: size, what: txt().ruleLabel }" />
      </div>
    </ng-template>

    <ng-template #valueTpl let-rule="rule" let-path="path" let-type="type" let-slot="slot" let-label="label">
      @switch (type) {
        @case ('number') {
          <tng-input-number
            fluid
            [placeholder]="txt().valuePlaceholder"
            [ariaLabel]="label"
            [disabled]="isDisabled()"
            [ngModel]="valueAt(rule, slot)"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="setValue(path, $event, slot)"
          />
        }
        @case ('date') {
          <tng-datepicker
            fluid
            [placeholder]="txt().valuePlaceholder"
            [ariaLabel]="label"
            [disabled]="isDisabled()"
            [ngModel]="dateOf(valueAt(rule, slot))"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="setDate(path, $event, slot)"
          />
        }
        @case ('boolean') {
          <label class="tng-filter__bool">
            <tng-checkbox binary [ariaLabel]="label" [disabled]="isDisabled()" [ngModel]="valueAt(rule, slot) === true" [ngModelOptions]="{ standalone: true }" (ngModelChange)="setValue(path, $event, slot)" />
            <span>{{ valueAt(rule, slot) === true ? txt().yesLabel : txt().noLabel }}</span>
          </label>
        }
        @case ('select') {
          <tng-select
            fluid
            [options]="optionsOf(rule)"
            optionLabel="label"
            optionValue="value"
            [placeholder]="txt().selectPlaceholder"
            [ariaLabel]="label"
            [disabled]="isDisabled()"
            [ngModel]="valueAt(rule, slot)"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="setValue(path, $event, slot)"
          />
        }
        @default {
          <input
            tngInputText
            fluid
            type="text"
            autocomplete="off"
            [placeholder]="txt().valuePlaceholder"
            [attr.aria-label]="label"
            [disabled]="isDisabled()"
            [value]="valueAt(rule, slot) ?? ''"
            (input)="setValue(path, $any($event.target).value, slot)"
          />
        }
      }
    </ng-template>

    <ng-template #actionsTpl let-path="path" let-pos="pos" let-size="size" let-what="what">
      <div class="tng-filter__actions" role="group">
        <button type="button" class="tng-filter__icon" [disabled]="isDisabled() || pos <= 1" [attr.aria-label]="txt().moveUpLabel + ' (' + what + ' ' + pos + ')'" [title]="txt().moveUpLabel" (click)="move(path, -1)">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 13V3M4 7l4-4 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
        </button>
        <button type="button" class="tng-filter__icon" [disabled]="isDisabled() || pos >= size" [attr.aria-label]="txt().moveDownLabel + ' (' + what + ' ' + pos + ')'" [title]="txt().moveDownLabel" (click)="move(path, 1)">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
        </button>
        <button type="button" class="tng-filter__icon tng-filter__icon--danger" [disabled]="isDisabled()" [attr.aria-label]="txt().removeLabel + ' (' + what + ' ' + pos + ')'" [title]="txt().removeLabel" (click)="remove(path)">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
        </button>
      </div>
    </ng-template>
  `,
})
export class TngFilterBuilder implements ControlValueAccessor {
  /** The query tree being edited; bind with `[(value)]`. */
  readonly value = model<TngFilterGroup>(tngCreateFilterGroup());
  /** The query as a well-formed group: a null or junk `value` reads as an empty group. */
  protected readonly root = computed<TngFilterGroup>(() => (tngIsFilterGroup(this.value() as TngFilterGroup) ? this.value() : tngCreateFilterGroup()));
  /** The fields a rule can test: name, label, type (text, number, boolean, date, select) and options for select. */
  readonly fields = input<readonly TngFilterField[], readonly TngFilterField[] | null | undefined>([], { transform: (v) => v ?? [] });
  /** Operators offered per field type; types left out use the built-in lists. */
  readonly operators = input<Partial<Record<TngFilterFieldType, readonly TngFilterOperator[]>> | null | undefined>();
  /** Replacement texts for operators, such as `{ contains: 'includes' }`. */
  readonly operatorLabels = input<Partial<Record<TngFilterOperator, string>> | null | undefined>();
  /** How deep groups may nest; the top group is level 1 (default 3). */
  readonly maxDepth = input(3, { transform: numberAttribute });
  /** Disables every control. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Accessible name of the whole query tree. */
  readonly ariaLabel = input('Filter');
  /** Text of the button that joins a group's rules with and. */
  readonly andLabel = input('And');
  /** Text of the button that joins a group's rules with or. */
  readonly orLabel = input('Or');
  /** Text of the button that negates a group. */
  readonly notLabel = input('Not');
  /** Accessible name of the and/or switch. */
  readonly combinatorLabel = input('Match rules with');
  /** Text of the add rule button. */
  readonly addRuleLabel = input('Add rule');
  /** Text of the add group button. */
  readonly addGroupLabel = input('Add group');
  /** Accessible name of the remove buttons. */
  readonly removeLabel = input('Remove');
  /** Accessible name of the move up buttons. */
  readonly moveUpLabel = input('Move up');
  /** Accessible name of the move down buttons. */
  readonly moveDownLabel = input('Move down');
  /** Word for a group in accessible names. */
  readonly groupLabel = input('Group');
  /** Word for a rule in accessible names. */
  readonly ruleLabel = input('Rule');
  /** Accessible name of the field picker. */
  readonly fieldLabel = input('Field');
  /** Accessible name of the operator picker. */
  readonly operatorLabel = input('Operator');
  /** Accessible name of the value editor. */
  readonly valueLabel = input('Value');
  /** Accessible name of the first value of a between rule. */
  readonly fromLabel = input('From');
  /** Accessible name of the second value of a between rule. */
  readonly toLabel = input('To');
  /** Placeholder of the field picker. */
  readonly fieldPlaceholder = input('Select a field');
  /** Placeholder of text, number and date values. */
  readonly valuePlaceholder = input('Value');
  /** Placeholder of the list editor for the any of operator. */
  readonly listPlaceholder = input('Type and press Enter');
  /** Placeholder of the option pickers. */
  readonly selectPlaceholder = input('Select');
  /** Text shown beside a ticked boolean value. */
  readonly yesLabel = input('Yes');
  /** Text shown beside an unticked boolean value. */
  readonly noLabel = input('No');
  /** Text shown in a group without rules. */
  readonly emptyMessage = input('No rules yet. Add a rule or a group.');
  /** Announcement after a rule or group is added; `{item}` is replaced by the word. */
  readonly addedMessage = input('{item} added');
  /** Announcement after a rule or group is removed; `{item}` is replaced by the word. */
  readonly removedMessage = input('{item} removed');
  /** Announcement after a move; `{item}`, `{position}` and `{total}` are replaced. */
  readonly movedMessage = input('{item} moved to position {position} of {total}');

  private readonly i18n = inject(TngI18n);

  /** The texts shown, each from its input or the translation layer. */
  protected readonly txt = computed(() => {
    const i = this.i18n;
    return {
      ariaLabel: tngText(i, 'tng.filterBuilder.ariaLabel', this.ariaLabel(), 'Filter'),
      andLabel: tngText(i, 'tng.filterBuilder.andLabel', this.andLabel(), 'And'),
      orLabel: tngText(i, 'tng.filterBuilder.orLabel', this.orLabel(), 'Or'),
      notLabel: tngText(i, 'tng.filterBuilder.notLabel', this.notLabel(), 'Not'),
      combinatorLabel: tngText(i, 'tng.filterBuilder.combinatorLabel', this.combinatorLabel(), 'Match rules with'),
      addRuleLabel: tngText(i, 'tng.filterBuilder.addRuleLabel', this.addRuleLabel(), 'Add rule'),
      addGroupLabel: tngText(i, 'tng.filterBuilder.addGroupLabel', this.addGroupLabel(), 'Add group'),
      removeLabel: tngText(i, 'tng.filterBuilder.removeLabel', this.removeLabel(), 'Remove'),
      moveUpLabel: tngText(i, 'tng.filterBuilder.moveUpLabel', this.moveUpLabel(), 'Move up'),
      moveDownLabel: tngText(i, 'tng.filterBuilder.moveDownLabel', this.moveDownLabel(), 'Move down'),
      groupLabel: tngText(i, 'tng.filterBuilder.groupLabel', this.groupLabel(), 'Group'),
      ruleLabel: tngText(i, 'tng.filterBuilder.ruleLabel', this.ruleLabel(), 'Rule'),
      fieldLabel: tngText(i, 'tng.filterBuilder.fieldLabel', this.fieldLabel(), 'Field'),
      operatorLabel: tngText(i, 'tng.filterBuilder.operatorLabel', this.operatorLabel(), 'Operator'),
      valueLabel: tngText(i, 'tng.filterBuilder.valueLabel', this.valueLabel(), 'Value'),
      fromLabel: tngText(i, 'tng.filterBuilder.fromLabel', this.fromLabel(), 'From'),
      toLabel: tngText(i, 'tng.filterBuilder.toLabel', this.toLabel(), 'To'),
      fieldPlaceholder: tngText(i, 'tng.filterBuilder.fieldPlaceholder', this.fieldPlaceholder(), 'Select a field'),
      valuePlaceholder: tngText(i, 'tng.filterBuilder.valuePlaceholder', this.valuePlaceholder(), 'Value'),
      listPlaceholder: tngText(i, 'tng.filterBuilder.listPlaceholder', this.listPlaceholder(), 'Type and press Enter'),
      selectPlaceholder: tngText(i, 'tng.filterBuilder.selectPlaceholder', this.selectPlaceholder(), 'Select'),
      yesLabel: tngText(i, 'tng.filterBuilder.yesLabel', this.yesLabel(), 'Yes'),
      noLabel: tngText(i, 'tng.filterBuilder.noLabel', this.noLabel(), 'No'),
      emptyMessage: tngText(i, 'tng.filterBuilder.emptyMessage', this.emptyMessage(), 'No rules yet. Add a rule or a group.'),
      addedMessage: tngText(i, 'tng.filterBuilder.addedMessage', this.addedMessage(), '{item} added'),
      removedMessage: tngText(i, 'tng.filterBuilder.removedMessage', this.removedMessage(), '{item} removed'),
      movedMessage: tngText(i, 'tng.filterBuilder.movedMessage', this.movedMessage(), '{item} moved to position {position} of {total}'),
    };
  });

  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly announcement = signal('');
  private readonly focusedKey = signal('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private onChange: (v: TngFilterGroup) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private announceFlip = false;
  private readonly dateCache = new Map<string, Date | null>();
  private readonly stringCache = new WeakMap<object, string[]>();

  protected readonly fieldMap = computed(() => new Map(this.fields().map((f) => [f.name, f])));
  protected readonly fieldChoices = computed<Choice[]>(() => this.fields().map((f) => ({ label: f.label ?? f.name, value: f.name })));
  protected readonly operatorChoices = computed<Record<TngFilterFieldType, Choice[]>>(() => {
    const own = this.operators();
    const labels = this.operatorLabels();
    const out = {} as Record<TngFilterFieldType, Choice[]>;
    for (const t of TYPES) {
      out[t] = (own?.[t] ?? TNG_FILTER_DEFAULT_OPERATORS[t]).map((op) => ({ label: labels?.[op] ?? TNG_FILTER_OPERATOR_LABELS[op], value: op }));
    }
    return out;
  });

  /** The path key that holds the roving tab stop; falls back to the root when that node is gone. */
  protected readonly tabKey = computed(() => {
    const k = this.focusedKey();
    if (!k) return '';
    return tngFilterNodeAt(this.root(), k.split('.').map(Number)) ? k : '';
  });

  // ---- forms ----

  writeValue(v: unknown): void {
    this.value.set(tngNormalizeFilter(v));
  }
  registerOnChange(fn: (v: TngFilterGroup) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  private commit(next: TngFilterGroup): void {
    this.value.set(next);
    this.onChange(next);
    this.onTouched();
  }

  private announce(text: string): void {
    this.announceFlip = !this.announceFlip;
    this.announcement.set(text + (this.announceFlip ? '' : ' '));
  }

  // ---- template helpers ----

  protected key(path: readonly number[]): string {
    return path.join('.');
  }
  protected isGroup(n: TngFilterNode): boolean {
    return tngIsFilterGroup(n);
  }
  protected typeOf(r: TngFilterRule): TngFilterFieldType {
    return this.fieldMap().get(r.field)?.type ?? 'text';
  }
  protected arityOf(r: TngFilterRule) {
    return tngFilterArity(r.operator);
  }
  protected optionsOf(r: TngFilterRule): Choice[] {
    const opts = this.fieldMap().get(r.field)?.options ?? [];
    return opts.map((o) => (typeof o === 'object' ? (o as TngFilterOption) : { label: String(o), value: o }));
  }
  protected valueAt(r: TngFilterRule, slot: number): unknown {
    return slot < 0 ? r.value : Array.isArray(r.value) ? r.value[slot] : null;
  }
  protected dateOf(v: unknown): Date | null {
    if (typeof v !== 'string') return null;
    if (!this.dateCache.has(v)) {
      if (this.dateCache.size > 200) this.dateCache.clear();
      this.dateCache.set(v, tngFromIsoDay(v));
    }
    return this.dateCache.get(v) ?? null;
  }
  protected strings(v: unknown): string[] {
    if (!Array.isArray(v)) return [];
    let s = this.stringCache.get(v);
    if (!s) {
      s = v.map((x) => String(x));
      this.stringCache.set(v, s);
    }
    return s;
  }
  protected groupName(g: TngFilterGroup): string {
    return `${this.txt().groupLabel}: ${g.combinator === 'or' ? this.txt().orLabel : this.txt().andLabel}${g.not ? ', ' + this.txt().notLabel : ''}`;
  }
  protected ruleName(r: TngFilterRule, pos: number): string {
    return tngFilterToString(r, { fields: this.fields(), operatorLabels: this.operatorLabels() ?? undefined }) || `${this.txt().ruleLabel} ${pos}`;
  }

  // ---- edits ----

  protected setCombinator(path: number[], c: 'and' | 'or'): void {
    this.commit(tngFilterUpdateAt(this.root(), path, (g) => ({ ...(g as TngFilterGroup), combinator: c })));
  }

  protected setNot(path: number[], not: boolean): void {
    this.commit(
      tngFilterUpdateAt(this.root(), path, (g) => {
        const { not: _old, ...rest } = g as TngFilterGroup;
        return not ? { ...rest, not: true } : rest;
      }),
    );
  }

  protected addRule(path: number[]): void {
    const group = tngFilterNodeAt(this.root(), path) as TngFilterGroup;
    this.commit(tngFilterAddTo(this.root(), path, tngCreateFilterRule(this.fields()[0])));
    this.announce(this.txt().addedMessage.replace('{item}', this.txt().ruleLabel));
    this.focusPath([...path, group.rules.length], true);
  }

  protected addGroup(path: number[]): void {
    const group = tngFilterNodeAt(this.root(), path) as TngFilterGroup;
    this.commit(tngFilterAddTo(this.root(), path, tngCreateFilterGroup()));
    this.announce(this.txt().addedMessage.replace('{item}', this.txt().groupLabel));
    this.focusPath([...path, group.rules.length], true);
  }

  protected remove(path: number[]): void {
    const node = tngFilterNodeAt(this.root(), path);
    this.commit(tngFilterRemoveAt(this.root(), path));
    this.announce(this.txt().removedMessage.replace('{item}', tngIsFilterGroup(node) ? this.txt().groupLabel : this.txt().ruleLabel));
    this.focusPath(path.slice(0, -1), false);
  }

  protected move(path: number[], delta: -1 | 1): void {
    const parent = tngFilterNodeAt(this.root(), path.slice(0, -1)) as TngFilterGroup;
    const idx = path[path.length - 1];
    const to = idx + delta;
    if (to < 0 || to >= parent.rules.length) return;
    const node = parent.rules[idx];
    this.commit(tngFilterMoveAt(this.root(), path, delta));
    this.announce(
      this.txt().movedMessage
        .replace('{item}', tngIsFilterGroup(node) ? this.txt().groupLabel : this.txt().ruleLabel)
        .replace('{position}', String(to + 1))
        .replace('{total}', String(parent.rules.length)),
    );
    this.focusPath([...path.slice(0, -1), to], false);
  }

  private updateRule(path: number[], fn: (r: TngFilterRule) => TngFilterRule): void {
    this.commit(tngFilterUpdateAt(this.root(), path, (n) => fn(n as TngFilterRule)));
  }

  protected setField(path: number[], name: string | null): void {
    const field = this.fieldMap().get(name ?? '');
    this.updateRule(path, (r) => {
      const oldType = this.typeOf(r);
      const type = field?.type ?? 'text';
      const ops = this.operatorChoices()[type].map((c) => c.value as TngFilterOperator);
      const op = ops.includes(r.operator) ? r.operator : ops[0];
      const keep = oldType === type && type !== 'select' && op === r.operator;
      const next: TngFilterRule = { field: name ?? '', operator: op };
      const value = keep ? r.value : tngFilterDefaultValue(type, op);
      if (value !== undefined) next.value = value;
      return next;
    });
  }

  protected setOperator(path: number[], op: TngFilterOperator): void {
    this.updateRule(path, (r) => {
      const type = this.typeOf(r);
      const from = tngFilterArity(r.operator);
      const to = tngFilterArity(op);
      const next: TngFilterRule = { field: r.field, operator: op };
      let value: unknown;
      if (from === to) value = r.value;
      else if (to === 'none') value = undefined;
      else if (to === 'two') value = [from === 'one' ? r.value : null, null];
      else if (to === 'list') value = from === 'one' && r.value !== null && r.value !== undefined && r.value !== '' ? [r.value] : [];
      else value = Array.isArray(r.value) && r.value.length ? r.value[0] : tngFilterDefaultValue(type, op);
      if (value !== undefined) next.value = value;
      return next;
    });
  }

  protected setValue(path: number[], v: unknown, slot = -1): void {
    this.updateRule(path, (r) => {
      if (slot < 0) return { ...r, value: v };
      const pair = Array.isArray(r.value) ? [...r.value] : [null, null];
      pair[slot] = v;
      return { ...r, value: pair };
    });
  }

  protected setDate(path: number[], d: unknown, slot = -1): void {
    this.setValue(path, d instanceof Date ? tngToIsoDay(d) : null, slot);
  }

  protected setList(path: number[], type: TngFilterFieldType, list: string[] | null): void {
    const items = list ?? [];
    this.setValue(path, type === 'number' ? items.map(Number).filter((n) => isFinite(n)) : items);
  }

  // ---- focus and keyboard ----

  private items(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="treeitem"]'));
  }

  private itemEl(path: readonly number[]): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(`[role="treeitem"][data-path="${path.join('.')}"]`);
  }

  private focusPath(path: readonly number[], intoControl: boolean): void {
    this.focusedKey.set(path.join('.'));
    afterNextRender(
      () => {
        const el = this.itemEl(path);
        if (!el) return;
        const control = intoControl ? this.ownControl(el, true) : null;
        (control ?? el).focus();
      },
      { injector: this.injector },
    );
  }

  /** First focusable control that belongs to the item itself, not to a nested item. */
  private ownControl(item: HTMLElement, skipCombinator = false): HTMLElement | null {
    const sel = skipCombinator
      ? '.tng-filter__cell input:not([disabled]), .tng-filter__cell [role="combobox"]:not([aria-disabled="true"])'
      : 'input:not([disabled]), button:not([disabled]), [role="combobox"]:not([aria-disabled="true"])';
    const controls = Array.from(item.querySelectorAll<HTMLElement>(sel));
    const found = controls.find((c) => c.closest('[role="treeitem"]') === item) ?? null;
    return found ?? (skipCombinator ? this.ownControl(item) : null);
  }

  protected onItemFocus(e: FocusEvent, path: number[]): void {
    if (e.target === e.currentTarget) this.focusedKey.set(path.join('.'));
  }

  protected onItemKey(e: KeyboardEvent, path: number[]): void {
    const item = e.currentTarget as HTMLElement;
    const target = e.target as HTMLElement;
    // only the nearest tree item reacts to a key
    if (target.closest('[role="treeitem"]') !== item) return;
    if (target !== item) {
      // Escape from an editor returns to the row, unless it is closing an open list
      if (e.key === 'Escape' && target.getAttribute('aria-expanded') !== 'true') {
        e.preventDefault();
        e.stopPropagation();
        item.focus();
      }
      return;
    }
    const all = this.items();
    const i = all.indexOf(item);
    const isRoot = path.length === 0;
    const go = (el: HTMLElement | null | undefined) => {
      if (el) {
        e.preventDefault();
        el.focus();
      }
    };
    switch (e.key) {
      case 'ArrowDown':
        if (e.altKey) {
          e.preventDefault();
          if (!isRoot && !this.isDisabled()) this.move(path, 1);
        } else go(all[i + 1]);
        break;
      case 'ArrowUp':
        if (e.altKey) {
          e.preventDefault();
          if (!isRoot && !this.isDisabled()) this.move(path, -1);
        } else go(all[i - 1]);
        break;
      case 'Home':
        go(all[0]);
        break;
      case 'End':
        go(all[all.length - 1]);
        break;
      case 'ArrowRight': {
        const node = tngFilterNodeAt(this.root(), path);
        if (tngIsFilterGroup(node) && node.rules.length) go(this.itemEl([...path, 0]));
        break;
      }
      case 'ArrowLeft':
        if (!isRoot) go(this.itemEl(path.slice(0, -1)));
        break;
      case 'Enter':
      case 'F2':
        go(this.ownControl(item, !item.classList.contains('tng-filter__group')));
        break;
      case 'Delete':
        if (!isRoot && !this.isDisabled()) {
          e.preventDefault();
          this.remove(path);
        }
        break;
    }
  }
}
