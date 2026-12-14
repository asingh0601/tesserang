import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  TngPermChange,
  TngPermMatrixGroup,
  TngPermRole,
  TngPermValue,
  TngPermissionsMatrix,
  tngPermDiff,
  tngPermLevelOf,
  tngPermLockOf,
  tngPermNormalize,
  tngPermSet,
  tngPermSetLevel,
  tngPermStateOf,
  tngPermToggle,
} from './permissions-matrix';

const roles: TngPermRole[] = [
  { id: 'admin', label: 'Admin' },
  { id: 'editor', label: 'Editor' },
  { id: 'viewer', label: 'Viewer' },
];
const groups: TngPermMatrixGroup[] = [
  {
    id: 'content',
    label: 'Content',
    permissions: [
      { id: 'read', label: 'Read' },
      { id: 'write', label: 'Write' },
      { id: 'publish', label: 'Publish' },
    ],
  },
  { id: 'billing', label: 'Billing', permissions: [{ id: 'invoices', label: 'View invoices' }, { id: 'refund', label: 'Refund' }] },
];
const order = ['read', 'write', 'publish', 'invoices', 'refund'];

describe('permission logic', () => {
  it('sets and clears cells without changing the input and keeps catalogue order', () => {
    const v: TngPermValue = { admin: ['write'] };
    const next = tngPermSet(v, [{ role: 'admin', permission: 'read' }, { role: 'admin', permission: 'publish' }], true, order);
    expect(next['admin']).toEqual(['read', 'write', 'publish']);
    expect(v['admin']).toEqual(['write']);
    expect(tngPermSet(next, [{ role: 'admin', permission: 'write' }], false, order)['admin']).toEqual(['read', 'publish']);
  });
  it('is idempotent and tolerates unknown roles and empty value', () => {
    const cell = { role: 'ghost', permission: 'read' };
    expect(tngPermSet({}, [cell], true, order)).toEqual({ ghost: ['read'] });
    expect(tngPermSet({ ghost: ['read'] }, [cell], true, order)).toEqual({ ghost: ['read'] });
    expect(tngPermSet(undefined as any, [], true)).toEqual({});
  });
  it('computes the state of a set', () => {
    const v = { admin: ['read', 'write'] };
    const cells = ['read', 'write', 'publish'].map(permission => ({ role: 'admin', permission }));
    expect(tngPermStateOf(v, cells)).toBe('some');
    expect(tngPermStateOf(v, cells.slice(0, 2))).toBe('all');
    expect(tngPermStateOf(v, cells.slice(2))).toBe('none');
    expect(tngPermStateOf(v, [])).toBe('none');
  });
  it('diffs two values', () => {
    const d = tngPermDiff({ a: ['x', 'y'] }, { a: ['y', 'z'], b: ['x'] });
    expect(d.added).toEqual([{ role: 'a', permission: 'z' }, { role: 'b', permission: 'x' }]);
    expect(d.removed).toEqual([{ role: 'a', permission: 'x' }]);
    expect(tngPermDiff({}, {})).toEqual({ added: [], removed: [] });
  });
  it('toggle grants all when some are missing, revokes when all are granted', () => {
    const cells = ['read', 'write'].map(permission => ({ role: 'admin', permission }));
    const a = tngPermToggle({ admin: ['read'] }, cells, () => false, order);
    expect(a.value['admin']).toEqual(['read', 'write']);
    expect(a.diff.added.length).toBe(1);
    const b = tngPermToggle(a.value, cells, () => false, order);
    expect(b.value['admin']).toEqual([]);
    expect(b.diff.removed.length).toBe(2);
  });
  it('toggle never touches locked cells and does nothing when all are locked', () => {
    const cells = ['read', 'write', 'publish'].map(permission => ({ role: 'admin', permission }));
    const locked = (c: { permission: string }) => c.permission === 'write';
    const a = tngPermToggle({}, cells, locked, order);
    expect(a.value['admin']).toEqual(['read', 'publish']);
    const none = tngPermToggle({}, cells, () => true, order);
    expect(none.diff).toEqual({ added: [], removed: [] });
    expect(none.value).toEqual({});
  });
  it('locks: disabled wins over read-only, reasons are kept', () => {
    const p = { id: 'x', label: 'X' };
    expect(tngPermLockOf({ id: 'r', label: 'R' }, p)).toBeNull();
    expect(tngPermLockOf({ id: 'r', label: 'R', readonly: true, reason: 'Built in' }, p)).toEqual({ state: 'readonly', reason: 'Built in' });
    expect(tngPermLockOf({ id: 'r', label: 'R', readonly: true }, { ...p, disabled: true, reason: 'Plan' }, () => null)).toEqual({ state: 'disabled', reason: 'Plan' });
    expect(tngPermLockOf({ id: 'r', label: 'R' }, p, () => ({ state: 'readonly', reason: 'Rule' }))?.reason).toBe('Rule');
  });
  it('normalizes: drops unknown, dedups, orders, adds every role', () => {
    const v = tngPermNormalize({ admin: ['write', 'read', 'read', 'nope'], ghost: ['read'] }, roles, groups);
    expect(v).toEqual({ admin: ['read', 'write'], editor: [], viewer: [] });
  });
});

@Component({
  imports: [TngPermissionsMatrix],
  template: `
    <tng-permissions-matrix
      [roles]="roles"
      [groups]="groups"
      [(value)]="value"
      [cellRule]="rule"
      layout="table"
      (changed)="events.push($event)"
    />
  `,
})
class Host {
  roles = roles;
  groups = groups;
  value = signal<TngPermValue>({ admin: ['read'], viewer: ['read'] });
  events: TngPermChange[] = [];
  rule = (role: string, perm: string) => (role === 'viewer' && perm === 'refund' ? { state: 'disabled' as const, reason: 'Viewers cannot refund' } : null);
}

describe('TngPermissionsMatrix', () => {
  async function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const box = (f: any, r: number, c: number) => f.nativeElement.querySelector(`input[data-r="${r}"][data-c="${c}"]`) as HTMLInputElement;
  const flush = async (f: any) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };

  it('renders a grid with roles, groups and a checkbox for every cell', async () => {
    const f = await make();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('table[role="grid"]')).toBeTruthy();
    expect(el.querySelectorAll('thead th').length).toBe(5);
    // header row + 2 groups + 5 permissions
    expect(el.querySelectorAll('tbody tr').length).toBe(7);
    expect(box(f, 3, 2).checked).toBe(false);
  });

  it('toggles a cell and emits the diff', async () => {
    const f = await make();
    const el = box(f, 2, 3); // Content group is r1, read r2, write r3 -> r3
    expect(el.getAttribute('aria-label')).toBe('Read, Editor');
    el.click();
    await flush(f);
    expect(f.componentInstance.value()['editor']).toEqual(['read']);
    const ev = f.componentInstance.events[0];
    expect(ev.scope).toBe('cell');
    expect(ev.diff.added).toEqual([{ role: 'editor', permission: 'read' }]);
    expect(box(f, 2, 3).checked).toBe(true);
    box(f, 2, 3).click();
    await flush(f);
    expect(f.componentInstance.value()['editor']).toEqual([]);
  });

  it('group toggle shows some and grants the group, skipping locked cells', async () => {
    const f = await make();
    const groupAdmin = box(f, 1, 2);
    expect(groupAdmin.indeterminate).toBe(true);
    expect(groupAdmin.getAttribute('aria-checked')).toBe('mixed');
    groupAdmin.click();
    await flush(f);
    expect(f.componentInstance.value()['admin']).toEqual(['read', 'write', 'publish']);
    expect(box(f, 1, 2).checked).toBe(true);
    expect(box(f, 1, 2).indeterminate).toBe(false);
    // billing group for viewer: refund is locked, invoices is editable
    const billingViewer = box(f, 5, 4);
    billingViewer.click();
    await flush(f);
    expect(f.componentInstance.value()['viewer']).toEqual(['read', 'invoices']);
  });

  it('column and row select all', async () => {
    const f = await make();
    box(f, 0, 3).click(); // editor column
    await flush(f);
    expect(f.componentInstance.value()['editor']).toEqual(order);
    box(f, 3, 1).click(); // write row for all roles (r3)
    await flush(f);
    expect(f.componentInstance.value()['admin']).toContain('write');
    expect(f.componentInstance.value()['viewer']).toContain('write');
    expect(f.componentInstance.events.at(-1)!.scope).toBe('permission');
  });

  it('does not change a locked cell and explains why', async () => {
    const f = await make();
    const cell = box(f, 7, 4); // refund (r7) for viewer
    expect(cell.getAttribute('aria-disabled')).toBe('true');
    expect(cell.title).toContain('Viewers cannot refund');
    cell.click();
    await flush(f);
    expect(f.componentInstance.value()['viewer']).toEqual(['read']);
    expect(f.componentInstance.events.length).toBe(0);
    expect(cell.checked).toBe(false);
  });

  it('collapses a group and keeps one tab stop', async () => {
    const f = await make();
    const el = f.nativeElement as HTMLElement;
    (el.querySelector('button[data-r="1"]') as HTMLButtonElement).click();
    await flush(f);
    expect(el.querySelectorAll('tbody tr').length).toBe(4);
    expect(el.querySelector('button[data-r="1"]')!.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelectorAll('[data-r][tabindex="0"]').length).toBe(1);
  });

  it('moves focus with the arrow keys and Home and End', async () => {
    const f = await make();
    document.body.appendChild(f.nativeElement);
    const key = (el: HTMLElement, k: string, ctrl = false) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, ctrlKey: ctrl, bubbles: true, cancelable: true }));
    box(f, 2, 2).focus();
    key(box(f, 2, 2), 'ArrowRight');
    expect(document.activeElement).toBe(box(f, 2, 3));
    key(box(f, 2, 3), 'ArrowDown');
    expect(document.activeElement).toBe(box(f, 3, 3));
    key(box(f, 3, 3), 'End');
    expect(document.activeElement).toBe(box(f, 3, 4));
    key(box(f, 3, 4), 'ArrowRight');
    expect(document.activeElement).toBe(box(f, 3, 4));
    key(box(f, 3, 4), 'Home');
    expect(document.activeElement).toBe(box(f, 3, 1));
    key(box(f, 3, 1), 'End', true);
    expect(document.activeElement).toBe(box(f, 7, 4));
    key(box(f, 7, 4), 'Home', true);
    expect(document.activeElement).toBe(box(f, 0, 1));
    key(box(f, 0, 1), 'ArrowUp');
    expect(document.activeElement).toBe(box(f, 0, 1));
    f.nativeElement.remove();
  });
});

describe('levelled permissions', () => {
  const docs = { id: 'docs', label: 'Docs', levels: [{ id: 'view', label: 'View' }, { id: 'edit', label: 'Edit' }, { id: 'admin', label: 'Admin' }] };

  it('reads the level; a grant without a stored level is the lowest, none is null', () => {
    expect(tngPermLevelOf({ a: ['docs'] }, { a: { docs: 'edit' } }, 'a', docs)).toBe('edit');
    expect(tngPermLevelOf({ a: ['docs'] }, {}, 'a', docs)).toBe('view');
    expect(tngPermLevelOf({ a: [] }, { a: { docs: 'edit' } }, 'a', docs)).toBeNull();
  });
  it('sets and clears a level without changing the input', () => {
    const v: TngPermValue = {};
    const r = tngPermSetLevel(v, {}, 'a', docs, 'admin', ['docs']);
    expect(r.value).toEqual({ a: ['docs'] });
    expect(r.levelValue).toEqual({ a: { docs: 'admin' } });
    expect(v).toEqual({});
    const off = tngPermSetLevel(r.value, r.levelValue, 'a', docs, null, ['docs']);
    expect(off.value).toEqual({ a: [] });
    expect(off.levelValue).toEqual({ a: {} });
  });
});

@Component({
  imports: [TngPermissionsMatrix],
  template: `<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="value" [(levelValue)]="levels" [singleSubject]="single" layout="table" (changed)="events.push($event)" />`,
})
class LevelHost {
  roles: TngPermRole[] = [{ id: 'admin', label: 'Admin' }, { id: 'viewer', label: 'Viewer' }];
  groups: TngPermMatrixGroup[] = [
    {
      id: 'g',
      label: 'Group',
      permissions: [
        { id: 'docs', label: 'Docs', levels: [{ id: 'view', label: 'View' }, { id: 'edit', label: 'Edit' }] },
        { id: 'plain', label: 'Plain' },
      ],
    },
  ];
  value = signal<TngPermValue>({});
  levels = signal<Record<string, Record<string, string>>>({});
  single = false;
  events: TngPermChange[] = [];
}

describe('TngPermissionsMatrix levels and single subject', () => {
  async function mk(single = false) {
    const f = TestBed.configureTestingModule({ imports: [LevelHost] }).createComponent(LevelHost);
    f.componentInstance.single = single;
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('shows a level menu for a levelled row and records the chosen level', async () => {
    const f = await mk();
    const sel = f.nativeElement.querySelector('select.tng-perm__level') as HTMLSelectElement;
    expect(sel).toBeTruthy();
    expect(Array.from(sel.options).map(o => o.textContent!.trim())).toEqual(['None', 'View', 'Edit']);
    sel.value = 'edit';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.value()).toEqual({ admin: ['docs'] });
    expect(f.componentInstance.levels()).toEqual({ admin: { docs: 'edit' } });
    const ev = f.componentInstance.events[0];
    expect(ev.levelChange).toEqual({ role: 'admin', permission: 'docs', from: null, to: 'edit' });
    expect(ev.diff.added).toEqual([{ role: 'admin', permission: 'docs' }]);
    sel.value = '';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.value()['admin']).toEqual([]);
  });

  it('hides the all-roles column in single subject mode', async () => {
    const f = await mk(true);
    expect(f.nativeElement.querySelector('.tng-perm__colhead--all')).toBeNull();
    expect(f.nativeElement.querySelectorAll('thead th').length).toBe(1 + 2);
  });

  it('keeps the all-roles column by default', async () => {
    const f = await mk(false);
    expect(f.nativeElement.querySelector('.tng-perm__colhead--all')).toBeTruthy();
  });
});
