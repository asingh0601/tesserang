import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TngSpreadsheet, TngSheetCellEdit, TngSheetSelection } from './spreadsheet';
import { TngSheetValue } from './spreadsheet-formula';
import { TngSheetStyle } from './spreadsheet-utils';

@Component({
  imports: [TngSpreadsheet],
  template: `
    <tng-spreadsheet
      [(data)]="data"
      [(styles)]="styles"
      [(columnWidths)]="widths"
      [rows]="rows()"
      [columns]="columns()"
      [frozenRows]="frozenRows()"
      [frozenColumns]="frozenColumns()"
      [readOnly]="readOnly()"
      [maxHistory]="maxHistory()"
      [toolbar]="true"
      (selectionChange)="selections.push($event)"
      (cellEdit)="edits.push($event)"
    />
  `,
})
class Host {
  data = signal<TngSheetValue[][]>([
    [1, 2, '=A1+B1'],
    [10, 20, '=SUM(A1:B2)'],
  ]);
  styles = signal<Record<string, TngSheetStyle>>({});
  widths = signal<number[]>([]);
  rows = signal<number | undefined>(undefined);
  columns = signal<string[] | undefined>(undefined);
  frozenRows = signal(0);
  frozenColumns = signal(0);
  readOnly = signal(false);
  maxHistory = signal(100);
  selections: TngSheetSelection[] = [];
  edits: TngSheetCellEdit[] = [];
}

async function setup(init?: (h: Host) => void): Promise<{ f: ComponentFixture<Host>; host: Host; el: HTMLElement }> {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  return { f, host: f.componentInstance, el: f.nativeElement as HTMLElement };
}

async function flush(f: ComponentFixture<unknown>): Promise<void> {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

function cell(el: HTMLElement, row: number, col: number): HTMLElement {
  const c = el.querySelector<HTMLElement>(`[data-r="${row}"][data-c="${col}"]`);
  if (!c) throw new Error(`cell ${row},${col} is not rendered`);
  return c;
}

function text(el: HTMLElement, row: number, col: number): string {
  return (cell(el, row, col).textContent ?? '').trim();
}

function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(e);
  return e;
}

function pointer(target: HTMLElement, init: MouseEventInit = {}): void {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, ...init }));
  document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
}

function clipboardEvent(type: 'copy' | 'cut' | 'paste', data: { text?: string }): { event: Event; written: Record<string, string> } {
  const written: Record<string, string> = {};
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: {
      getData: () => data.text ?? '',
      setData: (k: string, v: string) => {
        written[k] = v;
      },
    },
  });
  return { event, written };
}

describe('TngSpreadsheet', () => {
  it('shows values and the results of formulas', async () => {
    const { el } = await setup();
    expect(text(el, 0, 0)).toBe('1');
    expect(text(el, 0, 2)).toBe('3');
    expect(text(el, 1, 2)).toBe('33');
  });

  it('has the grid roles, counts and one roving tab stop', async () => {
    const { el } = await setup();
    const grid = el.querySelector('[role="grid"]')!;
    expect(grid.getAttribute('aria-rowcount')).toBe('21');
    expect(grid.getAttribute('aria-colcount')).toBe('9');
    expect(el.querySelectorAll('[role="columnheader"]').length).toBeGreaterThan(3);
    expect(el.querySelectorAll('[role="rowheader"]').length).toBeGreaterThan(3);
    expect(el.querySelectorAll('.tng-ss__cell[tabindex="0"]').length).toBe(1);
    expect(cell(el, 0, 0).getAttribute('tabindex')).toBe('0');
    expect(cell(el, 0, 0).getAttribute('aria-selected')).toBe('true');
    expect(cell(el, 0, 1).getAttribute('aria-selected')).toBe('false');
    expect(cell(el, 0, 2).getAttribute('aria-colindex')).toBe('4');
  });

  it('uses A, B, ... and custom column labels', async () => {
    const { f, host, el } = await setup();
    const heads = (): string[] => Array.from(el.querySelectorAll('.tng-ss__colhead')).map((h) => h.textContent!.trim());
    expect(heads().slice(0, 3)).toEqual(['A', 'B', 'C']);
    host.columns.set(['Name', 'Qty', 'Price']);
    await flush(f);
    expect(heads()).toEqual(['Name', 'Qty', 'Price']);
  });

  it('renders only the visible cells of a 10,000 x 50 sheet', async () => {
    const big: TngSheetValue[][] = [];
    for (let r = 0; r < 10000; r++) {
      const row: TngSheetValue[] = [];
      for (let c = 0; c < 50; c++) row.push(c === 3 ? `=A${r + 1}*2` : r * 50 + c);
      big.push(row);
    }
    const start = Date.now();
    const { el } = await setup((h) => h.data.set(big));
    expect(el.querySelectorAll('.tng-ss__cell').length).toBeLessThan(1000);
    expect(el.querySelectorAll('.tng-ss__cell').length).toBeGreaterThan(20);
    expect(el.querySelector('[role="grid"]')!.getAttribute('aria-rowcount')).toBe('10001');
    expect(el.querySelector('[role="grid"]')!.getAttribute('aria-colcount')).toBe('51');
    expect(text(el, 0, 3)).toBe('0');
    expect(text(el, 3, 3)).toBe('300');
    expect(Date.now() - start).toBeLessThan(5000);
  });

  it('keeps the active cell in the DOM when it is outside the window', async () => {
    const { f, el } = await setup((h) => h.rows.set(10000));
    const grid = el.querySelector<HTMLElement>('[role="grid"]')!;
    press(cell(el, 0, 0), 'ArrowDown', { ctrlKey: true });
    await flush(f);
    expect(grid).toBeTruthy();
    expect(el.querySelector('[data-r="1"][data-c="0"]')).toBeTruthy();
  });

  describe('selection', () => {
    it('click selects a cell and arrows move it', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 1, 1));
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('B2');
      press(cell(el, 1, 1), 'ArrowDown');
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('B3');
      press(cell(el, 2, 1), 'ArrowRight');
      press(cell(el, 2, 2), 'ArrowUp');
      press(cell(el, 1, 2), 'ArrowLeft');
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('B2');
      expect(cell(el, 1, 1).classList).toContain('is-active');
    });

    it('does not move past the edges', async () => {
      const { f, host, el } = await setup();
      press(cell(el, 0, 0), 'ArrowUp');
      press(cell(el, 0, 0), 'ArrowLeft');
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('A1');
    });

    it('Shift+arrows and Shift+click extend a range', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 1, 1));
      press(cell(el, 1, 1), 'ArrowRight', { shiftKey: true });
      press(cell(el, 1, 1), 'ArrowDown', { shiftKey: true });
      await flush(f);
      let last = host.selections.at(-1)!;
      expect(last.address).toBe('B2');
      expect(last.rangeAddress).toBe('B2:C3');
      expect(cell(el, 2, 2).getAttribute('aria-selected')).toBe('true');
      pointer(cell(el, 4, 4), { shiftKey: true });
      await flush(f);
      last = host.selections.at(-1)!;
      expect(last.rangeAddress).toBe('B2:E5');
      expect(last.active).toEqual({ row: 1, col: 1 });
    });

    it('Ctrl+click adds a second range', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 0, 0));
      pointer(cell(el, 2, 2), { ctrlKey: true });
      await flush(f);
      const last = host.selections.at(-1)!;
      expect(last.ranges.length).toBe(2);
      expect(cell(el, 0, 0).getAttribute('aria-selected')).toBe('true');
      expect(cell(el, 2, 2).getAttribute('aria-selected')).toBe('true');
      expect(cell(el, 1, 1).getAttribute('aria-selected')).toBe('false');
    });

    it('a header click selects the whole column or row, Ctrl+A everything', async () => {
      const { f, host, el } = await setup();
      pointer(el.querySelector<HTMLElement>('[data-ch="1"]')!);
      await flush(f);
      expect(host.selections.at(-1)!.rangeAddress).toBe('B1:B20');
      expect(el.querySelector('[data-ch="1"]')!.classList).toContain('is-hl');
      pointer(el.querySelector<HTMLElement>('[data-rh="2"]')!);
      await flush(f);
      expect(host.selections.at(-1)!.rangeAddress).toBe('A3:H3');
      press(cell(el, 2, 0), 'a', { ctrlKey: true });
      await flush(f);
      expect(host.selections.at(-1)!.rangeAddress).toBe('A1:H20');
    });

    it('Ctrl+Arrow jumps across filled cells and Home/End move along the row', async () => {
      const { f, host, el } = await setup((h) => h.data.set([[1, 2, 3, null, 5], [], [7]]));
      press(cell(el, 0, 0), 'ArrowRight', { ctrlKey: true });
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('C1');
      press(cell(el, 0, 2), 'ArrowRight', { ctrlKey: true });
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('E1');
      press(cell(el, 0, 4), 'Home');
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('A1');
      press(cell(el, 0, 0), 'End');
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('H1');
      press(cell(el, 0, 7), 'Home', { ctrlKey: true });
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('A1');
    });

    it('announces the active cell and its value in a live region', async () => {
      const { f, el } = await setup();
      const live = el.querySelector('[aria-live="polite"]')!;
      expect(live.textContent).toBe('A1, 1');
      pointer(cell(el, 0, 2));
      await flush(f);
      expect(live.textContent).toBe('C1, 3');
      pointer(cell(el, 5, 5));
      await flush(f);
      expect(live.textContent).toBe('F6, empty');
      press(cell(el, 5, 5), 'ArrowRight', { shiftKey: true });
      await flush(f);
      expect(live.textContent).toContain('F6:G6 selected');
    });

    it('shows the address and raw content in the formula bar', async () => {
      const { f, el } = await setup();
      const bar = el.querySelector<HTMLInputElement>('.tng-ss__formula')!;
      pointer(cell(el, 0, 2));
      await flush(f);
      expect(el.querySelector('.tng-ss__addr')!.textContent).toBe('C1');
      expect(bar.value).toBe('=A1+B1');
    });
  });

  describe('editing', () => {
    it('typing replaces the content, Enter commits and moves down', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 0, 0));
      press(cell(el, 0, 0), '7');
      await flush(f);
      const input = el.querySelector<HTMLInputElement>('.tng-ss__editor')!;
      expect(input.value).toBe('7');
      press(input, 'Enter');
      await flush(f);
      expect(host.data()[0][0]).toBe(7);
      expect(host.data()[0][2]).toBe('=A1+B1');
      expect(text(el, 0, 2)).toBe('9');
      expect(el.querySelector('.tng-ss__editor')).toBeNull();
      expect(host.selections.at(-1)!.address).toBe('A2');
      expect(host.edits).toEqual([{ row: 0, col: 0, address: 'A1', oldValue: 1, newValue: 7 }]);
    });

    it('Enter and F2 open the editor with the raw content', async () => {
      const { f, el } = await setup();
      pointer(cell(el, 0, 2));
      press(cell(el, 0, 2), 'F2');
      await flush(f);
      expect(el.querySelector<HTMLInputElement>('.tng-ss__editor')!.value).toBe('=A1+B1');
      press(el.querySelector<HTMLInputElement>('.tng-ss__editor')!, 'Escape');
      await flush(f);
      expect(el.querySelector('.tng-ss__editor')).toBeNull();
      press(cell(el, 0, 2), 'Enter');
      await flush(f);
      expect(el.querySelector<HTMLInputElement>('.tng-ss__editor')!.value).toBe('=A1+B1');
    });

    it('Escape cancels without changing anything', async () => {
      const { f, host, el } = await setup();
      press(cell(el, 0, 0), 'x');
      await flush(f);
      press(el.querySelector<HTMLInputElement>('.tng-ss__editor')!, 'Escape');
      await flush(f);
      expect(host.data()[0][0]).toBe(1);
      expect(host.edits.length).toBe(0);
    });

    it('Tab commits and moves right, Shift+Tab left', async () => {
      const { f, host, el } = await setup();
      press(cell(el, 0, 0), '5');
      await flush(f);
      press(el.querySelector<HTMLInputElement>('.tng-ss__editor')!, 'Tab');
      await flush(f);
      expect(host.data()[0][0]).toBe(5);
      expect(host.selections.at(-1)!.address).toBe('B1');
      press(cell(el, 0, 1), 'Tab', { shiftKey: true });
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('A1');
    });

    it('typing a formula calculates it and text stays text', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 3, 0));
      press(cell(el, 3, 0), '=');
      await flush(f);
      const input = el.querySelector<HTMLInputElement>('.tng-ss__editor')!;
      input.value = '=A1*100+B2';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      press(input, 'Enter');
      await flush(f);
      expect(host.data()[3][0]).toBe('=A1*100+B2');
      expect(text(el, 3, 0)).toBe('120');
      pointer(cell(el, 3, 1));
      press(cell(el, 3, 1), 'h');
      await flush(f);
      const input2 = el.querySelector<HTMLInputElement>('.tng-ss__editor')!;
      input2.value = 'hello';
      input2.dispatchEvent(new Event('input', { bubbles: true }));
      press(input2, 'Enter');
      await flush(f);
      expect(host.data()[3][1]).toBe('hello');
    });

    it('an edit recalculates dependents', async () => {
      const { f, el } = await setup();
      pointer(cell(el, 0, 1));
      press(cell(el, 0, 1), '8');
      await flush(f);
      press(el.querySelector<HTMLInputElement>('.tng-ss__editor')!, 'Enter');
      await flush(f);
      expect(text(el, 0, 2)).toBe('9');
      expect(text(el, 1, 2)).toBe('39');
    });

    it('the formula bar edits the active cell', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 1, 0));
      await flush(f);
      const bar = el.querySelector<HTMLInputElement>('.tng-ss__formula')!;
      bar.dispatchEvent(new FocusEvent('focus'));
      bar.value = '=B1*10';
      bar.dispatchEvent(new Event('input', { bubbles: true }));
      press(bar, 'Enter');
      await flush(f);
      expect(host.data()[1][0]).toBe('=B1*10');
      expect(text(el, 1, 0)).toBe('20');
    });

    it('Delete clears the selection', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 0, 0));
      press(cell(el, 0, 0), 'ArrowDown', { shiftKey: true });
      press(cell(el, 0, 0), 'ArrowRight', { shiftKey: true });
      press(cell(el, 0, 0), 'Delete');
      await flush(f);
      expect(host.data()[0].slice(0, 2)).toEqual([null, null]);
      expect(host.data()[1].slice(0, 2)).toEqual([null, null]);
      expect(text(el, 0, 2)).toBe('0');
    });
  });

  describe('history', () => {
    it('undoes and redoes with the keyboard', async () => {
      const { f, host, el } = await setup();
      press(cell(el, 0, 0), 'Delete');
      await flush(f);
      expect(host.data()[0][0]).toBeNull();
      press(cell(el, 0, 0), 'z', { ctrlKey: true });
      await flush(f);
      expect(host.data()[0][0]).toBe(1);
      expect(text(el, 0, 2)).toBe('3');
      press(cell(el, 0, 0), 'y', { ctrlKey: true });
      await flush(f);
      expect(host.data()[0][0]).toBeNull();
      press(cell(el, 0, 0), 'z', { ctrlKey: true });
      press(cell(el, 0, 0), 'Z', { ctrlKey: true, shiftKey: true });
      await flush(f);
      expect(host.data()[0][0]).toBeNull();
    });

    it('keeps a bounded history', async () => {
      const { f, host, el } = await setup((h) => h.maxHistory.set(2));
      for (const v of ['a', 'b', 'c']) {
        pointer(cell(el, 5, 0));
        press(cell(el, 5, 0), v);
        await flush(f);
        press(el.querySelector<HTMLInputElement>('.tng-ss__editor')!, 'Enter');
        await flush(f);
      }
      expect(host.data()[5][0]).toBe('c');
      for (let i = 0; i < 5; i++) press(cell(el, 5, 0), 'z', { ctrlKey: true });
      await flush(f);
      expect(host.data()[5][0]).toBe('a');
    });

    it('a new edit clears the redo stack', async () => {
      const { f, host, el } = await setup();
      press(cell(el, 0, 0), 'Delete');
      press(cell(el, 0, 0), 'z', { ctrlKey: true });
      press(cell(el, 0, 0), 'Delete');
      press(cell(el, 0, 0), 'y', { ctrlKey: true });
      await flush(f);
      expect(host.data()[0][0]).toBeNull();
    });
  });

  describe('clipboard', () => {
    it('copies the selection as tab separated text', async () => {
      const { f, el } = await setup();
      pointer(cell(el, 0, 0));
      press(cell(el, 0, 0), 'ArrowRight', { shiftKey: true });
      press(cell(el, 0, 0), 'ArrowDown', { shiftKey: true });
      await flush(f);
      const { event, written } = clipboardEvent('copy', {});
      cell(el, 0, 0).dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(written['text/plain']).toBe('1\t2\n10\t20');
    });

    it('pastes text from Excel or Google Sheets, with quotes and a trailing line break', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 4, 1));
      await flush(f);
      const { event } = clipboardEvent('paste', { text: 'Name\tQty\r\n"Nuts, ""big"""\t3\r\nMulti\t"a\nb"\r\n' });
      cell(el, 4, 1).dispatchEvent(event);
      await flush(f);
      expect(event.defaultPrevented).toBe(true);
      expect(host.data()[4].slice(1, 3)).toEqual(['Name', 'Qty']);
      expect(host.data()[5].slice(1, 3)).toEqual(['Nuts, "big"', 3]);
      expect(host.data()[6].slice(1, 3)).toEqual(['Multi', 'a\nb']);
      expect(host.selections.at(-1)!.rangeAddress).toBe('B5:C7');
    });

    it('pastes a single value into every selected cell', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 3, 0));
      press(cell(el, 3, 0), 'ArrowDown', { shiftKey: true });
      press(cell(el, 3, 0), 'ArrowRight', { shiftKey: true });
      await flush(f);
      cell(el, 3, 0).dispatchEvent(clipboardEvent('paste', { text: '9' }).event);
      await flush(f);
      expect(host.data()[3].slice(0, 2)).toEqual([9, 9]);
      expect(host.data()[4].slice(0, 2)).toEqual([9, 9]);
    });

    it('moves relative references when pasting cells copied from this sheet', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 0, 2));
      const copy = clipboardEvent('copy', {});
      cell(el, 0, 2).dispatchEvent(copy.event);
      pointer(cell(el, 3, 4));
      await flush(f);
      cell(el, 3, 4).dispatchEvent(clipboardEvent('paste', { text: copy.written['text/plain'] }).event);
      await flush(f);
      expect(host.data()[3][4]).toBe('=C4+D4');
    });

    it('cut and paste moves the cells and keeps their references', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 0, 2));
      const cut = clipboardEvent('cut', {});
      cell(el, 0, 2).dispatchEvent(cut.event);
      await flush(f);
      expect(cell(el, 0, 2).classList).toContain('is-cut');
      pointer(cell(el, 4, 2));
      cell(el, 4, 2).dispatchEvent(clipboardEvent('paste', { text: cut.written['text/plain'] }).event);
      await flush(f);
      expect(host.data()[0][2]).toBeNull();
      expect(host.data()[4][2]).toBe('=A1+B1');
    });

    it('does not paste into a read only sheet', async () => {
      const { f, host, el } = await setup((h) => h.readOnly.set(true));
      const { event } = clipboardEvent('paste', { text: 'x' });
      cell(el, 0, 0).dispatchEvent(event);
      await flush(f);
      expect(host.data()[0][0]).toBe(1);
    });
  });

  describe('read only', () => {
    it('selects and copies but never edits', async () => {
      const { f, host, el } = await setup((h) => h.readOnly.set(true));
      pointer(cell(el, 1, 1));
      await flush(f);
      expect(host.selections.at(-1)!.address).toBe('B2');
      press(cell(el, 1, 1), 'x');
      press(cell(el, 1, 1), 'Enter');
      press(cell(el, 1, 1), 'Delete');
      press(cell(el, 1, 1), 'F2');
      await flush(f);
      expect(el.querySelector('.tng-ss__editor')).toBeNull();
      expect(host.data()[1][1]).toBe(20);
      expect(el.querySelector('[role="grid"]')!.getAttribute('aria-readonly')).toBe('true');
      expect(el.querySelector('.tng-ss__fill')).toBeNull();
      const { event, written } = clipboardEvent('copy', {});
      cell(el, 1, 1).dispatchEvent(event);
      expect(written['text/plain']).toBe('20');
    });
  });

  describe('fill handle', () => {
    it('is on the last cell of the selection and fills a series when dragged', async () => {
      const { f, host, el } = await setup((h) => h.data.set([[1], [2]]));
      pointer(cell(el, 0, 0));
      press(cell(el, 0, 0), 'ArrowDown', { shiftKey: true });
      await flush(f);
      const handle = cell(el, 1, 0).querySelector<HTMLElement>('.tng-ss__fill')!;
      expect(handle).toBeTruthy();
      const viewport = el.querySelector<HTMLElement>('.tng-ss__viewport')!;
      const rect = { left: 0, top: 0, right: 600, bottom: 400, width: 600, height: 400, x: 0, y: 0, toJSON: () => '' } as DOMRect;
      viewport.getBoundingClientRect = () => rect;
      handle.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, clientX: 100, clientY: 100 }));
      // header (28) + 4 rows: y of the middle of row index 4 is 28 + 4 * 28 + 14
      document.dispatchEvent(new MouseEvent('pointermove', { clientX: 100, clientY: 28 + 4 * 28 + 14 }));
      document.dispatchEvent(new MouseEvent('pointerup'));
      await flush(f);
      expect(host.data().map((r) => r[0])).toEqual([1, 2, 3, 4, 5]);
      expect(host.selections.at(-1)!.rangeAddress).toBe('A1:A5');
    });

    it('fills formulas with adjusted references', async () => {
      const { f, host, el } = await setup((h) => h.data.set([[1, 2, '=A1+B1'], [3, 4], [5, 6]]));
      pointer(cell(el, 0, 2));
      await flush(f);
      const viewport = el.querySelector<HTMLElement>('.tng-ss__viewport')!;
      viewport.getBoundingClientRect = () => ({ left: 0, top: 0, right: 600, bottom: 400, width: 600, height: 400, x: 0, y: 0, toJSON: () => '' }) as DOMRect;
      cell(el, 0, 2).querySelector<HTMLElement>('.tng-ss__fill')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }));
      document.dispatchEvent(new MouseEvent('pointermove', { clientX: 44 + 2 * 104 + 40, clientY: 28 + 2 * 28 + 14 }));
      document.dispatchEvent(new MouseEvent('pointerup'));
      await flush(f);
      expect(host.data().map((r) => r[2])).toEqual(['=A1+B1', '=A2+B2', '=A3+B3']);
      expect(text(el, 2, 2)).toBe('11');
    });
  });

  describe('columns and layout', () => {
    it('resizes a column by dragging its header edge and writes the width to the model', async () => {
      const { f, host, el } = await setup();
      const handle = el.querySelector<HTMLElement>('[data-resize="1"]')!;
      expect(cell(el, 0, 1).style.width).toBe('104px');
      handle.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, clientX: 200 }));
      document.dispatchEvent(new MouseEvent('pointermove', { clientX: 260 }));
      document.dispatchEvent(new MouseEvent('pointerup'));
      await flush(f);
      expect(host.widths()[1]).toBe(164);
      expect(cell(el, 0, 1).style.width).toBe('164px');
      expect(cell(el, 0, 2).style.left).toBe(String(104 + 164) + 'px');
    });

    it('never shrinks a column below the minimum', async () => {
      const { f, host, el } = await setup();
      el.querySelector<HTMLElement>('[data-resize="0"]')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, clientX: 500 }));
      document.dispatchEvent(new MouseEvent('pointermove', { clientX: 0 }));
      document.dispatchEvent(new MouseEvent('pointerup'));
      await flush(f);
      expect(host.widths()[0]).toBe(32);
    });

    it('renders frozen rows and columns in their own sticky panes', async () => {
      const { f, el } = await setup((h) => {
        h.frozenRows.set(1);
        h.frozenColumns.set(2);
      });
      await flush(f);
      expect(el.querySelector('.tng-ss__band--top')).toBeTruthy();
      expect(el.querySelectorAll('.tng-ss__seg--fz').length).toBeGreaterThanOrEqual(3);
      expect(text(el, 0, 0)).toBe('1');
      expect(text(el, 1, 1)).toBe('20');
      expect(text(el, 1, 2)).toBe('33');
    });

    it('uses the rows input for the number of rows', async () => {
      const { el } = await setup((h) => h.rows.set(5));
      expect(el.querySelector('[role="grid"]')!.getAttribute('aria-rowcount')).toBe('6');
      expect(el.querySelectorAll('[role="rowheader"]').length).toBe(5);
    });

    it('reloads when the data is replaced from outside', async () => {
      const { f, host, el } = await setup();
      host.data.set([[100, 1, '=A1+B1']]);
      await flush(f);
      expect(text(el, 0, 2)).toBe('101');
    });
  });

  describe('styles and formats', () => {
    it('applies a style map: bold, italic, align, colours and number formats', async () => {
      const { f, el } = await setup((h) =>
        h.styles.set({
          A1: { bold: true, italic: true, align: 'center', color: '#ff0000', background: 'rgb(0, 128, 0)', format: 'currency' },
          B1: { format: 'percent', decimals: 1 },
        }),
      );
      await flush(f);
      expect(text(el, 0, 0)).toBe('$1.00');
      const a1 = cell(el, 0, 0);
      expect(a1.style.fontWeight).toBe('700');
      expect(a1.style.fontStyle).toBe('italic');
      expect(a1.style.textAlign).toBe('center');
      expect(a1.style.color).toBe('rgb(255, 0, 0)');
      expect(a1.style.backgroundColor).toBe('rgb(0, 128, 0)');
      expect(text(el, 0, 1)).toBe('200.0%');
    });

    it('ignores a colour that could carry other CSS', async () => {
      const { f, el } = await setup((h) => h.styles.set({ A1: { color: 'red; background: url(http://evil.test/x)', background: 'url(http://evil.test/y)' } }));
      await flush(f);
      const a1 = cell(el, 0, 0);
      expect(a1.style.color).toBe('');
      expect(a1.style.backgroundImage).toBe('');
      expect(a1.style.backgroundColor).toBe('');
    });

    it('right aligns numbers and centres booleans', async () => {
      const { el } = await setup((h) => h.data.set([[1, 'x', true]]));
      expect(cell(el, 0, 0).style.textAlign).toBe('right');
      expect(cell(el, 0, 1).style.textAlign).toBe('');
      expect(cell(el, 0, 2).style.textAlign).toBe('center');
    });

    it('the toolbar writes styles for the selection and Ctrl+B toggles bold', async () => {
      const { f, host, el } = await setup();
      pointer(cell(el, 0, 0));
      press(cell(el, 0, 0), 'ArrowRight', { shiftKey: true });
      press(cell(el, 0, 0), 'b', { ctrlKey: true });
      await flush(f);
      expect(host.styles()['A1']).toEqual({ bold: true });
      expect(host.styles()['B1']).toEqual({ bold: true });
      expect(cell(el, 0, 1).style.fontWeight).toBe('700');
      el.querySelector<HTMLElement>('[aria-label="Bold"]')!.click();
      await flush(f);
      expect(host.styles()['A1']).toBeUndefined();
      press(cell(el, 0, 0), 'z', { ctrlKey: true });
      await flush(f);
      expect(host.styles()['A1']).toEqual({ bold: true });
    });

    it('shows errors as codes', async () => {
      const { el } = await setup((h) => h.data.set([['=1/0', '=A1', '=NOPE()', '=B2', '=SUM(']]));
      expect(text(el, 0, 0)).toBe('#DIV/0!');
      expect(text(el, 0, 1)).toBe('#DIV/0!');
      expect(text(el, 0, 2)).toBe('#NAME?');
      expect(text(el, 0, 3)).toBe('0');
      expect(text(el, 0, 4)).toBe('#ERROR!');
      expect(cell(el, 0, 0).classList).toContain('is-error');
    });

    it('shows #CYCLE! for a circular reference', async () => {
      const { el } = await setup((h) => h.data.set([['=B1', '=A1']]));
      expect(text(el, 0, 0)).toBe('#CYCLE!');
      expect(text(el, 0, 1)).toBe('#CYCLE!');
    });
  });

  it('touch taps select on click rather than on pointer down', async () => {
    const { f, host, el } = await setup();
    const c = cell(el, 2, 2);
    const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 });
    Object.defineProperty(down, 'pointerType', { value: 'touch' });
    c.dispatchEvent(down);
    await flush(f);
    expect(host.selections.length).toBe(0);
    c.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(f);
    expect(host.selections.at(-1)!.address).toBe('C3');
  });

  it('exposes the component through the injector as a normal standalone component', async () => {
    const { f } = await setup();
    expect(f.debugElement.query(By.directive(TngSpreadsheet))).toBeTruthy();
  });
});
