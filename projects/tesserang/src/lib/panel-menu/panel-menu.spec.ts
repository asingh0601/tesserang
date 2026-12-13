import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMenuItem } from '../menu/menu';
import { TngPanelMenu } from './panel-menu';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngPanelMenu],
  template: `
    <tng-panel-menu id="pm" [items]="items()" [(expanded)]="expanded" [multiple]="multiple()" ariaLabel="Nav" (itemSelected)="picked.push($event)" />
  `,
})
class Host {
  picked: TngMenuItem[] = [];
  cmds: string[] = [];
  multiple = signal(true);
  expanded = signal<TngMenuItem[]>([]);
  files: TngMenuItem = { label: 'Files', items: [{ label: 'Docs', items: [{ label: 'CV', command: () => this.cmds.push('cv') }] }, { label: 'Pics' }] };
  settings: TngMenuItem = { label: 'Settings', items: [{ label: 'Profile' }, { label: 'Billing' }] };
  items = signal<TngMenuItem[]>([
    { label: 'Home', icon: 'check', command: () => this.cmds.push('home') },
    this.files,
    { separator: true },
    this.settings,
    { label: 'Locked', disabled: true },
    { label: 'Hidden', visible: false },
    { label: 'Site', url: 'https://example.com', target: '_blank' },
    { label: 'Evil', url: 'javascript:alert(1)' },
    { label: 'Remove', danger: true },
  ]);
}

describe('TngPanelMenu', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#pm') as HTMLElement;
  const rows = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-panel-menu__row'));
  const row = (fx: { nativeElement: HTMLElement }, label: string) => rows(fx).find((r) => r.textContent?.trim() === label)!;
  const labels = (fx: { nativeElement: HTMLElement }) => rows(fx).map((r) => r.textContent?.trim());
  const focused = () => document.activeElement?.textContent?.trim();
  function key(el: Element, k: string) {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e;
  }

  it('renders a labelled tree of top-level rows, skipping hidden, with separators', async () => {
    const fx = await render();
    expect(root(fx).querySelector('[role=tree]')?.getAttribute('aria-label')).toBe('Nav');
    expect(labels(fx)).toEqual(['Home', 'Files', 'Settings', 'Locked', 'Site', 'Evil', 'Remove']);
    expect(root(fx).querySelectorAll('[role=separator]').length).toBe(1);
    expect(row(fx, 'Home').closest('li')!.getAttribute('aria-level')).toBe('1');
    expect(row(fx, 'Files').closest('li')!.getAttribute('aria-expanded')).toBe('false');
    expect(row(fx, 'Home').closest('li')!.hasAttribute('aria-expanded')).toBe(false);
    expect(row(fx, 'Locked').closest('li')!.getAttribute('aria-disabled')).toBe('true');
    expect(row(fx, 'Remove').classList.contains('tng-panel-menu__row--danger')).toBe(true);
  });

  it('exactly one row is the tab stop (the first enabled)', async () => {
    const fx = await render();
    expect(rows(fx).filter((r) => r.tabIndex === 0).map((r) => r.textContent?.trim())).toEqual(['Home']);
  });

  it('clicking a branch expands it in place, updates the model and aria; clicking again collapses', async () => {
    const fx = await render();
    row(fx, 'Files').click();
    await settle(fx);
    expect(fx.componentInstance.expanded()).toEqual([fx.componentInstance.files]);
    expect(row(fx, 'Files').closest('li')!.getAttribute('aria-expanded')).toBe('true');
    expect(row(fx, 'Files').classList.contains('tng-panel-menu__row--open')).toBe(true);
    expect(labels(fx)).toContain('Docs');
    expect(row(fx, 'Docs').closest('li')!.getAttribute('aria-level')).toBe('2');
    expect(root(fx).querySelector('[role=group]')).toBeTruthy();
    row(fx, 'Files').click();
    await settle(fx);
    expect(fx.componentInstance.expanded()).toEqual([]);
    expect(labels(fx)).not.toContain('Docs');
  });

  it('indent grows with depth', async () => {
    const fx = await render();
    row(fx, 'Files').click();
    await settle(fx);
    row(fx, 'Docs').click();
    await settle(fx);
    expect(row(fx, 'Files').style.paddingInlineStart).toBe('0.75rem');
    expect(row(fx, 'Docs').style.paddingInlineStart).toBe('1.75rem');
    expect(row(fx, 'CV').style.paddingInlineStart).toBe('2.75rem');
  });

  it('multiple=true keeps siblings open, multiple=false closes open siblings at that level', async () => {
    const fx = await render();
    row(fx, 'Files').click();
    row(fx, 'Settings').click();
    await settle(fx);
    expect(fx.componentInstance.expanded().length).toBe(2);
    fx.componentInstance.expanded.set([]);
    fx.componentInstance.multiple.set(false);
    await settle(fx);
    row(fx, 'Files').click();
    await settle(fx);
    row(fx, 'Settings').click();
    await settle(fx);
    expect(fx.componentInstance.expanded()).toEqual([fx.componentInstance.settings]);
    expect(labels(fx)).not.toContain('Docs');
  });

  it('multiple=false only closes siblings at the same level, not ancestors', async () => {
    const fx = await render();
    fx.componentInstance.multiple.set(false);
    await settle(fx);
    row(fx, 'Files').click();
    await settle(fx);
    row(fx, 'Docs').click();
    await settle(fx);
    expect(fx.componentInstance.expanded().length).toBe(2);
  });

  it('public toggle(item, open) is idempotent and ignores items not in the tree', async () => {
    const fx = await render();
    const pm = fx.debugElement.children[0].componentInstance as TngPanelMenu;
    const { files } = fx.componentInstance;
    pm.toggle(files, true);
    pm.toggle(files, true);
    expect(fx.componentInstance.expanded()).toEqual([files]);
    pm.toggle(files, false);
    pm.toggle(files, false);
    expect(fx.componentInstance.expanded()).toEqual([]);
    fx.componentInstance.multiple.set(false);
    expect(() => pm.toggle({ label: 'Stranger', items: [] }, true)).not.toThrow();
  });

  it('setting expanded from outside opens branches', async () => {
    const fx = await render();
    fx.componentInstance.expanded.set([fx.componentInstance.settings]);
    await settle(fx);
    expect(labels(fx)).toContain('Billing');
  });

  it('leaf click runs the command and emits itemSelected; disabled leaf does neither', async () => {
    const fx = await render();
    row(fx, 'Home').click();
    expect(fx.componentInstance.cmds).toEqual(['home']);
    expect(fx.componentInstance.picked.map((p) => p.label)).toEqual(['Home']);
    expect((row(fx, 'Locked') as HTMLButtonElement).disabled).toBe(true);
    row(fx, 'Locked').click();
    expect(fx.componentInstance.picked.length).toBe(1);
  });

  it('URL rows render links with rel for _blank, unsafe URLs become buttons', async () => {
    const fx = await render();
    expect(row(fx, 'Site').tagName).toBe('A');
    expect(row(fx, 'Site').getAttribute('href')).toBe('https://example.com');
    expect(row(fx, 'Site').getAttribute('rel')).toBe('noopener noreferrer');
    expect(row(fx, 'Evil').tagName).toBe('BUTTON');
  });

  it('ArrowDown, ArrowUp, Home, End walk the visible rows and clamp at the ends', async () => {
    const fx = await render();
    row(fx, 'Home').focus();
    key(row(fx, 'Home'), 'ArrowDown');
    expect(focused()).toBe('Files');
    key(row(fx, 'Files'), 'ArrowDown');
    expect(focused()).toBe('Settings');
    key(row(fx, 'Settings'), 'End');
    expect(focused()).toBe('Remove');
    key(row(fx, 'Remove'), 'ArrowDown');
    expect(focused()).toBe('Remove');
    key(row(fx, 'Remove'), 'Home');
    expect(focused()).toBe('Home');
    key(row(fx, 'Home'), 'ArrowUp');
    expect(focused()).toBe('Home');
  });

  it('ArrowRight opens a closed branch, then enters it; ArrowLeft closes an open branch, then goes to the parent', async () => {
    const fx = await render();
    row(fx, 'Files').focus();
    expect(key(row(fx, 'Files'), 'ArrowRight').defaultPrevented).toBe(true);
    await settle(fx);
    expect(row(fx, 'Files').closest('li')!.getAttribute('aria-expanded')).toBe('true');
    expect(focused()).toBe('Files');
    key(row(fx, 'Files'), 'ArrowRight');
    expect(focused()).toBe('Docs');
    key(row(fx, 'Docs'), 'ArrowLeft'); // Docs is closed: go to parent
    expect(focused()).toBe('Files');
    key(row(fx, 'Files'), 'ArrowLeft'); // open: close
    await settle(fx);
    expect(row(fx, 'Files').closest('li')!.getAttribute('aria-expanded')).toBe('false');
  });

  it('ArrowRight and ArrowLeft on a top-level leaf do nothing', async () => {
    const fx = await render();
    expect(key(row(fx, 'Home'), 'ArrowRight').defaultPrevented).toBe(false);
    expect(key(row(fx, 'Home'), 'ArrowLeft').defaultPrevented).toBe(false);
  });

  it('the * key expands every branch at once', async () => {
    const fx = await render();
    row(fx, 'Home').focus();
    key(row(fx, 'Home'), '*');
    await settle(fx);
    expect(fx.componentInstance.expanded().length).toBe(3);
    expect(labels(fx)).toContain('CV' as never);
  });

  it('the * key terminates on a cyclic model', async () => {
    const fx = await render();
    const loop: TngMenuItem = { label: 'Loop' };
    loop.items = [loop];
    fx.componentInstance.items.set([loop]);
    await settle(fx);
    expect(() => key(row(fx, 'Loop'), '*')).not.toThrow();
  });

  it('a cyclic model expands one level per click without recursing forever', async () => {
    const fx = await render();
    const loop: TngMenuItem = { label: 'Loop' };
    loop.items = [loop];
    fx.componentInstance.items.set([loop]);
    await settle(fx);
    row(fx, 'Loop').click();
    await settle(fx);
    expect(rows(fx).length).toBeLessThan(5);
  });

  it('the tab stop follows focus and falls back to the first row when that row disappears', async () => {
    const fx = await render();
    row(fx, 'Settings').focus();
    await settle(fx);
    expect(rows(fx).filter((r) => r.tabIndex === 0).map((r) => r.textContent?.trim())).toEqual(['Settings']);
    fx.componentInstance.items.update((i) => i.filter((x) => x.label !== 'Settings'));
    await settle(fx);
    expect(rows(fx).filter((r) => r.tabIndex === 0).map((r) => r.textContent?.trim())).toEqual(['Home']);
  });

  it('empty, null and undefined items render an empty tree without throwing', async () => {
    const fx = await render();
    for (const v of [[], null, undefined]) {
      fx.componentInstance.items.set(v as unknown as TngMenuItem[]);
      await expect(settle(fx)).resolves.toBeUndefined();
      expect(rows(fx).length).toBe(0);
    }
  });

  it('all-disabled menus have no tab stop and do not throw on keys', async () => {
    const fx = await render();
    fx.componentInstance.items.set([{ label: 'A', disabled: true }, { label: 'B', disabled: true }]);
    await settle(fx);
    expect(rows(fx).every((r) => r.tabIndex === -1)).toBe(true);
    expect(() => key(row(fx, 'A'), 'ArrowDown')).not.toThrow();
  });

  it('a branch with an empty items array toggles without throwing', async () => {
    const fx = await render();
    fx.componentInstance.items.set([{ label: 'Empty', items: [] }]);
    await settle(fx);
    row(fx, 'Empty').click();
    await settle(fx);
    expect(row(fx, 'Empty').closest('li')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('rapid toggling ends consistent', async () => {
    const fx = await render();
    for (let i = 0; i < 51; i++) row(fx, 'Files').click();
    await settle(fx);
    expect(fx.componentInstance.expanded().length).toBe(1);
  });
});
