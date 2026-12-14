import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngProfileMenu, TngProfileMenuItem } from './profile-menu';

@Component({ template: '' })
class Page {}

@Component({
  imports: [TngProfileMenu],
  template: `
    <tng-profile-menu [user]="{ name: 'Ana Pérez' }" [items]="items" (itemSelected)="picked.push($event.id)" (openChange)="opens.push($event)">
      @if (custom) {
        <ng-template #trigger let-user let-open="open"><span class="mine">{{ user.name }}{{ open ? '!' : '' }}</span></ng-template>
      }
    </tng-profile-menu>
  `,
})
class Host {
  custom = false;
  items: TngProfileMenuItem[] = [{ id: 'me', label: 'Profile', link: '/me' }];
  picked: string[] = [];
  opens: boolean[] = [];
}

describe('tng-profile-menu link, trigger template and openChange', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Page }])] }));

  it('draws a router link and reports the choice', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    (f.nativeElement.querySelector('.tng-profile__trigger') as HTMLElement).click();
    f.detectChanges();
    await f.whenStable();
    const a = document.querySelector('.tng-profile__panel a[role=menuitem]') as HTMLAnchorElement;
    expect(a).not.toBeNull();
    expect(a.getAttribute('href')).toBe('/me');
    a.click();
    f.detectChanges();
    expect(f.componentInstance.picked).toEqual(['me']);
    expect(f.componentInstance.opens[0]).toBe(true);
  });

  it('a #trigger template replaces the avatar', async () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.custom = true;
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-profile__trigger .mine')?.textContent).toBe('Ana Pérez');
    expect(el.querySelector('.tng-profile__trigger tng-avatar')).toBeNull();
  });
});
