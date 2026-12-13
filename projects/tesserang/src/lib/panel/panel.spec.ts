import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngPanel } from './panel';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngPanel],
  template: `
    <tng-panel
      id="p"
      [header]="header()"
      [toggleable]="toggleable()"
      [toggleOnTitleClick]="titleClick()"
      [expandLabel]="expandLabel()"
      [collapseLabel]="collapseLabel()"
      [(collapsed)]="collapsed"
      (toggled)="events.push($event)"
    >
      <span tngPanelHeader class="hdr">!</span>
      <button tngPanelActions class="act">Edit</button>
      <p class="body">Body</p>
      <div tngPanelFooter class="foot">Foot</div>
    </tng-panel>
    <tng-panel id="q" header="Second" [toggleable]="true" />
  `,
})
class Host {
  header = signal('Details');
  toggleable = signal(false);
  titleClick = signal(false);
  expandLabel = signal('Expand');
  collapseLabel = signal('Collapse');
  collapsed = signal(false);
  events: boolean[] = [];
}

describe('TngPanel', () => {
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
  const p = (fx: { nativeElement: HTMLElement }, id = 'p') => fx.nativeElement.querySelector('#' + id) as HTMLElement;
  const toggle = (fx: { nativeElement: HTMLElement }, id = 'p') => p(fx, id).querySelector('.tng-panel__toggle') as HTMLButtonElement | null;

  it('renders header text, projected header/actions/body/footer slots', async () => {
    const fx = await render();
    const el = p(fx);
    expect(el.querySelector('.tng-panel__title')?.textContent).toContain('Details');
    expect(el.querySelector('.tng-panel__title .hdr')).toBeTruthy();
    expect(el.querySelector('.tng-panel__actions .act')).toBeTruthy();
    expect(el.querySelector('.tng-panel__body .body')).toBeTruthy();
    expect(el.querySelector('.tng-panel__footer .foot')).toBeTruthy();
    expect(toggle(fx)).toBeNull();
  });

  it('body is a labelled region wired to the title id', async () => {
    const fx = await render();
    const region = p(fx).querySelector('[role="region"]') as HTMLElement;
    const title = p(fx).querySelector('.tng-panel__title') as HTMLElement;
    expect(region.getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('two panels get different ids', async () => {
    const fx = await render();
    const a = p(fx).querySelector('.tng-panel__title')!.id;
    const b = p(fx, 'q').querySelector('.tng-panel__title')!.id;
    expect(a).not.toBe(b);
  });

  it('toggleable shows a button with aria-expanded, aria-controls and the collapse label', async () => {
    const fx = await render();
    fx.componentInstance.toggleable.set(true);
    await settle(fx);
    const t = toggle(fx)!;
    expect(t.getAttribute('aria-expanded')).toBe('true');
    expect(t.getAttribute('aria-label')).toBe('Collapse');
    expect(t.getAttribute('type')).toBe('button');
    expect(p(fx).querySelector('#' + t.getAttribute('aria-controls'))).toBeTruthy();
  });

  it('clicking toggles collapsed, class, aria and emits toggled with the new state', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.toggleable.set(true);
    await settle(fx);
    toggle(fx)!.click();
    await settle(fx);
    expect(h.collapsed()).toBe(true);
    expect(p(fx).classList.contains('tng-panel--collapsed')).toBe(true);
    expect(toggle(fx)!.getAttribute('aria-expanded')).toBe('false');
    expect(toggle(fx)!.getAttribute('aria-label')).toBe('Expand');
    toggle(fx)!.click();
    await settle(fx);
    expect(h.collapsed()).toBe(false);
    expect(h.events).toEqual([true, false]);
  });

  it('custom labels are used', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.toggleable.set(true);
    h.collapseLabel.set('Hide');
    h.expandLabel.set('Show');
    await settle(fx);
    expect(toggle(fx)!.getAttribute('aria-label')).toBe('Hide');
    h.collapsed.set(true);
    await settle(fx);
    expect(toggle(fx)!.getAttribute('aria-label')).toBe('Show');
  });

  it('setting collapsed from outside updates the DOM without emitting toggled', async () => {
    const fx = await render();
    fx.componentInstance.collapsed.set(true);
    await settle(fx);
    expect(p(fx).classList.contains('tng-panel--collapsed')).toBe(true);
    expect(fx.componentInstance.events.length).toBe(0);
  });

  it('title click toggles only with both toggleable and toggleOnTitleClick', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    const title = p(fx).querySelector('.tng-panel__title') as HTMLElement;
    title.click();
    expect(h.collapsed()).toBe(false);
    h.titleClick.set(true);
    await settle(fx);
    title.click();
    expect(h.collapsed()).toBe(false); // not toggleable yet
    h.toggleable.set(true);
    await settle(fx);
    title.click();
    expect(h.collapsed()).toBe(true);
    expect(h.events).toEqual([true]);
  });

  it('toggle() on a non-toggleable panel is a no-op', async () => {
    const fx = await render();
    const inst = fx.debugElement.children[0].componentInstance as TngPanel;
    inst.toggle();
    expect(fx.componentInstance.collapsed()).toBe(false);
    expect(fx.componentInstance.events.length).toBe(0);
  });

  it('rapid toggling ends on the right state', async () => {
    const fx = await render();
    fx.componentInstance.toggleable.set(true);
    await settle(fx);
    for (let i = 0; i < 101; i++) toggle(fx)!.click();
    await settle(fx);
    expect(fx.componentInstance.collapsed()).toBe(true);
    expect(fx.componentInstance.events.length).toBe(101);
  });

  it('empty header renders an empty title without throwing', async () => {
    const fx = await render();
    fx.componentInstance.header.set('');
    await settle(fx);
    expect(p(fx).querySelector('.tng-panel__title')?.textContent?.trim()).toBe('!');
  });

  it('header is text, not HTML', async () => {
    const fx = await render();
    fx.componentInstance.header.set('<img src=x onerror=alert(1)>');
    await settle(fx);
    expect(p(fx).querySelector('.tng-panel__title img')).toBeNull();
  });

  it('the toggle button is keyboard operable (native button receives focus)', async () => {
    const fx = await render();
    fx.componentInstance.toggleable.set(true);
    await settle(fx);
    const t = toggle(fx)!;
    expect(t.disabled).toBe(false);
    expect(t.tabIndex).toBe(0);
  });
});
