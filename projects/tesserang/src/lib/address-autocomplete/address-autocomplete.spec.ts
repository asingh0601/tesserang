import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { TNG_DEMO_ADDRESSES, TngAddress, TngAddressAutocomplete, TngAddressProvider, TngAddressSuggestion, tngDemoAddressProvider } from './address-autocomplete';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sugg = (n: string): TngAddressSuggestion => ({ id: n, address: { line1: n, city: 'Town', region: 'ST', postalCode: '12345', country: 'US', formatted: `${n}, Town, ST 12345` } });

interface Call {
  query: string;
  signal: AbortSignal;
  resolve: (v: TngAddressSuggestion[]) => void;
  reject: (e: unknown) => void;
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAddressAutocomplete, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-address-autocomplete id="a" [provider]="provider" [debounce]="5" [(ngModel)]="text" (addressSelected)="picked.push($event)" (searchError)="errors.push($event)" ariaLabel="Address" />
    <tng-address-autocomplete id="rf" [provider]="demo" [debounce]="0" [formControl]="control" />
    <tng-address-autocomplete id="sf" [provider]="demo" [debounce]="0" [formField]="f.addr" />
  `,
})
class Host {
  calls: Call[] = [];
  text = '';
  picked: TngAddress[] = [];
  errors: unknown[] = [];
  control = new FormControl('start');
  readonly model = signal({ addr: 'sig' });
  readonly f = form(this.model);
  provider: TngAddressProvider = (query, signal) =>
    new Promise<TngAddressSuggestion[]>((resolve, reject) => {
      this.calls.push({ query, signal, resolve, reject });
    });
  demo: TngAddressProvider = (q, s) => tngDemoAddressProvider(q, s, 1);
}

describe('tngDemoAddressProvider', () => {
  it('filters the fake list by every word and makes no network call', async () => {
    const r = await tngDemoAddressProvider('baker london', new AbortController().signal, 0);
    expect(r.map((s) => s.address.line1)).toEqual(['221 Baker Street']);
    expect((await tngDemoAddressProvider('zzzz', new AbortController().signal, 0)).length).toBe(0);
    expect(TNG_DEMO_ADDRESSES.every((a) => a.formatted && a.city && a.country)).toBe(true);
  });
  it('rejects with an AbortError when aborted', async () => {
    const c = new AbortController();
    const p = tngDemoAddressProvider('baker', c.signal, 50);
    c.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('TngAddressAutocomplete', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const input = (fx: Fx, id: string) => fx.nativeElement.querySelector(`#${id} input`) as HTMLInputElement;
  const options = () => Array.from(document.querySelectorAll('.tng-overlay-pane [role=option]')) as HTMLElement[];
  async function type(fx: Fx, id: string, text: string) {
    const el = input(fx, id);
    el.focus();
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    fx.detectChanges();
  }
  async function settle(fx: Fx, ms = 20) {
    await sleep(ms);
    await fx.whenStable();
    fx.detectChanges();
  }
  afterEach(() => document.body.replaceChildren());

  it('waits for minChars and the debounce, and asks once for a burst of typing', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    await type(fx, 'a', '12');
    await settle(fx);
    expect(h.calls.length).toBe(0);
    await type(fx, 'a', '123');
    await type(fx, 'a', '1234');
    await type(fx, 'a', '12345');
    await settle(fx);
    expect(h.calls.map((c) => c.query)).toEqual(['12345']);
  });

  it('ignores a stale response and aborts the superseded request', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    await type(fx, 'a', 'main');
    await settle(fx);
    await type(fx, 'a', 'main st');
    await settle(fx);
    expect(h.calls.length).toBe(2);
    expect(h.calls[0].signal.aborted).toBe(true);
    expect(h.calls[1].signal.aborted).toBe(false);
    h.calls[1].resolve([sugg('Fresh')]);
    await settle(fx, 0);
    h.calls[0].resolve([sugg('Stale')]); // arrives late
    await settle(fx, 0);
    expect(options().map((o) => o.textContent)).toEqual([expect.stringContaining('Fresh')]);
    expect(options().some((o) => o.textContent?.includes('Stale'))).toBe(false);
  });

  it('typing below minChars cancels the pending request and closes the list', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    await type(fx, 'a', 'main');
    await settle(fx);
    await type(fx, 'a', 'ma');
    expect(h.calls[0].signal.aborted).toBe(true);
    h.calls[0].resolve([sugg('Late')]);
    await settle(fx, 0);
    expect(options().length).toBe(0);
  });

  it('shows the loading flag, then the empty state, then a failure message', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    const host = fx.nativeElement.querySelector('#a') as HTMLElement;
    await type(fx, 'a', 'nothing');
    await settle(fx);
    expect(host.querySelector('.tng-address__spin')).not.toBeNull();
    expect(input(fx, 'a').getAttribute('aria-busy')).toBe('true');
    h.calls[0].resolve([]);
    await settle(fx, 0);
    expect(host.querySelector('.tng-address__spin')).toBeNull();
    expect(options().map((o) => o.textContent)).toEqual(['No addresses found']);
    expect(host.querySelector('[role=status]')?.textContent).toBe('No addresses found');
    await type(fx, 'a', 'broken');
    await settle(fx);
    h.calls[1].reject(new Error('boom'));
    await settle(fx, 0);
    expect(options().map((o) => o.textContent)).toEqual(['Could not load suggestions']);
    expect(h.errors.length).toBe(1);
  });

  it('an aborted request is not reported as an error', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    await type(fx, 'a', 'first');
    await settle(fx);
    await type(fx, 'a', 'second');
    await settle(fx);
    h.calls[0].reject(new DOMException('Aborted', 'AbortError'));
    await settle(fx, 0);
    expect(h.errors.length).toBe(0);
  });

  it('combobox keyboard: arrows move, Enter picks and emits the structured address', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    const el = input(fx, 'a');
    await type(fx, 'a', 'town');
    await settle(fx);
    h.calls[0].resolve([sugg('One'), sugg('Two'), sugg('Three')]);
    await settle(fx, 0);
    expect(el.getAttribute('role')).toBe('combobox');
    expect(el.getAttribute('aria-expanded')).toBe('true');
    expect(options().length).toBe(3);
    expect(el.getAttribute('aria-activedescendant')).toBeNull();
    const key = (k: string) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      fx.detectChanges();
    };
    key('ArrowDown');
    key('ArrowDown');
    expect(el.getAttribute('aria-activedescendant')).toBe(options()[1].id);
    expect(options()[1].getAttribute('aria-selected')).toBe('true');
    key('ArrowUp');
    key('ArrowUp'); // wraps to the last
    expect(el.getAttribute('aria-activedescendant')).toBe(options()[2].id);
    key('Enter');
    await settle(fx, 0);
    expect(h.picked).toEqual([sugg('Three').address]);
    expect(h.text).toBe('Three, Town, ST 12345');
    expect(el.value).toBe('Three, Town, ST 12345');
    expect(options().length).toBe(0);
    expect(el.getAttribute('aria-expanded')).toBe('false');
  });

  it('Escape closes the list; clicking an option picks it', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    await type(fx, 'a', 'town');
    await settle(fx);
    h.calls[0].resolve([sugg('One'), sugg('Two')]);
    await settle(fx, 0);
    input(fx, 'a').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fx.detectChanges();
    expect(options().length).toBe(0);
    input(fx, 'a').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    fx.detectChanges();
    expect(options().length).toBe(2);
    options()[1].click();
    fx.detectChanges();
    expect(h.picked[0].line1).toBe('Two');
  });

  it('accepts an Observable provider', async () => {
    const fx = await render();
    fx.componentInstance.provider = (q) => ({
      subscribe: (o) => {
        o.next([sugg('Obs ' + q)]);
        o.complete();
        return { unsubscribe: () => undefined };
      },
    });
    fx.detectChanges();
    await type(fx, 'a', 'rx');
    await settle(fx);
    expect(fx.componentInstance.calls.length).toBe(0);
    expect(options().length).toBe(0); // 'rx' is shorter than minChars
    await type(fx, 'a', 'rxjs');
    await settle(fx);
    expect(options().map((o) => o.textContent)).toEqual([expect.stringContaining('Obs rxjs')]);
  });

  it('reactive forms and Signal Forms carry the text', async () => {
    const fx = await render();
    expect(input(fx, 'rf').value).toBe('start');
    await type(fx, 'rf', 'baker');
    expect(fx.componentInstance.control.value).toBe('baker');
    await settle(fx, 15);
    expect(options().some((o) => o.textContent?.includes('221 Baker Street'))).toBe(true);
    fx.componentInstance.control.setValue('x');
    fx.componentInstance.control.disable();
    fx.detectChanges();
    expect(input(fx, 'rf').disabled).toBe(true);
    expect(input(fx, 'sf').value).toBe('sig');
    await type(fx, 'sf', 'sig2');
    expect(fx.componentInstance.model().addr).toBe('sig2');
  });
  it('survives providers that return a plain array, nothing, junk rows, or throw', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    for (const out of [[sugg('Plain One')], undefined, null, 'junk', [null, {}, { id: 'x' }, sugg('Good Row')]]) {
      h.provider = () => out as unknown as Promise<TngAddressSuggestion[]>;
      fx.detectChanges();
      await type(fx, 'a', 'abcd' + String(Math.random()).slice(2, 5));
      await settle(fx);
      const texts = options().map((o) => o.textContent);
      expect(texts.every((t) => !t?.includes('undefined'))).toBe(true);
    }
    expect(options().some((o) => o.textContent?.includes('Good Row'))).toBe(true);
    h.provider = () => {
      throw new Error('boom');
    };
    fx.detectChanges();
    await type(fx, 'a', 'zzzzz');
    await settle(fx);
    expect(h.errors.length).toBe(1);
  });

  it('a model reset cancels a pending lookup and closes the list', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    await type(fx, 'rf', 'baker');
    h.control.setValue('');
    await settle(fx, 30);
    expect(options().length).toBe(0);
  });
});
