import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngGantt } from './gantt';
import { TngGanttChange, TngGanttId, TngGanttLabels, TngGanttScale, TngGanttTask } from './gantt-types';

function sample(): TngGanttTask[] {
  return [
    { id: 1, name: 'Build' },
    { id: 2, name: 'Design', parent: 1, start: '2026-01-05', end: '2026-01-09', progress: 50 },
    { id: 3, name: 'Code', parent: 1, start: '2026-01-12', end: '2026-01-16', progress: 0, dependsOn: [2] },
    { id: 4, name: 'Launch', start: '2026-01-20', milestone: true },
    { id: 5, name: 'Solo', start: '2026-01-06', end: '2026-01-06', progress: 100, color: 'tomato' },
  ] as TngGanttTask[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngGantt],
  template: `
    <tng-gantt
      id="g"
      [(tasks)]="tasks"
      [(scale)]="scale"
      [(selected)]="selected"
      [rowHeight]="rowHeight()"
      [labelWidth]="labelWidth()"
      [height]="height()"
      [toolbar]="toolbar()"
      [readonly]="readonly()"
      [locale]="locale()"
      [labels]="labels()"
      (taskClick)="clicks.push($event)"
      (taskChange)="changes.push($event)"
    >
      <button toolbar id="extra">Extra</button>
    </tng-gantt>
  `,
})
class Host {
  tasks = signal<TngGanttTask[]>(sample());
  scale = signal<TngGanttScale>('day');
  selected = signal<TngGanttId | null>(null);
  rowHeight = signal<unknown>(40);
  labelWidth = signal('14rem');
  height = signal<string | null>(null);
  toolbar = signal<unknown>(true);
  readonly = signal<unknown>(false);
  locale = signal('en');
  labels = signal<Partial<TngGanttLabels>>({});
  clicks: TngGanttTask[] = [];
  changes: TngGanttChange[] = [];
}

describe('TngGantt', () => {
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  let saved: unknown[];
  beforeEach(() => {
    saved = [proto['setPointerCapture'], proto['releasePointerCapture']];
    proto['setPointerCapture'] = () => undefined;
    proto['releasePointerCapture'] = () => undefined;
  });
  afterEach(() => {
    proto['setPointerCapture'] = saved[0];
    proto['releasePointerCapture'] = saved[1];
  });

  async function render(tasks?: TngGanttTask[]) {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    if (tasks) fx.componentInstance.tasks.set(tasks);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const root = (fx: Fx) => fx.nativeElement.querySelector('#g') as HTMLElement;
  const items = (fx: Fx) => Array.from(root(fx).querySelectorAll('.tng-gantt__item')) as HTMLElement[];
  const names = (fx: Fx) => items(fx).map((i) => i.querySelector('.tng-gantt__name')!.textContent);
  const bars = (fx: Fx) => Array.from(root(fx).querySelectorAll('.tng-gantt__bar')) as HTMLElement[];
  const bar = (fx: Fx, name: string) => bars(fx).find((b) => b.querySelector('.tng-gantt__text')!.textContent === name)!;
  const px = (v: string) => parseFloat(v);
  const key = (fx: Fx, el: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true, ...init });
    el.dispatchEvent(e);
    fx.detectChanges();
    return e;
  };
  function ptr(fx: Fx, el: HTMLElement, type: string, x: number, button = 0) {
    const e = new MouseEvent(type, { clientX: x, button, bubbles: true, cancelable: true });
    Object.defineProperty(e, 'pointerId', { value: 1 });
    el.dispatchEvent(e);
    fx.detectChanges();
  }
  const task = (fx: Fx, id: TngGanttId) => fx.componentInstance.tasks().find((t) => t.id === id)!;

  it('smoke: tree of tasks with levels, names and durations', async () => {
    const fx = await render();
    expect(root(fx).classList.contains('tng-gantt')).toBe(true);
    expect(root(fx).querySelector('[role=tree]')).toBeTruthy();
    expect(names(fx)).toEqual(['Build', 'Design', 'Code', 'Launch', 'Solo']);
    expect(items(fx).map((i) => i.getAttribute('aria-level'))).toEqual(['1', '2', '2', '1', '1']);
    expect(items(fx).every((i) => i.getAttribute('role') === 'treeitem')).toBe(true);
    const dur = (i: number) => items(fx)[i].querySelector('.tng-gantt__dur')?.textContent;
    expect(dur(0)).toBe('12d');
    expect(dur(1)).toBe('5d');
    expect(dur(3)).toBeUndefined();
    expect(dur(4)).toBe('1d');
    expect(root(fx).querySelector('.tng-gantt__corner')!.textContent).toBe('Task');
  });

  it('bars: widths follow the duration and positions follow the start day', async () => {
    const fx = await render();
    const design = bar(fx, 'Design');
    const code = bar(fx, 'Code');
    expect(px(design.style.width)).toBe(200);
    expect(px(code.style.width)).toBe(200);
    expect(px(code.style.left) - px(design.style.left)).toBe(7 * 40);
    expect(px(bar(fx, 'Solo').style.width)).toBe(40);
    expect(bar(fx, 'Solo').style.getPropertyValue('--g-color')).toBe('tomato');
  });

  it('summary rows span their children, roll up progress and cannot be edited', async () => {
    const fx = await render();
    const build = bar(fx, 'Build');
    expect(build.classList.contains('is-group')).toBe(true);
    expect(build.classList.contains('is-fixed')).toBe(true);
    expect(px(build.style.width)).toBe(12 * 40);
    expect(build.getAttribute('aria-label')).toContain('Jan 5, 2026 to Jan 16, 2026');
    expect(build.getAttribute('aria-label')).toContain('25%');
    expect(build.querySelector('.tng-gantt__fill')).toBeNull();
    expect(items(fx)[0].getAttribute('aria-expanded')).toBe('true');
    expect(items(fx)[1].hasAttribute('aria-expanded')).toBe(false);
  });

  it('bars are labelled with name, dates and progress', async () => {
    const fx = await render();
    const d = bar(fx, 'Design');
    expect(d.getAttribute('aria-label')).toBe('Design, Jan 5, 2026 to Jan 9, 2026, 50%');
    expect(d.getAttribute('role')).toBe('button');
    expect(d.tabIndex).toBe(0);
    expect(d.querySelector<HTMLElement>('.tng-gantt__fill')!.style.width).toBe('50%');
  });

  it('milestone: a focusable diamond with a date label and no duration', async () => {
    const fx = await render();
    const ms = root(fx).querySelector('.tng-gantt__ms') as HTMLElement;
    expect(ms.getAttribute('aria-label')).toBe('Launch, Jan 20, 2026');
    expect(ms.tabIndex).toBe(0);
    expect(ms.getAttribute('role')).toBe('button');
  });

  it('collapse and expand a summary hides and shows its children', async () => {
    const fx = await render();
    const twist = items(fx)[0].querySelector('.tng-gantt__twist') as HTMLButtonElement;
    expect(twist.getAttribute('aria-label')).toBe('Collapse');
    twist.click();
    fx.detectChanges();
    expect(names(fx)).toEqual(['Build', 'Launch', 'Solo']);
    expect(items(fx)[0].getAttribute('aria-expanded')).toBe('false');
    expect((items(fx)[0].querySelector('.tng-gantt__twist') as HTMLElement).getAttribute('aria-label')).toBe('Expand');
    expect(bars(fx).length).toBe(2);
    (items(fx)[0].querySelector('.tng-gantt__twist') as HTMLElement).click();
    fx.detectChanges();
    expect(names(fx).length).toBe(5);
  });

  it('toggling does not select the row', async () => {
    const fx = await render();
    (items(fx)[0].querySelector('.tng-gantt__twist') as HTMLElement).click();
    fx.detectChanges();
    expect(fx.componentInstance.selected()).toBeNull();
  });

  it('clicking a list row or a bar selects it and emits taskClick', async () => {
    const fx = await render();
    items(fx)[1].click();
    fx.detectChanges();
    expect(fx.componentInstance.selected()).toBe(2);
    expect(items(fx)[1].classList.contains('is-selected')).toBe(true);
    bar(fx, 'Solo').click();
    fx.detectChanges();
    expect(fx.componentInstance.selected()).toBe(5);
    expect(bar(fx, 'Solo').classList.contains('is-selected')).toBe(true);
    (root(fx).querySelector('.tng-gantt__ms') as HTMLElement).click();
    expect(fx.componentInstance.selected()).toBe(4);
    expect(fx.componentInstance.clicks.map((t) => t.id)).toEqual([2, 5, 4]);
  });

  it('toolbar: scale buttons with pressed state, extra toolbar content and a today button', async () => {
    const fx = await render();
    const seg = Array.from(root(fx).querySelectorAll('.tng-gantt__seg button')) as HTMLButtonElement[];
    expect(seg.map((b) => b.textContent!.trim())).toEqual(['Day', 'Week', 'Month']);
    expect(seg.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    expect(root(fx).querySelector('#extra')).toBeTruthy();
    expect(root(fx).querySelector('.tng-gantt__today-btn')!.textContent).toBe('Today');
    seg[2].click();
    fx.detectChanges();
    expect(fx.componentInstance.scale()).toBe('month');
    expect(seg[2].getAttribute('aria-pressed')).toBe('true');
    expect(seg[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('toolbar can be hidden', async () => {
    const fx = await render();
    fx.componentInstance.toolbar.set(false);
    fx.detectChanges();
    expect(root(fx).querySelector('.tng-gantt__toolbar')).toBeNull();
    fx.componentInstance.toolbar.set('false');
    fx.detectChanges();
    expect(root(fx).querySelector('.tng-gantt__toolbar')).toBeNull();
  });

  it('scale changes the bar width per day', async () => {
    const fx = await render();
    fx.componentInstance.scale.set('week');
    fx.detectChanges();
    expect(px(bar(fx, 'Design').style.width)).toBe(5 * 14);
    fx.componentInstance.scale.set('month');
    fx.detectChanges();
    expect(px(bar(fx, 'Design').style.width)).toBe(5 * 4.5);
    expect(root(fx).querySelector('.tng-gantt__weekend')).toBeNull();
    fx.componentInstance.scale.set('day');
    fx.detectChanges();
    expect(root(fx).querySelectorAll('.tng-gantt__weekend').length).toBeGreaterThan(0);
  });

  it('header shows month and year segments and day numbers; locale is applied', async () => {
    const fx = await render();
    const top = Array.from(root(fx).querySelectorAll('.tng-gantt__tier:not(.tng-gantt__tier--low) span')).map((e) => e.textContent);
    expect(top).toContain('January 2026');
    fx.componentInstance.locale.set('de');
    fx.detectChanges();
    const topDe = Array.from(root(fx).querySelectorAll('.tng-gantt__tier:not(.tng-gantt__tier--low) span')).map((e) => e.textContent);
    expect(topDe).toContain('Januar 2026');
    expect(bar(fx, 'Design').getAttribute('aria-label')).toContain('05.01.2026');
  });

  it('labels override the built in texts', async () => {
    const fx = await render();
    fx.componentInstance.labels.set({ task: 'Aufgabe', today: 'Heute', day: 'Tag', days: (n: number) => `${n} Tage` });
    fx.detectChanges();
    expect(root(fx).querySelector('.tng-gantt__corner')!.textContent).toBe('Aufgabe');
    expect(root(fx).querySelector('.tng-gantt__today-btn')!.textContent).toBe('Heute');
    expect(items(fx)[1].querySelector('.tng-gantt__dur')!.textContent).toBe('5 Tage');
    expect(root(fx).querySelector('.tng-gantt__seg button')!.textContent!.trim()).toBe('Tag');
    expect(root(fx).querySelectorAll('.tng-gantt__seg button')[1].textContent!.trim()).toBe('Week');
  });

  it('row height, label width and max height inputs', async () => {
    const fx = await render();
    fx.componentInstance.rowHeight.set(30);
    fx.componentInstance.labelWidth.set('10rem');
    fx.componentInstance.height.set('12rem');
    fx.detectChanges();
    expect(root(fx).style.getPropertyValue('--g-row')).toBe('30px');
    expect(root(fx).style.getPropertyValue('--g-label')).toBe('10rem');
    expect((root(fx).querySelector('.tng-gantt__scroll') as HTMLElement).style.maxHeight).toBe('12rem');
    expect((root(fx).querySelector('.tng-gantt__plot') as HTMLElement).style.height).toBe(`${5 * 30}px`);
  });

  it('dependencies draw one arrow per resolvable dependency', async () => {
    const fx = await render();
    expect(root(fx).querySelectorAll('.tng-gantt__links path[marker-end]').length).toBe(1);
    expect(root(fx).querySelector('.tng-gantt__links')!.getAttribute('aria-hidden')).toBe('true');
    const t = sample();
    t[2].dependsOn = [2, 999, 'nope', 3, 4];
    fx.componentInstance.tasks.set(t);
    fx.detectChanges();
    expect(root(fx).querySelectorAll('.tng-gantt__links path[marker-end]').length).toBe(3);
  });

  it('keyboard: ArrowRight/Left move the task by a day and keep ISO string dates', async () => {
    const fx = await render();
    const e = key(fx, bar(fx, 'Design'), 'ArrowRight');
    expect(e.defaultPrevented).toBe(true);
    expect(task(fx, 2).start).toBe('2026-01-06');
    expect(task(fx, 2).end).toBe('2026-01-10');
    expect(fx.componentInstance.changes.at(-1)).toMatchObject({ start: '2026-01-06', end: '2026-01-10' });
    expect(fx.componentInstance.changes.at(-1)!.task.id).toBe(2);
    key(fx, bar(fx, 'Design'), 'ArrowLeft');
    key(fx, bar(fx, 'Design'), 'ArrowLeft');
    expect(task(fx, 2).start).toBe('2026-01-04');
    expect(task(fx, 2).end).toBe('2026-01-08');
  });

  it('keyboard: moving across a month boundary and Date typed tasks stay Dates', async () => {
    const fx = await render([{ id: 'a', name: 'A', start: new Date(2026, 0, 31), end: new Date(2026, 0, 31) }]);
    key(fx, bar(fx, 'A'), 'ArrowRight');
    const t = task(fx, 'a');
    expect(t.start instanceof Date).toBe(true);
    expect((t.start as Date).getMonth()).toBe(1);
    expect((t.start as Date).getDate()).toBe(1);
  });

  it('keyboard: Shift+arrows change the end but never before the start', async () => {
    const fx = await render();
    key(fx, bar(fx, 'Design'), 'ArrowRight', { shiftKey: true });
    expect(task(fx, 2).end).toBe('2026-01-10');
    expect(task(fx, 2).start).toBe('2026-01-05');
    for (let i = 0; i < 20; i++) key(fx, bar(fx, 'Design'), 'ArrowLeft', { shiftKey: true });
    expect(task(fx, 2).end).toBe('2026-01-05');
    expect(task(fx, 2).start).toBe('2026-01-05');
  });

  it('keyboard: other keys are ignored; summary rows ignore arrows', async () => {
    const fx = await render();
    expect(key(fx, bar(fx, 'Design'), 'a').defaultPrevented).toBe(false);
    key(fx, bar(fx, 'Build'), 'ArrowRight');
    expect(fx.componentInstance.changes.length).toBe(0);
    expect(task(fx, 2).start).toBe('2026-01-05');
  });

  it('readonly: no keyboard edits, no drag, no resize grips', async () => {
    const fx = await render();
    fx.componentInstance.readonly.set(true);
    fx.detectChanges();
    expect(bar(fx, 'Design').classList.contains('is-fixed')).toBe(true);
    expect(root(fx).querySelector('.tng-gantt__grip')).toBeNull();
    key(fx, bar(fx, 'Design'), 'ArrowRight');
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 0);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 200);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 200);
    expect(fx.componentInstance.changes.length).toBe(0);
    expect(task(fx, 2).start).toBe('2026-01-05');
  });

  it('dragging a bar moves it by whole days and commits on release', async () => {
    const fx = await render();
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 100);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 190);
    expect(bar(fx, 'Design').classList.contains('is-dragging')).toBe(true);
    expect(task(fx, 2).start).toBe('2026-01-05');
    ptr(fx, bar(fx, 'Design'), 'pointerup', 190);
    expect(task(fx, 2).start).toBe('2026-01-07');
    expect(task(fx, 2).end).toBe('2026-01-11');
    expect(bar(fx, 'Design').classList.contains('is-dragging')).toBe(false);
    expect(fx.componentInstance.changes.length).toBe(1);
  });

  it('a drag shorter than half a day changes nothing', async () => {
    const fx = await render();
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 100);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 110);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 110);
    expect(fx.componentInstance.changes.length).toBe(0);
  });

  it('dragging the end grip resizes, and cannot go before the start', async () => {
    const fx = await render();
    const grip = bar(fx, 'Design').querySelector('.tng-gantt__grip--e') as HTMLElement;
    ptr(fx, grip, 'pointerdown', 0);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 80);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 80);
    expect(task(fx, 2).end).toBe('2026-01-11');
    expect(task(fx, 2).start).toBe('2026-01-05');
    ptr(fx, grip, 'pointerdown', 0);
    ptr(fx, bar(fx, 'Design'), 'pointermove', -4000);
    ptr(fx, bar(fx, 'Design'), 'pointerup', -4000);
    expect(task(fx, 2).end).toBe('2026-01-05');
  });

  it('dragging the start grip resizes, and cannot pass the end', async () => {
    const fx = await render();
    const grip = bar(fx, 'Design').querySelector('.tng-gantt__grip--s') as HTMLElement;
    ptr(fx, grip, 'pointerdown', 100);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 20);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 20);
    expect(task(fx, 2).start).toBe('2026-01-03');
    ptr(fx, grip, 'pointerdown', 0);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 4000);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 4000);
    expect(task(fx, 2).start).toBe(task(fx, 2).end);
  });

  it('a non primary mouse button does not start a drag', async () => {
    const fx = await render();
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 0, 2);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 200);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 200);
    expect(fx.componentInstance.changes.length).toBe(0);
  });

  it('pointer cancel and Escape abandon a drag without committing', async () => {
    const fx = await render();
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 0);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 120);
    ptr(fx, bar(fx, 'Design'), 'pointercancel', 120);
    expect(bar(fx, 'Design').classList.contains('is-dragging')).toBe(false);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 120);
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 0);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 120);
    key(fx, bar(fx, 'Design'), 'Escape');
    ptr(fx, bar(fx, 'Design'), 'pointerup', 120);
    expect(fx.componentInstance.changes.length).toBe(0);
    expect(task(fx, 2).start).toBe('2026-01-05');
  });

  it('pointer move and up without a drag are ignored; an uncapturable pointer does not break dragging', async () => {
    const fx = await render();
    expect(() => {
      ptr(fx, bar(fx, 'Design'), 'pointermove', 50);
      ptr(fx, bar(fx, 'Design'), 'pointerup', 50);
    }).not.toThrow();
    proto['setPointerCapture'] = () => {
      throw new Error('NotFoundError');
    };
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 0);
    ptr(fx, bar(fx, 'Design'), 'pointermove', 40);
    ptr(fx, bar(fx, 'Design'), 'pointerup', 40);
    expect(task(fx, 2).start).toBe('2026-01-06');
  });

  it('the drag draft moves a summary row live, then the model updates it', async () => {
    const fx = await render();
    const before = px(bar(fx, 'Build').style.width);
    ptr(fx, bar(fx, 'Code'), 'pointerdown', 0);
    ptr(fx, bar(fx, 'Code'), 'pointermove', 400);
    expect(px(bar(fx, 'Build').style.width)).toBeGreaterThan(before);
    ptr(fx, bar(fx, 'Code'), 'pointerup', 400);
    expect(px(bar(fx, 'Build').style.width)).toBe(22 * 40);
  });

  it('empty task list renders an empty chart', async () => {
    const fx = await render([]);
    expect(items(fx).length).toBe(0);
    expect(bars(fx).length).toBe(0);
    expect(root(fx).querySelector('.tng-gantt__grid')).toBeTruthy();
    expect(root(fx).querySelector('.tng-gantt__scroll')).toBeTruthy();
  });

  it('negative: end before start is shown as a one day task', async () => {
    const fx = await render([{ id: 1, name: 'Backwards', start: '2026-03-10', end: '2026-03-01' }]);
    expect(px(bar(fx, 'Backwards').style.width)).toBe(40);
    expect(items(fx)[0].querySelector('.tng-gantt__dur')!.textContent).toBe('1d');
  });

  it('negative: missing end uses the start; progress is clamped and non finite becomes 0', async () => {
    const fx = await render([
      { id: 1, name: 'NoEnd', start: '2026-03-10' },
      { id: 2, name: 'Over', start: '2026-03-10', progress: 500 },
      { id: 3, name: 'Under', start: '2026-03-10', progress: -50 },
      { id: 4, name: 'NaN', start: '2026-03-10', progress: NaN },
      { id: 5, name: 'Inf', start: '2026-03-10', progress: Infinity },
    ]);
    expect(px(bar(fx, 'NoEnd').style.width)).toBe(40);
    const fill = (n: string) => bar(fx, n).querySelector<HTMLElement>('.tng-gantt__fill')!.style.width;
    expect(fill('Over')).toBe('100%');
    expect(fill('Under')).toBe('0%');
    expect(fill('NaN')).toBe('0%');
    expect(fill('Inf')).toBe('0%');
  });

  it('negative: an unparsable date does not blank or break the other tasks', async () => {
    const fx = await render([
      { id: 1, name: 'Good', start: '2026-03-10', end: '2026-03-12' },
      { id: 2, name: 'Bad', start: 'garbage' },
      { id: 3, name: 'Worse', start: new Date(NaN) },
    ]);
    expect(names(fx)).toEqual(['Good', 'Bad', 'Worse']);
    expect(px(bar(fx, 'Good').style.width)).toBe(120);
    expect(Number.isFinite(px(root(fx).querySelector<HTMLElement>('.tng-gantt__plot')!.style.width))).toBe(true);
  });

  it('negative: self parent, missing parent and a parent cycle never hang; cycle members are not drawn', async () => {
    const fx = await render([
      { id: 1, name: 'Self', start: '2026-03-10', parent: 1 },
      { id: 2, name: 'Orphan', start: '2026-03-10', parent: 'missing' },
      { id: 3, name: 'CycleA', start: '2026-03-10', parent: 4 },
      { id: 4, name: 'CycleB', start: '2026-03-10', parent: 3 },
    ]);
    expect(names(fx)).toEqual(['Self', 'Orphan']);
    expect(items(fx).every((i) => i.getAttribute('aria-level') === '1')).toBe(true);
  });

  it('negative: duplicate ids and a task depending on itself do not throw', async () => {
    const fx = await render([
      { id: 1, name: 'One', start: '2026-03-10' },
      { id: 1, name: 'One again', start: '2026-03-11', dependsOn: [1] },
    ]);
    expect(() => fx.detectChanges()).not.toThrow();
    expect(items(fx).length).toBeGreaterThan(0);
  });

  it('negative: hostile names render as text', async () => {
    const fx = await render([{ id: 1, name: '<img src=x onerror=alert(1)>', start: '2026-03-10' }]);
    expect(root(fx).querySelector('.tng-gantt__list img')).toBeNull();
    expect(names(fx)[0]).toBe('<img src=x onerror=alert(1)>');
  });

  it('negative: a very long date range in month scale renders and stays finite', async () => {
    const fx = await render([
      { id: 1, name: 'Epoch', start: '2010-01-01', end: '2010-06-01' },
      { id: 2, name: 'Future', start: '2040-01-01', end: '2040-06-01' },
    ]);
    fx.componentInstance.scale.set('month');
    fx.detectChanges();
    expect(Number.isFinite(px(root(fx).querySelector<HTMLElement>('.tng-gantt__plot')!.style.width))).toBe(true);
    expect(bars(fx).length).toBe(2);
  });

  it('negative: rowHeight 0, negative or junk does not throw', async () => {
    const fx = await render();
    for (const h of [0, -10, 'abc', NaN]) {
      fx.componentInstance.rowHeight.set(h);
      expect(() => fx.detectChanges(), String(h)).not.toThrow();
    }
  });

  it('scrollToToday works, is safe when the range excludes today, and tolerates a missing scrollTo', async () => {
    const fx = await render();
    const cmp = fx.debugElement.children[0].componentInstance as TngGantt;
    const scroller = root(fx).querySelector('.tng-gantt__scroll') as unknown as { scrollTo?: unknown };
    const calls: unknown[] = [];
    scroller.scrollTo = (o: unknown) => calls.push(o);
    cmp.scrollToToday();
    expect(calls.length).toBe(1);
    expect((calls[0] as { left: number }).left).toBeGreaterThanOrEqual(0);
    scroller.scrollTo = undefined;
    expect(() => cmp.scrollToToday()).not.toThrow();
  });

  it('shows today marks when the range contains today', async () => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const fx = await render([{ id: 1, name: 'Now', start: iso, end: iso }]);
    expect(root(fx).querySelector('.tng-gantt__today')).toBeTruthy();
    expect(root(fx).querySelector('.tng-gantt__today-flag')!.textContent).toBe('Today');
  });

  it('destroy while dragging does not throw', async () => {
    const fx = await render();
    ptr(fx, bar(fx, 'Design'), 'pointerdown', 0);
    expect(() => fx.destroy()).not.toThrow();
  });
});
