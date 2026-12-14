import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngAutocomplete } from './autocomplete';


@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAutocomplete, FormsModule],
  template: `
    <tng-autocomplete
      [(ngModel)]="picked"
      [suggestions]="groups()"
      field="name"
      [group]="true"
      optionDisabled="off"
      [delay]="0"
      (selected)="selected.push($event)"
    />
  `,
})
class Host {
  picked: unknown = null;
  groups = signal<readonly unknown[]>([
    { label: 'France', items: [{ name: 'Paris' }, { name: 'Pau', off: true }] },
    { label: 'Italy', items: [{ name: 'Parma' }] },
  ]);
  selected: unknown[] = [];
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r, 5));
  f.detectChanges();
}

describe('TngAutocomplete groups and disabled rows', () => {
  let f: ComponentFixture<Host>;
  let input: HTMLInputElement;

  beforeEach(async () => {
    f = TestBed.createComponent(Host);
    await settle(f);
    input = f.nativeElement.querySelector('input') as HTMLInputElement;
    input.focus();
    input.value = 'pa';
    input.dispatchEvent(new Event('input'));
    await settle(f);
  });

  it('shows group headings and only options with role option', () => {
    const heads = Array.from(document.querySelectorAll('.tng-list-panel__group')).map((h) => h.textContent!.trim());
    expect(heads).toEqual(['France', 'Italy']);
    expect(document.querySelectorAll('[role=option]').length).toBe(3);
  });

  it('starts on the first enabled option and skips the disabled one with the arrows', async () => {
    const active = () => document.querySelector('.tng-list-panel__option.tng-focus')?.textContent?.trim();
    expect(active()).toBe('Paris');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await settle(f);
    expect(active()).toBe('Parma');
  });

  it('does not pick a disabled row', async () => {
    const rows = document.querySelectorAll('.tng-list-panel__option');
    expect(rows[1].getAttribute('aria-disabled')).toBe('true');
    (rows[1] as HTMLElement).click();
    expect(f.componentInstance.selected.length).toBe(0);
    (rows[2] as HTMLElement).click();
    expect(f.componentInstance.selected).toEqual([{ name: 'Parma' }]);
  });
});
