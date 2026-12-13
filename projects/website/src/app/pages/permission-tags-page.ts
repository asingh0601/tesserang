import { Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngPermGroup, TngPermImplied, TngPermissionTags, tngPermExpand } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './permission-tags-page.en.json';

registerEn('permission-tags', en);

@Component({
  imports: [TngPermissionTags, ReactiveFormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'permission-tags.title' | t }}</h1>
    <p class="lead" [tHtml]="'permission-tags.lead'"></p>

    <web-demo [title]="'permission-tags.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-permission-tags [(value)]="role" [groups]="groups" [implied]="implied" mode="strict" [ariaLabel]="'permission-tags.basic.label' | t" [placeholder]="'permission-tags.basic.placeholder' | t" />
      <p class="muted" [tHtml]="'permission-tags.basic.granted'" [tHtmlParams]="{ value: role().join(', ') || ('permission-tags.none' | t) }"></p>
      <p class="muted" [tHtml]="'permission-tags.basic.effective'" [tHtmlParams]="{ value: effective().join(', ') || ('permission-tags.none' | t) }"></p>
    </web-demo>

    <web-demo [title]="'permission-tags.free.title' | t" [code]="freeCode" [ts]="freeTs">
      <tng-permission-tags [formControl]="scopes" [groups]="groups" mode="free" [max]="6" [ariaLabel]="'permission-tags.free.label' | t" [placeholder]="'permission-tags.free.placeholder' | t" />
      <p class="muted" [tHtml]="'permission-tags.free.control'" [tHtmlParams]="{ value: scopes.value?.join(', ') ?? '' }"></p>
    </web-demo>

    <web-demo [title]="'permission-tags.readonly.title' | t" [code]="readonlyCode">
      <tng-permission-tags [value]="['orders.read', 'users.*']" [readonly]="true" [ariaLabel]="'permission-tags.readonly.granted' | t" />
      <br />
      <tng-permission-tags [value]="['orders.read']" [disabled]="true" [ariaLabel]="'permission-tags.readonly.disabled' | t" />
    </web-demo>

    <h2>{{ 'permission-tags.resolve.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'permission-tags.resolve.wildcard'"></li>
      <li [tHtml]="'permission-tags.resolve.expand'"></li>
      <li [tHtml]="'permission-tags.resolve.implied'"></li>
      <li [tHtml]="'permission-tags.resolve.removing'"></li>
      <li [tHtml]="'permission-tags.resolve.strict'"></li>
    </ul>

    <h2>{{ 'permission-tags.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'permission-tags.a11y.combobox'"></li>
      <li [tHtml]="'permission-tags.a11y.tags'"></li>
      <li [tHtml]="'permission-tags.a11y.overlay'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.9rem; overflow-wrap: anywhere; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class PermissionTagsPage {
  protected readonly groups: TngPermGroup[] = [
    {
      label: 'Orders',
      permissions: [
        { value: 'orders.read', label: 'View orders', description: 'See every order and its history' },
        { value: 'orders.write', label: 'Edit orders', description: 'Change items, address and status' },
        { value: 'orders.refund', label: 'Refund orders', description: 'Return money to the customer' },
      ],
    },
    {
      label: 'Users',
      permissions: [
        { value: 'users.read', label: 'View users' },
        { value: 'users.invite', label: 'Invite users', description: 'Send invitations by email' },
        { value: 'users.remove', label: 'Remove users' },
      ],
    },
    { label: 'System', permissions: [{ value: 'admin', label: 'Administrator', description: 'Everything in orders and users' }, 'audit.read'] },
  ];
  protected readonly implied: TngPermImplied = {
    admin: ['orders.*', 'users.*', 'audit.read'],
    'orders.refund': ['orders.write'],
    'orders.write': ['orders.read'],
    'users.invite': ['users.read'],
  };

  protected readonly role = signal<string[]>(['orders.refund', 'users.invite']);
  protected readonly effective = computed(() => tngPermExpand(this.role(), this.implied).effective);
  protected readonly scopes = new FormControl<string[]>(['read:profile', 'orders.read']);

  protected readonly basicCode = `<tng-permission-tags
  [(value)]="role"
  [groups]="groups"
  [implied]="implied"
  mode="strict"
  ariaLabel="Role permissions"
/>`;
  protected readonly basicTs = `import { signal } from '@angular/core';
import { TngPermGroup, TngPermImplied, tngPermExpand } from 'tesserang';

groups: TngPermGroup[] = [
  { label: 'Orders', permissions: [{ value: 'orders.read', label: 'View orders' }, 'orders.write', 'orders.refund'] },
  { label: 'System', permissions: ['admin'] },
];
implied: TngPermImplied = {
  admin: ['orders.*'],
  'orders.refund': ['orders.write'],
  'orders.write': ['orders.read'],
};
role = signal(['orders.refund']);
// Everything the role can do, implied permissions included:
effective = computed(() => tngPermExpand(this.role(), this.implied).effective);`;

  protected readonly freeCode = `<tng-permission-tags [formControl]="scopes" [groups]="groups" mode="free" [max]="6" placeholder="Type a scope and press Enter" />`;
  protected readonly freeTs = `scopes = new FormControl<string[]>(['read:profile']);`;

  protected readonly readonlyCode = `<tng-permission-tags [value]="['orders.read', 'users.*']" [readonly]="true" />
<tng-permission-tags [value]="['orders.read']" [disabled]="true" />`;
}
