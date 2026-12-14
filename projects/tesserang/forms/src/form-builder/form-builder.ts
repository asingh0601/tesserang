import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule, ValueChangeEvent } from '@angular/forms';
import { TngButton } from 'tesserang';
import { TngCheckbox } from 'tesserang';
import { TngChips } from 'tesserang';
import { TngDatepicker } from 'tesserang';
import { TngFileUpload } from 'tesserang';
import { tngFromIsoDay } from '../filter-builder/filter-utils';
import { TngInputNumber } from 'tesserang';
import { TngInputText } from 'tesserang';
import { TngMultiSelect } from 'tesserang';
import { tngUid, TngI18n, tngText } from 'tesserang';
import { TngPassword } from 'tesserang';
import { TngRadioButton } from 'tesserang';
import { TngRating } from 'tesserang';
import { TngSelect } from 'tesserang';
import { TngSlider } from 'tesserang';
import { TngTextarea } from 'tesserang';
import { TngTimePicker } from 'tesserang';
import { TngToggleSwitch } from 'tesserang';
import {
  tngBuildFormGroup,
  tngEvaluateCondition,
  tngFormDefaults,
  tngFormErrorMessage,
  tngFormFields,
  tngIsFormSection,
  tngVisibleFieldNames,
  TNG_FORM_DEFAULT_MESSAGES,
  TngFormField,
  TngFormFieldType,
  TngFormMessages,
  TngFormSchema,
  TngFormSection,
} from './form-utils';

interface Choice {
  label: string;
  value: unknown;
}

interface Node {
  section?: TngFormSection;
  field?: TngFormField;
}

/** Field types whose control can show its value without letting the user change it; the others are disabled in read-only mode. */
const NATIVE_READONLY: readonly TngFormFieldType[] = ['text', 'textarea', 'email', 'tel', 'url', 'number', 'rating'];

/**
 * Renders a whole form from a JSON schema: `<tng-form-builder [schema]="schema" (submitted)="save($event)" />`.
 * It builds a real reactive `FormGroup` (read it as `form()`), keeps the visible fields' values in `[(value)]`,
 * hides fields whose `showIf` condition fails, and shows validation messages after a field is touched or the form
 * is submitted.
 *
 * @example
 * ```html
 * <tng-form-builder #signup [schema]="schema" [(value)]="value" (submitted)="save($event)" submitLabel="Create account" />
 * ```
 */
@Component({
  selector: 'tng-form-builder',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    TngButton,
    TngCheckbox,
    TngChips,
    TngDatepicker,
    TngFileUpload,
    TngInputNumber,
    TngInputText,
    TngMultiSelect,
    TngPassword,
    TngRadioButton,
    TngRating,
    TngSelect,
    TngSlider,
    TngTextarea,
    TngTimePicker,
    TngToggleSwitch,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './form-builder.scss',
  host: {
    class: 'tng-fb-host',
  },
  template: `
    <form class="tng-fb" novalidate [formGroup]="form()" [attr.aria-label]="ariaLabel() || null" (ngSubmit)="submit()">
      <div class="tng-fb__grid">
        @for (n of nodes(); track $index) {
          @if (n.section; as s) {
            @if (sectionVisible(s)) {
              <div class="tng-fb__section" role="group" [style.--tng-fb-span]="span(s.columns)" [attr.aria-labelledby]="s.title ? sectionId($index) : null">
                @if (s.title) {
                  <h3 class="tng-fb__title" [id]="sectionId($index)">{{ s.title }}</h3>
                }
                @if (s.description) {
                  <p class="tng-fb__desc">{{ s.description }}</p>
                }
                <div class="tng-fb__grid">
                  @for (f of s.fields; track f.name) {
                    @if (isVisible(f)) {
                      <ng-container [ngTemplateOutlet]="fieldTpl" [ngTemplateOutletContext]="{ $implicit: f }" />
                    }
                  }
                </div>
              </div>
            }
          } @else if (n.field; as f) {
            @if (isVisible(f)) {
              <ng-container [ngTemplateOutlet]="fieldTpl" [ngTemplateOutletContext]="{ $implicit: f }" />
            }
          }
        }
      </div>

      @if (attempted() && !valid()) {
        <p class="tng-fb__summary" role="alert">{{ invalidText() }}</p>
      }

      @if (showActions()) {
        <div class="tng-fb__actions">
          @if (showSubmit()) {
            <button tng-button type="submit" [disabled]="disabled() || readonly()">{{ submitText() }}</button>
          }
          @if (showReset()) {
            <button tng-button type="button" variant="outline" [disabled]="disabled() || readonly()" (click)="reset()">{{ resetText() }}</button>
          }
        </div>
      }

      <ng-template #fieldTpl let-f>
        <div class="tng-fb__field" [class.tng-fb__field--invalid]="hasError(f)" [style.--tng-fb-span]="span(f.columns)" [attr.data-field]="f.name">
          @switch (f.type) {
            @case ('checkbox') {
              @if (f.options?.length) {
                <ng-container [ngTemplateOutlet]="groupTpl" [ngTemplateOutletContext]="{ $implicit: f }" />
              } @else {
                <div class="tng-fb__inline">
                  <tng-checkbox binary [inputId]="id(f)" [formControlName]="f.name" [invalid]="hasError(f)" />
                  <label [for]="id(f)">{{ f.label ?? f.name }}<ng-container [ngTemplateOutlet]="reqTpl" [ngTemplateOutletContext]="{ $implicit: f }" /></label>
                </div>
              }
            }
            @case ('switch') {
              <div class="tng-fb__inline">
                <tng-toggle-switch [inputId]="id(f)" [formControlName]="f.name" />
                <label [for]="id(f)">{{ f.label ?? f.name }}<ng-container [ngTemplateOutlet]="reqTpl" [ngTemplateOutletContext]="{ $implicit: f }" /></label>
              </div>
            }
            @case ('radio') {
              <ng-container [ngTemplateOutlet]="groupTpl" [ngTemplateOutletContext]="{ $implicit: f }" />
            }
            @case ('slider') {
              <div class="tng-fb__label" [id]="id(f) + '-l'">
                {{ f.label ?? f.name }}<ng-container [ngTemplateOutlet]="reqTpl" [ngTemplateOutletContext]="{ $implicit: f }" />
                <output class="tng-fb__out" [attr.aria-hidden]="true">{{ valueOf(f.name) }}</output>
              </div>
              <div role="group" [id]="id(f)" [attr.aria-labelledby]="id(f) + '-l'">
                <tng-slider fluid [min]="num(f.min, 0)" [max]="num(f.max, 100)" [step]="num(f.step, 1)" [ariaLabel]="f.label ?? f.name" [formControlName]="f.name" [invalid]="hasError(f)" />
              </div>
            }
            @case ('rating') {
              <div class="tng-fb__label" [id]="id(f) + '-l'">{{ f.label ?? f.name }}<ng-container [ngTemplateOutlet]="reqTpl" [ngTemplateOutletContext]="{ $implicit: f }" /></div>
              <div role="group" [id]="id(f)" [attr.aria-labelledby]="id(f) + '-l'">
                <tng-rating [stars]="num(f.max, 5)" [showClear]="!f.required" [readonly]="readonly()" [ariaLabel]="f.label ?? f.name" [formControlName]="f.name" [invalid]="hasError(f)" />
              </div>
            }
            @default {
              <label class="tng-fb__label" [for]="id(f)">{{ f.label ?? f.name }}<ng-container [ngTemplateOutlet]="reqTpl" [ngTemplateOutletContext]="{ $implicit: f }" /></label>
              @switch (f.type) {
                @case ('textarea') {
                  <textarea tngTextarea fluid [id]="id(f)" [rows]="f.rows ?? 4" [formControlName]="f.name" [attr.placeholder]="f.placeholder || null" [attr.maxlength]="f.maxLength ?? null" [readOnly]="readonly()" [invalid]="hasError(f)"></textarea>
                }
                @case ('number') {
                  <tng-input-number fluid [inputId]="id(f)" [formControlName]="f.name" [placeholder]="f.placeholder" [min]="f.min" [max]="f.max" [step]="num(f.step, 1)" [readonly]="readonly()" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                }
                @case ('password') {
                  <tng-password fluid toggleMask [inputId]="id(f)" [formControlName]="f.name" [placeholder]="f.placeholder" [feedback]="!!f.feedback" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                }
                @case ('select') {
                  <tng-select fluid [inputId]="id(f)" [formControlName]="f.name" [options]="choices(f)" optionLabel="label" optionValue="value" [placeholder]="f.placeholder" [showClear]="!f.required" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                }
                @case ('multiselect') {
                  <tng-multi-select fluid [inputId]="id(f)" [formControlName]="f.name" [options]="choices(f)" optionLabel="label" optionValue="value" [placeholder]="f.placeholder" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                }
                @case ('date') {
                  <tng-datepicker fluid [inputId]="id(f)" [formControlName]="f.name" [placeholder]="f.placeholder ?? ''" [min]="date(f.min)" [max]="date(f.max)" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                }
                @case ('time') {
                  <tng-time-picker fluid valueType="string" [inputId]="id(f)" [formControlName]="f.name" [placeholder]="f.placeholder ?? ''" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                }
                @case ('tags') {
                  <tng-chips fluid addOnBlur [inputId]="id(f)" [formControlName]="f.name" [placeholder]="f.placeholder" [max]="f.maxLength ?? null" [readonly]="readonly()" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                }
                @case ('file') {
                  <div [id]="id(f)" role="group" [attr.aria-label]="f.label ?? f.name">
                    <tng-file-upload fluid [formControlName]="f.name" [multiple]="!!f.multiple" [accept]="f.accept" [invalid]="hasError(f)" [ariaLabel]="f.label ?? f.name" />
                  </div>
                }
                @default {
                  <input tngInputText fluid [id]="id(f)" [type]="inputType(f.type)" [formControlName]="f.name" [attr.placeholder]="f.placeholder || null" [attr.maxlength]="f.maxLength ?? null" [attr.autocomplete]="f.type === 'email' ? 'email' : null" [readOnly]="readonly()" [invalid]="hasError(f)" />
                }
              }
            }
          }
          @if (f.help) {
            <p class="tng-fb__help" [id]="id(f) + '-help'">{{ f.help }}</p>
          }
          @if (errorText(f); as err) {
            <p class="tng-fb__error" [id]="id(f) + '-err'">{{ err }}</p>
          }
        </div>
      </ng-template>

      <ng-template #groupTpl let-f>
        <div class="tng-fb__group" role="group" [id]="id(f)" [attr.aria-labelledby]="id(f) + '-l'">
          <div class="tng-fb__label" [id]="id(f) + '-l'">{{ f.label ?? f.name }}<ng-container [ngTemplateOutlet]="reqTpl" [ngTemplateOutletContext]="{ $implicit: f }" /></div>
          <div class="tng-fb__choices">
            @for (o of choices(f); track $index) {
              <label class="tng-fb__choice">
                @if (f.type === 'radio') {
                  <tng-radio-button [name]="id(f)" [value]="o.value" [formControlName]="f.name" [invalid]="hasError(f)" />
                } @else {
                  <tng-checkbox [value]="o.value" [formControlName]="f.name" [invalid]="hasError(f)" />
                }
                <span>{{ o.label }}</span>
              </label>
            }
          </div>
        </div>
      </ng-template>

      <ng-template #reqTpl let-f>
        @if (f.required) {
          <span class="tng-fb__req" aria-hidden="true">*</span><span class="tng-fb__sr"> ({{ requiredText() }})</span>
        }
      </ng-template>
    </form>
  `,
})
export class TngFormBuilder {
  /** The form description: `{ fields: [...] }`, where an entry is a field or a titled section of fields. */
  readonly schema = input<TngFormSchema>({ fields: [] });
  /** The values of the visible fields, keyed by field name; bind with `[(value)]` to read or set them. */
  readonly value = model<Record<string, unknown>>({});
  /** Texts for validation errors; keys not given use the English defaults. */
  readonly messages = input<Partial<TngFormMessages> | null | undefined>();
  /** Disables every field and the buttons. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the values without letting the user change them. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Text of the submit button. */
  readonly submitLabel = input('Submit');
  /** Text of the reset button. */
  readonly resetLabel = input('Reset');
  /** Shows the submit button. */
  readonly showSubmit = input(true, { transform: booleanAttribute });
  /** Shows the reset button. */
  readonly showReset = input(true, { transform: booleanAttribute });
  /** Shows the row of buttons at all; turn it off to drive the form with `submit()` and `reset()`. */
  readonly showActions = input(true, { transform: booleanAttribute });
  /** Text announced when a submit is refused because fields are invalid. */
  readonly invalidMessage = input('Please correct the highlighted fields.');
  /** Hidden text read after the label of a required field. */
  readonly requiredLabel = input('required');
  /** Accessible name of the form. */
  readonly ariaLabel = input<string | null | undefined>();

  /** Emits the values of the visible fields when the form is submitted and valid. */
  readonly submitted = output<Record<string, unknown>>();
  /** Emits after the form is reset to its default values. */
  readonly resetted = output<void>();

  /** The reactive `FormGroup` built from the schema; it is replaced when the schema changes, so read it as `form()`. */
  readonly form = computed<FormGroup>(() => tngBuildFormGroup(this.schema()));
  /** True while every visible field passes its validators. */
  readonly valid = computed(() => {
    this.tick();
    return this.form().valid;
  });

  protected readonly attempted = signal(false);
  private readonly tick = signal(0);
  private readonly uid = tngUid('tng-fb');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private lastJson = '';
  private readonly choiceCache = new WeakMap<object, Choice[]>();
  private readonly dateCache = new Map<string, Date | null>();

  protected readonly fieldList = computed(() => tngFormFields(this.schema()));
  protected readonly nodes = computed<Node[]>(() => (this.schema()?.fields ?? []).map((n) => (tngIsFormSection(n) ? { section: n } : { field: n })));
  private readonly i18n = inject(TngI18n);
  private readonly mergedMessages = computed(() => {
    const own = (this.messages() ?? {}) as Partial<TngFormMessages>;
    const out: Record<string, string> = { ...own } as Record<string, string>;
    for (const k of Object.keys(TNG_FORM_DEFAULT_MESSAGES) as (keyof TngFormMessages)[]) {
      out[k] = tngText(this.i18n, 'tng.formBuilder.messages.' + k, own[k], TNG_FORM_DEFAULT_MESSAGES[k]);
    }
    return out as unknown as TngFormMessages;
  });
  protected readonly submitText = computed(() => tngText(this.i18n, 'tng.formBuilder.submitLabel', this.submitLabel(), 'Submit'));
  protected readonly resetText = computed(() => tngText(this.i18n, 'tng.formBuilder.resetLabel', this.resetLabel(), 'Reset'));
  protected readonly invalidText = computed(() => tngText(this.i18n, 'tng.formBuilder.invalidMessage', this.invalidMessage(), 'Please correct the highlighted fields.'));
  protected readonly requiredText = computed(() => tngText(this.i18n, 'tng.formBuilder.requiredLabel', this.requiredLabel(), 'required'));
  private readonly visibleNames = computed(() => {
    this.tick();
    return tngVisibleFieldNames(this.schema(), this.form().getRawValue());
  });

  constructor() {
    // follow the form of the current schema
    effect((onCleanup) => {
      const form = this.form();
      const sub = form.events.subscribe((e) => {
        this.tick.update((n) => n + 1);
        if (e instanceof ValueChangeEvent) this.afterChange();
      });
      onCleanup(() => sub.unsubscribe());
      untracked(() => {
        const initial = this.value();
        if (initial && Object.keys(initial).length) this.patch(initial);
        this.syncEnabled();
        this.tick.update((n) => n + 1);
        this.emitValue();
      });
    });

    // a value set from outside
    effect(() => {
      const v = this.value();
      const j = this.json(v);
      untracked(() => {
        if (j === this.lastJson) return;
        this.lastJson = j;
        this.patch(v);
      });
    });

    // disabled, readonly or a new schema change which controls are enabled
    effect(() => {
      this.disabled();
      this.readonly();
      this.schema();
      untracked(() => {
        this.syncEnabled();
        this.tick.update((n) => n + 1);
      });
    });

    // keep aria-invalid and aria-describedby of the real controls in step with the messages
    afterRenderEffect(() => {
      this.tick();
      this.visibleNames();
      this.attempted();
      const root = this.host.nativeElement;
      for (const f of this.fieldList()) {
        const el = root.querySelector<HTMLElement>(`[id="${this.id(f).replace(/["\\]/g, '\\$&')}"]`);
        if (!el) continue;
        const ids = [f.help ? this.id(f) + '-help' : '', this.hasError(f) ? this.id(f) + '-err' : ''].filter(Boolean).join(' ');
        if (ids) el.setAttribute('aria-describedby', ids);
        else el.removeAttribute('aria-describedby');
        if (this.hasError(f)) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
        if (f.required && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.getAttribute('role') === 'combobox')) el.setAttribute('aria-required', 'true');
      }
    });
  }

  // ---- public methods ----

  /** Submits the form: invalid fields show their messages and take focus, a valid form emits `submitted`. */
  submit(): void {
    if (this.disabled() || this.readonly()) return;
    this.attempted.set(true);
    const form = this.form();
    form.markAllAsTouched();
    this.syncEnabled();
    this.tick.update((n) => n + 1);
    if (form.invalid) {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.tng-fb__field--invalid input, .tng-fb__field--invalid textarea, .tng-fb__field--invalid [role="combobox"], .tng-fb__field--invalid [tabindex="0"], .tng-fb__field--invalid button')?.focus(), { injector: this.injector });
      return;
    }
    this.submitted.emit(this.snapshot());
  }

  /** Puts every field back to its default value and clears the validation messages. */
  reset(): void {
    this.attempted.set(false);
    this.form().reset(tngFormDefaults(this.schema()));
    this.syncEnabled();
    this.tick.update((n) => n + 1);
    this.emitValue();
    this.resetted.emit();
  }

  // ---- internals ----

  private json(v: unknown): string {
    try {
      return JSON.stringify(v) ?? '';
    } catch {
      return '';
    }
  }

  private snapshot(): Record<string, unknown> {
    const raw = this.form().getRawValue();
    const vis = tngVisibleFieldNames(this.schema(), raw);
    const out: Record<string, unknown> = {};
    for (const f of this.fieldList()) if (vis.has(f.name)) out[f.name] = raw[f.name];
    return out;
  }

  private emitValue(): void {
    const snap = this.snapshot();
    const j = this.json(snap);
    if (j === this.lastJson) return;
    this.lastJson = j;
    this.value.set(snap);
  }

  private afterChange(): void {
    this.syncEnabled();
    this.emitValue();
  }

  private patch(v: Record<string, unknown>): void {
    const next: Record<string, unknown> = {};
    if (!v || typeof v !== 'object') return;
    for (const f of this.fieldList()) {
      if (!(f.name in v)) continue;
      const x = v[f.name];
      next[f.name] = f.type === 'date' && typeof x === 'string' ? (tngFromIsoDay(x) ?? new Date(x)) : x;
    }
    this.form().patchValue(next);
  }

  /** Enables the controls of visible, editable fields and disables the rest. */
  private syncEnabled(): void {
    const form = this.form();
    const raw = form.getRawValue();
    const vis = tngVisibleFieldNames(this.schema(), raw);
    for (const f of this.fieldList()) {
      const c = form.controls[f.name];
      if (!c) continue;
      const want = vis.has(f.name) && !this.disabled() && !f.disabled && !(this.readonly() && !NATIVE_READONLY.includes(f.type));
      if (want && c.disabled) c.enable({ emitEvent: false });
      else if (!want && c.enabled) c.disable({ emitEvent: false });
    }
    form.updateValueAndValidity({ emitEvent: false });
  }

  // ---- template helpers ----

  protected id(f: TngFormField): string {
    return `${this.uid}-${f.name}`;
  }
  protected sectionId(i: number): string {
    return `${this.uid}-section-${i}`;
  }
  protected span(c: number | undefined): number {
    return Math.min(4, Math.max(1, Math.round(c ?? 4)));
  }
  protected num(v: unknown, fallback: number): number {
    const n = Number(v);
    return v === undefined || v === null || v === '' || isNaN(n) ? fallback : n;
  }
  protected date(v: unknown): Date | null {
    if (typeof v !== 'string') return null;
    if (!this.dateCache.has(v)) {
      if (this.dateCache.size > 100) this.dateCache.clear();
      this.dateCache.set(v, tngFromIsoDay(v));
    }
    return this.dateCache.get(v) ?? null;
  }
  protected inputType(t: TngFormFieldType): string {
    return t === 'email' || t === 'tel' || t === 'url' ? t : 'text';
  }
  protected choices(f: TngFormField): Choice[] {
    const opts = f.options;
    if (!opts) return [];
    let c = this.choiceCache.get(opts);
    if (!c) {
      c = opts.map((o) => (typeof o === 'object' ? { label: o.label, value: o.value } : { label: String(o), value: o }));
      this.choiceCache.set(opts, c);
    }
    return c;
  }
  protected isVisible(f: TngFormField): boolean {
    return this.visibleNames().has(f.name);
  }
  protected sectionVisible(s: TngFormSection): boolean {
    this.tick();
    return tngEvaluateCondition(s.showIf, this.form().getRawValue());
  }
  protected valueOf(name: string): unknown {
    this.tick();
    return this.form().controls[name]?.value;
  }
  protected hasError(f: TngFormField): boolean {
    this.tick();
    const c = this.form().controls[f.name];
    return !!c && c.invalid && (c.touched || this.attempted());
  }
  protected errorText(f: TngFormField): string | null {
    if (!this.hasError(f)) return null;
    const c = this.form().controls[f.name];
    return tngFormErrorMessage(c?.errors, { ...this.mergedMessages(), ...(f.messages ?? {}) }, { label: f.label ?? f.name });
  }
}
