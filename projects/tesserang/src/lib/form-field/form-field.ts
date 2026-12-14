import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  EnvironmentProviders,
  inject,
  InjectionToken,
  input,
  makeEnvironmentProviders,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, ControlContainer, FormResetEvent, FormSubmittedEvent, NgControl, Validators } from '@angular/forms';
import { TngFloatLabel } from '../float-label/float-label';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngInputGroup, TngInputGroupAddon } from '../input-group/input-group';
import { tngUid } from '../overlay/overlay';

/** Where the label sits: `top` (default, a normal label above the control) or one of the floating label looks of `tng-float-label` (`over`, `in`, `on`). */
export type TngFormFieldLabelVariant = 'top' | 'over' | 'in' | 'on';

/** When the error text appears: `touched` (the control was left, or the form was submitted), `dirty` (changed, or submitted), `submitted` (only after submit) or `always`. */
export type TngShowErrorOn = 'touched' | 'dirty' | 'submitted' | 'always';

/**
 * The text of a validation error. A string is a translation key or plain text (looked up through `TngI18n`, falling back to the
 * string itself), with `{name}` placeholders filled from the error value (`{requiredLength}` for `minlength`). A function gets the error
 * value and returns the text.
 */
export type TngValidationMessage = string | ((error: unknown) => string);

/** Maps an error code (`required`, `email`, `minlength`, a custom validator's key ...) to its message. */
export type TngValidationMessages = Record<string, TngValidationMessage>;

const MESSAGES = new InjectionToken<readonly TngValidationMessages[]>('TNG_VALIDATION_MESSAGES');

/**
 * Sets the error messages every `tng-form-field` of the app uses. Add it to the application providers; several calls merge, the later wins.
 * A single field can still override a code through its `messages` input.
 *
 * @example
 * ```ts
 * provideTngValidationMessages({ required: 'forms.required', minlength: 'Use at least {requiredLength} characters', unique: (e) => 'Already taken' })
 * ```
 */
export function provideTngValidationMessages(messages: TngValidationMessages): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: MESSAGES, multi: true, useValue: messages }]);
}

/** English defaults, used when neither the field nor the app set a message and no translation of `tng.formField.errors.<code>` exists. */
const DEFAULTS: Record<string, string> = {
  required: 'This field is required',
  email: 'Enter a valid email address',
  minlength: 'Enter at least {requiredLength} characters',
  maxlength: 'Enter no more than {requiredLength} characters',
  min: 'The smallest value is {min}',
  max: 'The largest value is {max}',
  pattern: 'This does not have the expected format',
  invalid: 'This value is not valid',
};

/** What `tng-form-field` needs from a Signal Forms field state (`form.email()`): the members it reads, all signals or functions. */
export interface TngFieldState {
  /** True while the field has errors. */
  invalid(): boolean;
  /** True once the user left the field. */
  touched(): boolean;
  /** True once the user changed the value. */
  dirty?(): boolean;
  /** True while an async validator runs. */
  pending?(): boolean;
  /** True when the field is required by its schema. */
  required?(): boolean;
  /** The current errors; `kind` is the code, `message` an optional text. */
  errors(): readonly { kind: string; message?: string }[];
}

/** Marks an element as the leading addon of a `tng-form-field` (an icon or a short text), drawn joined to the control. Top label variant only. */
@Directive({ selector: '[tngFieldPrefix]' })
export class TngFieldPrefix {}

/** Marks an element as the trailing addon of a `tng-form-field` (an icon, a unit), drawn joined to the control. Top label variant only. */
@Directive({ selector: '[tngFieldSuffix]' })
export class TngFieldSuffix {}

/** Marks rich content (a link, an icon with text) as the hint of a `tng-form-field`, shown where the `hint` text goes. */
@Directive({ selector: '[tngFieldHint]' })
export class TngFieldHint {}

interface FieldInfo {
  invalid: boolean;
  touched: boolean;
  dirty: boolean;
  pending: boolean;
  hasValue: boolean;
  required: boolean;
  errors: { kind: string; value: unknown; message?: string }[];
}

/**
 * Lays out one form control with its label, a required mark, a hint, the error text and the valid / invalid state. Put the control inside
 * (`tngInputText`, `tng-select`, `tng-input-number`, `tng-phone-input` ...). The wrapper gives the control an id and points the label at it,
 * sets `aria-describedby` (hint and error), `aria-invalid` and `aria-required` on it, and shows the first error after the control was touched.
 *
 * The state comes from the control inside (`ngModel`, `formControlName`, `[formControl]`), from `[control]`, or for Signal Forms from `[fieldState]="form.email()"`.
 * Error texts: `[error]` (a server message, shown at once), `[messages]` (per field), `provideTngValidationMessages` (app wide), then English defaults;
 * all go through `TngI18n`. Several fields in one `<form novalidate>` reveal their errors together on submit (the wrapper listens to the surrounding form, or use `[submitted]`).
 *
 * @example
 * ```html
 * <tng-form-field label="Email" hint="We never share it" [control]="form.controls.email">
 *   <input tngInputText type="email" formControlName="email" autocomplete="email" />
 * </tng-form-field>
 * ```
 */
@Component({
  selector: 'tng-form-field',
  imports: [NgTemplateOutlet, TngFloatLabel, TngInputGroup, TngInputGroupAddon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './form-field.scss',
  host: {
    class: 'tng-form-field',
    '[class.tng-form-field--invalid]': 'showInvalid()',
    '[class.tng-form-field--valid]': 'showValidState()',
    '[class.tng-form-field--required]': 'isRequired()',
    '[class.tng-form-field--float]': 'labelVariant() !== "top"',
    '[attr.role]': 'groupMode() ? "group" : null',
    '[attr.aria-labelledby]': 'groupMode() && label() ? labelId : null',
  },
  template: `
    <ng-template #ctl><ng-content /></ng-template>
    <ng-template #pre><ng-content select="[tngFieldPrefix]" /></ng-template>
    <ng-template #suf><ng-content select="[tngFieldSuffix]" /></ng-template>
    <ng-template #hintSlot><ng-content select="[tngFieldHint]" /></ng-template>

    @if (labelVariant() === 'top') {
      @if (label()) {
        @if (groupMode()) {
          <span class="tng-form-field__label" [id]="labelId">
            {{ label() }}
            @if (isRequired()) {
              <span class="tng-form-field__req" aria-hidden="true">*</span><span class="tng-form-field__sr">{{ requiredText() }}</span>
            }
          </span>
        } @else {
          <label class="tng-form-field__label" [id]="labelId" [attr.for]="forId() || null">
            {{ label() }}
            @if (isRequired()) {
              <span class="tng-form-field__req" aria-hidden="true">*</span><span class="tng-form-field__sr">{{ requiredText() }}</span>
            }
          </label>
        }
      }
      @if (prefix() || suffix()) {
        <tng-input-group class="tng-form-field__body">
          @if (prefix()) {
            <tng-input-group-addon><ng-container *ngTemplateOutlet="pre" /></tng-input-group-addon>
          }
          <ng-container *ngTemplateOutlet="ctl" />
          @if (suffix()) {
            <tng-input-group-addon><ng-container *ngTemplateOutlet="suf" /></tng-input-group-addon>
          }
        </tng-input-group>
      } @else {
        <div class="tng-form-field__body"><ng-container *ngTemplateOutlet="ctl" /></div>
      }
    } @else {
      <tng-float-label class="tng-form-field__body" [variant]="floatVariant()">
        <ng-container *ngTemplateOutlet="ctl" />
        <label [id]="labelId" [attr.for]="forId() || null">
          {{ label() }}
          @if (isRequired()) {
            <span class="tng-form-field__req" aria-hidden="true">*</span><span class="tng-form-field__sr">{{ requiredText() }}</span>
          }
        </label>
      </tng-float-label>
    }

    <div class="tng-form-field__msg" aria-live="polite">
      @if (errorText(); as err) {
        <span class="tng-form-field__error" [id]="errId">{{ err }}</span>
      } @else if (validText()) {
        <span class="tng-form-field__ok" [id]="okId">{{ validText() }}</span>
      } @else if (hint() || hasHintSlot()) {
        <span class="tng-form-field__hint" [id]="hintId">
          {{ hint() }}
          <ng-container *ngTemplateOutlet="hintSlot" />
        </span>
      }
    </div>
  `,
})
export class TngFormField {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly i18n = inject(TngI18n);
  private readonly appMessages = inject(MESSAGES, { optional: true });
  private readonly container = inject(ControlContainer, { optional: true });

  protected readonly labelId = tngUid('tng-ff-label');
  protected readonly hintId = tngUid('tng-ff-hint');
  protected readonly errId = tngUid('tng-ff-err');
  protected readonly okId = tngUid('tng-ff-ok');
  private readonly autoId = tngUid('tng-ff-ctl');

  /** The label text. Leave empty for a field whose control has its own accessible name. */
  readonly label = input('');
  /** Help text under the control. Replaced by the error text while there is one. */
  readonly hint = input('');
  /** Marks the field as required: shows the star and sets `aria-required`. Detected by itself for `Validators.required` and for a Signal Forms `required` rule. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Where the label sits: `top` (default), or a floating look: `over`, `in`, `on` (see `tng-float-label`). Prefix and suffix addons need `top`. */
  readonly labelVariant = input<TngFormFieldLabelVariant>('top');
  /** The form control to read state and errors from, when it can not be found inside (a `tngInputText` with `ngModel` or `formControlName` is found by itself). */
  readonly control = input<AbstractControl | null | undefined>();
  /** Signal Forms state of the field (`form.email()`): `invalid`, `touched`, `errors` and so on. */
  readonly fieldState = input<TngFieldState | null | undefined>();
  /** An error text that comes from outside the form (a server response). Shown at once, whatever the control state; empty hides it. */
  readonly error = input('');
  /** Texts for this field only, by error code; they win over the app wide ones. See `TngValidationMessage`. */
  readonly messages = input<TngValidationMessages>({});
  /** When the error text appears; see `TngShowErrorOn`. Default `touched`. */
  readonly showErrorOn = input<TngShowErrorOn>('touched');
  /** Tells the field its form was submitted, so errors show even on untouched controls. Not needed inside a `<form>` with `ngForm` or `[formGroup]`, which is followed by itself. */
  readonly submitted = input(false, { transform: booleanAttribute });
  /** Shows the success look when the control is valid, touched or changed, and not empty. */
  readonly showValid = input(false, { transform: booleanAttribute });
  /** Forces the success look on (true) or off (false) whatever the control says; leave unset to follow `showValid`. */
  readonly valid = input<boolean | null | undefined>();
  /** Text shown in the success colour while the field is valid, in place of the hint (for example "Looks good"). */
  readonly validMessage = input('');
  /** Id of the control inside, when it is not found automatically (a custom control) or when the page must be rendered on the server with the label already linked. */
  readonly controlId = input<string | null | undefined>();
  /** Accessible text of the required star, read by screen readers. */
  readonly requiredLabel = input('required');

  private readonly ngControl = contentChild(NgControl);
  protected readonly prefix = contentChild(TngFieldPrefix);
  protected readonly suffix = contentChild(TngFieldSuffix);
  private readonly hintContent = contentChild(TngFieldHint);
  protected readonly hasHintSlot = computed(() => !!this.hintContent());

  private readonly tick = signal(0);
  private readonly ready = signal(false);
  private readonly formSubmitted = signal(false);
  private readonly foundId = signal('');
  protected readonly groupMode = signal(false);
  private readonly elRequired = signal(false);

  private readonly activeControl = computed<AbstractControl | null>(() => {
    this.ready();
    // a Signal Forms field binds a stand-in NgControl that is no AbstractControl: its state comes from fieldState
    if (this.fieldState()) return null;
    const c = this.control() ?? this.ngControl()?.control ?? null;
    return c && c.events ? c : null;
  });

  protected readonly requiredText = computed(() => tngText(this.i18n, 'tng.formField.requiredLabel', this.requiredLabel(), 'required'));
  protected readonly floatVariant = computed(() => (this.labelVariant() === 'top' ? 'over' : this.labelVariant()) as 'over' | 'in' | 'on');
  protected readonly forId = computed(() => this.controlId() || this.foundId());

  private readonly info = computed<FieldInfo>(() => {
    this.tick();
    const st = this.fieldState();
    if (st) {
      const errors = st.errors().map((e) => ({ kind: e.kind, value: e, message: e.message }));
      return { invalid: st.invalid(), touched: st.touched(), dirty: st.dirty?.() ?? false, pending: st.pending?.() ?? false, hasValue: true, required: st.required?.() ?? false, errors };
    }
    const c = this.activeControl();
    if (!c) return { invalid: false, touched: false, dirty: false, pending: false, hasValue: false, required: false, errors: [] };
    const v: unknown = c.value;
    const errors = Object.entries(c.errors ?? {}).map(([kind, value]) => ({
      kind,
      value,
      message: value && typeof value === 'object' && typeof (value as { message?: unknown }).message === 'string' ? (value as { message: string }).message : undefined,
    }));
    return {
      invalid: c.invalid,
      touched: c.touched,
      dirty: c.dirty,
      pending: c.pending,
      hasValue: v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0),
      required: c.hasValidator(Validators.required) || c.hasValidator(Validators.requiredTrue),
      errors,
    };
  });

  protected readonly isRequired = computed(() => this.required() || this.info().required || this.elRequired());

  private readonly revealed = computed(() => {
    const i = this.info();
    const sub = this.submitted() || this.formSubmitted();
    switch (this.showErrorOn()) {
      case 'always':
        return true;
      case 'submitted':
        return sub;
      case 'dirty':
        return i.dirty || sub;
      default:
        return i.touched || sub;
    }
  });

  /** The error text now shown: the outside error, else the first control error once revealed. */
  protected readonly errorText = computed(() => {
    const outside = this.error();
    if (outside) return this.say(outside, {});
    const i = this.info();
    if (!i.invalid || i.pending || !this.revealed() || !i.errors.length) return '';
    const e = i.errors[0];
    return this.messageFor(e.kind, e.value, e.message);
  });

  protected readonly showInvalid = computed(() => !!this.errorText());

  protected readonly showValidState = computed(() => {
    if (this.showInvalid()) return false;
    const forced = this.valid();
    if (forced !== null && forced !== undefined) return forced;
    const i = this.info();
    return this.showValid() && !!this.activeControl() && !i.invalid && !i.pending && i.hasValue && (i.touched || i.dirty);
  });

  protected readonly validText = computed(() => (this.showValidState() ? this.say(this.validMessage(), {}) : ''));

  constructor() {
    const destroyRef = inject(DestroyRef);
    // follow the control: status, touched, pristine and value changes
    effect((onCleanup) => {
      const c = this.activeControl();
      if (!c) return;
      const sub = c.events.subscribe(() => this.tick.update((n) => n + 1));
      onCleanup(() => sub.unsubscribe());
    });

    // follow the surrounding form: submit reveals every error, reset hides them again (the form's group is only bound after construction)
    afterNextRender(() => {
      const form = (this.container as unknown as { formDirective?: { form?: AbstractControl; submitted?: boolean } } | null)?.formDirective;
      if (form?.submitted) this.formSubmitted.set(true);
      const sub = form?.form?.events.subscribe((ev) => {
        if (ev instanceof FormSubmittedEvent) this.formSubmitted.set(true);
        else if (ev instanceof FormResetEvent) this.formSubmitted.set(false);
      });
      if (sub) destroyRef.onDestroy(() => sub.unsubscribe());
    });

    afterNextRender(() => this.ready.set(true));

    // wire the control element: id, aria-describedby, aria-invalid, aria-required
    let setInvalid = false;
    let setRequired = false;
    afterRenderEffect(() => {
      const err = this.errorText();
      const ok = this.validText();
      const hint = !err && !ok && (this.hint() || this.hasHintSlot());
      const required = this.isRequired();
      const explicit = this.controlId();
      this.labelVariant();
      const el = explicit ? this.host.ownerDocument.getElementById(explicit) : this.findControl();
      this.groupMode.set(!el);
      if (!el) return;
      if (!explicit) {
        if (!el.id) el.id = this.autoId;
        if (this.foundId() !== el.id) this.foundId.set(el.id);
      }
      const own = [err ? this.errId : null, ok ? this.okId : null, hint ? this.hintId : null].filter((x): x is string => !!x);
      const ours = new Set([this.errId, this.okId, this.hintId]);
      const kept = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((t) => t && !ours.has(t));
      const next = [...kept, ...own].join(' ');
      if (next) el.setAttribute('aria-describedby', next);
      else el.removeAttribute('aria-describedby');
      if (err) {
        el.setAttribute('aria-invalid', 'true');
        setInvalid = true;
      } else if (setInvalid) {
        el.removeAttribute('aria-invalid');
        setInvalid = false;
      }
      const native = (el as HTMLInputElement).required === true || el.getAttribute('aria-required') === 'true';
      if (this.elRequired() !== (native && !setRequired)) this.elRequired.set(native && !setRequired);
      if (required && !native) {
        el.setAttribute('aria-required', 'true');
        setRequired = true;
      } else if (!required && setRequired) {
        el.removeAttribute('aria-required');
        setRequired = false;
      }
    });
  }

  /** The element that holds the value: the first text box, select, textarea or combobox inside the field, not in the label or hint. */
  private findControl(): HTMLElement | null {
    const body = this.host.querySelector('.tng-form-field__body');
    if (!body) return null;
    return body.querySelector<HTMLElement>(
      'input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button]), textarea, select, [role=combobox], [role=textbox], [role=spinbutton], [contenteditable=true]',
    );
  }

  private say(text: string, params: Record<string, unknown>): string {
    return text ? this.i18n.tr(text, text, params as Record<string, string | number>) : '';
  }

  private messageFor(kind: string, value: unknown, own: string | undefined): string {
    const params: Record<string, unknown> = value && typeof value === 'object' ? { ...(value as Record<string, unknown>) } : { value };
    const merged: TngValidationMessages = {};
    for (const m of this.appMessages ?? []) Object.assign(merged, m);
    const pick = (m: TngValidationMessage | undefined): string | null => (m === undefined ? null : typeof m === 'function' ? m(value) : this.say(m, params));
    const local = pick(this.messages()[kind]);
    if (local !== null) return local;
    if (own) return own;
    const app = pick(merged[kind]);
    if (app !== null) return app;
    const base = DEFAULTS[kind] ?? DEFAULTS['invalid'];
    return this.i18n.tr('tng.formField.errors.' + (DEFAULTS[kind] ? kind : 'invalid'), base, params as Record<string, string | number>);
  }
}
