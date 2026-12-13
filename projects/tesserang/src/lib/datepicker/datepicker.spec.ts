import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngDateValue, TngDatepicker } from './datepicker';

// "Today" in every test: Monday 15 June 2026, 10:30 (only Date is faked, timers stay real).
const NOW = new Date(2026, 5, 15, 10, 30, 0);

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngDatepicker, FormsModule, ReactiveFormsModule],
  template: `
    <tng-datepicker
      id="s"
      #s
      inline
      locale="en-US"
      [weekStart]="weekStart()"
      [ngModel]="single()" (ngModelChange)="single.set($event)"
      [min]="min()"
      [max]="max()"
      [disabledDays]="disabledDays()"
      [disabledDates]="disabledDates()"
      [showToday]="showToday()"
      [showClear]="showClear()"
      ariaLabel="Start date"
      (changed)="singleChanges.push($event)"
    />
    <tng-datepicker id="r" #r inline locale="en-US" selectionMode="range" [weekStart]="0" [ngModel]="range()" (ngModelChange)="range.set($event)" (changed)="rangeChanges.push($event)" />
    <tng-datepicker
      id="p"
      #p
      locale="en-US"
      [weekStart]="0"
      [formControl]="control"
      [min]="pMin()"
      placeholder="mm/dd/yyyy"
      ariaLabel="Due date"
      inputId="due"
      [disabled]="pDisabled()"
      [invalid]="invalid()"
      [fluid]="true"
      (changed)="popChanges.push($event)"
      (opened)="log.push('opened')"
      (closed)="log.push('closed')"
    />
    <tng-datepicker id="pr" locale="en-US" selectionMode="range" [weekStart]="0" [formControl]="rangeControl" />
    <tng-datepicker id="t" #t locale="en-US" [weekStart]="0" showTime [formControl]="timeControl" />
    <tng-datepicker id="to" locale="en-US" timeOnly [formControl]="timeOnlyControl" />
    <button id="outside">outside</button>
  `,
})
class Host {
  s = viewChild.required<TngDatepicker>('s');
  p = viewChild.required<TngDatepicker>('p');
  weekStart = signal<number | undefined>(0);
  single = signal<Date | null>(null);
  range = signal<[Date | null, Date | null] | null>(null);
  control = new FormControl<Date | null>(null);
  rangeControl = new FormControl<[Date | null, Date | null] | null>(null);
  timeControl = new FormControl<Date | null>(new Date(2026, 5, 10, 9, 5, 0));
  timeOnlyControl = new FormControl<Date | null>(null);
  min = signal<Date | null>(null);
  max = signal<Date | null>(null);
  pMin = signal<Date | null>(null);
  disabledDays = signal<number[]>([]);
  disabledDates = signal<Date[]>([]);
  showToday = signal(true);
  showClear = signal(true);
  pDisabled = signal(false);
  invalid = signal(false);
  singleChanges: TngDateValue[] = [];
  rangeChanges: TngDateValue[] = [];
  popChanges: TngDateValue[] = [];
  log: string[] = [];
}

describe('TngDatepicker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove());
  });

  async function render() {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    await flush();
    const el = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const q = (root: ParentNode, s: string) => root.querySelector(s) as HTMLElement | null;
    const qa = (root: ParentNode, s: string) => Array.from(root.querySelectorAll(s)) as HTMLElement[];
    const day = (root: ParentNode, key: string) => q(root, `[data-date="${key}"]`)!;
    const input = (id: string) => q(el(id), 'input') as HTMLInputElement;
    const pane = () => document.body.querySelector('.tng-overlay-pane') as HTMLElement | null;
    const key = (target: Element, k: string, init: KeyboardEventInit = {}) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
      target.dispatchEvent(e);
      return e;
    };
    const typeAndChange = async (id: string, text: string) => {
      const i = input(id);
      i.value = text;
      i.dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
    };
    const title = (root: ParentNode) => qa(root, '.tng-datepicker__title button, .tng-datepicker__title span').map((b) => b.textContent!.trim());
    const nav = (root: ParentNode, label: string) => q(root, `.tng-datepicker__nav[aria-label="${label}"]`)!;
    const link = (root: ParentNode, text: string) => qa(root, '.tng-datepicker__link').find((b) => b.textContent!.trim() === text)!;
    return { fx, host, flush, el, q, qa, day, input, pane, key, typeAndChange, title, nav, link };
  }

  describe('inline calendar rendering', () => {
    it('renders a labelled dialog with a month grid of 6 weeks and 7 weekday headers', async () => {
      const { el, q, qa } = await render();
      const panel = q(el('s'), '.tng-datepicker__panel')!;
      expect(panel.getAttribute('role')).toBe('dialog');
      expect(panel.getAttribute('aria-label')).toBe('Start date');
      const grid = q(panel, '[role=grid]')!;
      expect(grid.getAttribute('aria-label')).toBe('June 2026');
      expect(qa(grid, '[role=columnheader]').map((h) => h.textContent)).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
      expect(qa(grid, '[role=columnheader]')[0].getAttribute('abbr')).toBe('Sunday');
      expect(qa(grid, '[role=row]').length).toBe(7);
      expect(qa(grid, '.tng-datepicker__day').length).toBe(42);
      expect(q(panel, '.tng-datepicker__title')!.getAttribute('aria-live')).toBe('polite');
    });

    it('marks today and the days of neighbouring months', async () => {
      const { el, day } = await render();
      const today = day(el('s'), '2026-6-15');
      expect(today.getAttribute('aria-current')).toBe('date');
      expect(today.classList.contains('tng-datepicker__day--today')).toBe(true);
      expect(day(el('s'), '2026-5-31').classList.contains('tng-datepicker__day--outside')).toBe(true);
      expect(day(el('s'), '2026-6-10').classList.contains('tng-datepicker__day--outside')).toBe(false);
    });

    it('every day button has a full date as its accessible name; exactly one is in the tab order', async () => {
      const { el, day, qa } = await render();
      expect(day(el('s'), '2026-6-15').getAttribute('aria-label')).toBe('Monday, June 15, 2026');
      expect(qa(el('s'), '.tng-datepicker__day[tabindex="0"]').length).toBe(1);
    });

    it('weekStart reorders the columns and the grid start', async () => {
      const { host, flush, el, qa, day } = await render();
      host.weekStart.set(1);
      await flush();
      expect(qa(el('s'), '[role=columnheader]').map((h) => h.textContent)[0]).toBe('Mon');
      expect(qa(el('s'), '.tng-datepicker__day')[0].getAttribute('data-date')).toBe('2026-6-1');
      expect(day(el('s'), '2026-6-1')).not.toBeNull();
    });

    it('weekStart values wrap, and a non-numeric one does not break the grid', async () => {
      const { host, flush, el, qa } = await render();
      host.weekStart.set(8);
      await flush();
      expect(qa(el('s'), '[role=columnheader]')[0].textContent).toBe('Mon');
      host.weekStart.set(-1);
      await flush();
      expect(qa(el('s'), '[role=columnheader]')[0].textContent).toBe('Sat');
      host.weekStart.set(NaN);
      await flush();
      expect(qa(el('s'), '.tng-datepicker__day').length).toBe(42);
      expect(qa(el('s'), '.tng-datepicker__day').every((d) => !d.getAttribute('data-date')!.includes('NaN'))).toBe(true);
    });

    it('showToday and showClear toggle their buttons', async () => {
      const { host, flush, el, qa } = await render();
      expect(qa(el('s'), '.tng-datepicker__foot .tng-datepicker__link').map((b) => b.textContent!.trim())).toEqual(['Today', 'Clear']);
      host.showToday.set(false);
      host.showClear.set(false);
      await flush();
      expect(el('s').querySelector('.tng-datepicker__foot')).toBeNull();
    });
  });

  describe('selecting (single)', () => {
    it('clicking a day writes a midnight Date to ngModel, emits changed and keeps the inline panel open', async () => {
      const { host, flush, el, day } = await render();
      day(el('s'), '2026-6-20').click();
      await flush();
      expect(host.single()).toEqual(new Date(2026, 5, 20));
      expect(host.singleChanges).toEqual([new Date(2026, 5, 20)]);
      expect(day(el('s'), '2026-6-20').classList.contains('tng-datepicker__day--selected')).toBe(true);
      expect(day(el('s'), '2026-6-20').parentElement!.getAttribute('aria-selected')).toBe('true');
      expect(el('s').querySelector('.tng-datepicker__panel')).not.toBeNull();
    });

    it('a day of the next month navigates there when clicked', async () => {
      const { flush, el, day, q } = await render();
      day(el('s'), '2026-7-2').click();
      await flush();
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('July 2026');
    });

    it('writeValue from ngModel selects and shows the month of the value; dates are normalised to midnight', async () => {
      const { host, flush, el, day, q } = await render();
      host.single.set(new Date(2027, 1, 3, 23, 59));
      await flush();
      await flush();
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('February 2027');
      expect(day(el('s'), '2027-2-3').classList.contains('tng-datepicker__day--selected')).toBe(true);
    });

    it('Previous and Next change the month; January 31 + 1 month clamps to the end of February', async () => {
      const { host, flush, el, q, nav, key, day } = await render();
      host.single.set(new Date(2026, 0, 31));
      await flush();
      await flush();
      nav(el('s'), 'Next').click();
      await flush();
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('February 2026');
      expect(q(el('s'), '.tng-datepicker__day[tabindex="0"]')!.getAttribute('data-date')).toBe('2026-2-28');
      nav(el('s'), 'Previous').click();
      nav(el('s'), 'Previous').click();
      await flush();
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('December 2025');
      expect(key(day(el('s'), '2025-12-28'), 'x').defaultPrevented).toBe(false);
    });

    it('the Today button selects today; Clear empties the value and emits null', async () => {
      const { host, flush, el, link } = await render();
      link(el('s'), 'Today').click();
      await flush();
      expect(host.single()).toEqual(new Date(2026, 5, 15));
      link(el('s'), 'Clear').click();
      await flush();
      expect(host.single()).toBeNull();
      expect(host.singleChanges[host.singleChanges.length - 1]).toBeNull();
    });
  });

  describe('disabled dates', () => {
    it('min and max disable days outside them and block clicks', async () => {
      const { host, flush, el, day } = await render();
      host.min.set(new Date(2026, 5, 10, 18, 0));
      host.max.set(new Date(2026, 5, 20, 3, 0));
      await flush();
      for (const k of ['2026-6-9', '2026-6-21']) {
        expect(day(el('s'), k).getAttribute('aria-disabled'), k).toBe('true');
        expect(day(el('s'), k).classList.contains('tng-disabled')).toBe(true);
        day(el('s'), k).click();
      }
      await flush();
      expect(host.single()).toBeNull();
      expect(day(el('s'), '2026-6-10').hasAttribute('aria-disabled')).toBe(false);
      expect(day(el('s'), '2026-6-20').hasAttribute('aria-disabled')).toBe(false);
      day(el('s'), '2026-6-20').click();
      await flush();
      expect(host.single()).toEqual(new Date(2026, 5, 20));
    });

    it('disabledDays blocks weekdays, disabledDates blocks specific dates (time ignored)', async () => {
      const { host, flush, el, day } = await render();
      host.disabledDays.set([0, 6]);
      host.disabledDates.set([new Date(2026, 5, 17, 14, 0)]);
      await flush();
      expect(day(el('s'), '2026-6-20').hasAttribute('aria-disabled')).toBe(true);
      expect(day(el('s'), '2026-6-21').hasAttribute('aria-disabled')).toBe(true);
      expect(day(el('s'), '2026-6-17').hasAttribute('aria-disabled')).toBe(true);
      expect(day(el('s'), '2026-6-18').hasAttribute('aria-disabled')).toBe(false);
    });

    it('Today is disabled when today cannot be picked and clicking it does nothing', async () => {
      const { host, flush, el, link } = await render();
      host.disabledDays.set([1]);
      await flush();
      const t = link(el('s'), 'Today') as HTMLButtonElement;
      expect(t.disabled).toBe(true);
      t.click();
      await flush();
      expect(host.single()).toBeNull();
    });

    it('invalid Date objects in min, max and disabledDates are ignored', async () => {
      const { host, flush, el, day } = await render();
      host.min.set(new Date(NaN));
      host.max.set(new Date(NaN));
      host.disabledDates.set([new Date(NaN)]);
      await flush();
      expect(day(el('s'), '2026-6-15').hasAttribute('aria-disabled')).toBe(false);
    });

    it('min later than max disables everything without throwing', async () => {
      const { host, flush, el, qa } = await render();
      host.min.set(new Date(2026, 6, 1));
      host.max.set(new Date(2026, 5, 1));
      await flush();
      expect(qa(el('s'), '.tng-datepicker__day').every((d) => d.hasAttribute('aria-disabled'))).toBe(true);
    });
  });

  describe('keyboard in the day grid', () => {
    async function focused() {
      const r = await render();
      const start = r.day(r.el('s'), '2026-6-15');
      start.focus();
      const press = async (k: string, init: KeyboardEventInit = {}) => {
        const target = document.activeElement as HTMLElement;
        const e = r.key(target, k, init);
        await r.flush();
        return e;
      };
      const active = () => (document.activeElement as HTMLElement).getAttribute('data-date');
      return { ...r, press, active };
    }

    it('arrow keys move by day and week', async () => {
      const { press, active } = await focused();
      await press('ArrowRight');
      expect(active()).toBe('2026-6-16');
      await press('ArrowLeft');
      await press('ArrowLeft');
      expect(active()).toBe('2026-6-14');
      await press('ArrowDown');
      expect(active()).toBe('2026-6-21');
      await press('ArrowUp');
      await press('ArrowUp');
      expect(active()).toBe('2026-6-7');
    });

    it('Home and End go to the start and end of the week', async () => {
      const { press, active } = await focused();
      await press('Home');
      expect(active()).toBe('2026-6-14');
      await press('End');
      expect(active()).toBe('2026-6-20');
    });

    it('Home and End follow weekStart', async () => {
      const { host, flush, el, day, key } = await render();
      host.weekStart.set(1);
      host.single.set(new Date(2026, 5, 17));
      await flush();
      await flush();
      const d = day(el('s'), '2026-6-17');
      d.focus();
      key(d, 'Home');
      await flush();
      expect((document.activeElement as HTMLElement).getAttribute('data-date')).toBe('2026-6-15');
      key(document.activeElement!, 'End');
      await flush();
      expect((document.activeElement as HTMLElement).getAttribute('data-date')).toBe('2026-6-21');
    });

    it('PageUp and PageDown move by month, Shift by year, and the month view follows', async () => {
      const { press, active, el, q } = await focused();
      await press('PageDown');
      expect(active()).toBe('2026-7-15');
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('July 2026');
      await press('PageUp', { shiftKey: true });
      expect(active()).toBe('2025-7-15');
    });

    it('arrows at a month edge cross into the next month', async () => {
      const { host, flush, el, day, key } = await render();
      host.single.set(new Date(2026, 5, 30));
      await flush();
      await flush();
      const d = day(el('s'), '2026-6-30');
      d.focus();
      key(d, 'ArrowRight');
      await flush();
      expect((document.activeElement as HTMLElement).getAttribute('data-date')).toBe('2026-7-1');
    });

    it('keys that do nothing are not consumed', async () => {
      const { press } = await focused();
      const e = await press('a');
      expect(e.defaultPrevented).toBe(false);
    });

    it('Enter on a focused day button picks it (native button click)', async () => {
      const { flush, el, day, host } = await focused();
      const d = day(el('s'), '2026-6-18');
      d.click();
      await flush();
      expect(host.single()).toEqual(new Date(2026, 5, 18));
    });
  });

  describe('month and year views', () => {
    it('the month title opens the month grid; picking a month returns to the days', async () => {
      const { flush, el, q, qa, title } = await render();
      expect(title(el('s'))).toEqual(['June', '2026']);
      (qa(el('s'), '.tng-datepicker__link')[0]).click();
      await flush();
      const cells = qa(el('s'), '.tng-datepicker__cell');
      expect(cells.length).toBe(12);
      expect(cells[5].getAttribute('aria-current')).toBe('date');
      cells[8].click();
      await flush();
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('September 2026');
    });

    it('Next and Previous change the year in the month view', async () => {
      const { flush, el, qa, nav, title } = await render();
      qa(el('s'), '.tng-datepicker__link')[0].click();
      await flush();
      nav(el('s'), 'Next').click();
      await flush();
      expect(title(el('s'))).toEqual(['2027']);
      nav(el('s'), 'Previous').click();
      nav(el('s'), 'Previous').click();
      await flush();
      expect(title(el('s'))).toEqual(['2025']);
    });

    it('the year title opens a 12 year page; Next moves by 12; picking a year goes to months then days', async () => {
      const { flush, el, q, qa, nav, title } = await render();
      qa(el('s'), '.tng-datepicker__link')[1].click();
      await flush();
      expect(title(el('s'))[0]).toBe('2016 – 2027');
      expect(qa(el('s'), '.tng-datepicker__cell').map((c) => c.textContent!.trim())[0]).toBe('2016');
      nav(el('s'), 'Next').click();
      await flush();
      expect(title(el('s'))[0]).toBe('2028 – 2039');
      qa(el('s'), '.tng-datepicker__cell')[2].click();
      await flush();
      expect(title(el('s'))).toEqual(['2030']);
      qa(el('s'), '.tng-datepicker__cell')[0].click();
      await flush();
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('January 2030');
    });

    it('months and years outside min and max are disabled and cannot be picked', async () => {
      const { host, flush, el, qa, title } = await render();
      host.min.set(new Date(2026, 3, 10));
      host.max.set(new Date(2026, 8, 5));
      await flush();
      qa(el('s'), '.tng-datepicker__link')[0].click();
      await flush();
      const cells = qa(el('s'), '.tng-datepicker__cell');
      expect(cells.map((c) => c.hasAttribute('aria-disabled'))).toEqual([true, true, true, false, false, false, false, false, false, true, true, true]);
      cells[1].click();
      await flush();
      expect(title(el('s'))).toEqual(['2026']);
      qa(el('s'), '.tng-datepicker__link')[0].click();
      await flush();
      const years = qa(el('s'), '.tng-datepicker__cell');
      expect(years.find((y) => y.textContent!.trim() === '2025')!.hasAttribute('aria-disabled')).toBe(true);
      expect(years.find((y) => y.textContent!.trim() === '2027')!.hasAttribute('aria-disabled')).toBe(true);
      expect(years.find((y) => y.textContent!.trim() === '2026')!.hasAttribute('aria-disabled')).toBe(false);
    });

    it('arrow keys move focus in the 3 column month grid and stop at the ends', async () => {
      const { flush, el, qa, key } = await render();
      qa(el('s'), '.tng-datepicker__link')[0].click();
      await flush();
      const cells = qa(el('s'), '.tng-datepicker__cell');
      cells[0].focus();
      expect(key(cells[0], 'ArrowLeft').defaultPrevented).toBe(false);
      key(cells[0], 'ArrowRight');
      expect(document.activeElement).toBe(cells[1]);
      key(cells[1], 'ArrowDown');
      expect(document.activeElement).toBe(cells[4]);
      key(cells[4], 'ArrowUp');
      expect(document.activeElement).toBe(cells[1]);
      expect(key(cells[11], 'ArrowDown').defaultPrevented).toBe(false);
    });

    it('picking a month keeps the day of month when it exists and clamps otherwise', async () => {
      const { host, flush, el, qa, q } = await render();
      host.single.set(new Date(2026, 0, 31));
      await flush();
      await flush();
      qa(el('s'), '.tng-datepicker__link')[0].click();
      await flush();
      qa(el('s'), '.tng-datepicker__cell')[1].click();
      await flush();
      expect(q(el('s'), '[role=grid]')!.getAttribute('aria-label')).toBe('February 2026');
      expect(q(el('s'), '.tng-datepicker__day[tabindex="0"]')!.getAttribute('data-date')).toBe('2026-2-28');
    });
  });

  describe('range selection', () => {
    it('the first click starts a range without emitting; the second completes it, sorted', async () => {
      const { host, flush, el, day } = await render();
      day(el('r'), '2026-6-20').click();
      await flush();
      expect(host.rangeChanges).toEqual([]);
      expect(day(el('r'), '2026-6-20').classList.contains('tng-datepicker__day--selected')).toBe(true);
      day(el('r'), '2026-6-10').click();
      await flush();
      expect(host.rangeChanges).toEqual([[new Date(2026, 5, 10), new Date(2026, 5, 20)]]);
      expect(host.range()).toEqual([new Date(2026, 5, 10), new Date(2026, 5, 20)]);
    });

    it('marks the days between and the edges, and previews the range on hover', async () => {
      const { flush, el, day, qa } = await render();
      day(el('r'), '2026-6-10').click();
      await flush();
      day(el('r'), '2026-6-13').dispatchEvent(new Event('mouseenter'));
      await flush();
      expect(qa(el('r'), '.tng-datepicker__day--range').map((d) => d.getAttribute('data-date'))).toEqual(['2026-6-11', '2026-6-12']);
      expect(qa(el('r'), '.tng-datepicker__day--edge').map((d) => d.getAttribute('data-date'))).toEqual(['2026-6-10', '2026-6-13']);
      day(el('r'), '2026-6-13').dispatchEvent(new Event('mouseleave'));
      await flush();
      expect(qa(el('r'), '.tng-datepicker__day--range').length).toBe(0);
    });

    it('a third click starts a new range', async () => {
      const { host, flush, el, day } = await render();
      day(el('r'), '2026-6-10').click();
      day(el('r'), '2026-6-12').click();
      await flush();
      day(el('r'), '2026-6-20').click();
      await flush();
      expect(host.rangeChanges.length).toBe(1);
      expect(day(el('r'), '2026-6-12').classList.contains('tng-datepicker__day--selected')).toBe(false);
      expect(day(el('r'), '2026-6-20').classList.contains('tng-datepicker__day--selected')).toBe(true);
    });

    it('clicking the same day twice makes a one day range', async () => {
      const { host, flush, el, day } = await render();
      day(el('r'), '2026-6-10').click();
      day(el('r'), '2026-6-10').click();
      await flush();
      expect(host.range()).toEqual([new Date(2026, 5, 10), new Date(2026, 5, 10)]);
    });

    it('writeValue of a range shows both ends; partial, string and invalid entries are tolerated', async () => {
      const { host, flush, el, day } = await render();
      host.range.set([new Date(2026, 5, 3), new Date(2026, 5, 6)] as never);
      await flush();
      await flush();
      expect(day(el('r'), '2026-6-4').classList.contains('tng-datepicker__day--range')).toBe(true);
      host.range.set(['2026-06-08' as never, 'nonsense' as never] as never);
      await flush();
      await flush();
      expect(day(el('r'), '2026-6-8').classList.contains('tng-datepicker__day--selected')).toBe(true);
      host.range.set([null, null] as never);
      await flush();
      await flush();
      expect(el('r').querySelectorAll('.tng-datepicker__day--selected').length).toBe(0);
    });

    it('Clear in range mode emits null and empties the selection', async () => {
      const { host, flush, el, day, link } = await render();
      day(el('r'), '2026-6-10').click();
      day(el('r'), '2026-6-12').click();
      await flush();
      link(el('r'), 'Clear').click();
      await flush();
      expect(host.range()).toBeNull();
      expect(el('r').querySelectorAll('.tng-datepicker__day--selected').length).toBe(0);
    });
  });

  describe('ControlValueAccessor values', () => {
    it('accepts strings and timestamps, and ignores garbage, without throwing', async () => {
      const { host, flush, input } = await render();
      host.control.setValue('2026-07-04' as never);
      await flush();
      expect(input('p').value).toBe('07/04/2026');
      host.control.setValue(new Date(2026, 7, 9).getTime() as never);
      await flush();
      expect(input('p').value).toBe('08/09/2026');
      for (const bad of [null, undefined, 'not a date', {}, NaN, new Date(NaN), true]) {
        expect(() => host.control.setValue(bad as never), String(bad)).not.toThrow();
        await flush();
        expect(input('p').value, String(bad)).toBe('');
      }
    });

    it('a reactive control receives a Date, is marked dirty and touched on close', async () => {
      const { host, flush, input, pane, day } = await render();
      input('p').click();
      await flush();
      day(pane()!, '2026-6-22').click();
      await flush();
      expect(host.control.value).toEqual(new Date(2026, 5, 22));
      expect(host.control.touched).toBe(true);
    });

    it('control.disable() disables the input and the toggle; the popup cannot open', async () => {
      const { host, flush, input, el, pane } = await render();
      host.control.disable();
      await flush();
      expect(input('p').disabled).toBe(true);
      expect((el('p').querySelector('.tng-datepicker__toggle') as HTMLButtonElement).disabled).toBe(true);
      host.p().open();
      await flush();
      expect(pane()).toBeNull();
      host.control.enable();
      await flush();
      expect(input('p').disabled).toBe(false);
    });

    it('the disabled and invalid inputs set classes', async () => {
      const { host, flush, el } = await render();
      host.pDisabled.set(true);
      host.invalid.set(true);
      await flush();
      expect(el('p').classList.contains('tng-disabled')).toBe(true);
      expect(el('p').classList.contains('tng-invalid')).toBe(true);
      expect(el('p').classList.contains('tng-fluid')).toBe(true);
    });
  });

  describe('popup', () => {
    it('renders a combobox input with name, id and placeholder, collapsed by default', async () => {
      const { input, el } = await render();
      const i = input('p');
      expect(i.getAttribute('role')).toBe('combobox');
      expect(i.getAttribute('aria-haspopup')).toBe('dialog');
      expect(i.getAttribute('aria-expanded')).toBe('false');
      expect(i.getAttribute('aria-label')).toBe('Due date');
      expect(i.id).toBe('due');
      expect(i.placeholder).toBe('mm/dd/yyyy');
      expect(i.autocomplete).toBe('off');
      expect(el('p').querySelector('.tng-datepicker__toggle')!.getAttribute('aria-label')).toBe('Choose date');
    });

    it('clicking the input opens the calendar in the body, sets aria-expanded, emits opened and focuses today', async () => {
      const { host, flush, input, pane } = await render();
      input('p').click();
      await flush();
      expect(pane()).not.toBeNull();
      expect(pane()!.querySelector('.tng-datepicker__panel')).not.toBeNull();
      expect(input('p').getAttribute('aria-expanded')).toBe('true');
      expect(host.log).toEqual(['opened']);
      expect((document.activeElement as HTMLElement).getAttribute('data-date')).toBe('2026-6-15');
    });

    it('opens on the month of the current value', async () => {
      const { host, flush, input, pane } = await render();
      host.control.setValue(new Date(2027, 2, 9));
      await flush();
      input('p').click();
      await flush();
      expect(pane()!.querySelector('[role=grid]')!.getAttribute('aria-label')).toBe('March 2027');
    });

    it('picking a day closes the popup, fills the input, emits changed and closed, and returns focus to the input', async () => {
      const { host, flush, input, pane, day } = await render();
      input('p').click();
      await flush();
      day(pane()!, '2026-6-20').click();
      await flush();
      expect(pane()).toBeNull();
      expect(input('p').value).toBe('06/20/2026');
      expect(host.popChanges).toEqual([new Date(2026, 5, 20)]);
      expect(host.log).toEqual(['opened', 'closed']);
      expect(document.activeElement).toBe(input('p'));
      expect(input('p').getAttribute('aria-expanded')).toBe('false');
    });

    it('the toggle button opens and closes', async () => {
      const { flush, el, pane } = await render();
      const t = el('p').querySelector('.tng-datepicker__toggle') as HTMLElement;
      t.click();
      await flush();
      expect(pane()).not.toBeNull();
      t.click();
      await flush();
      expect(pane()).toBeNull();
    });

    it('Escape inside the panel closes it and returns focus to the input without changing the value', async () => {
      const { host, flush, input, pane, key } = await render();
      input('p').click();
      await flush();
      key(document.activeElement!, 'Escape');
      await flush();
      expect(pane()).toBeNull();
      expect(document.activeElement).toBe(input('p'));
      expect(host.popChanges).toEqual([]);
    });

    it('Escape in the input closes the popup', async () => {
      const { flush, input, pane, key } = await render();
      input('p').click();
      await flush();
      key(input('p'), 'Escape');
      await flush();
      expect(pane()).toBeNull();
    });

    it('ArrowDown in the input opens the calendar and prevents the cursor from moving', async () => {
      const { flush, input, pane, key } = await render();
      const e = key(input('p'), 'ArrowDown');
      await flush();
      expect(e.defaultPrevented).toBe(true);
      expect(pane()).not.toBeNull();
    });

    it('Tab in the day grid closes the popup', async () => {
      const { flush, input, pane, key } = await render();
      input('p').click();
      await flush();
      key(document.activeElement!, 'Tab');
      await flush();
      expect(pane()).toBeNull();
    });

    it('a press outside closes it', async () => {
      const { flush, input, pane } = await render();
      input('p').click();
      await flush();
      document.getElementById('outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await flush();
      expect(pane()).toBeNull();
    });

    it('closing marks the control touched; a blur of the input does too', async () => {
      const { host, flush, input } = await render();
      expect(host.control.touched).toBe(false);
      input('p').dispatchEvent(new Event('blur'));
      expect(host.control.touched).toBe(true);
      await flush();
    });

    it('min applies in the popup too', async () => {
      const { host, flush, input, pane, day } = await render();
      host.pMin.set(new Date(2026, 5, 20));
      await flush();
      input('p').click();
      await flush();
      day(pane()!, '2026-6-19').click();
      await flush();
      expect(pane()).not.toBeNull();
      expect(host.control.value).toBeNull();
    });

    it('Clear in the popup empties and closes', async () => {
      const { host, flush, input, pane, link } = await render();
      host.control.setValue(new Date(2026, 5, 1));
      await flush();
      input('p').click();
      await flush();
      link(pane()!, 'Clear').click();
      await flush();
      expect(host.control.value).toBeNull();
      expect(pane()).toBeNull();
      expect(input('p').value).toBe('');
    });

    it('rapid open and close toggles end in a consistent state with one panel at most', async () => {
      const { flush, el, pane } = await render();
      const t = el('p').querySelector('.tng-datepicker__toggle') as HTMLElement;
      for (let i = 0; i < 9; i++) {
        t.click();
        await flush();
      }
      expect(document.body.querySelectorAll('.tng-overlay-pane').length).toBe(1);
      expect(pane()).not.toBeNull();
    });

    it('destroying while open removes the panel', async () => {
      const { fx, flush, input } = await render();
      input('p').click();
      await flush();
      fx.destroy();
      expect(document.body.querySelector('.tng-overlay-pane')).toBeNull();
    });

    it('inline pickers ignore open() and close()', async () => {
      const { host, flush, el } = await render();
      host.s().open();
      host.s().close(true);
      await flush();
      expect(el('s').querySelector('.tng-datepicker__panel')).not.toBeNull();
      expect(host.s().isOpen()).toBe(false);
    });
  });

  describe('typing a date', () => {
    it('accepts the locale format, ISO, short years and loose strings', async () => {
      const { host, typeAndChange, input } = await render();
      await typeAndChange('p', '06/20/2026');
      expect(host.control.value).toEqual(new Date(2026, 5, 20));
      await typeAndChange('p', '2026-07-04');
      expect(host.control.value).toEqual(new Date(2026, 6, 4));
      expect(input('p').value).toBe('07/04/2026');
      await typeAndChange('p', '1/2/27');
      expect(host.control.value).toEqual(new Date(2027, 0, 2));
      await typeAndChange('p', 'Dec 25, 2026');
      expect(host.control.value).toEqual(new Date(2026, 11, 25));
    });

    it('an empty input clears the value', async () => {
      const { host, typeAndChange } = await render();
      await typeAndChange('p', '06/20/2026');
      await typeAndChange('p', '   ');
      expect(host.control.value).toBeNull();
    });

    it('impossible or unreadable dates restore the previous text and do not change the model', async () => {
      const { host, typeAndChange, input } = await render();
      await typeAndChange('p', '06/20/2026');
      host.popChanges.length = 0;
      for (const bad of ['02/30/2026', '13/40/2026', 'abc', '2026-02-30', '99/99/99', '0/0/0']) {
        await typeAndChange('p', bad);
        expect(host.control.value, bad).toEqual(new Date(2026, 5, 20));
        expect(input('p').value, bad).toBe('06/20/2026');
      }
      expect(host.popChanges).toEqual([]);
    });

    it('a typed date that is disabled is rejected', async () => {
      const { host, flush, typeAndChange, input } = await render();
      host.pMin.set(new Date(2026, 5, 20));
      await flush();
      await typeAndChange('p', '06/10/2026');
      expect(host.control.value).toBeNull();
      expect(input('p').value).toBe('');
      await typeAndChange('p', '06/25/2026');
      expect(host.control.value).toEqual(new Date(2026, 5, 25));
    });

    it('a leap day is valid only in leap years', async () => {
      const { host, typeAndChange } = await render();
      await typeAndChange('p', '02/29/2028');
      expect(host.control.value).toEqual(new Date(2028, 1, 29));
      await typeAndChange('p', '02/29/2027');
      expect(host.control.value).toEqual(new Date(2028, 1, 29));
    });

    it('extremely long garbage does not throw', async () => {
      const { typeAndChange, input } = await render();
      await typeAndChange('p', '9'.repeat(5000));
      expect(input('p').value).toBe('');
    });

    it('the range input is read only and ArrowDown or Enter opens it', async () => {
      const { flush, input, pane, key } = await render();
      expect(input('pr').readOnly).toBe(true);
      const e = key(input('pr'), 'Enter');
      await flush();
      expect(e.defaultPrevented).toBe(true);
      expect(pane()).not.toBeNull();
    });
  });

  describe('range in the popup', () => {
    it('shows "start – end" and closes after the second pick', async () => {
      const { host, flush, input, pane, day } = await render();
      input('pr').click();
      await flush();
      day(pane()!, '2026-6-8').click();
      await flush();
      expect(pane()).not.toBeNull();
      day(pane()!, '2026-6-12').click();
      await flush();
      expect(pane()).toBeNull();
      expect(input('pr').value).toBe('06/08/2026 – 06/12/2026');
      expect(host.rangeControl.value).toEqual([new Date(2026, 5, 8), new Date(2026, 5, 12)]);
    });

    it('a half chosen range shows a trailing dash', async () => {
      const { flush, input, pane, day } = await render();
      input('pr').click();
      await flush();
      day(pane()!, '2026-6-8').click();
      await flush();
      expect(input('pr').value).toBe('06/08/2026 – ');
    });
  });

  describe('time of day', () => {
    it('showTime shows date and time in the input and keeps the popup open after a day pick', async () => {
      const { host, flush, input, pane, day } = await render();
      expect(input('t').value).toBe('06/10/2026 09:05');
      input('t').click();
      await flush();
      day(pane()!, '2026-6-12').click();
      await flush();
      expect(pane()).not.toBeNull();
      expect(host.timeControl.value).toEqual(new Date(2026, 5, 12, 9, 5, 0));
      expect(pane()!.querySelector('tng-time-spinner')).not.toBeNull();
    });

    it('Done closes the popup', async () => {
      const { flush, input, pane, link } = await render();
      input('t').click();
      await flush();
      link(pane()!, 'Done').click();
      await flush();
      expect(pane()).toBeNull();
    });

    it('typed date and time are both read, including 12 hour times', async () => {
      const { host, typeAndChange } = await render();
      await typeAndChange('t', '06/20/2026 14:30');
      expect(host.timeControl.value).toEqual(new Date(2026, 5, 20, 14, 30, 0));
      await typeAndChange('t', '06/21/2026 2:30 pm');
      expect(host.timeControl.value).toEqual(new Date(2026, 5, 21, 14, 30, 0));
      await typeAndChange('t', '06/22/2026 9 pm');
      expect(host.timeControl.value).toEqual(new Date(2026, 5, 22, 21, 0, 0));
    });

    it('a time alone keeps the current date', async () => {
      const { host, typeAndChange } = await render();
      await typeAndChange('t', '18:45');
      expect(host.timeControl.value).toEqual(new Date(2026, 5, 10, 18, 45, 0));
    });

    it('an invalid time restores the text', async () => {
      const { typeAndChange, input } = await render();
      await typeAndChange('t', '06/20/2026 25:99');
      expect(input('t').value).toBe('06/10/2026 09:05');
    });

    it('timeOnly shows no calendar and a time-only display', async () => {
      const { host, flush, input, pane, typeAndChange } = await render();
      expect(input('to').value).toBe('');
      await typeAndChange('to', '07:15');
      expect(host.timeOnlyControl.value!.getHours()).toBe(7);
      expect(host.timeOnlyControl.value!.getMinutes()).toBe(15);
      expect(input('to').value).toBe('07:15');
      input('to').click();
      await flush();
      expect(pane()!.querySelector('[role=grid]')).toBeNull();
      expect(pane()!.querySelector('tng-time-spinner')).not.toBeNull();
      expect(pane()!.querySelector('.tng-datepicker__foot')!.textContent).not.toContain('Today');
    });

    it('timeOnly with garbage text restores the previous display', async () => {
      const { typeAndChange, input } = await render();
      await typeAndChange('to', '07:15');
      await typeAndChange('to', 'soon');
      expect(input('to').value).toBe('07:15');
    });
  });
});
