import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngWhatsappBuilder } from './whatsapp-builder';
import {
  TNG_WHATSAPP_DEFAULT_LIMITS,
  TngWhatsappTemplate,
  tngWhatsappDetectStyle,
  tngWhatsappEmptyTemplate,
  tngWhatsappFromPayload,
  tngWhatsappInsert,
  tngWhatsappLimits,
  tngWhatsappNameValid,
  tngWhatsappNextVariable,
  tngWhatsappParseFormatting,
  tngWhatsappPlainText,
  tngWhatsappRenderFormatting,
  tngWhatsappSetExample,
  tngWhatsappSubstitute,
  tngWhatsappToCloudApiPayload,
  tngWhatsappValidate,
  tngWhatsappVariableKeys,
  tngWhatsappVariables,
  tngWhatsappWrap,
} from './whatsapp-template';

const base = (over: Partial<TngWhatsappTemplate> = {}): TngWhatsappTemplate => ({
  name: 'order_update',
  language: 'en_US',
  category: 'utility',
  header: { type: 'none' },
  body: { text: 'Hi {{1}}, order {{2}} shipped today.', examples: ['Asha', '1042'] },
  buttons: [],
  ...over,
});
const codes = (t: TngWhatsappTemplate, style: 'number' | 'name' = 'number') => tngWhatsappValidate(t, style).map((i) => i.code);

describe('whatsapp variables', () => {
  it('finds tokens and flags invalid keys per style', () => {
    const v = tngWhatsappVariables('a {{1}} b {{x}} c {{ 2 }}', 'number');
    expect(v.map((x) => x.valid)).toEqual([true, false, false]);
    const n = tngWhatsappVariables('{{first_name}} {{1}} {{Name}}', 'name');
    expect(n.map((x) => x.valid)).toEqual([true, false, false]);
  });

  it('lists distinct keys: numbers ascending, names in order of appearance', () => {
    expect(tngWhatsappVariableKeys('{{2}} {{1}} {{2}}', 'number')).toEqual([
      { key: '1', index: 0 },
      { key: '2', index: 1 },
    ]);
    expect(tngWhatsappVariableKeys('{{b}} {{a}} {{b}}', 'name')).toEqual([
      { key: 'b', index: 0 },
      { key: 'a', index: 1 },
    ]);
  });

  it('inserts the next number or name', () => {
    expect(tngWhatsappNextVariable('', 'number')).toBe('{{1}}');
    expect(tngWhatsappNextVariable('x {{1}} {{2}}', 'number')).toBe('{{3}}');
    expect(tngWhatsappNextVariable('{{variable_1}}', 'name')).toBe('{{variable_2}}');
  });

  it('substitutes examples and leaves missing ones as written', () => {
    expect(tngWhatsappSubstitute('Hi {{1}} {{2}}', 'number', ['Asha'])).toBe('Hi Asha {{2}}');
    expect(tngWhatsappSubstitute('Hi {{n}}', 'name', ['$& $1'])).toBe('Hi $& $1');
  });

  it('sets examples without sparse holes', () => {
    expect(tngWhatsappSetExample([], 2, 'c')).toEqual(['', '', 'c']);
    expect(tngWhatsappSetExample(['a'], 5000, 'x')).toEqual(['a']);
  });

  it('detects the style', () => {
    expect(tngWhatsappDetectStyle('Hi {{first_name}}')).toBe('name');
    expect(tngWhatsappDetectStyle('Hi {{1}}')).toBe('number');
  });
});

describe('whatsapp variable validation', () => {
  it('accepts a correct body', () => {
    expect(codes(base())).toEqual([]);
  });

  it('requires sequential numbers starting at 1', () => {
    expect(codes(base({ body: { text: 'Hi {{2}} bye', examples: ['', 'x'] } }))).toContain('variable.sequence');
    expect(codes(base({ body: { text: 'a {{1}} b {{3}} c', examples: ['x', '', 'y'] } }))).toContain('variable.sequence');
  });

  it('rejects a variable at the very start or end, ignoring surrounding spaces', () => {
    expect(codes(base({ body: { text: '{{1}} is here', examples: ['x'] } }))).toContain('variable.start');
    expect(codes(base({ body: { text: 'Code is {{1}}', examples: ['x'] } }))).toContain('variable.end');
    expect(codes(base({ body: { text: '  Code is {{1}}  ', examples: ['x'] } }))).toContain('variable.end');
    expect(codes(base({ body: { text: 'Code {{1}}.', examples: ['x'] } }))).not.toContain('variable.end');
  });

  it('rejects adjacent variables', () => {
    expect(codes(base({ body: { text: 'a {{1}}{{2}} b', examples: ['x', 'y'] } }))).toContain('variable.adjacent');
    expect(codes(base({ body: { text: 'a {{1}} {{2}} b', examples: ['x', 'y'] } }))).not.toContain('variable.adjacent');
  });

  it('requires an example for each variable', () => {
    const issues = tngWhatsappValidate(base({ body: { text: 'a {{1}} b {{2}} c', examples: ['x'] } }));
    const miss = issues.filter((i) => i.code === 'variable.example');
    expect(miss.length).toBe(1);
    expect(miss[0].field).toBe('body.example.1');
  });

  it('reports invalid and malformed tokens', () => {
    expect(codes(base({ body: { text: 'a {{one}} b', examples: [] } }))).toContain('variable.invalid');
    expect(codes(base({ body: { text: 'a {{1} b', examples: [] } }))).toContain('variable.malformed');
  });

  it('named style skips the sequence rule but checks name format and examples', () => {
    const t = base({ body: { text: 'Hi {{first_name}}, from {{shop}} today', examples: ['Asha', 'Tea'] } });
    expect(codes(t, 'name')).toEqual([]);
    expect(codes({ ...t, body: { ...t.body, examples: ['Asha'] } }, 'name')).toContain('variable.example');
    expect(codes(base({ body: { text: 'Hi {{1}} there', examples: ['x'] } }), 'name')).toContain('variable.invalid');
  });

  it('limits header variables to one and needs its example', () => {
    const h = base({ header: { type: 'text', text: 'Order {{1}}', example: '' } });
    expect(codes(h)).toContain('header.variable.example');
    expect(codes(base({ header: { type: 'text', text: 'Order {{1}} {{2}}', example: 'a' } }))).toContain('header.variables.max');
    expect(codes(base({ header: { type: 'text', text: 'Order {{1}}', example: '55' } }))).toEqual([]);
  });

  it('forbids variables in the footer unless allowed', () => {
    const t = base({ footer: { text: 'Ref {{1}}' } });
    expect(codes(t)).toContain('footer.variables');
    expect(tngWhatsappValidate(t, 'number', { allowFooterVariables: true }).map((i) => i.code)).not.toContain('footer.variables');
  });
});

describe('whatsapp formatting parser', () => {
  const kinds = (s: string) => tngWhatsappParseFormatting(s).map((n) => n.type);

  it('parses the four markups', () => {
    expect(kinds('*b* _i_ ~s~ ```m```')).toEqual(['bold', 'text', 'italic', 'text', 'strike', 'text', 'mono']);
  });

  it('nests formats', () => {
    const [n] = tngWhatsappParseFormatting('*bold _both_ more*');
    expect(n.type).toBe('bold');
    if (n.type === 'bold') expect(n.children.map((c) => c.type)).toEqual(['text', 'italic', 'text']);
  });

  it('leaves unmatched and spaced markers literal', () => {
    expect(tngWhatsappPlainText(tngWhatsappParseFormatting('*open only'))).toBe('*open only');
    expect(kinds('5 * 3 * 2')).toEqual(['text']);
    expect(kinds('snake_case_name')).toEqual(['text']);
    expect(kinds('**')).toEqual(['text']);
    expect(kinds('``` unterminated')).toEqual(['text']);
  });

  it('does not format across lines but keeps line breaks', () => {
    expect(kinds('*a\nb*')).toEqual(['text', 'br', 'text']);
    expect(kinds('a\nb')).toEqual(['text', 'br', 'text']);
  });

  it('keeps monospace content literal', () => {
    const [n] = tngWhatsappParseFormatting('```*not bold*```');
    expect(n.type).toBe('mono');
    expect(tngWhatsappPlainText([n])).toBe('*not bold*');
  });

  it('renders payloads as inert text nodes', () => {
    const evil = '*<img src=x onerror="alert(1)">* <script>alert(2)</script> ```<b>x</b>```';
    const host = document.createElement('div');
    tngWhatsappRenderFormatting(tngWhatsappParseFormatting(evil), document, host);
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('script')).toBeNull();
    expect(host.querySelector('b')).toBeNull();
    expect(host.textContent).toContain('<script>alert(2)</script>');
    expect(host.querySelector('strong')).not.toBeNull();
    expect(host.querySelector('code')?.textContent).toBe('<b>x</b>');
  });

  it('survives very long and deeply nested input', () => {
    const deep = '*_~'.repeat(40) + 'x' + '~_*'.repeat(40);
    expect(() => tngWhatsappParseFormatting(deep)).not.toThrow();
    expect(() => tngWhatsappParseFormatting('*'.repeat(5000))).not.toThrow();
  });
});

describe('whatsapp edit helpers', () => {
  it('wraps, unwraps and inserts a pair', () => {
    expect(tngWhatsappWrap('hello world', 0, 5, 'bold')).toEqual({ text: '*hello* world', start: 1, end: 6 });
    expect(tngWhatsappWrap('*hello* world', 1, 6, 'bold')).toEqual({ text: 'hello world', start: 0, end: 5 });
    expect(tngWhatsappWrap('ab', 1, 1, 'italic')).toEqual({ text: 'a__b', start: 2, end: 2 });
    expect(tngWhatsappWrap('code', 0, 4, 'mono').text).toBe('```code```');
  });

  it('inserts text and moves the caret', () => {
    expect(tngWhatsappInsert('ab', 1, 1, '{{1}}')).toEqual({ text: 'a{{1}}b', start: 6, end: 6 });
    expect(tngWhatsappInsert('abc', 0, 3, 'x')).toEqual({ text: 'x', start: 1, end: 1 });
  });
});

describe('whatsapp limits and button rules', () => {
  it('has documented defaults and merges overrides', () => {
    expect(TNG_WHATSAPP_DEFAULT_LIMITS.bodyMaxLength).toBe(1024);
    expect(tngWhatsappLimits({ bodyMaxLength: 50, maxUrlButtons: 3 }).maxUrlButtons).toBe(3);
    expect(tngWhatsappLimits({ bodyMaxLength: -4 as number }).bodyMaxLength).toBe(1024);
  });

  it('enforces field lengths from the limits', () => {
    const long = 'x'.repeat(1025);
    expect(codes(base({ body: { text: long, examples: [] } }))).toContain('body.max');
    expect(tngWhatsappValidate(base({ body: { text: long, examples: [] } }), 'number', { bodyMaxLength: 2000 }).map((i) => i.code)).not.toContain('body.max');
    expect(codes(base({ footer: { text: 'f'.repeat(61) } }))).toContain('footer.max');
    expect(codes(base({ header: { type: 'text', text: 'h'.repeat(61) } }))).toContain('header.text.max');
  });

  it('counts emoji as one character', () => {
    expect(codes(base({ footer: { text: '😀'.repeat(60) } }))).not.toContain('footer.max');
  });

  it('limits the number of buttons per group and in total', () => {
    const urls = Array.from({ length: 3 }, (_, i) => ({ type: 'url' as const, text: 'Go ' + i, url: 'https://example.com/' + i }));
    expect(codes(base({ buttons: urls }))).toContain('buttons.url.max');
    const qr = Array.from({ length: 11 }, (_, i) => ({ type: 'quick_reply' as const, text: 'Q' + i }));
    const c = codes(base({ buttons: qr }));
    expect(c).toContain('buttons.max');
    expect(c).toContain('buttons.quickReply.max');
    const two = [
      { type: 'phone' as const, text: 'Call', phone: '+15550100' },
      { type: 'phone' as const, text: 'Call 2', phone: '+15550101' },
    ];
    expect(codes(base({ buttons: two }))).toContain('buttons.phone.max');
    const copies = [
      { type: 'copy_code' as const, example: 'A1' },
      { type: 'copy_code' as const, example: 'B2' },
    ];
    expect(codes(base({ buttons: copies }))).toContain('buttons.copyCode.max');
  });

  it('keeps quick replies together unless the rule is off', () => {
    const split = [
      { type: 'quick_reply' as const, text: 'Yes' },
      { type: 'url' as const, text: 'Site', url: 'https://example.com' },
      { type: 'quick_reply' as const, text: 'No' },
    ];
    expect(codes(base({ buttons: split }))).toContain('buttons.grouped');
    expect(tngWhatsappValidate(base({ buttons: split }), 'number', { groupQuickReplies: false }).map((i) => i.code)).not.toContain('buttons.grouped');
    expect(codes(base({ buttons: [split[1], split[0], { type: 'quick_reply', text: 'No' }] }))).not.toContain('buttons.grouped');
  });

  it('checks button labels, addresses, phones and codes', () => {
    const c = codes(
      base({
        buttons: [
          { type: 'quick_reply', text: '' },
          { type: 'url', text: 'x'.repeat(26), url: 'not a url' },
          { type: 'phone', text: 'Call', phone: 'abc' },
          { type: 'copy_code', example: '1234567890123456' },
        ],
      }),
    );
    expect(c).toEqual(expect.arrayContaining(['button.text.required', 'button.text.max', 'button.url.invalid', 'button.phone.invalid', 'button.copy.max']));
  });

  it('allows a URL variable only at the end and needs an example for it', () => {
    const ok = base({ buttons: [{ type: 'url', text: 'Track', url: 'https://example.com/t/{{1}}', example: 'https://example.com/t/99' }] });
    expect(codes(ok)).toEqual([]);
    const noEx = base({ buttons: [{ type: 'url', text: 'Track', url: 'https://example.com/t/{{1}}' }] });
    expect(codes(noEx)).toContain('button.url.example');
    const mid = base({ buttons: [{ type: 'url', text: 'Track', url: 'https://example.com/{{1}}/x' }] });
    expect(codes(mid)).toContain('button.url.variable');
    const wrongPrefix = base({ buttons: [{ type: 'url', text: 'Track', url: 'https://example.com/t/{{1}}', example: 'https://other.com/9' }] });
    expect(tngWhatsappValidate(wrongPrefix).find((i) => i.code === 'button.url.examplePrefix')?.severity).toBe('warning');
  });

  it('can require https for button addresses', () => {
    const t = base({ buttons: [{ type: 'url', text: 'Go', url: 'http://example.com' }] });
    expect(codes(t)).not.toContain('button.url.https');
    expect(tngWhatsappValidate(t, 'number', { requireHttpsUrl: true }).map((i) => i.code)).toContain('button.url.https');
  });
});

describe('whatsapp name validation', () => {
  it('accepts lowercase letters, numbers and underscores only', () => {
    expect(tngWhatsappNameValid('order_update_2')).toBe(true);
    expect(tngWhatsappNameValid('Order')).toBe(false);
    expect(tngWhatsappNameValid('order update')).toBe(false);
    expect(tngWhatsappNameValid('order-update')).toBe(false);
    expect(tngWhatsappNameValid('')).toBe(false);
    expect(tngWhatsappNameValid('a'.repeat(513))).toBe(false);
    expect(tngWhatsappNameValid('a'.repeat(10), 5)).toBe(false);
  });

  it('is reported by the validator', () => {
    expect(codes(base({ name: '' }))).toContain('name.required');
    expect(codes(base({ name: 'Bad Name' }))).toContain('name.pattern');
    expect(codes(base({ name: 'a'.repeat(513) }))).toContain('name.max');
  });
});

describe('whatsapp cloud api payload', () => {
  const full: TngWhatsappTemplate = {
    name: 'spring_sale',
    language: 'en_US',
    category: 'marketing',
    header: { type: 'image', mediaUrl: 'https://example.com/a.jpg', example: 'https://example.com/a.jpg' },
    body: { text: 'Hi {{1}}, take {{2}} off.', examples: ['Asha', '20%'] },
    footer: { text: 'Reply STOP to opt out' },
    buttons: [
      { type: 'quick_reply', text: 'Not now' },
      { type: 'url', text: 'Shop', url: 'https://example.com/{{1}}', example: 'https://example.com/spring' },
      { type: 'phone', text: 'Call us', phone: '+15550100' },
      { type: 'copy_code', example: 'SPRING20' },
    ],
  };

  it('produces the components array', () => {
    const p = tngWhatsappToCloudApiPayload(full);
    expect(p.name).toBe('spring_sale');
    expect(p.category).toBe('MARKETING');
    expect(p.parameter_format).toBeUndefined();
    expect(p.components.map((c) => c.type)).toEqual(['HEADER', 'BODY', 'FOOTER', 'BUTTONS']);
    expect(p.components[0]).toEqual({ type: 'HEADER', format: 'IMAGE', example: { header_handle: ['https://example.com/a.jpg'] } });
    expect(p.components[1].example).toEqual({ body_text: [['Asha', '20%']] });
    expect(p.components[3].buttons).toEqual([
      { type: 'QUICK_REPLY', text: 'Not now' },
      { type: 'URL', text: 'Shop', url: 'https://example.com/{{1}}', example: ['https://example.com/spring'] },
      { type: 'PHONE_NUMBER', text: 'Call us', phone_number: '+15550100' },
      { type: 'COPY_CODE', example: 'SPRING20' },
    ]);
  });

  it('uses named parameters in name style', () => {
    const t = base({ body: { text: 'Hi {{first_name}}, from {{shop}} today', examples: ['Asha', 'Tea'] }, header: { type: 'text', text: 'Hello {{first_name}}', example: 'Asha' } });
    const p = tngWhatsappToCloudApiPayload(t, 'name');
    expect(p.parameter_format).toBe('NAMED');
    expect(p.components[1].example).toEqual({
      body_text_named_params: [
        { param_name: 'first_name', example: 'Asha' },
        { param_name: 'shop', example: 'Tea' },
      ],
    });
    expect(p.components[0].example).toEqual({ header_text_named_params: [{ param_name: 'first_name', example: 'Asha' }] });
  });

  it('omits empty parts', () => {
    const p = tngWhatsappToCloudApiPayload(base({ body: { text: 'Plain text only', examples: [] } }));
    expect(p.components).toEqual([{ type: 'BODY', text: 'Plain text only' }]);
  });

  it('round-trips through the import', () => {
    const r = tngWhatsappFromPayload(tngWhatsappToCloudApiPayload(full));
    expect(r.variableStyle).toBe('number');
    expect(r.warnings).toEqual([]);
    expect(r.template.name).toBe('spring_sale');
    expect(r.template.category).toBe('marketing');
    expect(r.template.header?.type).toBe('image');
    expect(r.template.body).toEqual(full.body);
    expect(r.template.footer?.text).toBe('Reply STOP to opt out');
    expect(r.template.buttons).toEqual(full.buttons);
  });

  it('round-trips named variables', () => {
    const t = base({ body: { text: 'Hi {{first_name}}, from {{shop}} today', examples: ['Asha', 'Tea'] } });
    const r = tngWhatsappFromPayload(JSON.stringify(tngWhatsappToCloudApiPayload(t, 'name')));
    expect(r.variableStyle).toBe('name');
    expect(r.template.body.examples).toEqual(['Asha', 'Tea']);
  });

  it('imports defensively', () => {
    expect(tngWhatsappFromPayload('not json').warnings.length).toBe(1);
    expect(() => tngWhatsappFromPayload(null)).not.toThrow();
    const r = tngWhatsappFromPayload({ name: 'x', components: [{ type: 'CAROUSEL' }, { type: 'BUTTONS', buttons: [{ type: 'FLOW' }] }, 5, null] });
    expect(r.warnings.length).toBe(2);
    expect(r.template.name).toBe('x');
  });
});

@Component({
  imports: [TngWhatsappBuilder],
  template: `<tng-whatsapp-builder [(template)]="tpl" [(variableStyle)]="style" [limits]="limits()" [readonly]="ro()" (validityChange)="validity.push($event)" />`,
})
class Host {
  tpl = signal<TngWhatsappTemplate>(tngWhatsappEmptyTemplate());
  style = signal<'number' | 'name'>('number');
  limits = signal({});
  ro = signal(false);
  validity: boolean[] = [];
}

describe('TngWhatsappBuilder component', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;
  const type = async (f: Awaited<ReturnType<typeof render>>, el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    await f.whenStable();
  };

  it('starts invalid and emits validity', async () => {
    const f = await render();
    expect(f.componentInstance.validity[0]).toBe(false);
    expect(q(f, '.tng-wab__summary').textContent).toContain('error');
  });

  it('typing updates the two-way template and the preview formats safely', async () => {
    const f = await render();
    await type(f, q(f, '[data-tng-field="name"]') as HTMLInputElement, 'welcome');
    await type(f, q(f, '[data-tng-field="body"]') as HTMLTextAreaElement, 'Hello *team* <img src=x onerror=alert(1)>');
    expect(f.componentInstance.tpl().name).toBe('welcome');
    expect(q(f, '.tng-wab__text strong').textContent).toBe('team');
    expect(q(f, '.tng-wab__text img')).toBeNull();
    expect(f.componentInstance.validity.at(-1)).toBe(true);
  });

  it('Add variable inserts the next number, then examples fill the preview', async () => {
    const f = await render();
    const ta = q(f, '[data-tng-field="body"]') as HTMLTextAreaElement;
    await type(f, ta, 'Hi , your order shipped');
    ta.setSelectionRange(3, 3);
    (q(f, '.tng-wab__tool--text') as HTMLButtonElement).click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.tpl().body.text).toBe('Hi {{1}}, your order shipped');
    expect(q(f, '.tng-wab__text').textContent).toContain('{{1}}');
    await type(f, q(f, '[data-tng-field="body.example.0"]') as HTMLInputElement, 'Asha');
    expect(q(f, '.tng-wab__text').textContent).toContain('Hi Asha,');
    expect(f.componentInstance.tpl().body.examples).toEqual(['Asha']);
  });

  it('adds, orders and removes buttons and shows them in the preview', async () => {
    const f = await render();
    const adds = f.nativeElement.querySelectorAll('.tng-wab__add');
    (adds[0] as HTMLButtonElement).click();
    (adds[1] as HTMLButtonElement).click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.tpl().buttons?.map((b) => b.type)).toEqual(['quick_reply', 'url']);
    expect(f.nativeElement.querySelectorAll('.tng-wab__pbtn').length).toBe(2);
    (f.nativeElement.querySelectorAll('.tng-wab__mini')[1] as HTMLButtonElement).click(); // move first down
    f.detectChanges();
    expect(f.componentInstance.tpl().buttons?.map((b) => b.type)).toEqual(['url', 'quick_reply']);
    (f.nativeElement.querySelector('.tng-wab__mini--danger') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.tpl().buttons?.length).toBe(1);
  });

  it('disables an add button when its group limit is reached', async () => {
    const f = await render();
    const adds = f.nativeElement.querySelectorAll('.tng-wab__add');
    (adds[2] as HTMLButtonElement).click(); // phone
    f.detectChanges();
    expect((f.nativeElement.querySelectorAll('.tng-wab__add')[2] as HTMLButtonElement).disabled).toBe(true);
    f.componentInstance.limits.set({ maxPhoneButtons: 2 });
    f.detectChanges();
    expect((f.nativeElement.querySelectorAll('.tng-wab__add')[2] as HTMLButtonElement).disabled).toBe(false);
  });

  it('clicking a finding focuses its field', async () => {
    const f = await render();
    document.body.appendChild(f.nativeElement);
    const first = q(f, '.tng-wab__issue') as HTMLButtonElement;
    first.click();
    expect(document.activeElement?.getAttribute('data-tng-field')).toBe('name');
    f.nativeElement.remove();
  });

  it('readonly shows only the preview', async () => {
    const f = await render();
    f.componentInstance.tpl.set(base());
    f.componentInstance.ro.set(true);
    f.detectChanges();
    await f.whenStable();
    expect(q(f, '.tng-wab__form')).toBeNull();
    expect(q(f, '.tng-wab__text').textContent).toContain('Hi Asha');
  });

  it('toggles between variables and examples, and chat themes', async () => {
    const f = await render();
    f.componentInstance.tpl.set(base());
    f.detectChanges();
    await f.whenStable();
    const seg = f.nativeElement.querySelectorAll('.tng-wab__seg button');
    (seg[1] as HTMLButtonElement).click();
    f.detectChanges();
    await f.whenStable();
    expect(q(f, '.tng-wab__text').textContent).toContain('{{1}}');
    (seg[3] as HTMLButtonElement).click();
    f.detectChanges();
    expect(q(f, '.tng-wab__phone').classList.contains('is-dark')).toBe(true);
  });

  it('shows an image header only for https addresses', async () => {
    const f = await render();
    f.componentInstance.tpl.set(base({ header: { type: 'image', mediaUrl: 'http://example.com/a.png' } }));
    f.detectChanges();
    await f.whenStable();
    expect(q(f, '.tng-wab__img')).toBeNull();
    expect(q(f, '.tng-wab__media')).not.toBeNull();
    f.componentInstance.tpl.set(base({ header: { type: 'image', mediaUrl: 'https://example.com/a.png' } }));
    f.detectChanges();
    await f.whenStable();
    expect(q(f, '.tng-wab__img')).not.toBeNull();
    const img = q(f, '.tng-wab__img') as HTMLImageElement;
    img.dispatchEvent(new Event('error'));
    f.detectChanges();
    expect(q(f, '.tng-wab__img')).toBeNull();
  });

  it('keyboard shortcut wraps the selection', async () => {
    const f = await render();
    const ta = q(f, '[data-tng-field="body"]') as HTMLTextAreaElement;
    await type(f, ta, 'make bold');
    ta.setSelectionRange(5, 9);
    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true, bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(f.componentInstance.tpl().body.text).toBe('make *bold*');
  });
});
