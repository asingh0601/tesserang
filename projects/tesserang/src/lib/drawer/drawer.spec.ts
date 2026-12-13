import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDialog } from '../dialog/dialog';
import { TngDrawer, TngDrawerPosition } from './drawer';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngDrawer, TngDialog],
  template: `
    <button id="opener" (click)="show.set(true)">Open</button>
    <tng-drawer
      [(visible)]="show"
      [header]="header()"
      [position]="position()"
      [width]="width()"
      [modal]="modal()"
      [closable]="closable()"
      [closeOnEscape]="closeOnEscape()"
      [dismissableMask]="mask()"
      closeLabel="Shut"
      (opened)="log.push('opened')"
      (closed)="log.push('closed')"
    >
      <input id="first" />
      <span class="body">Body</span>
      <span tngHeader class="hdr">Sub</span>
      <div tngFooter><button id="done">Done</button></div>
    </tng-drawer>
    <tng-dialog [(visible)]="dlg" header="Dlg"><input id="dlg-input" /></tng-dialog>
  `,
})
class Host {
  show = signal(false);
  dlg = signal(false);
  header = signal('Filters');
  position = signal<TngDrawerPosition>('right');
  width = signal<string | undefined>(undefined);
  modal = signal(true);
  closable = signal(true);
  closeOnEscape = signal(true);
  mask = signal(true);
  log: string[] = [];
}

describe('TngDrawer', () => {
  let rects: { mockRestore(): void; mockReturnValue(v: any): unknown };
  beforeEach(() => {
    rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  });
  afterEach(() => {
    rects.mockRestore();
    document.body.querySelectorAll('.tng-drawer__mask, .tng-dialog__mask').forEach((e) => e.remove());
    document.body.removeAttribute('style');
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const open = async () => {
      (document.getElementById('opener') as HTMLElement).focus();
      host.show.set(true);
      await flush();
    };
    const q = <T extends HTMLElement = HTMLElement>(s: string) => document.body.querySelector(s) as T | null;
    const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return { fx, host, flush, open, q, esc };
  }

  it('renders nothing while closed', async () => {
    const { q } = await render();
    expect(q('.tng-drawer')).toBeNull();
  });

  it('opens with role dialog, aria-modal, a title label, projected body and footer, mask on body', async () => {
    const { open, q, host } = await render();
    await open();
    const d = q('.tng-drawer')!;
    expect(d.getAttribute('role')).toBe('dialog');
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.getAttribute('aria-labelledby')).toBe(q('.tng-drawer__title')!.id);
    expect(q('.tng-drawer__title')!.textContent).toContain('Filters');
    expect(q('.tng-drawer__title .hdr')?.textContent).toBe('Sub');
    expect(q('.tng-drawer__body .body')).not.toBeNull();
    expect(q('.tng-drawer__footer #done')).not.toBeNull();
    expect(q('.tng-drawer__mask')!.parentElement).toBe(document.body);
    expect(host.log).toEqual(['opened']);
  });

  it('position sets the class and the default size on the right axis', async () => {
    const { open, q, host, flush } = await render();
    await open();
    expect(q('.tng-drawer')!.classList.contains('tng-drawer--right')).toBe(true);
    expect(q('.tng-drawer')!.style.width).toBe('24rem');
    host.position.set('bottom');
    await flush();
    const d = q('.tng-drawer')!;
    expect(d.classList.contains('tng-drawer--bottom')).toBe(true);
    expect(d.style.height).toBe('40dvh');
    expect(d.style.width).toBe('');
    host.position.set('left');
    await flush();
    expect(q('.tng-drawer')!.classList.contains('tng-drawer--left')).toBe(true);
    host.position.set('top');
    await flush();
    expect(q('.tng-drawer')!.style.height).toBe('40dvh');
  });

  it('an explicit width is used for both axes', async () => {
    const { open, q, host, flush } = await render();
    host.width.set('50rem');
    await open();
    expect(q('.tng-drawer')!.style.width).toBe('50rem');
    host.position.set('top');
    await flush();
    expect(q('.tng-drawer')!.style.height).toBe('50rem');
  });

  it('locks scroll while open and releases on close', async () => {
    const { open, host, flush } = await render();
    await open();
    expect(document.body.style.overflow).toBe('hidden');
    host.show.set(false);
    await flush();
    expect(document.body.style.overflow).toBe('');
    expect(host.log).toEqual(['opened', 'closed']);
  });

  it('focuses the first control inside and returns focus to the opener', async () => {
    const { open, host, flush } = await render();
    await open();
    expect(document.activeElement?.id).toBe('first');
    host.show.set(false);
    await flush();
    expect(document.activeElement?.id).toBe('opener');
  });

  it('the close button is labelled and closes', async () => {
    const { open, q, host, flush } = await render();
    await open();
    const b = q('.tng-drawer__close')!;
    expect(b.getAttribute('aria-label')).toBe('Shut');
    b.click();
    await flush();
    expect(host.show()).toBe(false);
  });

  it('closable false hides the button and blocks Escape and mask close', async () => {
    const { open, q, host, flush, esc } = await render();
    host.closable.set(false);
    await open();
    expect(q('.tng-drawer__close')).toBeNull();
    esc();
    q('.tng-drawer__mask')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.show()).toBe(true);
  });

  it('Escape closes; closeOnEscape false prevents it', async () => {
    const { open, host, flush, esc } = await render();
    host.closeOnEscape.set(false);
    await open();
    esc();
    await flush();
    expect(host.show()).toBe(true);
    host.closeOnEscape.set(true);
    await flush();
    esc();
    await flush();
    expect(host.show()).toBe(false);
  });

  it('the backdrop closes by default, but a press inside the panel does not', async () => {
    const { open, q, host, flush } = await render();
    await open();
    q('.tng-drawer')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.show()).toBe(true);
    q('.tng-drawer__mask')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.show()).toBe(false);
  });

  it('dismissableMask false keeps it open on a backdrop press', async () => {
    const { open, q, host, flush } = await render();
    host.mask.set(false);
    await open();
    q('.tng-drawer__mask')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.show()).toBe(true);
  });

  it('modal false: no aria-modal, no lock, no trap', async () => {
    const { open, q, host } = await render();
    host.modal.set(false);
    await open();
    expect(q('.tng-drawer')!.getAttribute('aria-modal')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(q('.tng-drawer__mask')!.classList.contains('tng-drawer__mask--modal')).toBe(false);
    (document.getElementById('done') as HTMLElement).focus();
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    q('.tng-drawer')!.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });

  it('modal traps Tab at the last control', async () => {
    const { open, q } = await render();
    await open();
    (document.getElementById('done') as HTMLElement).focus();
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    q('.tng-drawer')!.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement?.className).toContain('tng-drawer__close');
  });

  it('Escape closes only the top-most modal when a dialog is open over the drawer', async () => {
    const { open, host, flush, esc } = await render();
    await open();
    host.dlg.set(true);
    await flush();
    esc();
    await flush();
    expect(host.dlg()).toBe(false);
    expect(host.show()).toBe(true);
    esc();
    await flush();
    expect(host.show()).toBe(false);
  });

  it('drawer and dialog scroll locks nest', async () => {
    const { open, host, flush } = await render();
    await open();
    host.dlg.set(true);
    await flush();
    host.show.set(false);
    await flush();
    expect(document.body.style.overflow).toBe('hidden');
    host.dlg.set(false);
    await flush();
    expect(document.body.style.overflow).toBe('');
  });

  describe('negative cases', () => {
    it('rapid open/close ends clean', async () => {
      const { host, flush } = await render();
      for (let i = 0; i < 6; i++) {
        host.show.set(true);
        await flush();
        host.show.set(false);
        await flush();
      }
      expect(document.querySelectorAll('.tng-drawer__mask').length).toBe(0);
      expect(document.body.style.overflow).toBe('');
    });

    it('open and close in one turn leaves no mask and no lock', async () => {
      const { host, flush } = await render();
      host.show.set(true);
      host.show.set(false);
      await flush();
      expect(document.querySelectorAll('.tng-drawer__mask').length).toBe(0);
      expect(document.body.style.overflow).toBe('');
    });

    it('destroying while open cleans up the mask and the scroll lock', async () => {
      const { fx, open } = await render();
      await open();
      fx.destroy();
      expect(document.querySelectorAll('.tng-drawer__mask').length).toBe(0);
      expect(document.body.style.overflow).toBe('');
    });

    it('an unknown position string does not throw', async () => {
      const { open, host } = await render();
      host.position.set('diagonal' as never);
      await expect(open()).resolves.toBeUndefined();
    });

    it('an empty header and a removed opener do not throw on close', async () => {
      const { open, host, flush } = await render();
      host.header.set('');
      await open();
      document.getElementById('opener')!.remove();
      host.show.set(false);
      await flush();
      expect(host.show()).toBe(false);
    });
  });
});
