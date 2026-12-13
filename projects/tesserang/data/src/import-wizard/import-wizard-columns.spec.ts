import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TngImportField, TngImportWizard } from './import-wizard';

const fields: TngImportField[] = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
];

@Component({
  imports: [TngImportWizard],
  template: `<tng-import-wizard [fields]="fields" />`,
})
class Host {
  fields = fields;
}

async function load(text: string, header: boolean) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const wiz = f.debugElement.query(By.directive(TngImportWizard)).componentInstance as TngImportWizard;
  wiz.hasHeader.set(header);
  await wiz.loadText(text, 'x.csv');
  for (let i = 0; i < 3; i++) {
    await f.whenStable();
    await new Promise((r) => setTimeout(r, 0));
    f.detectChanges();
  }
  return { f, el: f.nativeElement as HTMLElement };
}

describe('TngImportWizard column count', () => {
  it('takes the column count from the header, so one long row adds no phantom column', async () => {
    const { f, el } = await load('Name,Email\nAda,ada@x.com\nBob,bob@x.com,EXTRA\nCy,cy@x.com', true);
    const summary = el.querySelector('.tng-import__summary')!.textContent!;
    expect(summary).toContain('3 rows, 2 columns');
    expect(el.textContent).not.toContain('Column 3');
    f.destroy();
  });

  it('uses the widest row when there is no header row', async () => {
    const { f, el } = await load('Ada,ada@x.com\nBob,bob@x.com,EXTRA', false);
    expect(el.querySelector('.tng-import__summary')!.textContent).toContain('2 rows, 3 columns');
    f.destroy();
  });
});
