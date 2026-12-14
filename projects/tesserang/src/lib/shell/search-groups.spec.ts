import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngSearch, TngSearchItem } from './search';

const ITEMS: TngSearchItem[] = [
  { label: 'Alpha one', group: 'Pages' },
  { label: 'Alpha two', group: 'Pages', disabled: true },
  { label: 'Alpha three', group: 'People' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSearch],
  template: `<tng-search [items]="items()" [navigate]="false" (selected)="picked.push($event)" />`,
})
class Host {
  items = signal<TngSearchItem[]>(ITEMS);
  picked: TngSearchItem[] = [];
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('TngSearch groups and disabled rows', () => {
  let f: ComponentFixture<Host>;
  let el: HTMLElement;
  let input: HTMLInputElement;

  async function type(text: string) {
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await settle(f);
  }
  function key(k: string) {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    f = TestBed.createComponent(Host);
    el = f.nativeElement;
    await settle(f);
    input = el.querySelector('input') as HTMLInputElement;
  });

  it('renders one heading per group', async () => {
    await type('alpha');
    const heads = Array.from(el.querySelectorAll('.tng-search__group')).map((h) => h.textContent!.trim());
    expect(heads).toEqual(['Pages', 'People']);
  });

  it('marks disabled rows, skips them with the arrows and does not choose them', async () => {
    await type('alpha');
    const rows = el.querySelectorAll('[role=option]');
    expect(rows[1].getAttribute('aria-disabled')).toBe('true');
    key('ArrowDown');
    await settle(f);
    expect(el.querySelectorAll('.tng-search__row')[2].classList.contains('is-active')).toBe(true);
    (el.querySelectorAll('.tng-search__row')[1] as HTMLElement).click();
    expect(f.componentInstance.picked.length).toBe(0);
    key('Enter');
    expect(f.componentInstance.picked.map((p) => p.label)).toEqual(['Alpha three']);
  });
});
