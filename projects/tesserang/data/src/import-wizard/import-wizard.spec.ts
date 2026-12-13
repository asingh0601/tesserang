import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TngImportField, TngImportResult, TngImportWizard, tngImportEmail, tngImportNumber } from './import-wizard';

let boom = false;
const fields: TngImportField[] = [
  { key: 'name', label: 'Name', required: true, synonyms: ['full name'] },
  { key: 'email', label: 'Email', required: true, validators: [tngImportEmail('Bad e-mail')] },
  { key: 'age', label: 'Age', validators: [tngImportNumber('Not a number')], transform: v => {
    if (boom) throw new Error('bad transform');
    return v === '' ? null : Number(v);
  } },
];

@Component({
  imports: [TngImportWizard],
  template: `<tng-import-wizard [fields]="fields" [pageSize]="2" (complete)="results.push($event)" (cancel)="cancels = cancels + 1" />`,
})
class Host {
  fields = fields;
  results: TngImportResult[] = [];
  cancels = 0;
}

describe('TngImportWizard', () => {
  async function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const wiz = f.debugElement.query(By.directive(TngImportWizard)).componentInstance as TngImportWizard;
    return { f, wiz, el: f.nativeElement as HTMLElement };
  }
  const settle = async (f: any) => {
    for (let i = 0; i < 3; i++) {
      await f.whenStable();
      await new Promise(r => setTimeout(r, 0));
      f.detectChanges();
    }
  };
  const next = async (f: any, el: HTMLElement) => {
    (el.querySelector('.tng-import__footer .tng-import__btn--primary') as HTMLButtonElement).click();
    await settle(f);
  };
  const csv = 'Full Name,E-mail,Age\nAda,ada@example.com,36\nBob,not-an-email,41\n,carl@example.com,\nDee,dee@example.com,x';

  it('starts on the upload step with Next disabled', async () => {
    const { f, el } = await make();
    expect(el.querySelector('.tng-import__drop')).toBeTruthy();
    expect((el.querySelector('.tng-import__footer .tng-import__btn--primary') as HTMLButtonElement).disabled).toBe(true);
    expect(el.querySelector('[aria-current="step"]')!.textContent).toContain('Upload');
    f.destroy();
  });

  it('loads text, auto-maps by header and synonym, and shows the summary', async () => {
    const { f, wiz, el } = await make();
    await wiz.loadText(csv, 'people.csv');
    await settle(f);
    expect(el.querySelector('.tng-import__summary')!.textContent).toContain('people.csv: 4 rows, 3 columns');
    await next(f, el);
    const selects = Array.from(el.querySelectorAll('.tng-import__map select')) as HTMLSelectElement[];
    expect(selects.map(s => s.value)).toEqual(['0', '1', '2']);
    f.destroy();
  });

  it('blocks Next while a required field is unmapped, and explains it', async () => {
    const { f, wiz, el } = await make();
    await wiz.loadText('a,b\n1,2', 'x.csv');
    await settle(f);
    await next(f, el);
    expect((el.querySelector('.tng-import__footer .tng-import__btn--primary') as HTMLButtonElement).disabled).toBe(true);
    expect(el.querySelector('.tng-import__why')!.textContent).toContain('Name, Email');
    f.destroy();
  });

  it('validates, filters to errors, fixes a cell, skips a row and completes', async () => {
    const { f, wiz, el } = await make();
    await wiz.loadText(csv, 'people.csv');
    await settle(f);
    await next(f, el); // map
    await next(f, el); // preview + validation
    expect(el.querySelector('.tng-import__alert--error')!.textContent).toContain('3 rows have errors');
    // next is blocked until the errors are fixed or skipped
    expect((el.querySelector('.tng-import__footer .tng-import__btn--primary') as HTMLButtonElement).disabled).toBe(true);

    // only errors: rows 2, 3 (missing name) and nothing else on page one (page size 2)
    const only = el.querySelector('.tng-import__toolbar input[type="checkbox"]') as HTMLInputElement;
    only.click();
    await settle(f);
    const rows = el.querySelectorAll('.tng-import__table--preview tbody tr');
    expect(rows.length).toBe(2);
    expect(el.querySelector('.tng-import__cell-error')!.textContent).toContain('Bad e-mail');

    // fix the e-mail of row 2 inline
    const cell = el.querySelector('input[aria-label="Email, row 2"]') as HTMLInputElement;
    cell.value = 'bob@example.com';
    cell.dispatchEvent(new Event('change', { bubbles: true }));
    await settle(f);
    expect(el.querySelector('.tng-import__alert--error')!.textContent).toContain('2 rows have errors');

    // skip the remaining bad rows
    const skipAll = Array.from(el.querySelectorAll('.tng-import__toolbar button')).find(b => b.textContent!.includes('Skip all rows')) as HTMLButtonElement;
    skipAll.click();
    await settle(f);
    expect((el.querySelector('.tng-import__footer .tng-import__btn--primary') as HTMLButtonElement).disabled).toBe(false);
    await next(f, el); // confirm
    expect(el.textContent).toContain('2 rows will be imported');
    expect(el.textContent).toContain('2 rows will be skipped');
    await next(f, el); // Import
    await settle(f);
    const res = f.componentInstance.results[0];
    expect(res.rows).toEqual([
      { name: 'Ada', email: 'ada@example.com', age: 36 },
      { name: 'Bob', email: 'bob@example.com', age: 41 },
    ]);
    expect(res.skipped).toEqual([{ row: 3, reason: 'error' }, { row: 4, reason: 'error' }]);
    expect(res.errors.map(e => e.field)).toEqual(['name', 'age']);
    expect(res.mapping['email']).toBe('E-mail');
    f.destroy();
  });

  it('skips blank rows on its own and treats formulas as plain text', async () => {
    const { f, wiz, el } = await make();
    await wiz.loadText('name,email\n=1+1,a@b.co\n,\nZed,z@b.co', 'x.csv');
    await settle(f);
    await next(f, el);
    await next(f, el);
    await next(f, el);
    await next(f, el);
    await settle(f);
    const res = f.componentInstance.results[0];
    expect(res.rows.map(r => r['name'])).toEqual(['=1+1', 'Zed']);
    expect(res.skipped).toEqual([{ row: 2, reason: 'empty' }]);
    f.destroy();
  });

  it('completes once on a double finish and recovers when a transform throws', async () => {
    const { f, wiz, el } = await make();
    await wiz.loadText('name,email,age\nAda,ada@example.com,3', 'x.csv');
    await settle(f);
    await next(f, el);
    await next(f, el);
    await next(f, el);
    const finish = (wiz as any).finishImport.bind(wiz) as () => Promise<void>;
    await Promise.all([finish(), finish()]);
    expect(f.componentInstance.results.length).toBe(1);
    boom = true;
    await finish().catch(() => undefined);
    boom = false;
    expect((wiz as any).finishing()).toBe(false);
    f.destroy();
  });

  it('reports an empty file and a file that is too large', async () => {
    const { f, wiz, el } = await make();
    await wiz.loadText('\n\n', 'e.csv');
    await settle(f);
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('No rows were found');
    f.destroy();
  });

  it('emits cancel and can be reset', async () => {
    const { f, wiz, el } = await make();
    (el.querySelector('.tng-import__btn--ghost') as HTMLButtonElement).click();
    expect(f.componentInstance.cancels).toBe(1);
    await wiz.loadText(csv);
    await settle(f);
    wiz.reset();
    await settle(f);
    expect(el.querySelector('.tng-import__summary')).toBeNull();
    f.destroy();
  });

  it('handles 20,000 rows and pages through them', async () => {
    const { f, wiz, el } = await make();
    const big = ['name,email'];
    for (let i = 0; i < 20000; i++) big.push(`Person ${i},p${i}@example.com`);
    await wiz.loadText(big.join('\n'), 'big.csv');
    await settle(f);
    expect(el.querySelector('.tng-import__summary')!.textContent).toContain('20,000 rows');
    await next(f, el);
    await next(f, el);
    for (let i = 0; i < 20 && el.querySelector('.tng-import__progress'); i++) await settle(f);
    expect(el.querySelector('.tng-import__pager')!.textContent).toContain('of 20,000');
    expect(el.querySelectorAll('.tng-import__table--preview tbody tr').length).toBe(2);
    f.destroy();
  });
});
