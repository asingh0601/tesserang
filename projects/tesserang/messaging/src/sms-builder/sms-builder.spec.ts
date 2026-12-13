import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngSmsBuilder, TngSmsOptions } from './sms-builder';
import { TngSmsAnalysis, TngSmsMergeField } from './sms-analyze';

const FIELDS: TngSmsMergeField[] = [
  { label: 'First name', token: '{{first_name}}', sample: 'Priya', maxLength: 30 },
  { label: 'Code', token: '{{code}}', sample: '123456' },
];

@Component({
  imports: [TngSmsBuilder, FormsModule, ReactiveFormsModule],
  template: `
    <tng-sms-builder
      id="a"
      label="Message"
      [mergeFields]="fields"
      [optOutText]="optOut()"
      [senderPrefix]="prefix()"
      [shortLinkLength]="short()"
      [spamWords]="['free']"
      [capsRatio]="0.6"
      [punctuationRunLimit]="3"
      [pricePerSegment]="0.01"
      currency="USD"
      [recipients]="1000"
      locale="en-US"
      [maxSegments]="max()"
      [maxLength]="limit()"
      [(options)]="options"
      (analysisChange)="last = $event"
      [formControl]="control"
    />
  `,
})
class Host {
  fields = FIELDS;
  optOut = signal('');
  prefix = signal('');
  short = signal(0);
  max = signal(10);
  limit = signal(0);
  options = signal<Partial<TngSmsOptions>>({});
  control = new FormControl('', { nonNullable: true });
  last: TngSmsAnalysis | null = null;
}

@Component({
  imports: [TngSmsBuilder, FormsModule],
  template: `<tng-sms-builder [(ngModel)]="text" aria-label="x" />`,
})
class ModelHost {
  text = 'Hello';
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  const el = f.nativeElement as HTMLElement;
  const area = el.querySelector('textarea') as HTMLTextAreaElement;
  const type = async (text: string) => {
    area.value = text;
    area.dispatchEvent(new Event('input'));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, el, area, type, host: f.componentInstance };
}

describe('TngSmsBuilder', () => {
  it('counts GSM segments and updates the counter text', async () => {
    const { el, type, host } = await setup();
    await type('a'.repeat(160));
    expect(el.querySelector('.tng-sms__count')!.textContent).toContain('160 / 1530 characters, 1 segment');
    await type('a'.repeat(161));
    expect(el.querySelector('.tng-sms__count')!.textContent).toContain('2 segments');
    expect(host.control.value.length).toBe(161);
    expect(host.last!.segments).toBe(2);
  });

  it('switches to Unicode for emoji and offers the fix buttons', async () => {
    const { f, el, type, host } = await setup();
    await type('“Hi” 😀');
    expect(el.querySelector('.tng-sms__encoding')!.textContent).toContain('UCS-2');
    const buttons = Array.from(el.querySelectorAll('.tng-sms__fixes button')) as HTMLButtonElement[];
    expect(buttons.length).toBe(2);
    buttons[0].click();
    expect(host.control.value).toBe('"Hi" 😀');
    expect(host.last!.encoding).toBe('UCS-2');
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('.tng-sms__fixes button')!.click();
    expect(host.control.value).toBe('"Hi" ');
  });

  it('shows min, expected and max segments for merge fields and flags unknown tokens', async () => {
    const { el, type } = await setup();
    await type('a'.repeat(140) + '{{first_name}} {{nope}}');
    const range = el.querySelector('.tng-sms__range')!.textContent!;
    expect(range).toContain('min 1');
    expect(range).toContain('max 2');
    expect(el.textContent).toContain('Unknown merge field: {{nope}}');
    expect(el.querySelectorAll('.tng-sms__chip--known').length).toBe(1);
    expect(el.querySelectorAll('.tng-sms__chip--unknown').length).toBe(1);
  });

  it('appends the opt-out text and counts it, with a toggle', async () => {
    const { f, el, type, host } = await setup();
    host.optOut.set('Reply STOP to opt out');
    f.detectChanges();
    await type('Hi');
    expect(host.last!.units).toBe(2 + 1 + 'Reply STOP to opt out'.length);
    const toggle = el.querySelector('.tng-sms__toggles input') as HTMLInputElement;
    toggle.checked = false;
    toggle.dispatchEvent(new Event('change'));
    f.detectChanges();
    await f.whenStable();
    expect(host.last!.units).toBe(2);
    expect(host.options().appendOptOut).toBe(false);
  });

  it('counts URLs in full unless a short link length is set', async () => {
    const { f, el, type, host } = await setup();
    await type('Pay at https://example.com/invoices/12345');
    expect(host.last!.units).toBe('Pay at https://example.com/invoices/12345'.length);
    expect(el.textContent).toContain('URLs are counted at their full length');
    host.short.set(20);
    f.detectChanges();
    await f.whenStable();
    expect(host.last!.units).toBe('Pay at '.length + 20);
  });

  it('warns about caps, punctuation and spam words', async () => {
    const { el, type } = await setup();
    await type('FREE OFFER NOW!!! Act today');
    const text = el.textContent!;
    expect(text).toContain('capital letters');
    expect(text).toContain('runs of punctuation');
    expect(text).toContain('Words you may want to avoid: free');
  });

  it('shows an over-limit error and marks the control invalid', async () => {
    const { f, el, type, host } = await setup();
    host.max.set(2);
    f.detectChanges();
    await type('a'.repeat(400));
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('limit is 2');
    expect(el.querySelector('textarea')!.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('tng-sms-builder')!.classList.contains('tng-invalid')).toBe(true);
  });

  it('renders the preview with samples, splits into bubbles and toggles raw', async () => {
    const { f, el, type } = await setup();
    await type('Hi {{first_name}}');
    expect(el.querySelector('.tng-sms__bubble')!.textContent).toBe('Hi Priya');
    (el.querySelector('.tng-sms__preview-tools button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.querySelector('.tng-sms__bubble')!.textContent).toBe('Hi {{first_name}}');
    (el.querySelector('.tng-sms__preview-tools button') as HTMLButtonElement).click();
    await type('a'.repeat(200));
    const split = el.querySelector('.tng-sms__preview-tools input') as HTMLInputElement;
    split.checked = true;
    split.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(el.querySelectorAll('.tng-sms__bubble').length).toBe(2);
  });

  it('shows an estimate with Intl formatting', async () => {
    const { el, type } = await setup();
    await type('a'.repeat(161));
    // 2 segments x 1000 recipients x $0.01
    expect(el.querySelector('.tng-sms__cost-value')!.textContent).toContain('$20.00');
    expect(el.querySelector('.tng-sms__cost-note')!.textContent).toContain('Estimate only');
  });

  it('inserts a merge field at the caret from the menu', async () => {
    const { f, el, area, type, host } = await setup();
    await type('Hello !');
    area.focus();
    area.setSelectionRange(6, 6);
    (el.querySelector('.tng-sms__menu-wrap button') as HTMLButtonElement).click();
    f.detectChanges();
    await f.whenStable();
    const items = el.querySelectorAll('.tng-sms__menu-item');
    expect(items.length).toBe(2);
    (items[0] as HTMLButtonElement).click();
    f.detectChanges();
    expect(host.control.value).toBe('Hello {{first_name}}!');
  });

  it('cleans pasted text and says so', async () => {
    const { f, el, area, host } = await setup();
    const ev = new Event('paste', { cancelable: true, bubbles: true });
    Object.defineProperty(ev, 'clipboardData', { value: { getData: () => 'a\r\nb' + String.fromCharCode(0x200b) + 'c\u0007' } });

    area.dispatchEvent(ev);
    f.detectChanges();
    expect(ev.defaultPrevented).toBe(true);
    expect(host.control.value).toBe('a\nbc');
    expect(el.textContent).toContain('2 hidden or control characters were removed');
  });

  it('enforces maxLength by characters', async () => {
    const { f, type, host } = await setup();
    host.limit.set(5);
    f.detectChanges();
    await type('abcdefgh');
    expect(host.control.value).toBe('abcde');
  });

  it('works with reactive disabled state and ngModel', async () => {
    const { f, area, host } = await setup();
    host.control.disable();
    f.detectChanges();
    expect(area.disabled).toBe(true);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [ModelHost] });
    const g = TestBed.createComponent(ModelHost);
    g.detectChanges();
    await g.whenStable();
    g.detectChanges();
    expect((g.nativeElement.querySelector('textarea') as HTMLTextAreaElement).value).toBe('Hello');
    const ta = g.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = 'Changed';
    ta.dispatchEvent(new Event('input'));
    g.detectChanges();
    expect(g.componentInstance.text).toBe('Changed');
  });
});

describe('TngSmsBuilder writeValue', () => {
  it('treats null, undefined and non-string values as empty', () => {
    const f = TestBed.createComponent(TngSmsBuilder);
    for (const bad of [null, undefined, 42, {}]) {
      expect(() => {
        f.componentInstance.writeValue(bad as never);
        f.detectChanges();
      }).not.toThrow();
    }
  });
});
