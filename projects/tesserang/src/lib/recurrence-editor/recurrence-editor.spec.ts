import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngRecurrenceEditor } from './recurrence-editor';
import { tngRruleDefault, tngRruleDescribe, tngRruleNext, tngRruleParse, tngRruleWrite, TngRrule } from './rrule-logic';

const parse = (s: string): TngRrule => {
  const r = tngRruleParse(s);
  if (!r.ok) throw new Error(r.error);
  return r.rule;
};
const err = (s: string) => {
  const r = tngRruleParse(s);
  return r.ok ? null : r.error;
};

describe('tngRruleParse and tngRruleWrite', () => {
  it('reads each frequency', () => {
    expect(parse('FREQ=DAILY')).toMatchObject({ freq: 'DAILY', interval: 1, end: { type: 'never' } });
    expect(parse('FREQ=WEEKLY;INTERVAL=2;BYDAY=WE,MO')).toMatchObject({ freq: 'WEEKLY', interval: 2, byDay: ['MO', 'WE'] });
    expect(parse('FREQ=MONTHLY;BYMONTHDAY=15')).toMatchObject({ monthDay: 15 });
    expect(parse('FREQ=MONTHLY;BYMONTHDAY=-1').monthDay).toBe(-1);
    expect(parse('FREQ=MONTHLY;BYDAY=2MO').nth).toEqual({ n: 2, day: 'MO' });
    expect(parse('FREQ=MONTHLY;BYDAY=-1FR').nth).toEqual({ n: -1, day: 'FR' });
    expect(parse('FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=14')).toMatchObject({ month: 3, monthDay: 14 });
  });

  it('reads the end and is tolerant about case, prefix and trailing semicolons', () => {
    expect(parse('rrule:freq=daily;count=5;').end).toEqual({ type: 'count', count: 5 });
    expect(parse('RRULE:FREQ=DAILY;UNTIL=20261231').end).toEqual({ type: 'until', until: '2026-12-31' });
    expect(parse('FREQ=DAILY;UNTIL=20261231T235959Z').end).toEqual({ type: 'until', until: '2026-12-31' });
    expect(parse('  FREQ=DAILY  ').freq).toBe('DAILY');
    expect(parse('FREQ=WEEKLY;WKST=MO').freq).toBe('WEEKLY');
  });

  it('round trips to the canonical text', () => {
    for (const s of ['FREQ=DAILY', 'FREQ=WEEKLY;BYDAY=MO,WE,FR', 'FREQ=DAILY;INTERVAL=3;COUNT=10', 'FREQ=MONTHLY;BYMONTHDAY=-1;UNTIL=20271231', 'FREQ=YEARLY;INTERVAL=2;BYMONTH=2;BYDAY=-1FR', 'FREQ=MONTHLY;BYDAY=3TU']) {
      expect(tngRruleWrite(parse(s))).toBe(s);
    }
    expect(tngRruleWrite(parse('BYDAY=SU,MO;FREQ=WEEKLY;INTERVAL=1'))).toBe('FREQ=WEEKLY;BYDAY=MO,SU');
  });

  it('writes the default and drops fields that do not belong to the frequency', () => {
    expect(tngRruleWrite(tngRruleDefault())).toBe('FREQ=WEEKLY');
    expect(tngRruleWrite({ ...tngRruleDefault(), freq: 'DAILY', byDay: ['MO'], monthDay: 3, month: 4 })).toBe('FREQ=DAILY');
  });

  it('rejects unsupported rules with a reason and never throws', () => {
    expect(err('FREQ=HOURLY')).toContain('not supported');
    expect(err('FREQ=SECONDLY')).toContain('not supported');
    expect(err('FREQ=MONTHLY;BYSETPOS=1;BYDAY=MO,TU')).toContain('BYSETPOS');
    expect(err('FREQ=DAILY;BYHOUR=9')).toContain('BYHOUR');
    expect(err('FREQ=WEEKLY;X-FOO=1')).toContain('not supported');
    expect(err('FREQ=MONTHLY;BYMONTHDAY=1,15')).toContain('single');
    expect(err('FREQ=MONTHLY;BYDAY=MO')).toContain('position');
    expect(err('FREQ=MONTHLY;BYDAY=MO,TU')).toContain('Only one BYDAY');
    expect(err('FREQ=MONTHLY;BYDAY=5MO')).toContain('position');
    expect(err('FREQ=DAILY;BYDAY=MO')).toContain('DAILY');
    expect(err('FREQ=MONTHLY;BYDAY=2MO;BYMONTHDAY=3')).toContain('cannot be combined');
    expect(err('FREQ=MONTHLY;BYMONTH=3')).toContain('YEARLY');
    expect(err('FREQ=WEEKLY;BYMONTHDAY=3')).toContain('MONTHLY');
    expect(err('FREQ=WEEKLY;WKST=SU')).toContain('WKST');
  });

  it('rejects broken syntax and out of range numbers', () => {
    expect(err('')).toBe('The rule is empty');
    expect(err('   ')).toBe('The rule is empty');
    expect(err('INTERVAL=2')).toBe('FREQ is required');
    expect(err('FREQ')).toContain('NAME=VALUE');
    expect(err('FREQ=DAILY;FREQ=WEEKLY')).toContain('twice');
    expect(err('FREQ=DAILY;INTERVAL=0')).toContain('INTERVAL');
    expect(err('FREQ=DAILY;INTERVAL=1000')).toContain('INTERVAL');
    expect(err('FREQ=DAILY;INTERVAL=-2')).toContain('INTERVAL');
    expect(err('FREQ=DAILY;INTERVAL=abc')).toContain('INTERVAL');
    expect(err('FREQ=DAILY;COUNT=0')).toContain('COUNT');
    expect(err('FREQ=DAILY;COUNT=99999')).toContain('COUNT');
    expect(err('FREQ=DAILY;COUNT=3;UNTIL=20261231')).toContain('together');
    expect(err('FREQ=DAILY;UNTIL=20261301')).toContain('UNTIL');
    expect(err('FREQ=DAILY;UNTIL=20260230')).toContain('UNTIL');
    expect(err('FREQ=DAILY;UNTIL=tomorrow')).toContain('UNTIL');
    expect(err('FREQ=WEEKLY;BYDAY=XX')).toContain('not a weekday');
    expect(err('FREQ=MONTHLY;BYMONTHDAY=32')).toContain('BYMONTHDAY');
    expect(err('FREQ=MONTHLY;BYMONTHDAY=0')).toContain('BYMONTHDAY');
    expect(err('FREQ=YEARLY;BYMONTH=13')).toContain('BYMONTH');
    expect(err('FREQ=DAILY\nDTSTART:20260101')).toContain('single');
    expect(err('x'.repeat(600))).toContain('longer than');
    expect(err(undefined as any)).toContain('not text');
    expect(err('FREQ=DAILY;<script>=1')).toContain('not supported');
  });
});

describe('tngRruleDescribe', () => {
  const d = (s: string) => tngRruleDescribe(parse(s));
  it('writes readable sentences', () => {
    expect(d('FREQ=DAILY')).toBe('Every day');
    expect(d('FREQ=DAILY;INTERVAL=3')).toBe('Every 3 days');
    expect(d('FREQ=WEEKLY')).toBe('Every week');
    expect(d('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE')).toBe('Every 2 weeks, on Monday and Wednesday');
    expect(d('FREQ=WEEKLY;BYDAY=MO,TU,FR')).toBe('Every week, on Monday, Tuesday and Friday');
    expect(d('FREQ=MONTHLY;BYMONTHDAY=15')).toBe('Every month, on day 15');
    expect(d('FREQ=MONTHLY;BYMONTHDAY=-1')).toBe('Every month, on the last day');
    expect(d('FREQ=MONTHLY;BYDAY=2MO')).toBe('Every month, on the second Monday');
    expect(d('FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=14')).toBe('Every year, on March 14');
    expect(d('FREQ=YEARLY;BYMONTH=11;BYDAY=-1FR')).toBe('Every year, on the last Friday, in November');
    expect(d('FREQ=DAILY;COUNT=5')).toBe('Every day, 5 times');
    expect(d('FREQ=DAILY;UNTIL=20261231')).toBe('Every day, until 2026-12-31');
  });

  it('accepts translated wording and a date formatter', () => {
    const s = tngRruleDescribe(parse('FREQ=DAILY;UNTIL=20261231'), { texts: { everyDay: 'Cada día', until: 'hasta {date}' }, formatDate: () => '31/12/2026' });
    expect(s).toBe('Cada día, hasta 31/12/2026');
  });
});

describe('tngRruleNext', () => {
  const next = (s: string, start: string, n = 5) => tngRruleNext(parse(s), start, n);

  it('lists daily dates with an interval', () => {
    expect(next('FREQ=DAILY', '2026-03-30', 3)).toEqual(['2026-03-30', '2026-03-31', '2026-04-01']);
    expect(next('FREQ=DAILY;INTERVAL=10', '2026-02-20', 3)).toEqual(['2026-02-20', '2026-03-02', '2026-03-12']);
  });

  it('lists weekly dates, ordered, starting from the start week', () => {
    // 2026-03-04 is a Wednesday
    expect(next('FREQ=WEEKLY;BYDAY=MO,WE,FR', '2026-03-04', 5)).toEqual(['2026-03-04', '2026-03-06', '2026-03-09', '2026-03-11', '2026-03-13']);
    expect(next('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU', '2026-03-04', 3)).toEqual(['2026-03-17', '2026-03-31', '2026-04-14']);
    expect(next('FREQ=WEEKLY', '2026-03-04', 3)).toEqual(['2026-03-04', '2026-03-11', '2026-03-18']);
  });

  it('lists monthly dates and skips months without the day', () => {
    expect(next('FREQ=MONTHLY;BYMONTHDAY=31', '2026-01-01', 4)).toEqual(['2026-01-31', '2026-03-31', '2026-05-31', '2026-07-31']);
    expect(next('FREQ=MONTHLY', '2026-01-31', 3)).toEqual(['2026-01-31', '2026-03-31', '2026-05-31']);
    expect(next('FREQ=MONTHLY;BYMONTHDAY=-1', '2026-02-10', 3)).toEqual(['2026-02-28', '2026-03-31', '2026-04-30']);
    expect(next('FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=5', '2026-01-10', 3)).toEqual(['2026-04-05', '2026-07-05', '2026-10-05']);
  });

  it('lists n-th and last weekdays', () => {
    expect(next('FREQ=MONTHLY;BYDAY=2MO', '2026-03-01', 3)).toEqual(['2026-03-09', '2026-04-13', '2026-05-11']);
    expect(next('FREQ=MONTHLY;BYDAY=-1FR', '2026-03-01', 3)).toEqual(['2026-03-27', '2026-04-24', '2026-05-29']);
    expect(next('FREQ=MONTHLY;BYDAY=1SU', '2026-03-08', 2)).toEqual(['2026-04-05', '2026-05-03']);
  });

  it('lists yearly dates and handles leap days', () => {
    expect(next('FREQ=YEARLY', '2026-03-14', 3)).toEqual(['2026-03-14', '2027-03-14', '2028-03-14']);
    expect(next('FREQ=YEARLY;BYMONTH=7;BYMONTHDAY=4', '2026-08-01', 2)).toEqual(['2027-07-04', '2028-07-04']);
    expect(next('FREQ=YEARLY', '2028-02-29', 3)).toEqual(['2028-02-29', '2032-02-29', '2036-02-29']);
    expect(next('FREQ=YEARLY;BYMONTH=11;BYDAY=4TH', '2026-01-01', 1)).toEqual(['2026-11-26']);
  });

  it('stops at COUNT and at UNTIL (inclusive)', () => {
    expect(next('FREQ=DAILY;COUNT=3', '2026-03-01', 10)).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
    expect(next('FREQ=DAILY;UNTIL=20260303', '2026-03-01', 10)).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
    expect(next('FREQ=WEEKLY;BYDAY=MO,TH;COUNT=3', '2026-03-02', 10)).toEqual(['2026-03-02', '2026-03-05', '2026-03-09']);
    expect(next('FREQ=DAILY;UNTIL=20260101', '2026-03-01', 10)).toEqual([]);
    expect(next('FREQ=MONTHLY;BYMONTHDAY=31;UNTIL=20260401', '2026-01-01', 10)).toEqual(['2026-01-31', '2026-03-31']);
  });

  it('survives bad input and huge asks', () => {
    expect(tngRruleNext(tngRruleDefault(), 'nope', 3)).toEqual([]);
    expect(tngRruleNext(tngRruleDefault(), '2026-02-30', 3)).toEqual([]);
    expect(tngRruleNext(tngRruleDefault(), '2026-03-01', 0)).toEqual([]);
    expect(tngRruleNext(tngRruleDefault(), '2026-03-01', -5)).toEqual([]);
    expect(tngRruleNext(tngRruleDefault(), '2026-03-01', 1e9)).toHaveLength(1000);
    expect(tngRruleNext({ ...tngRruleDefault(), interval: NaN }, '2026-03-01', 2)).toHaveLength(2);
    // a rule that never fires: the 31st of February
    const never = { ...tngRruleDefault(), freq: 'YEARLY' as const, month: 2, monthDay: 31 };
    const started = Date.now();
    expect(tngRruleNext(never, '2026-01-01', 3)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(2000);
    expect(tngRruleNext(tngRruleDefault(), new Date('x'), 3)).toEqual([]);
  });
});

@Component({
  imports: [TngRecurrenceEditor],
  template: `<tng-recurrence-editor [(value)]="rule" start="2026-03-04" [count]="4" />`,
})
class Host {
  rule = signal('FREQ=WEEKLY;BYDAY=WE');
}

describe('TngRecurrenceEditor', () => {
  async function render(rule?: string) {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    if (rule) f.componentInstance.rule.set(rule);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const q = (f: any, s: string) => f.nativeElement.querySelector(s) as HTMLElement;

  it('survives a null, undefined or non-string value binding', async () => {
    const f = await render();
    for (const bad of [null, undefined, 42]) {
      f.componentInstance.rule.set(bad as never);
      expect(() => {
        f.detectChanges();
      }).not.toThrow();
    }
  });

  it('shows the summary and the next dates', async () => {
    const f = await render();
    expect(q(f, '.tng-rec__summary').textContent).toContain('Every week, on Wednesday');
    expect(f.nativeElement.querySelectorAll('.tng-rec__date-item')).toHaveLength(4);
    expect(q(f, '.tng-rec__day[aria-pressed=true]').getAttribute('aria-label')).toBe('Wednesday');
  });

  it('toggles weekdays but keeps at least one', async () => {
    const f = await render();
    const buttons = Array.from(f.nativeElement.querySelectorAll('.tng-rec__day')) as HTMLElement[];
    buttons[0].click();
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=WEEKLY;BYDAY=MO,WE');
    buttons[2].click();
    f.detectChanges();
    buttons[0].click();
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=WEEKLY;BYDAY=MO');
    buttons[0].click();
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=WEEKLY;BYDAY=MO');
  });

  it('changes the interval and the frequency', async () => {
    const f = await render();
    const num = q(f, 'input[type=number]') as HTMLInputElement;
    num.value = '3';
    num.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=WEEKLY;INTERVAL=3;BYDAY=WE');
    const sel = q(f, 'select') as HTMLSelectElement;
    sel.value = 'MONTHLY';
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=MONTHLY;INTERVAL=3');
    num.value = '0';
    num.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=MONTHLY');
  });

  it('switches a monthly rule to the n-th weekday and sets an end', async () => {
    const f = await render('FREQ=MONTHLY');
    const radios = Array.from(f.nativeElement.querySelectorAll('input[type=radio]')) as HTMLInputElement[];
    radios[1].click();
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=MONTHLY;BYDAY=1WE');
    const never = radios.find((r) => (r.parentElement!.textContent ?? '').includes('After'))!;
    never.click();
    f.detectChanges();
    expect(f.componentInstance.rule()).toBe('FREQ=MONTHLY;BYDAY=1WE;COUNT=10');
  });

  it('reports an unsupported rule and keeps the text until the user edits', async () => {
    const f = await render('FREQ=HOURLY;INTERVAL=2');
    expect(q(f, '.tng-rec__error').textContent).toContain('not supported');
    expect(f.componentInstance.rule()).toBe('FREQ=HOURLY;INTERVAL=2');
    expect(f.nativeElement.querySelectorAll('.tng-rec__date-item').length).toBeGreaterThan(0);
  });
});
