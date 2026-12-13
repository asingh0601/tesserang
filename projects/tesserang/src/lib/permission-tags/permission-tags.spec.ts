import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngPermissionTags } from './permission-tags';
import { tngPermCovers, tngPermExpand, tngPermFlatten, tngPermGranted, tngPermIsKnown, tngPermLost, tngPermParse } from './permission-tags-logic';

describe('permission logic', () => {
  it('matches wildcards by prefix at any depth, and only whole segments', () => {
    expect(tngPermCovers('orders.*', 'orders.read')).toBe(true);
    expect(tngPermCovers('orders.*', 'orders.items.read')).toBe(true);
    expect(tngPermCovers('orders.*', 'orders')).toBe(false);
    expect(tngPermCovers('orders.*', 'ordersx.read')).toBe(false);
    expect(tngPermCovers('*', 'anything.at.all')).toBe(true);
    expect(tngPermCovers('orders.read', 'orders.read')).toBe(true);
    expect(tngPermCovers('orders.read', 'orders.write')).toBe(false);
    expect(tngPermCovers('orders.*', 'orders.items.*')).toBe(true);
    expect(tngPermCovers('.*', 'x')).toBe(false);
    expect(tngPermGranted(['a.*', 'b'], 'a.x')).toBe(true);
    expect(tngPermGranted([], 'a.x')).toBe(false);
  });

  it('adds implied permissions through chains and lists what brought them', () => {
    const r = tngPermExpand(['admin'], { admin: ['editor'], editor: ['viewer', 'orders.read'] });
    expect(r.effective).toEqual(['admin', 'editor', 'viewer', 'orders.read']);
    expect(r.implied).toEqual(['editor', 'viewer', 'orders.read']);
    expect(r.via).toEqual({ editor: ['admin'], viewer: ['editor'], 'orders.read': ['editor'] });
  });

  it('survives cycles, self references and mutual implication', () => {
    expect(tngPermExpand(['a'], { a: ['b'], b: ['c'], c: ['a'] }).effective).toEqual(['a', 'b', 'c']);
    expect(tngPermExpand(['a'], { a: ['a'] }).effective).toEqual(['a']);
    const both = tngPermExpand(['a', 'b'], { a: ['b'], b: ['a'] });
    expect(both.effective).toEqual(['a', 'b']);
    expect(both.implied).toEqual([]);
  });

  it('records every cause when two permissions imply the same one', () => {
    const r = tngPermExpand(['a', 'b'], { a: ['x'], b: ['x'] });
    expect(r.implied).toEqual(['x']);
    expect(r.via['x']).toEqual(['a', 'b']);
  });

  it('lets a granted wildcard trigger what the permissions it covers imply, and wildcard values bring wildcards', () => {
    const r = tngPermExpand(['orders.*'], { 'orders.edit': ['orders.read'], 'orders.*': ['audit.read'] });
    expect(r.effective).toContain('orders.read');
    expect(r.effective).toContain('audit.read');
    expect(tngPermExpand(['orders.edit'], { 'orders.*': ['audit.read'] }).implied).toEqual([]);
    expect(tngPermExpand(['admin'], { admin: ['users.*'] }).effective).toEqual(['admin', 'users.*']);
    expect(tngPermExpand(['*'], { 'a.b': ['c'] }).effective).toEqual(['*', 'c']);
  });

  it('copes with duplicates, junk and missing maps', () => {
    expect(tngPermExpand(['a', 'a', '', 5 as any, null as any], null).effective).toEqual(['a']);
    expect(tngPermExpand(null, { a: ['b'] }).effective).toEqual([]);
    expect(tngPermExpand(['a'], { a: 'b' as any }).effective).toEqual(['a']);
    expect(tngPermExpand(['a'], { a: [1 as any, '', 'b'] }).effective).toEqual(['a', 'b']);
    expect(tngPermExpand(['a'], {}).effective).toEqual(['a']);
  });

  it('handles a long chain and a wide map', () => {
    const map: Record<string, string[]> = {};
    for (let i = 0; i < 2000; i++) map['p' + i] = ['p' + (i + 1)];
    expect(tngPermExpand(['p0'], map).implied.length).toBe(2000);
    const wide: Record<string, string[]> = { root: [] };
    for (let i = 0; i < 3000; i++) wide['root'].push('leaf' + i);
    expect(tngPermExpand(['root'], wide).implied.length).toBe(3000);
  });

  it('finds what removing a parent would take away', () => {
    const map = { admin: ['orders.*', 'users.read'], 'orders.*': ['orders.read'] };
    expect(tngPermLost(['admin'], 'admin', map).sort()).toEqual(['orders.*', 'orders.read', 'users.read']);
    expect(tngPermLost(['admin', 'users.read'], 'admin', map)).toEqual(['orders.*', 'orders.read']);
    expect(tngPermLost(['admin', 'orders.*'], 'admin', map)).toEqual(['users.read']);
    expect(tngPermLost(['a', 'b'], 'a', {})).toEqual([]);
    expect(tngPermLost(['a'], 'zzz', { a: ['b'] })).toEqual([]);
    expect(tngPermLost(['x'], 'x', { x: ['y'], y: ['x'] })).toEqual(['y']);
  });

  it('parses typed text', () => {
    expect(tngPermParse(' orders.read ')).toEqual({ ok: true, value: 'orders.read' });
    expect(tngPermParse('orders.*')).toEqual({ ok: true, value: 'orders.*' });
    expect(tngPermParse('*')).toEqual({ ok: true, value: '*' });
    expect(tngPermParse('orders.*', false)).toEqual({ ok: false, reason: 'wildcard' });
    for (const bad of ['a b', 'a..b', '.a', 'a.', 'a*b', 'a.*.b', '<script>', 'x'.repeat(200)]) expect(tngPermParse(bad)).toEqual({ ok: false, reason: 'format' });
    expect(tngPermParse('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(tngPermParse(null as any)).toEqual({ ok: false, reason: 'empty' });
  });

  it('flattens groups and checks known permissions with wildcards', () => {
    const groups = [{ label: 'A', permissions: ['a.read', { value: 'a.write' }] }, { label: 'B', permissions: ['a.read', 'b.read'] }];
    expect(tngPermFlatten(groups)).toEqual(['a.read', 'a.write', 'b.read']);
    expect(tngPermFlatten(null)).toEqual([]);
    const known = tngPermFlatten(groups);
    expect(tngPermIsKnown('a.read', known)).toBe(true);
    expect(tngPermIsKnown('a.*', known)).toBe(true);
    expect(tngPermIsKnown('c.*', known)).toBe(false);
    expect(tngPermIsKnown('c.read', known)).toBe(false);
    expect(tngPermIsKnown('*', known)).toBe(true);
  });
});

@Component({
  imports: [TngPermissionTags, FormsModule, ReactiveFormsModule],
  template: `
    <tng-permission-tags
      [(value)]="perms"
      [groups]="groups"
      [implied]="implied"
      [mode]="mode"
      [allowWildcards]="wild"
      [max]="max"
      [readonly]="ro"
      (permissionAdded)="added.push($event)"
      (permissionRemoved)="removed.push($event)"
      (rejected)="rejected.push($event.reason)"
      ariaLabel="Role permissions"
    />
    <tng-permission-tags [formControl]="ctrl" [groups]="groups" class="second" />
  `,
})
class Host {
  perms: string[] = [];
  mode: 'strict' | 'free' = 'strict';
  wild = true;
  max: number | null = null;
  ro = false;
  groups = [
    { label: 'Orders', permissions: [{ value: 'orders.read', label: 'View orders', description: 'See every order' }, 'orders.write', 'orders.delete'] },
    { label: 'Users', permissions: ['users.read', 'users.invite'] },
    { label: 'System', permissions: ['admin'] },
  ];
  implied = { admin: ['orders.*', 'users.read'], 'orders.write': ['orders.read'] };
  added: string[] = [];
  removed: string[] = [];
  rejected: string[] = [];
  ctrl = new FormControl<string[]>(['users.read']);
}

async function render(setup: (h: Host) => void = () => undefined) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  setup(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const first = (f: { nativeElement: any }) => (f.nativeElement as HTMLElement).querySelector('tng-permission-tags') as HTMLElement;
const chips = (f: any) => Array.from(first(f).querySelectorAll('.tng-perm__chip')).map((c) => (c.querySelector('.tng-perm__text') as HTMLElement).textContent);
const input = (f: any) => first(f).querySelector('input') as HTMLInputElement;
const typeText = (f: any, text: string) => {
  const el = input(f);
  el.focus();
  el.value = text;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
const key = (f: any, k: string) => input(f).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const settle = async (f: any) => {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};
const panel = () => document.querySelector('.tng-perm__listbox') as HTMLElement | null;

describe('TngPermissionTags', () => {
  it('shows the granted permissions and works as a form control', async () => {
    const f = await render((h) => (h.perms = ['orders.read']));
    expect(chips(f)).toEqual(['orders.read']);
    const second = (f.nativeElement as HTMLElement).querySelector('.second') as HTMLElement;
    expect(second.querySelectorAll('.tng-perm__chip').length).toBe(1);
    f.componentInstance.ctrl.setValue(['users.read', 'users.invite']);
    await settle(f);
    expect(second.querySelectorAll('.tng-perm__chip').length).toBe(2);
    (second.querySelector('.tng-perm__remove') as HTMLButtonElement).click();
    await settle(f);
    expect(f.componentInstance.ctrl.value).toEqual(['users.invite']);
    f.componentInstance.ctrl.disable();
    await settle(f);
    expect(second.querySelector('.tng-perm__remove')).toBeFalsy();
    expect((second.querySelector('input') as HTMLInputElement).disabled).toBe(true);
  });

  it('adds a typed known permission with Enter and refuses unknown ones in strict mode', async () => {
    const f = await render();
    typeText(f, 'users.invite');
    await settle(f);
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['users.invite']);
    typeText(f, 'bogus.perm');
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['users.invite']);
    expect(f.componentInstance.rejected).toEqual(['unknown']);
    expect(first(f).querySelector('.tng-perm__error')!.textContent).toContain('bogus.perm');
    expect(input(f).getAttribute('aria-invalid')).toBe('true');
  });

  it('accepts any well formed text in free mode and refuses malformed text', async () => {
    const f = await render((h) => (h.mode = 'free'));
    typeText(f, 'custom.thing');
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['custom.thing']);
    typeText(f, 'bad thing!');
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.rejected).toEqual(['format']);
  });

  it('refuses duplicates, wildcards when switched off and anything past max', async () => {
    const f = await render((h) => {
      h.perms = ['orders.read'];
      h.max = 2;
    });
    typeText(f, 'orders.read');
    key(f, 'Enter');
    await settle(f);
    typeText(f, 'orders.*');
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['orders.read', 'orders.*']);
    typeText(f, 'users.read');
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.rejected).toEqual(['duplicate', 'max']);
    TestBed.resetTestingModule();
    const g = await render((h) => (h.wild = false));
    typeText(g, 'orders.*');
    key(g, 'Enter');
    await settle(g);
    expect(g.componentInstance.rejected).toEqual(['wildcard']);
  });

  it('accepts a wildcard in strict mode when it covers a known permission', async () => {
    const f = await render();
    typeText(f, 'orders.*');
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['orders.*']);
    typeText(f, 'nothing.*');
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.rejected).toEqual(['unknown']);
  });

  it('offers grouped suggestions, filters them by search and picks with the keyboard', async () => {
    const f = await render();
    input(f).focus();
    await settle(f);
    expect(panel()).toBeTruthy();
    expect(Array.from(document.querySelectorAll('.tng-list-panel__group')).map((g) => g.textContent)).toEqual(['Orders', 'Users', 'System']);
    expect(input(f).getAttribute('role')).toBe('combobox');
    expect(input(f).getAttribute('aria-expanded')).toBe('true');
    typeText(f, 'invite');
    await settle(f);
    expect(document.querySelectorAll('[role=option]').length).toBe(1); // users.invite (strict mode offers no free text)
    typeText(f, 'see every');
    await settle(f);
    expect(document.querySelectorAll('[role=option]').length).toBe(1); // matches the description of orders.read
    key(f, 'ArrowDown');
    await settle(f);
    expect(input(f).getAttribute('aria-activedescendant')).toBeTruthy();
    key(f, 'Enter');
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['orders.read']);
    key(f, 'Escape');
    await settle(f);
    expect(panel()).toBeFalsy();
  });

  it('shows implied permissions greyed, without a remove button, and never saves them in the value', async () => {
    const f = await render((h) => (h.perms = ['admin']));
    expect(chips(f)).toEqual(['admin', 'orders.*', 'users.read', 'orders.read']);
    const implied = first(f).querySelectorAll('.tng-perm__chip--implied');
    expect(implied.length).toBe(3);
    expect(implied[0].querySelector('.tng-perm__remove')).toBeFalsy();
    expect(implied[0].textContent).toContain('implied by admin');
    expect(f.componentInstance.perms).toEqual(['admin']);
  });

  it('warns before removing a parent whose dependants would go, and removes after confirming', async () => {
    const f = await render((h) => (h.perms = ['admin']));
    (first(f).querySelector('.tng-perm__remove') as HTMLButtonElement).click();
    await settle(f);
    expect(first(f).querySelector('.tng-perm__warn')).toBeTruthy();
    expect(first(f).querySelector('.tng-perm__warn')!.textContent).toContain('users.read');
    expect(f.componentInstance.perms).toEqual(['admin']);
    (first(f).querySelector('.tng-perm__keep') as HTMLButtonElement).click();
    await settle(f);
    expect(first(f).querySelector('.tng-perm__warn')).toBeFalsy();
    expect(f.componentInstance.perms).toEqual(['admin']);
    (first(f).querySelector('.tng-perm__remove') as HTMLButtonElement).click();
    await settle(f);
    (first(f).querySelector('.tng-perm__confirm') as HTMLButtonElement).click();
    await settle(f);
    expect(f.componentInstance.perms).toEqual([]);
    expect(f.componentInstance.removed).toEqual(['admin']);
  });

  it('removes a permission with nothing depending on it straight away, also with Backspace', async () => {
    const f = await render((h) => (h.perms = ['orders.read', 'users.invite']));
    input(f).focus();
    key(f, 'Backspace');
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['orders.read']);
  });

  it('is read only without input and remove buttons', async () => {
    const f = await render((h) => {
      h.perms = ['orders.read'];
      h.ro = true;
    });
    expect(first(f).querySelector('input')).toBeFalsy();
    expect(first(f).querySelector('.tng-perm__remove')).toBeFalsy();
  });

  it('marks unknown permissions that arrive through the value in strict mode', async () => {
    const f = await render((h) => (h.perms = ['orders.read', 'legacy.thing']));
    expect(first(f).querySelectorAll('.tng-perm__chip--bad').length).toBe(1);
  });

  it('splits pasted lists', async () => {
    const f = await render();
    const ev = new Event('paste', { bubbles: true, cancelable: true }) as any;
    ev.clipboardData = { getData: () => 'orders.read, users.read\nusers.invite nope.nope' };
    input(f).dispatchEvent(ev);
    await settle(f);
    expect(f.componentInstance.perms).toEqual(['orders.read', 'users.read', 'users.invite']);
    expect(f.componentInstance.rejected).toEqual(['unknown']);
  });
});
