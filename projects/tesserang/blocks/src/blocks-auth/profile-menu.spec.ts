import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngProfileMenu, TngProfileMenuEntry, TngProfileMenuItem } from './profile-menu';

const ITEMS: TngProfileMenuEntry[] = [
  { section: 'Account' },
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'inbox', label: 'Inbox', badge: 3 },
  { separator: true },
  { separator: true },
  { section: 'Workspace' },
  { id: 'billing', label: 'Billing' },
  { id: 'locked', label: 'Admin', disabled: true },
];

@Component({
  imports: [TngProfileMenu],
  template: `
    <tng-profile-menu [user]="{ name: 'Ana Pérez', email: 'ana@example.com' }" [items]="items" [notifications]="n()" (itemSelected)="picked.push($event)" (signOut)="outs = outs + 1">
      <div tngThemeSwitch id="theme">Theme</div>
    </tng-profile-menu>
    <button id="after">After</button>
  `,
})
class Host {
  items = ITEMS;
  n = signal(4);
  picked: TngProfileMenuItem[] = [];
  outs = 0;
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}

async function settle(f: ComponentFixture<Host>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

const trigger = (f: ComponentFixture<Host>) => f.nativeElement.querySelector('.tng-profile__trigger') as HTMLButtonElement;
const items = () => Array.from(document.querySelectorAll('.tng-profile__panel [role=menuitem]')) as HTMLElement[];
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('tng-profile-menu', () => {
  it('names the button with the user and the notification count and shows a badge', async () => {
    const f = await render();
    expect(trigger(f).getAttribute('aria-label')).toBe('Ana Pérez, Account menu, 4 unread notifications');
    expect(f.nativeElement.querySelector('.tng-profile__badge').textContent).toContain('4');
    f.componentInstance.n.set(250);
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-profile__badge').textContent).toContain('99+');
  });

  it('opens with the header, sections and one separator, and focuses the first item', async () => {
    const f = await render();
    trigger(f).click();
    await settle(f);
    const panel = document.querySelector('.tng-profile__panel') as HTMLElement;
    expect(panel.querySelector('.tng-profile__name')?.textContent).toBe('Ana Pérez');
    expect(panel.querySelectorAll('[role=separator]').length).toBe(1);
    expect(panel.querySelectorAll('[role=group]').length).toBe(2);
    expect(panel.querySelector('#theme')).toBeTruthy();
    expect(trigger(f).getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(items()[0]);
  });

  it('moves with arrow keys, skips disabled items and wraps', async () => {
    const f = await render();
    trigger(f).click();
    await settle(f);
    key(items()[0], 'ArrowDown');
    expect(document.activeElement?.textContent).toContain('Inbox');
    key(document.activeElement!, 'End');
    expect(document.activeElement?.textContent).toContain('Sign out');
    key(document.activeElement!, 'ArrowDown');
    expect(document.activeElement).toBe(items()[0]);
    expect((items().find((i) => i.textContent?.includes('Admin')) as HTMLButtonElement).disabled).toBe(true);
    key(items()[2], 'ArrowDown');
    expect(document.activeElement?.textContent).toContain('Sign out');
  });

  it('emits the chosen item, closes and returns focus to the button', async () => {
    const f = await render();
    trigger(f).click();
    await settle(f);
    items()[1].click();
    await settle(f);
    expect(f.componentInstance.picked.map((p) => p.id)).toEqual(['inbox']);
    expect(document.querySelector('.tng-profile__panel')).toBeNull();
    expect(document.activeElement).toBe(trigger(f));
  });

  it('closes on Escape with focus back on the button and emits sign out', async () => {
    const f = await render();
    trigger(f).click();
    await settle(f);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(f);
    expect(document.querySelector('.tng-profile__panel')).toBeNull();
    expect(document.activeElement).toBe(trigger(f));
    trigger(f).click();
    await settle(f);
    items()[items().length - 1].click();
    await settle(f);
    expect(f.componentInstance.outs).toBe(1);
  });

  it('opens with ArrowDown on the button', async () => {
    const f = await render();
    key(trigger(f), 'ArrowDown');
    await settle(f);
    expect(document.querySelector('.tng-profile__panel')).toBeTruthy();
  });
});

@Component({
  imports: [TngProfileMenu],
  template: `
    <tng-profile-menu [user]="{ name: 'Ana Pérez' }" [items]="[]">
      @if (header) {
        <ng-template #header let-u><div class="my-head">{{ u.name }} (custom)</div></ng-template>
      }
      <div tngProfileCard class="my-card">Plan: Pro</div>
      <div tngProfileFooter class="my-foot">Wallet: $12</div>
    </tng-profile-menu>
  `,
})
class SlotHost {
  header = false;
}

describe('tng-profile-menu header and footer slots', () => {
  async function open(header: boolean) {
    TestBed.configureTestingModule({ imports: [SlotHost] });
    const f = TestBed.createComponent(SlotHost);
    f.componentInstance.header = header;
    f.detectChanges();
    await f.whenStable();
    (f.nativeElement.querySelector('.tng-profile__trigger') as HTMLElement).click();
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  it('shows projected card and footer content, and keeps the default header', async () => {
    const f = await open(false);
    const doc = document.body;
    expect(doc.querySelector('.tng-profile__card .my-card')?.textContent).toContain('Plan: Pro');
    expect(doc.querySelector('.tng-profile__footer .my-foot')?.textContent).toContain('Wallet');
    expect(doc.querySelector('.tng-profile__header')).not.toBeNull();
    f.destroy();
  });
  it('replaces the default header with a #header template', async () => {
    const f = await open(true);
    expect(document.body.querySelector('.my-head')?.textContent).toContain('Ana Pérez (custom)');
    expect(document.body.querySelector('.tng-profile__header')).toBeNull();
    f.destroy();
  });
});
