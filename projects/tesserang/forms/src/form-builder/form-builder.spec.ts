import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFormBuilder } from './form-builder';
import { TngFormSchema } from './form-utils';

const schema: TngFormSchema = {
  fields: [
    { name: 'name', type: 'text', label: 'Name', required: true, minLength: 3 },
    { name: 'type', type: 'select', label: 'Type', options: ['person', 'company'], default: 'person' },
    { name: 'company', type: 'text', label: 'Company', required: true, showIf: { field: 'type', operator: 'equals', value: 'company' } },
    { name: 'news', type: 'switch', label: 'News' },
  ],
};

@Component({
  imports: [TngFormBuilder],
  template: `<tng-form-builder [schema]="schema()" [(value)]="value" [messages]="messages()" (submitted)="sent.push($event)" [disabled]="off()" />`,
})
class Host {
  schema = signal(schema);
  value = signal<Record<string, unknown>>({});
  messages = signal<Record<string, string>>({});
  off = signal(false);
  sent: Record<string, unknown>[] = [];
  builder = viewChild.required(TngFormBuilder);
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}

async function settle(f: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

const input = (el: HTMLElement, name: string) => el.querySelector<HTMLInputElement>(`[data-field="${name}"] input`)!;
const typeInto = (i: HTMLInputElement, v: string) => {
  i.value = v;
  i.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('tng-form-builder', () => {
  it('builds a real FormGroup and reports the value', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    const b = f.componentInstance.builder();
    expect(Object.keys(b.form().controls)).toEqual(['name', 'type', 'company', 'news']);
    typeInto(input(el, 'name'), 'Ann');
    await settle(f);
    expect(b.form().get('name')!.value).toBe('Ann');
    expect(f.componentInstance.value()['name']).toBe('Ann');
    expect(f.componentInstance.value()['type']).toBe('person');
    expect('company' in f.componentInstance.value()).toBe(false);
  });

  it('shows and hides the conditional field', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    const b = f.componentInstance.builder();
    expect(el.querySelector('[data-field="company"]')).toBeNull();
    b.form().get('type')!.setValue('company');
    await settle(f);
    expect(el.querySelector('[data-field="company"]')).toBeTruthy();
    expect(b.form().get('company')!.enabled).toBe(true);
    b.form().get('type')!.setValue('person');
    await settle(f);
    expect(el.querySelector('[data-field="company"]')).toBeNull();
    expect(b.form().get('company')!.disabled).toBe(true);
  });

  it('shows no message before touch, then messages after blur and after submit', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-fb__error')).toBeNull();
    const name = input(el, 'name');
    name.dispatchEvent(new Event('blur'));
    await settle(f);
    expect(el.querySelector('[data-field="name"] .tng-fb__error')?.textContent).toBe('This field is required');
    typeInto(name, 'ab');
    await settle(f);
    expect(el.querySelector('[data-field="name"] .tng-fb__error')?.textContent).toBe('Enter at least 3 characters');
  });

  it('refuses an invalid submit, then emits the values of a valid one', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    const submit = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    submit.click();
    await settle(f);
    expect(f.componentInstance.sent.length).toBe(0);
    expect(el.querySelector('.tng-fb__summary')).toBeTruthy();
    expect(el.querySelector('[data-field="name"] .tng-fb__error')).toBeTruthy();
    typeInto(input(el, 'name'), 'Ann Lee');
    await settle(f);
    submit.click();
    await settle(f);
    expect(f.componentInstance.sent.length).toBe(1);
    expect(f.componentInstance.sent[0]).toEqual({ name: 'Ann Lee', type: 'person', news: false });
  });

  it('uses message overrides and resets to the defaults', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.messages.set({ required: 'Please fill this in' });
    await settle(f);
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await settle(f);
    expect(el.querySelector('[data-field="name"] .tng-fb__error')?.textContent).toBe('Please fill this in');
    typeInto(input(el, 'name'), 'Ann Lee');
    await settle(f);
    el.querySelector<HTMLButtonElement>('.tng-fb__actions button[type="button"]')!.click();
    await settle(f);
    expect(input(el, 'name').value).toBe('');
    expect(el.querySelector('.tng-fb__error')).toBeNull();
  });

  it('applies a value set from outside and honours disabled', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.value.set({ name: 'Zed', type: 'person', news: true });
    await settle(f);
    expect(input(el, 'name').value).toBe('Zed');
    f.componentInstance.off.set(true);
    await settle(f);
    expect(f.componentInstance.builder().form().get('name')!.disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
  });
});

describe('tng-form-builder hostile input', () => {
  it('survives a null schema, a null value and field names with dots or quotes', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.schema.set(null as unknown as TngFormSchema);
    await settle(f);
    expect(el.querySelectorAll('[data-field]').length).toBe(0);
    f.componentInstance.schema.set({ fields: [{ name: 'a.b', type: 'text', label: 'Dotted', required: true }, { name: 'q"x', type: 'text', label: 'Quoted' }] });
    await settle(f);
    f.componentInstance.value.set(null as unknown as Record<string, unknown>);
    await settle(f);
    const form = f.componentInstance.builder().form();
    expect(Object.keys(form.controls)).toEqual(['a.b', 'q"x']);
    f.componentInstance.builder().submit();
    await settle(f);
    expect(el.querySelectorAll('.tng-fb__field--invalid').length).toBe(1);
  });
});
