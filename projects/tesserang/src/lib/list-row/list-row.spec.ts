import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngListRow, TngListRowTone } from './list-row';

@Component({
  imports: [TngListRow],
  template: `
    <tng-list-row [tone]="tone()" [color]="color()" [interactive]="interactive()" [muted]="muted()" [stackBelow]="stack()" ariaLabel="Case 12" (activated)="count = count + 1">
      <span leading class="lead">L</span>
      <b class="id">REF-1</b>
      @if (withMeta()) {
        <dl meta class="meta"><dt>a</dt><dd>b</dd></dl>
      }
      <span status class="st">Filed</span>
      <div actions class="act"><button type="button" id="b">Edit</button></div>
    </tng-list-row>
  `,
})
class Host {
  tone = signal<TngListRowTone>('none');
  color = signal<string | null>(null);
  interactive = signal(false);
  muted = signal(false);
  stack = signal(760);
  withMeta = signal(true);
  count = 0;
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;

describe('TngListRow', () => {
  it('projects each slot into its region', async () => {
    const f = await setup();
    expect(q(f, '.tng-list-row__leading .lead')).toBeTruthy();
    expect(q(f, '.tng-list-row__main .id')).toBeTruthy();
    expect(q(f, '.tng-list-row__meta .meta')).toBeTruthy();
    expect(q(f, '.tng-list-row__status .st')).toBeTruthy();
    expect(q(f, '.tng-list-row__actions .act')).toBeTruthy();
  });

  it('an unused slot stays empty so it can be hidden', async () => {
    const f = await setup();
    f.componentInstance.withMeta.set(false);
    f.detectChanges();
    expect(q(f, '.tng-list-row__meta')!.children.length).toBe(0);
  });

  it('tone and color set the stripe', async () => {
    const f = await setup();
    const row = q(f, 'tng-list-row')!;
    expect(row.classList.contains('tng-list-row--none')).toBe(true);
    f.componentInstance.tone.set('danger');
    f.detectChanges();
    expect(row.classList.contains('tng-list-row--danger')).toBe(true);
    expect(row.classList.contains('tng-list-row--none')).toBe(false);
    f.componentInstance.color.set('#123456');
    f.detectChanges();
    expect(row.classList.contains('tng-list-row--colored')).toBe(true);
    expect(row.style.getPropertyValue('--tng-list-row-stripe')).toBe('#123456');
  });

  it('a plain row has no role, tabindex or click behaviour', async () => {
    const f = await setup();
    const row = q(f, 'tng-list-row')!;
    expect(row.getAttribute('role')).toBeNull();
    expect(row.getAttribute('tabindex')).toBeNull();
    row.click();
    expect(f.componentInstance.count).toBe(0);
  });

  it('an interactive row is a labelled group that activates on click, Enter and Space but not from its buttons', async () => {
    const f = await setup();
    f.componentInstance.interactive.set(true);
    f.detectChanges();
    const row = q(f, 'tng-list-row')!;
    expect(row.getAttribute('role')).toBe('group');
    expect(row.getAttribute('aria-label')).toBe('Case 12');
    expect(row.getAttribute('tabindex')).toBe('0');
    (q(f, '#b') as HTMLButtonElement).click();
    expect(f.componentInstance.count).toBe(0);
    (q(f, '.id') as HTMLElement).click();
    expect(f.componentInstance.count).toBe(1);
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    row.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(f.componentInstance.count).toBe(3);
    q(f, '#b')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(f.componentInstance.count).toBe(3);
  });

  it('muted adds its class', async () => {
    const f = await setup();
    f.componentInstance.muted.set(true);
    f.detectChanges();
    expect(q(f, 'tng-list-row')!.classList.contains('tng-list-row--muted')).toBe(true);
  });

  it('a custom stackBelow follows the viewport, the default leaves it to the media query', async () => {
    const f = await setup();
    const row = q(f, 'tng-list-row')!;
    expect(row.classList.contains('tng-list-row--custom')).toBe(false);
    expect(row.classList.contains('tng-list-row--stacked')).toBe(false);
    f.componentInstance.stack.set(100000);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(row.classList.contains('tng-list-row--custom')).toBe(true);
    expect(row.classList.contains('tng-list-row--stacked')).toBe(true);
    f.componentInstance.stack.set(0);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(row.classList.contains('tng-list-row--stacked')).toBe(false);
  });
});
