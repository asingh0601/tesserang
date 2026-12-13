import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngOrganizationChart, TngOrgNode } from './organization-chart';

@Component({
  imports: [TngOrganizationChart],
  template: `
    <tng-organization-chart
      [value]="org"
      selectionMode="single"
      [(selection)]="picked"
      [(collapsedIds)]="collapsed"
      [keyNav]="keyNav()"
      [showToolbar]="toolbar()"
      [searchable]="searchable()"
      [zoomable]="zoomable()"
      [(zoom)]="zoom"
      ariaLabel="Company"
    />
  `,
})
class Host {
  readonly chart = viewChild.required(TngOrganizationChart);
  keyNav = signal<'chart' | 'tree'>('chart');
  toolbar = signal(false);
  searchable = signal(false);
  zoomable = signal(false);
  zoom = 1;
  picked: TngOrgNode | TngOrgNode[] | null = null;
  collapsed = signal<string[] | null>(null);
  readonly org: TngOrgNode[] = [
    {
      label: 'Dana',
      subtitle: 'CEO',
      children: [
        { label: 'Omar', subtitle: 'Engineering', children: [{ label: 'Priya' }, { label: 'Luis' }] },
        { label: 'Grace', subtitle: 'Operations', expanded: false, children: [{ label: 'Tomas' }, { label: 'Ines', children: [{ label: 'Deep' }] }] },
        { label: 'Hannah', subtitle: 'Finance' },
      ],
    },
  ];
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  document.body.appendChild(f.nativeElement);
  f.detectChanges();
  await f.whenStable();
  return f;
}

const items = (f: { nativeElement: HTMLElement }) => Array.from(f.nativeElement.querySelectorAll<HTMLElement>('[role="treeitem"]'));
const byName = (f: { nativeElement: HTMLElement }, label: string) => items(f).find((i) => i.querySelector('.tng-org__label')?.textContent === label)!;

async function press(f: Awaited<ReturnType<typeof render>>, el: HTMLElement, key: string, init: KeyboardEventInit = {}) {
  el.focus();
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('TngOrganizationChart accessibility', () => {
  it('puts the tree roles and state on the focusable element', async () => {
    const f = await render();
    const omar = byName(f, 'Omar');
    expect(omar.tabIndex).toBe(-1);
    omar.focus();
    expect(document.activeElement).toBe(omar);
    expect(omar.getAttribute('role')).toBe('treeitem');
    expect(omar.getAttribute('aria-level')).toBe('2');
    expect(omar.getAttribute('aria-setsize')).toBe('3');
    expect(omar.getAttribute('aria-posinset')).toBe('1');
    expect(omar.getAttribute('aria-expanded')).toBe('true');
    expect(omar.getAttribute('aria-selected')).toBe('false');
    expect(byName(f, 'Grace').getAttribute('aria-expanded')).toBe('false');
    expect(byName(f, 'Hannah').hasAttribute('aria-expanded')).toBe(false);
    // the name comes from the node box, not from every descendant
    const name = document.getElementById(omar.getAttribute('aria-labelledby')!)!;
    expect(name.textContent).toContain('Omar');
    expect(name.textContent).not.toContain('Priya');
    expect(f.nativeElement.querySelector('[role="tree"]')).toBeTruthy();
    expect(f.nativeElement.querySelector('[role="group"]')).toBeTruthy();
  });

  it('keeps one tab stop that follows focus (roving tabindex)', async () => {
    const f = await render();
    expect(items(f).filter((i) => i.tabIndex === 0).length).toBe(1);
    expect(byName(f, 'Dana').tabIndex).toBe(0);
    byName(f, 'Hannah').focus();
    f.detectChanges();
    expect(byName(f, 'Hannah').tabIndex).toBe(0);
    expect(byName(f, 'Dana').tabIndex).toBe(-1);
  });

  it('shows a hidden count with screen reader text on a collapsed node', async () => {
    const f = await render();
    const grace = byName(f, 'Grace');
    const badge = document.getElementById(grace.getAttribute('aria-describedby')!)!;
    expect(badge.textContent).toContain('+3');
    expect(badge.textContent).toContain('3 hidden');
    expect(byName(f, 'Omar').hasAttribute('aria-describedby')).toBe(false);
  });

  it('announces selection state when Enter selects', async () => {
    const f = await render();
    await press(f, byName(f, 'Hannah'), 'Enter');
    expect(byName(f, 'Hannah').getAttribute('aria-selected')).toBe('true');
    expect((f.componentInstance.picked as TngOrgNode).label).toBe('Hannah');
  });
});

describe('TngOrganizationChart keyboard', () => {
  it('chart keys: Left/Right siblings, Up parent, Down first child, Down expands a collapsed node', async () => {
    const f = await render();
    await press(f, byName(f, 'Omar'), 'ArrowRight');
    expect(document.activeElement).toBe(byName(f, 'Grace'));
    await press(f, byName(f, 'Grace'), 'ArrowLeft');
    expect(document.activeElement).toBe(byName(f, 'Omar'));
    await press(f, byName(f, 'Omar'), 'ArrowDown');
    expect(document.activeElement).toBe(byName(f, 'Priya'));
    await press(f, byName(f, 'Priya'), 'ArrowUp');
    expect(document.activeElement).toBe(byName(f, 'Omar'));
    await press(f, byName(f, 'Grace'), 'ArrowDown');
    expect(byName(f, 'Grace').getAttribute('aria-expanded')).toBe('true');
  });

  it('Home and End go to the first and last visible node', async () => {
    const f = await render();
    await press(f, byName(f, 'Omar'), 'End');
    expect(document.activeElement).toBe(byName(f, 'Hannah'));
    await press(f, byName(f, 'Hannah'), 'Home');
    expect(document.activeElement).toBe(byName(f, 'Dana'));
  });

  it('+ and - still expand and collapse', async () => {
    const f = await render();
    await press(f, byName(f, 'Omar'), '-');
    expect(byName(f, 'Omar').getAttribute('aria-expanded')).toBe('false');
    await press(f, byName(f, 'Omar'), '+');
    expect(byName(f, 'Omar').getAttribute('aria-expanded')).toBe('true');
  });

  it('* expands all siblings', async () => {
    const f = await render();
    await press(f, byName(f, 'Omar'), '*');
    expect(byName(f, 'Grace').getAttribute('aria-expanded')).toBe('true');
  });

  it('tree keys: Up/Down through visible nodes, Right expands then enters, Left collapses then goes to the parent', async () => {
    const f = await render();
    f.componentInstance.keyNav.set('tree');
    f.detectChanges();
    await press(f, byName(f, 'Dana'), 'ArrowDown');
    expect(document.activeElement).toBe(byName(f, 'Omar'));
    await press(f, byName(f, 'Omar'), 'ArrowDown');
    expect(document.activeElement).toBe(byName(f, 'Priya'));
    await press(f, byName(f, 'Priya'), 'ArrowUp');
    expect(document.activeElement).toBe(byName(f, 'Omar'));
    await press(f, byName(f, 'Omar'), 'ArrowRight');
    expect(document.activeElement).toBe(byName(f, 'Priya'));
    await press(f, byName(f, 'Priya'), 'ArrowLeft');
    expect(document.activeElement).toBe(byName(f, 'Omar'));
    await press(f, byName(f, 'Omar'), 'ArrowLeft');
    expect(byName(f, 'Omar').getAttribute('aria-expanded')).toBe('false');
    await press(f, byName(f, 'Grace'), 'ArrowRight');
    expect(byName(f, 'Grace').getAttribute('aria-expanded')).toBe('true');
    await press(f, byName(f, 'Grace'), 'ArrowRight');
    expect(document.activeElement).toBe(byName(f, 'Tomas'));
    await press(f, byName(f, 'Tomas'), 'ArrowLeft');
    expect(document.activeElement).toBe(byName(f, 'Grace'));
  });
});

describe('TngOrganizationChart collapse and expand', () => {
  it('two-way collapsedIds follows clicks and drives the chart', async () => {
    const f = await render();
    expect(f.componentInstance.collapsed()).toEqual(['0-1']);
    (byName(f, 'Omar').querySelector('.tng-org__toggle') as HTMLElement).click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(f.componentInstance.collapsed()?.sort()).toEqual(['0-0', '0-1']);
    f.componentInstance.collapsed.set([]);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(byName(f, 'Grace').getAttribute('aria-expanded')).toBe('true');
  });

  it('expandAll and collapseAll', async () => {
    const f = await render();
    f.componentInstance.chart().expandAll();
    f.detectChanges();
    expect(items(f).length).toBe(9);
    f.componentInstance.chart().collapseAll();
    f.detectChanges();
    expect(items(f).length).toBe(1);
    expect(byName(f, 'Dana').getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the toolbar buttons only when asked', async () => {
    const f = await render();
    expect(f.nativeElement.querySelector('.tng-org__bar')).toBeNull();
    f.componentInstance.toolbar.set(true);
    f.detectChanges();
    const buttons = f.nativeElement.querySelectorAll('.tng-org__bar button');
    expect(buttons.length).toBe(2);
    (buttons[0] as HTMLElement).click();
    f.detectChanges();
    expect(items(f).length).toBe(9);
  });
});

describe('TngOrganizationChart search', () => {
  it('highlights matches, expands the path and Enter focuses the next match; the count is announced', async () => {
    const f = await render();
    f.componentInstance.searchable.set(true);
    f.detectChanges();
    const input = f.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'deep';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(byName(f, 'Deep').querySelector('.tng-org__node')!.classList.contains('is-match')).toBe(true);
    expect(f.nativeElement.querySelector('[role="status"]').textContent).toContain('1 matches');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(document.activeElement).toBe(byName(f, 'Deep'));
    expect(byName(f, 'Ines').getAttribute('aria-expanded')).toBe('true');
  });

  it('announces when nothing matches', async () => {
    const f = await render();
    f.componentInstance.searchable.set(true);
    f.detectChanges();
    const input = f.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('[role="status"]').textContent).toBe('No matches');
  });
});

describe('TngOrganizationChart zoom', () => {
  it('ignores the zoom keys unless zoomable, then + - 0 zoom instead of expanding', async () => {
    const f = await render();
    await press(f, byName(f, 'Omar'), '-');
    expect(f.componentInstance.zoom).toBe(1);
    f.componentInstance.zoomable.set(true);
    f.detectChanges();
    await press(f, byName(f, 'Omar'), '-');
    expect(f.componentInstance.zoom).toBe(0.9);
    expect(byName(f, 'Omar').getAttribute('aria-expanded')).toBe('false'); // from the first, non-zoomable press
    await press(f, byName(f, 'Omar'), '0');
    expect(f.componentInstance.zoom).toBe(1);
  });

  it('does not intercept the wheel unless Ctrl is held', async () => {
    const f = await render();
    f.componentInstance.zoomable.set(true);
    f.detectChanges();
    const vp = f.nativeElement.querySelector('.tng-org__viewport') as HTMLElement;
    const plain = new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true });
    vp.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    const ctrl = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true });
    vp.dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(true);
  });
});

describe('TngOrganizationChart export', () => {
  it('exports an SVG blob that contains the node text', async () => {
    const f = await render();
    const blob = await f.componentInstance.chart().exportImage('svg');
    expect(blob.type).toBe('image/svg+xml');
    const text = await blob.text();
    expect(text).toContain('foreignObject');
    expect(text).toContain('Priya');
  }, 60000);
});
