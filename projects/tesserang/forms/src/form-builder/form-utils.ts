import { AbstractControl, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { tngEvaluateFilter, tngFromIsoDay, TngFilterGroup, TngFilterOption, TngFilterRule } from '../filter-builder/filter-utils';

/** The kinds of field a form schema can hold. */
export type TngFormFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'email'
  | 'password'
  | 'tel'
  | 'url'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'date'
  | 'time'
  | 'slider'
  | 'rating'
  | 'tags'
  | 'file';

/** A condition on other fields' values, written like a filter rule: `{ field: 'plan', operator: 'equals', value: 'pro' }`. A group or an array of rules (all must hold) also works. */
export type TngFormCondition = TngFilterRule | TngFilterGroup | readonly TngFilterRule[];

/** One field of a form schema. */
export interface TngFormField {
  /** Key of the field in the form value; must be unique in the schema. */
  name: string;
  /** Kind of control to render. */
  type: TngFormFieldType;
  /** Text above the control. */
  label?: string;
  /** Hint inside an empty control. */
  placeholder?: string;
  /** Help text under the control. */
  help?: string;
  /** Choices for select, multiselect, radio and checkbox groups, as plain values or `{ label, value }`. */
  options?: readonly (TngFilterOption | string | number)[];
  /** Starting value (and the value Reset returns to). */
  default?: unknown;
  /** The field must be filled in; a checkbox or switch must be ticked. */
  required?: boolean;
  /** Smallest number, slider or rating value; earliest date as `YYYY-MM-DD`. */
  min?: number | string;
  /** Largest number, slider or rating value; latest date as `YYYY-MM-DD`. */
  max?: number | string;
  /** Fewest characters of text, or fewest items of a list. */
  minLength?: number;
  /** Most characters of text, or most items of a list. */
  maxLength?: number;
  /** Regular expression source the whole text must match. */
  pattern?: string;
  /** Step of a number or slider. */
  step?: number;
  /** Visible lines of a textarea (default 4). */
  rows?: number;
  /** File types a file field accepts, such as `image/*,.pdf`. */
  accept?: string;
  /** Lets a file field take several files. */
  multiple?: boolean;
  /** Shows a strength meter under a password field. */
  feedback?: boolean;
  /** Width in a four column grid, 1 to 4 (default 4, the full row). */
  columns?: 1 | 2 | 3 | 4;
  /** Shows the field only while this condition on the other fields' values holds. */
  showIf?: TngFormCondition;
  /** Starts the field disabled. */
  disabled?: boolean;
  /** Texts for this field's validation errors, overriding the form's `messages`. */
  messages?: Partial<TngFormMessages>;
  /** Extra Angular validators for this field. */
  validators?: ValidatorFn[];
}

/** A titled group of fields. */
export interface TngFormSection {
  /** Heading of the section. */
  title?: string;
  /** Text under the heading. */
  description?: string;
  /** Width in a four column grid, 1 to 4 (default 4). */
  columns?: 1 | 2 | 3 | 4;
  /** Shows the section only while this condition holds. */
  showIf?: TngFormCondition;
  /** The fields of the section; they are part of the same flat form value. */
  fields: TngFormField[];
}

/** The schema of a form: fields and titled sections, in the order they appear. */
export interface TngFormSchema {
  /** The fields and sections. */
  fields: (TngFormField | TngFormSection)[];
}

/** The texts of validation errors; `{requiredLength}`, `{min}`, `{max}` and `{label}` are replaced. */
export interface TngFormMessages {
  /** The field is empty. */
  required: string;
  /** Text is shorter than `minLength`. */
  minlength: string;
  /** Text is longer than `maxLength`. */
  maxlength: string;
  /** Number is below `min`. */
  min: string;
  /** Number is above `max`. */
  max: string;
  /** Text does not match `pattern`. */
  pattern: string;
  /** Text is not an e-mail address. */
  email: string;
  /** A list has fewer items than `minLength`. */
  minItems: string;
  /** A list has more items than `maxLength`. */
  maxItems: string;
  /** Date is before `min`. */
  minDate: string;
  /** Date is after `max`. */
  maxDate: string;
  /** Any other error. */
  invalid: string;
  /** Texts for errors of your own validators, by error key. */
  [key: string]: string;
}

/** English validation messages. */
export const TNG_FORM_DEFAULT_MESSAGES: Readonly<TngFormMessages> = {
  required: 'This field is required',
  minlength: 'Enter at least {requiredLength} characters',
  maxlength: 'Enter no more than {requiredLength} characters',
  min: 'Enter a value of at least {min}',
  max: 'Enter a value of at most {max}',
  pattern: 'This value is not in the expected format',
  email: 'Enter a valid e-mail address',
  minItems: 'Choose at least {requiredLength}',
  maxItems: 'Choose no more than {requiredLength}',
  minDate: 'Choose a date on or after {min}',
  maxDate: 'Choose a date on or before {max}',
  invalid: 'This value is not valid',
};

/** True for a section, false for a field. */
export function tngIsFormSection(n: TngFormField | TngFormSection): n is TngFormSection {
  return Array.isArray((n as TngFormSection).fields);
}

/** All fields of a schema in order, sections flattened (the first of a repeated name wins). */
export function tngFormFields(schema: TngFormSchema | null | undefined): TngFormField[] {
  const out: TngFormField[] = [];
  const seen = new Set<string>();
  const add = (f: TngFormField) => {
    if (f && f.name && f.name !== '__proto__' && !seen.has(f.name)) {
      seen.add(f.name);
      out.push(f);
    }
  };
  for (const n of schema?.fields ?? []) {
    if (tngIsFormSection(n)) n.fields.forEach(add);
    else add(n);
  }
  return out;
}

const LIST_TYPES: readonly TngFormFieldType[] = ['multiselect', 'tags', 'file'];

/** True when the field's value is a list. */
export function tngFormFieldIsList(f: TngFormField): boolean {
  return LIST_TYPES.includes(f.type) || (f.type === 'checkbox' && !!f.options?.length);
}

/** The starting value of a field: its `default`, else a value that suits its type. */
export function tngFormFieldDefault(f: TngFormField): unknown {
  if (f.default !== undefined) return f.default;
  if (tngFormFieldIsList(f)) return [];
  switch (f.type) {
    case 'checkbox':
    case 'switch':
      return false;
    case 'number':
    case 'select':
    case 'radio':
    case 'date':
    case 'time':
      return null;
    case 'rating':
      return 0;
    case 'slider':
      return typeof f.min === 'number' ? f.min : 0;
    default:
      return '';
  }
}

/** The starting value of every field, keyed by name. */
export function tngFormDefaults(schema: TngFormSchema | null | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of tngFormFields(schema)) out[f.name] = tngFormFieldDefault(f);
  return out;
}

function toDate(v: unknown): Date | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  if (typeof v === 'string') {
    const d = tngFromIsoDay(v) ?? new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function dayStart(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** The Angular validators a schema field asks for. */
export function tngFieldValidators(f: TngFormField): ValidatorFn[] {
  const v: ValidatorFn[] = [];
  const list = tngFormFieldIsList(f);
  const boolean = (f.type === 'checkbox' && !list) || f.type === 'switch';
  if (f.required) v.push(boolean ? Validators.requiredTrue : Validators.required);
  if (list) {
    if (f.minLength !== undefined) {
      const n = f.minLength;
      v.push((c: AbstractControl): ValidationErrors | null => (Array.isArray(c.value) && c.value.length > 0 && c.value.length < n ? { minItems: { requiredLength: n, actualLength: c.value.length } } : null));
    }
    if (f.maxLength !== undefined) {
      const n = f.maxLength;
      v.push((c: AbstractControl): ValidationErrors | null => (Array.isArray(c.value) && c.value.length > n ? { maxItems: { requiredLength: n, actualLength: c.value.length } } : null));
    }
  } else if (f.type === 'date') {
    const lo = toDate(f.min);
    const hi = toDate(f.max);
    if (lo) v.push((c: AbstractControl): ValidationErrors | null => {
      const d = toDate(c.value);
      return d && dayStart(d) < dayStart(lo) ? { minDate: { min: String(f.min) } } : null;
    });
    if (hi) v.push((c: AbstractControl): ValidationErrors | null => {
      const d = toDate(c.value);
      return d && dayStart(d) > dayStart(hi) ? { maxDate: { max: String(f.max) } } : null;
    });
  } else {
    if (f.min !== undefined && (f.type === 'number' || f.type === 'slider' || f.type === 'rating') && !isNaN(Number(f.min))) v.push(Validators.min(Number(f.min)));
    if (f.max !== undefined && (f.type === 'number' || f.type === 'slider' || f.type === 'rating') && !isNaN(Number(f.max))) v.push(Validators.max(Number(f.max)));
    if (f.minLength !== undefined && !boolean) v.push(Validators.minLength(f.minLength));
    if (f.maxLength !== undefined && !boolean) v.push(Validators.maxLength(f.maxLength));
    if (f.pattern) {
      try {
        new RegExp(f.pattern);
        v.push(Validators.pattern(f.pattern));
      } catch {
        // an invalid pattern in the schema is ignored instead of breaking the whole form
      }
    }
    if (f.type === 'email') v.push(Validators.email);
  }
  if (f.validators) v.push(...f.validators);
  return v;
}

/** Builds the reactive `FormGroup` of a schema: one `FormControl` per field with its default value and validators. */
export function tngBuildFormGroup(schema: TngFormSchema | null | undefined): FormGroup<Record<string, FormControl<unknown>>> {
  const controls: Record<string, FormControl<unknown>> = {};
  for (const f of tngFormFields(schema)) {
    controls[f.name] = new FormControl<unknown>({ value: tngFormFieldDefault(f), disabled: !!f.disabled }, { validators: tngFieldValidators(f) });
  }
  return new FormGroup(controls);
}

function toGroup(c: TngFormCondition): TngFilterGroup {
  if (Array.isArray(c)) return { combinator: 'and', rules: [...(c as TngFilterRule[])] };
  if (Array.isArray((c as TngFilterGroup).rules)) return c as TngFilterGroup;
  return { combinator: 'and', rules: [c as TngFilterRule] };
}

/** Tests a `showIf` condition against the form's current values. No condition means shown. */
export function tngEvaluateCondition(cond: TngFormCondition | null | undefined, values: Record<string, unknown>): boolean {
  if (!cond) return true;
  return tngEvaluateFilter(values, toGroup(cond), { ignoreIncomplete: false });
}

/** True when a field's own `showIf` holds for these values (a section's condition is not part of this). */
export function tngIsFieldVisible(f: TngFormField, values: Record<string, unknown>): boolean {
  return tngEvaluateCondition(f.showIf, values);
}

/** The names of the fields that are shown for these values, honouring the conditions of fields and sections. */
export function tngVisibleFieldNames(schema: TngFormSchema | null | undefined, values: Record<string, unknown>): Set<string> {
  const out = new Set<string>();
  for (const n of schema?.fields ?? []) {
    if (tngIsFormSection(n)) {
      if (tngEvaluateCondition(n.showIf, values)) for (const f of n.fields) if (tngIsFieldVisible(f, values)) out.add(f.name);
    } else if (tngIsFieldVisible(n, values)) out.add(n.name);
  }
  return out;
}

/**
 * The text for a control's first error: `required` first, then the others. `{key}` placeholders are replaced from the
 * error details (`{requiredLength}`, `{min}`...) and `params` (such as `{label}`). Null when there is no error.
 */
export function tngFormErrorMessage(errors: ValidationErrors | null | undefined, messages: Partial<TngFormMessages> = {}, params: Record<string, unknown> = {}): string | null {
  if (!errors) return null;
  const keys = Object.keys(errors);
  if (!keys.length) return null;
  const key = keys.includes('required') ? 'required' : keys[0];
  const all = { ...TNG_FORM_DEFAULT_MESSAGES, ...messages } as Record<string, string>;
  const detail = errors[key];
  const vars: Record<string, unknown> = { ...params, ...(detail && typeof detail === 'object' ? (detail as Record<string, unknown>) : {}) };
  return (all[key] ?? all['invalid']).replace(/\{(\w+)\}/g, (_m, k: string) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
}
