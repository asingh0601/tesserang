import {
  TngFormSchema,
  tngBuildFormGroup,
  tngEvaluateCondition,
  tngFormDefaults,
  tngFormErrorMessage,
  tngFormFields,
  tngIsFieldVisible,
  tngVisibleFieldNames,
} from './form-utils';

const schema: TngFormSchema = {
  fields: [
    { name: 'name', type: 'text', required: true, minLength: 3, maxLength: 10 },
    { name: 'email', type: 'email' },
    { name: 'age', type: 'number', min: 18, max: 99 },
    { name: 'code', type: 'text', pattern: '[A-Z]{3}' },
    { name: 'agree', type: 'checkbox', required: true },
    { name: 'tags', type: 'tags', minLength: 2 },
    { name: 'birth', type: 'date', min: '2000-01-01', max: '2010-12-31' },
    {
      title: 'Company',
      fields: [
        { name: 'type', type: 'select', options: ['person', 'company'], default: 'person' },
        { name: 'company', type: 'text', required: true, showIf: { field: 'type', operator: 'equals', value: 'company' } },
      ],
    },
  ],
};

describe('tngBuildFormGroup', () => {
  it('creates one control per field, sections flattened, with defaults', () => {
    const form = tngBuildFormGroup(schema);
    expect(Object.keys(form.controls)).toEqual(['name', 'email', 'age', 'code', 'agree', 'tags', 'birth', 'type', 'company']);
    expect(form.get('name')!.value).toBe('');
    expect(form.get('age')!.value).toBeNull();
    expect(form.get('agree')!.value).toBe(false);
    expect(form.get('tags')!.value).toEqual([]);
    expect(form.get('type')!.value).toBe('person');
    expect(tngFormDefaults(schema)['type']).toBe('person');
    expect(tngFormFields(schema).length).toBe(9);
  });

  it('keeps the first of a repeated name', () => {
    const f = tngBuildFormGroup({ fields: [{ name: 'a', type: 'text', default: 'x' }, { name: 'a', type: 'text', default: 'y' }] });
    expect(f.get('a')!.value).toBe('x');
  });

  it('applies the validators the schema asks for', () => {
    const form = tngBuildFormGroup(schema);
    const name = form.get('name')!;
    expect(name.errors).toEqual({ required: true });
    name.setValue('ab');
    expect(name.errors?.['minlength']).toBeTruthy();
    name.setValue('abcdefghijk');
    expect(name.errors?.['maxlength']).toBeTruthy();
    name.setValue('Ann');
    expect(name.valid).toBe(true);

    form.get('email')!.setValue('nope');
    expect(form.get('email')!.errors?.['email']).toBeTruthy();
    form.get('email')!.setValue('a@b.co');
    expect(form.get('email')!.valid).toBe(true);

    const age = form.get('age')!;
    age.setValue(10);
    expect(age.errors?.['min']).toBeTruthy();
    age.setValue(120);
    expect(age.errors?.['max']).toBeTruthy();
    age.setValue(40);
    expect(age.valid).toBe(true);

    const code = form.get('code')!;
    code.setValue('abc');
    expect(code.errors?.['pattern']).toBeTruthy();
    code.setValue('ABC');
    expect(code.valid).toBe(true);

    expect(form.get('agree')!.errors).toEqual({ required: true });
    form.get('agree')!.setValue(true);
    expect(form.get('agree')!.valid).toBe(true);

    const tags = form.get('tags')!;
    tags.setValue(['a']);
    expect(tags.errors?.['minItems']).toBeTruthy();
    tags.setValue(['a', 'b']);
    expect(tags.valid).toBe(true);

    const birth = form.get('birth')!;
    birth.setValue(new Date(1999, 5, 1));
    expect(birth.errors?.['minDate']).toBeTruthy();
    birth.setValue(new Date(2012, 0, 1));
    expect(birth.errors?.['maxDate']).toBeTruthy();
    birth.setValue(new Date(2005, 0, 1));
    expect(birth.valid).toBe(true);
  });

  it('starts a disabled field disabled', () => {
    const f = tngBuildFormGroup({ fields: [{ name: 'a', type: 'text', disabled: true }] });
    expect(f.get('a')!.disabled).toBe(true);
  });
});

describe('showIf', () => {
  it('evaluates a rule, a group and an array of rules against the values', () => {
    const values = { type: 'company', size: 12 };
    expect(tngEvaluateCondition({ field: 'type', operator: 'equals', value: 'company' }, values)).toBe(true);
    expect(tngEvaluateCondition({ field: 'type', operator: 'equals', value: 'person' }, values)).toBe(false);
    expect(tngEvaluateCondition([{ field: 'type', operator: 'equals', value: 'company' }, { field: 'size', operator: 'gt', value: 10 }], values)).toBe(true);
    expect(
      tngEvaluateCondition({ combinator: 'or', rules: [{ field: 'type', operator: 'equals', value: 'person' }, { field: 'size', operator: 'lt', value: 5 }] }, values),
    ).toBe(false);
    expect(tngEvaluateCondition(undefined, values)).toBe(true);
  });

  it('treats an empty compared value strictly', () => {
    expect(tngEvaluateCondition({ field: 'x', operator: 'equals', value: '' }, { x: 'a' })).toBe(false);
    expect(tngEvaluateCondition({ field: 'x', operator: 'isNotEmpty' }, { x: 'a' })).toBe(true);
  });

  it('lists the visible fields, honouring section conditions', () => {
    expect([...tngVisibleFieldNames(schema, { type: 'person' })]).not.toContain('company');
    expect([...tngVisibleFieldNames(schema, { type: 'company' })]).toContain('company');
    const hiddenSection: TngFormSchema = { fields: [{ showIf: { field: 'a', operator: 'equals', value: 1 }, fields: [{ name: 'b', type: 'text' }] }] };
    expect(tngVisibleFieldNames(hiddenSection, { a: 2 }).size).toBe(0);
    expect(tngVisibleFieldNames(hiddenSection, { a: 1 }).has('b')).toBe(true);
    expect(tngIsFieldVisible({ name: 'c', type: 'text', showIf: { field: 'a', operator: 'equals', value: 1 } }, { a: 1 })).toBe(true);
  });
});

describe('tngFormErrorMessage', () => {
  it('gives English defaults with the details filled in', () => {
    expect(tngFormErrorMessage({ required: true })).toBe('This field is required');
    expect(tngFormErrorMessage({ minlength: { requiredLength: 3, actualLength: 1 } })).toBe('Enter at least 3 characters');
    expect(tngFormErrorMessage({ min: { min: 18, actual: 3 } })).toBe('Enter a value of at least 18');
    expect(tngFormErrorMessage({ email: true })).toBe('Enter a valid e-mail address');
    expect(tngFormErrorMessage({ minItems: { requiredLength: 2 } })).toBe('Choose at least 2');
  });

  it('lets required win and uses overrides, params and a fallback', () => {
    expect(tngFormErrorMessage({ minlength: { requiredLength: 3 }, required: true })).toBe('This field is required');
    expect(tngFormErrorMessage({ required: true }, { required: '{label} is needed' }, { label: 'Name' })).toBe('Name is needed');
    expect(tngFormErrorMessage({ custom: true })).toBe('This value is not valid');
    expect(tngFormErrorMessage({ custom: true }, { custom: 'Nope' })).toBe('Nope');
    expect(tngFormErrorMessage(null)).toBeNull();
  });
});

describe('tngBuildFormGroup hostile schema', () => {
  it('ignores an invalid regular expression instead of throwing', () => {
    const form = tngBuildFormGroup({ fields: [{ name: 'a', type: 'text', pattern: '[' }] });
    form.get('a')!.setValue('anything');
    expect(form.valid).toBe(true);
  });

  it('skips a field named __proto__ and survives null and empty schemas', () => {
    expect(tngFormFields({ fields: [{ name: '__proto__', type: 'text' }, { name: 'ok', type: 'text' }] }).map((f) => f.name)).toEqual(['ok']);
    expect(Object.keys(tngFormDefaults(null))).toEqual([]);
    expect(Object.keys(tngBuildFormGroup({ fields: [] }).controls)).toEqual([]);
  });
});
