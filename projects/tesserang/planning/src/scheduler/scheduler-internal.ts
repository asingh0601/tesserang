import { DAY_MS, lastMs, sameDay, TngSchedulerEvent, TngSpanItem } from './scheduler-utils';

// Internal types of the scheduler component. Not part of the public API.

export interface Fmt {
  time: Intl.DateTimeFormat;
  hour: Intl.DateTimeFormat;
  dowShort: Intl.DateTimeFormat;
  dowLong: Intl.DateTimeFormat;
  dateLong: Intl.DateTimeFormat;
  month: Intl.DateTimeFormat;
  range: Intl.DateTimeFormat;
}

export function makeFmt(locale: string): Fmt {
  const build = (loc: string): Fmt => ({
    time: new Intl.DateTimeFormat(loc, { hour: 'numeric', minute: '2-digit' }),
    hour: new Intl.DateTimeFormat(loc, { hour: 'numeric' }),
    dowShort: new Intl.DateTimeFormat(loc, { weekday: 'short' }),
    dowLong: new Intl.DateTimeFormat(loc, { weekday: 'long' }),
    dateLong: new Intl.DateTimeFormat(loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    month: new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }),
    range: new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'short', day: 'numeric' }),
  });
  try {
    return build(locale);
  } catch {
    return build('en');
  }
}

/** An event reduced to numbers for layout, with lazily built texts. */
export class NEv implements TngSpanItem {
  readonly e: number;
  readonly banded: boolean;
  private lbl?: string;
  private txt?: string;

  constructor(
    readonly ev: TngSchedulerEvent,
    readonly key: string,
    readonly s: number,
    e: number,
    readonly color: string | null,
    private readonly f: Fmt,
    private readonly allDayText: string,
  ) {
    this.e = Math.max(e, s);
    this.banded = !!ev.allDay || this.e - s >= DAY_MS;
  }

  get allDay(): boolean {
    return !!this.ev.allDay;
  }

  withTimes(s: number, e: number): NEv {
    return new NEv(this.ev, this.key, s, e, this.color, this.f, this.allDayText);
  }

  /** Text for the time of the event: the time range, or the all-day label. */
  get timeText(): string {
    if (this.txt === undefined) {
      if (this.allDay) this.txt = this.allDayText;
      else if (this.e > this.s && sameDay(new Date(this.s), new Date(lastMs(this.s, this.e))))
        this.txt = `${this.f.time.format(this.s)} – ${this.f.time.format(this.e)}`;
      else this.txt = this.f.time.format(this.s);
    }
    return this.txt;
  }

  get startText(): string {
    return this.f.time.format(this.s);
  }

  get label(): string {
    if (this.lbl === undefined) {
      const last = lastMs(this.s, this.e);
      const date = sameDay(new Date(this.s), new Date(last)) ? this.f.dateLong.format(this.s) : this.f.range.formatRange(this.s, last);
      this.lbl = `${this.ev.title}, ${this.timeText}, ${date}`;
    }
    return this.lbl;
  }
}

export interface MonthSeg {
  key: string;
  n: NEv;
  gc: string;
  gr: number;
  before: boolean;
  after: boolean;
  showTime: boolean;
}
export interface MonthCell {
  t: number;
  num: number;
  label: string;
  other: boolean;
  today: boolean;
  col: number;
}
export interface MonthMore {
  t: number;
  count: number;
  col: number;
  row: number;
  label: string;
}
export interface MonthWeek {
  key: number;
  rows: string;
  cells: MonthCell[];
  segs: MonthSeg[];
  mores: MonthMore[];
}
export interface DayHead {
  t: number;
  i: number;
  long: string;
  dow: string;
  num: number;
  today: boolean;
}
export interface TgSeg {
  key: string;
  n: NEv;
  top: number;
  height: number;
  left: string;
  width: string;
  short: boolean;
  endsHere: boolean;
}
export interface TgDay extends DayHead {
  segs: TgSeg[];
}
export interface AllDayRow {
  rows: string;
  segs: MonthSeg[];
}
export interface SlotCell {
  t: number;
  label: string;
}
export interface SlotRow {
  m: number;
  label: string;
  hour: boolean;
  cells: SlotCell[];
}
export interface AgendaGroup {
  t: number;
  label: string;
  items: NEv[];
}
export interface Popover {
  t: number;
  label: string;
  top: number;
  left: number;
  items: NEv[];
}
export interface CellRef {
  t: number;
  kind: string;
}
export interface Drag {
  kind: 'move' | 'resize' | 'select';
  pointerId: number;
  touch: boolean;
  x: number;
  y: number;
  started: boolean;
  c0: CellRef | null;
  n: NEv | null;
  timer: ReturnType<typeof setTimeout> | null;
}

