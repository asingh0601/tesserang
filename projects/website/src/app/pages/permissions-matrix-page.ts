import { Component, signal } from '@angular/core';
import { TngPermChange, TngPermMatrixGroup, TngPermRole, TngPermValue, TngPermissionsMatrix } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './permissions-matrix-page.en.json';

registerEn('permissions-matrix', en);

@Component({
  imports: [TngPermissionsMatrix, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'permissions-matrix.title' | t }}</h1>
    <p class="lead" [tHtml]="'permissions-matrix.lead'"></p>

    <web-demo [title]="'permissions-matrix.demos.basic' | t" [code]="basicCode" [ts]="basicTs">
      <tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" layout="table" (changed)="log($event)" />
      <p class="muted" role="status">{{ lastChange() ?? ('permissions-matrix.noChange' | t) }}</p>
    </web-demo>

    <web-demo [title]="'permissions-matrix.demos.locks' | t" [code]="lockCode" [ts]="lockTs">
      <tng-permissions-matrix [roles]="lockedRoles" [groups]="groups" [(value)]="grants2" [cellRule]="rule" layout="table" ariaLabel="Permissions with locks" />
    </web-demo>

    <web-demo [title]="'permissions-matrix.demos.stacked' | t" [code]="stackCode">
      <tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants3" layout="stacked" [showLegend]="false" ariaLabel="Permissions per role" />
    </web-demo>

    <web-demo [title]="'permissions-matrix.demos.disabled' | t" [code]="disabledCode">
      <tng-permissions-matrix [roles]="roles" [groups]="groups" [value]="grants()" [disabled]="true" [showLegend]="false" layout="table" />
    </web-demo>

    <h2>{{ 'permissions-matrix.locks.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'permissions-matrix.locks.cells'"></li>
      <li>{{ 'permissions-matrix.locks.toggles' | t }}</li>
    </ul>

    <h2>{{ 'permissions-matrix.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'permissions-matrix.a11y.grid'"></li>
      <li [tHtml]="'permissions-matrix.a11y.mixed'"></li>
      <li [tHtml]="'permissions-matrix.a11y.sticky'"></li>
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
  protected readonly lastChange = signal<string | null>(null);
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
