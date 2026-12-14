import { describe, expect, it } from 'vitest';
import { migrateSource, migrateTemplate } from './index';

describe('from-primeng templates', () => {
  it('renames elements, events and directives', () => {
    const r = migrateTemplate(`<p-dialog [(visible)]="open" (onHide)="x()" header="H"><input pInputText /><button pButton outlined size="small" pTooltip="Hi"></button></p-dialog>
<p-select [options]="o" (onChange)="c($event)" /><p-tag severity="secondary" value="a"></p-tag><p-paginator (onPageChange)="p($event)"></p-paginator>`);
    expect(r.text).toContain('<tng-dialog [(visible)]="open" (closed)="x()" header="H">');
    expect(r.text).toContain('</tng-dialog>');
    expect(r.text).toContain('tngInputText');
    expect(r.text).toContain('<button tng-button variant="outline" size="sm" tngTooltip="Hi">');
    expect(r.text).toContain('<tng-select [options]="o" (changed)="c($event)" />');
    expect(r.text).toContain('<tng-tag severity="neutral" value="a">');
    expect(r.text).toContain('(pageChange)="p($event)"');
  });

  it('flags tables, templates, icons and unknown p- elements and leaves them in place', () => {
    const r = migrateTemplate(`<p-table [value]="rows"><ng-template pTemplate="body"></ng-template></p-table>\n<i class="pi pi-user"></i>\n<p-knobby></p-knobby>`);
    const t = r.notes.map((n) => n.text).join('|');
    expect(t).toContain('p-table');
    expect(t).toContain('pTemplate');
    expect(t).toContain('PrimeIcons');
    expect(t).toContain('p-knobby');
    expect(r.text).toContain('<p-table');
  });
});

describe('from-primeng source', () => {
  it('moves imports and names, and adds to an existing tesserang import', () => {
    const r = migrateSource(`import { Component } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MessageService, SelectItem } from 'primeng/api';
import { TngCard } from 'tesserang';

@Component({ imports: [ButtonModule, DialogModule, ButtonModule], template: '<p-dialog></p-dialog>' })
export class A { m = inject(MessageService); }
`);
    expect(r.text).not.toContain("from 'primeng");
    expect(r.text).toContain("import { TngCard, TngButton, TngDialog, TngToast } from 'tesserang';");
    expect(r.text).toContain('imports: [TngButton, TngDialog]');
    expect(r.text).toContain('inject(TngToast)');
    expect(r.text).toContain('TODO(primeng migration)');
    expect(r.notes.some((n) => n.text.includes('SelectItem'))).toBe(true);
  });

  it('leaves files without primeng alone', () => {
    expect(migrateSource(`const a = 1;`).changed).toBe(false);
  });
});
