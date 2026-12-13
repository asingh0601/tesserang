import { Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngPermGroup, TngPermImplied, TngPermissionTags, tngPermExpand } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngPermissionTags, ReactiveFormsModule, DemoBlock],
  template: `
    <h1>Permission tags</h1>
    <p class="lead">
      Edit the permissions of a role as tags. Suggestions come in groups and can be searched; a permission can bring others with it
      (granting <code>admin</code> shows what it implies as greyed tags), and removing a parent warns about what depends on it.
      Wildcards such as <code>orders.*</code> work, and the value is a plain <code>string[]</code>.
    </p>

    <web-demo title="Strict mode with groups and implied permissions" [code]="basicCode" [ts]="basicTs">
      <tng-permission-tags [(value)]="role" [groups]="groups" [implied]="implied" mode="strict" ariaLabel="Role permissions" placeholder="Add a permission" />
      <p class="muted">Granted explicitly: <code>{{ role().join(', ') || 'none' }}</code></p>
      <p class="muted">Effective with implied: <code>{{ effective().join(', ') || 'none' }}</code></p>
    </web-demo>

    <web-demo title="Free text mode, a limit and a reactive form control" [code]="freeCode" [ts]="freeTs">
      <tng-permission-tags [formControl]="scopes" [groups]="groups" mode="free" [max]="6" ariaLabel="API scopes" placeholder="Type a scope and press Enter" />
      <p class="muted">Control value: <code>{{ scopes.value?.join(', ') }}</code></p>
    </web-demo>

    <web-demo title="Read only and disabled" [code]="readonlyCode">
      <tng-permission-tags [value]="['orders.read', 'users.*']" [readonly]="true" ariaLabel="Granted" />
      <br />
      <tng-permission-tags [value]="['orders.read']" [disabled]="true" ariaLabel="Disabled" />
    </web-demo>

    <h2>How permissions resolve</h2>
    <ul>
      <li>A wildcard is a permission ending in <code>.*</code> (everything under that prefix, at any depth) or a lone <code>*</code>. In strict mode a wildcard is accepted when it covers at least one known permission.</li>
      <li><code>tngPermExpand(value, implied)</code> returns the explicit permissions followed by the implied ones, plus which permission brought each in. It follows chains, treats a granted wildcard as holding everything under it (so it also triggers what those permissions imply), and ends cleanly on cycles such as <code>a -> b -> a</code>.</li>
      <li>Implied tags are never part of the value: the control stores only what the user granted, so changing the implied map later changes the result without migrating data.</li>
      <li>Removing a tag that other granted permissions depend on does not happen silently: a warning lists what would stop being granted, with Keep and Remove anyway.</li>
      <li>Strict mode accepts only permissions in the groups or the implied map. Text with spaces or odd characters is refused in both modes. Pasting a list splits on commas, spaces and new lines.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The text box is a combobox with a grouped listbox. Arrow Down opens it and moves through the options, Enter adds the highlighted option or the typed text, comma also adds, Escape closes the list and Backspace in an empty box removes the last tag (with the same warning).</li>
      <li>Every tag has its own remove button named "Remove orders.read". Implied tags are marked in text for screen readers ("implied by admin"), refusals appear under the box and are announced, and adds and removals are announced in a polite live region.</li>
      <li>The suggestion list opens in an overlay so a dialog or a scrolling parent does not clip it. Colours follow the theme tokens, including dark mode.</li>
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
