import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngCronBuilder } from './cron-builder';
import { tngCronDescribe, tngCronNext, tngCronParse, tngCronValidTimeZone, TNG_CRON_PRESETS } from './cron-logic';

const err = (e: string, seconds?: boolean) => {
  const r = tngCronParse(e, seconds);
  return r.ok ? null : r.error;
};

describe('tngCronParse', () => {
  it('parses the common forms', () => {
    const r = tngCronParse('*/15 9-17 1,15 * MON-FRI');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.cron.minute.values).toEqual([0, 15, 30, 45]);
      expect(r.cron.hour.values).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
      expect(r.cron.dayOfMonth.values).toEqual([1, 15]);
      expect(r.cron.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]);
      expect(r.cron.seconds).toBe(false);
    }
  });

  it('reads names in any case, 7 as Sunday and step starts', () => {
    const r = tngCronParse('0 0 * jan,Mar sun,7');
    expect(r.ok && r.cron.month.values).toEqual([1, 3]);
    expect(r.ok && r.cron.dayOfWeek.values).toEqual([0]);
    const s = tngCronParse('5/20 * * * *');
    expect(s.ok && s.cron.minute.values).toEqual([5, 25, 45]);
    const q = tngCronParse('0 0 ? * 1');
    expect(q.ok && q.cron.dayOfMonth.wildcard).toBe(true);
  });

  it('accepts six fields and macros', () => {
    const r = tngCronParse('30 */10 * * * *');
    expect(r.ok && r.cron.seconds).toBe(true);
    expect(r.ok && r.cron.second.values).toEqual([30]);
    const m = tngCronParse('@daily');
    expect(m.ok && m.cron.normalized).toBe('0 0 * * *');
    const m6 = tngCronParse('@hourly', true);
    expect(m6.ok && m6.cron.normalized).toBe('0 0 * * * *');
    expect(tngCronParse('  0   0 *  * *  ').ok).toBe(true);
  });

  it('rejects out of range values with a readable message', () => {
    expect(err('60 * * * *')).toBe('Minute: 60 is out of range 0-59');
    expect(err('* 24 * * *')).toContain('Hour');
    expect(err('* * 0 * *')).toContain('out of range 1-31');
    expect(err('* * * 13 *')).toContain('Month');
    expect(err('* * * * 8')).toContain('Day of week');
  });

  it('rejects bad steps, ranges and lists', () => {
    expect(err('*/0 * * * *')).toContain('step');
    expect(err('*/x * * * *')).toContain('step');
    expect(err('5-3 * * * *')).toContain('backwards');
    expect(err('1-2-3 * * * *')).toContain('not a valid range');
    expect(err('1,,2 * * * *')).toContain('empty item');
    expect(err('1/2/3 * * * *')).toContain('more than one step');
    expect(err('FOO * * * *')).toContain('not a valid');
    expect(err('* * * FOO *')).toContain('not a valid');
    expect(err('? * * * *')).toContain('only allowed');
    expect(err('* * ?/2 * *')).toContain('cannot have a step');
  });

  it('rejects wrong field counts and unsupported shortcuts, never throws', () => {
    expect(err('* * * *')).toContain('Expected 5 fields');
    expect(err('* * * * * * *')).toContain('found 7');
    expect(err('')).toBe('The expression is empty');
    expect(err('   ')).toBe('The expression is empty');
    expect(err('@reboot')).toContain('not a supported shortcut');
    expect(err('* * * * *', true)).toContain('Expected 6 fields');
    expect(err('* * * * * *', false)).toContain('Expected 5 fields');
    expect(err(undefined as any)).toContain('not text');
    expect(err('* '.repeat(300))).toContain('longer than');
    expect(err('0-9999 * * * *')).toContain('out of range');
    expect(err(Array.from({ length: 120 }, () => 1).join(',') + ' * * * *')).toContain('too many');
    expect(err('<script> * * * *')).toContain('not a valid');
  });
});

describe('tngCronDescribe', () => {
  const d = (e: string, s?: boolean) => tngCronDescribe(e, {}, s);

  it('describes the usual schedules', () => {
    expect(d('* * * * *')).toBe('Every minute');
    expect(d('*/5 * * * *')).toBe('Every 5 minutes');
    expect(d('0 9 * * 1-5')).toBe('At 09:00, on Monday through Friday');
    expect(d('30 8 * * 1')).toBe('At 08:30, on Monday');
    expect(d('0 0 1 * *')).toBe('At 00:00, on day 1 of the month');
    expect(d('0 0 1 1 *')).toBe('At 00:00, on day 1 of the month, in January');
    expect(d('0 9,17 * * *')).toBe('At 09:00 and 17:00');
    expect(d('0 * * * *')).toBe('At minute 0 past every hour');
    expect(d('15,45 * * * *')).toBe('At minutes 15 and 45 past every hour');
    expect(d('*/10 9-17 * * *')).toBe('Every 10 minutes, between 09:00 and 17:59');
    expect(d('0 */2 * * *')).toBe('At minute 0, every 2 hours');
    expect(d('* 9 * * *')).toBe('Every minute, during hour 9');
    expect(d('0 0 * 3-5 *')).toBe('At 00:00, from March through May');
    expect(d('0 0 13 * 5')).toBe('At 00:00, on day 13 of the month or on Friday');
    expect(d('0 0 * * 0,6')).toBe('At 00:00, on Sunday and Saturday');
  });

  it('describes seconds', () => {
    expect(d('* * * * * *')).toBe('Every second');
    expect(d('*/10 * * * * *')).toBe('Every 10 seconds');
    expect(d('30 * * * * *')).toBe('At second 30 of every minute');
    expect(d('0 0 9 * * *')).toBe('At 09:00');
    expect(d('15 30 9 * * *')).toBe('At 09:30:15');
  });

  it('describes macros and lets the app translate', () => {
    expect(d('@weekly')).toBe('At 00:00, on Sunday');
    const es = tngCronDescribe('0 9 * * 1', { at: 'a las {list}', on: 'los {list}', dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] });
    expect(es).toBe('A las 09:00, los lunes');
  });

  it('returns null for invalid input', () => {
    expect(d('nope')).toBeNull();
    expect(d('')).toBeNull();
    expect(d('99 * * * *')).toBeNull();
  });

  it('handles every preset and a random pile of valid expressions without throwing', () => {
    for (const p of TNG_CRON_PRESETS) expect(d(p.value)).toBeTruthy();
    for (const e of ['1-5/2 1-3 1-30/7 2-11/3 1-5', '0,30 0,12 1,2,3,4,5,6,7,8,9 * *', '*/59 */23 */31 */12 */7', '59 23 31 12 6']) expect(d(e)).toBeTruthy();
  });
});

describe('tngCronNext', () => {
  const from = new Date('2026-03-10T10:20:30Z');
  const iso = (a: Date[]) => a.map((x) => x.toISOString());

  it('lists the next runs in UTC', () => {
    expect(iso(tngCronNext('*/15 * * * *', 3, { from }))).toEqual(['2026-03-10T10:30:00.000Z', '2026-03-10T10:45:00.000Z', '2026-03-10T11:00:00.000Z']);
    expect(iso(tngCronNext('0 9 * * *', 2, { from }))).toEqual(['2026-03-11T09:00:00.000Z', '2026-03-12T09:00:00.000Z']);
  });

  it('never returns the current instant, only later ones', () => {
    const at = new Date('2026-03-10T10:30:00Z');
    expect(tngCronNext('30 10 * * *', 1, { from: at })[0].toISOString()).toBe('2026-03-11T10:30:00.000Z');
  });

  it('follows weekdays, month days and the OR rule', () => {
    expect(iso(tngCronNext('0 0 * * 1', 2, { from }))).toEqual(['2026-03-16T00:00:00.000Z', '2026-03-23T00:00:00.000Z']);
    expect(iso(tngCronNext('0 0 13 * 5', 3, { from }))).toEqual(['2026-03-13T00:00:00.000Z', '2026-03-20T00:00:00.000Z', '2026-03-27T00:00:00.000Z']);
    expect(iso(tngCronNext('0 0 31 * *', 3, { from }))).toEqual(['2026-03-31T00:00:00.000Z', '2026-05-31T00:00:00.000Z', '2026-07-31T00:00:00.000Z']);
  });

  it('finds leap days and gives up on impossible dates', () => {
    expect(iso(tngCronNext('0 0 29 2 *', 1, { from }))).toEqual(['2028-02-29T00:00:00.000Z']);
    expect(tngCronNext('0 0 31 2 *', 3, { from })).toEqual([]);
  });

  it('supports seconds', () => {
    expect(iso(tngCronNext('*/20 * * * * *', 3, { from }))).toEqual(['2026-03-10T10:20:40.000Z', '2026-03-10T10:21:00.000Z', '2026-03-10T10:21:20.000Z']);
  });

  it('computes in the chosen time zone', () => {
    const tokyo = tngCronNext('0 9 * * *', 1, { from, timeZone: 'Asia/Tokyo' });
    expect(tokyo[0].toISOString()).toBe('2026-03-11T00:00:00.000Z');
    const ny = tngCronNext('0 9 * * *', 1, { from, timeZone: 'America/New_York' });
    expect(ny[0].toISOString()).toBe('2026-03-10T13:00:00.000Z');
    const kolkata = tngCronNext('30 6 * * *', 1, { from, timeZone: 'Asia/Kolkata' });
    expect(kolkata[0].toISOString()).toBe('2026-03-11T01:00:00.000Z');
  });

  it('skips a time that does not exist when clocks jump forward and keeps the local hour after it', () => {
    // 2026-03-08 02:30 does not exist in New York (clocks go from 02:00 to 03:00)
    const r = tngCronNext('30 2 * * *', 3, { from: new Date('2026-03-06T12:00:00Z'), timeZone: 'America/New_York' });
    expect(iso(r)).toEqual(['2026-03-07T07:30:00.000Z', '2026-03-09T06:30:00.000Z', '2026-03-10T06:30:00.000Z']);
  });

  it('fires once when clocks fall back', () => {
    // 2026-11-01 01:30 happens twice in New York
    const r = tngCronNext('30 1 * * *', 2, { from: new Date('2026-10-31T12:00:00Z'), timeZone: 'America/New_York' });
    expect(iso(r)).toEqual(['2026-11-01T05:30:00.000Z', '2026-11-02T06:30:00.000Z']);
  });

  it('returns nothing for bad input instead of throwing', () => {
    expect(tngCronNext('nope', 3, { from })).toEqual([]);
    expect(tngCronNext('* * * * *', 3, { from, timeZone: 'Not/AZone' })).toEqual([]);
    expect(tngCronNext('* * * * *', 0, { from })).toEqual([]);
    expect(tngCronNext('* * * * *', 3, { from: new Date('x') })).toEqual([]);
    expect(tngCronNext('* * * * *', 5000, { from })).toHaveLength(100);
    expect(tngCronValidTimeZone('Europe/Paris')).toBe(true);
    expect(tngCronValidTimeZone('')).toBe(false);
    expect(tngCronValidTimeZone('<x>')).toBe(false);
  });
});

@Component({
  imports: [TngCronBuilder, FormsModule],
  template: `
    <tng-cron-builder [(value)]="expr" timeZone="UTC" [count]="3" />
    <tng-cron-builder id="six" [(ngModel)]="six" [seconds]="true" timeZone="UTC" />
  `,
})
class Host {
  expr = signal('0 9 * * 1-5');
  six = '0 0 9 * * *';
}

describe('TngCronBuilder', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('survives a null, undefined or non-string value binding', async () => {
    const f = await render();
    for (const bad of [null, undefined, 42]) {
      f.componentInstance.expr.set(bad as never);
      expect(() => {
        f.detectChanges();
      }).not.toThrow();
    }
    const el = f.nativeElement.querySelector('tng-cron-builder') as HTMLElement;
    expect(el.querySelector('.tng-cron__summary')).toBeNull();
  });

  it('shows the description and the next runs', async () => {
    const f = await render();
    const el = f.nativeElement.querySelector('tng-cron-builder') as HTMLElement;
    expect(el.querySelector('.tng-cron__summary')!.textContent).toContain('At 09:00, on Monday through Friday');
    expect(el.querySelectorAll('.tng-cron__run')).toHaveLength(3);
    expect(el.querySelector('.tng-cron__error')).toBeNull();
  });

  it('edits one field and writes the model', async () => {
    const f = await render();
    const el = f.nativeElement.querySelector('tng-cron-builder') as HTMLElement;
    const minute = el.querySelector('input[data-field="minute"]') as HTMLInputElement;
    minute.value = '30';
    minute.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.componentInstance.expr()).toBe('30 9 * * 1-5');
  });

  it('shows an error for an invalid field and does not throw', async () => {
    const f = await render();
    const el = f.nativeElement.querySelector('tng-cron-builder') as HTMLElement;
    const hour = el.querySelector('input[data-field="hour"]') as HTMLInputElement;
    hour.value = '99';
    hour.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(el.querySelector('.tng-cron__error')!.textContent).toContain('Hour');
    expect(el.querySelectorAll('.tng-cron__run')).toHaveLength(0);
    expect(hour.getAttribute('aria-invalid')).toBe('true');
  });

  it('applies a preset', async () => {
    const f = await render();
    const el = f.nativeElement.querySelector('tng-cron-builder') as HTMLElement;
    const sel = el.querySelector('select.tng-cron__preset') as HTMLSelectElement;
    sel.value = '*/5 * * * *';
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(f.componentInstance.expr()).toBe('*/5 * * * *');
  });

  it('works with ngModel in six-field mode', async () => {
    const f = await render();
    const el = f.nativeElement.querySelector('#six') as HTMLElement;
    expect(el.querySelectorAll('input[data-field]')).toHaveLength(6);
    const sec = el.querySelector('input[data-field="second"]') as HTMLInputElement;
    sec.value = '15';
    sec.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.componentInstance.six).toBe('15 0 9 * * *');
  });
});
