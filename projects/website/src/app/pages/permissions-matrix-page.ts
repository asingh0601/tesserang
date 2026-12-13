import { Component, signal } from '@angular/core';
import { TngPermChange, TngPermMatrixGroup, TngPermRole, TngPermValue, TngPermissionsMatrix } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngPermissionsMatrix, DemoBlock],
  template: `
    <h1>Permissions matrix</h1>
    <p class="lead">
      Roles are the columns, permissions (in collapsible groups) the rows. Group, row and column toggles show all, some or none; cells can be
      read-only or unavailable with a reason; <code>[(value)]</code> maps each role to its permission ids and <code>changed</code> says exactly what changed.
    </p>

    <web-demo title="Roles and groups with a change log" [code]="basicCode" [ts]="basicTs">
      <tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" layout="table" (changed)="log($event)" />
      <p class="muted" role="status">{{ lastChange() }}</p>
    </web-demo>

    <web-demo title="Read-only and unavailable cells" [code]="lockCode" [ts]="lockTs">
      <tng-permissions-matrix [roles]="lockedRoles" [groups]="groups" [(value)]="grants2" [cellRule]="rule" layout="table" ariaLabel="Permissions with locks" />
    </web-demo>

    <web-demo title="Stacked per role (the phone layout)" [code]="stackCode">
      <tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants3" layout="stacked" [showLegend]="false" ariaLabel="Permissions per role" />
    </web-demo>

    <web-demo title="Disabled" [code]="disabledCode">
      <tng-permissions-matrix [roles]="roles" [groups]="groups" [value]="grants()" [disabled]="true" [showLegend]="false" layout="table" />
    </web-demo>

    <h2>Locks</h2>
    <ul>
      <li>A role or a permission can set <code>readonly</code>, <code>disabled</code> and a <code>reason</code>; a <code>cellRule</code> function decides per cell. Read-only cells show their value with a dashed outline, unavailable cells are dimmed. The reason is a tooltip and is read out when the cell is activated.</li>
      <li>Locked cells are never changed by a group, row or column toggle, and the toggles act on the editable cells only.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The table is a <code>grid</code> with one tab stop. The arrow keys move between cells, Home and End go to the first and last cell of a row, Ctrl+Home and Ctrl+End to the corners, Page Up and Page Down jump five rows, Space toggles the focused checkbox, and Enter or Space on a group name expands or collapses it.</li>
      <li>Mixed toggles are exposed as <code>aria-checked="mixed"</code>. Every checkbox is named after both its permission and its role, and a live region announces each change.</li>
      <li>Headers and the permission names stay in view while a large matrix scrolls (<code>maxHeight</code>). Below <code>stackBelow</code> pixels the matrix becomes one block per role, with the same toggles.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class PermissionsMatrixPage {
  protected readonly roles: TngPermRole[] = [
    { id: 'owner', label: 'Owner', description: 'Full access' },
    { id: 'editor', label: 'Editor', description: 'Writes content' },
    { id: 'support', label: 'Support' },
    { id: 'viewer', label: 'Viewer', description: 'Read only' },
  ];
  protected readonly lockedRoles: TngPermRole[] = [
    { id: 'owner', label: 'Owner', readonly: true, reason: 'Owners always have every permission' },
    { id: 'editor', label: 'Editor' },
    { id: 'viewer', label: 'Viewer' },
  ];
  protected readonly groups: TngPermMatrixGroup[] = [
    {
      id: 'content',
      label: 'Content',
      permissions: [
        { id: 'read', label: 'View pages', description: 'See published and draft pages' },
        { id: 'write', label: 'Edit pages' },
        { id: 'publish', label: 'Publish pages' },
      ],
    },
    {
      id: 'billing',
      label: 'Billing',
      permissions: [
        { id: 'invoices', label: 'View invoices' },
        { id: 'refund', label: 'Issue refunds' },
        { id: 'plan', label: 'Change plan' },
      ],
    },
    {
      id: 'team',
      label: 'Team',
      permissions: [
        { id: 'invite', label: 'Invite members' },
        { id: 'remove', label: 'Remove members' },
      ],
    },
  ];
  protected readonly grants = signal<TngPermValue>({
    owner: ['read', 'write', 'publish', 'invoices', 'refund', 'plan', 'invite', 'remove'],
    editor: ['read', 'write'],
    support: ['read', 'invoices'],
    viewer: ['read'],
  });
  protected readonly grants2 = signal<TngPermValue>({ owner: ['read', 'write', 'publish', 'invoices', 'refund', 'plan', 'invite', 'remove'], editor: ['read'], viewer: ['read'] });
  protected readonly grants3 = signal<TngPermValue>({ owner: ['read', 'write'], editor: ['read'], support: [], viewer: [] });
  protected readonly lastChange = signal('No change yet');
  protected readonly rule = (role: string, perm: string) =>
    role === 'viewer' && (perm === 'refund' || perm === 'plan')
      ? { state: 'disabled' as const, reason: 'Viewers can never change billing' }
      : role === 'editor' && perm === 'read'
        ? { state: 'readonly' as const, reason: 'Editors always see pages' }
        : null;

  protected log(e: TngPermChange): void {
    const a = e.diff.added.map(c => `+${c.role}:${c.permission}`);
    const r = e.diff.removed.map(c => `-${c.role}:${c.permission}`);
    this.lastChange.set(`${e.scope}: ${[...a, ...r].join(' ')}`);
  }

  protected readonly basicCode = `<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" (changed)="log($event)" />`;
  protected readonly basicTs = `roles: TngPermRole[] = [{ id: 'owner', label: 'Owner' }, { id: 'editor', label: 'Editor' }];
groups: TngPermMatrixGroup[] = [
  { id: 'content', label: 'Content', permissions: [{ id: 'read', label: 'View pages' }, { id: 'write', label: 'Edit pages' }] },
];
grants = signal<TngPermValue>({ owner: ['read', 'write'], editor: ['read'] });

log(e: TngPermChange) {
  // e.diff.added / e.diff.removed: [{ role, permission }]
}`;
  protected readonly lockCode = `<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" [cellRule]="rule" />`;
  protected readonly lockTs = `roles = [{ id: 'owner', label: 'Owner', readonly: true, reason: 'Owners always have every permission' }, ...];
rule = (role: string, perm: string) =>
  role === 'viewer' && perm === 'refund' ? { state: 'disabled', reason: 'Viewers can never change billing' } : null;`;
  protected readonly stackCode = `<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" layout="stacked" />`;
  protected readonly disabledCode = `<tng-permissions-matrix [roles]="roles" [groups]="groups" [value]="grants" disabled />`;
}
