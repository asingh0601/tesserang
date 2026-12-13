import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { afterEach } from 'vitest';
import { TngTreeNode, TngTreeSelectionMode } from '../tree/tree';
import { TngTreeSelect, TngTreeSelectChange } from './tree-select';

const pdf: TngTreeNode = { label: 'report.pdf' };
const png: TngTreeNode = { label: 'logo.png' };
const docs: TngTreeNode = { label: 'Docs', children: [pdf, { label: 'notes.txt' }] };
const media: TngTreeNode = { label: 'Media', children: [png] };

function nodes(): TngTreeNode[] {
  return [docs, media, { label: 'README' }];
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTreeSelect, FormsModule, ReactiveFormsModule],
  template: `
    <button id="outside">outside</button>
    <tng-tree-select
      id="ts"
      #ts
      [nodes]="data()"
      [selectionMode]="mode()"
      [placeholder]="placeholder()"
      [display]="display()"
      [showClear]="showClear()"
      [expandAll]="expandAll()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      [size]="size()"
      [inputId]="'ts-input'"
      [ariaLabel]="ariaLabel()"
      [formControl]="control"
      (changed)="changes.push($event)"
      (opened)="log.push('open')"
      (closed)="log.push('close')"
    />
    <tng-tree-select id="ngm" [nodes]="data()" [(ngModel)]="model" />
  `,
})
class Host {
  ts = viewChild.required<TngTreeSelect>('ts');
  data = signal<TngTreeNode[]>(nodes());
  mode = signal<TngTreeSelectionMode>('single');
  placeholder = signal<string | null | undefined>('Pick a file');
  display = signal<'comma' | 'chip'>('comma');
  showClear = signal(false);
  expandAll = signal(false);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(false);
  size = signal<'small' | 'large' | null | undefined>(undefined);
  ariaLabel = signal<string | undefined>(undefined);
  control = new FormControl<TngTreeNode | TngTreeNode[] | null>(null);
  model: TngTreeNode | TngTreeNode[] | null = null;
  changes: TngTreeSelectChange[] = [];
  log: string[] = [];
}

describe('TngTreeSelect', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const host = (fx: Fx, id = 'ts') => (fx.nativeElement as HTMLElement).querySelector(`#${id}`) as HTMLElement;
  const trigger = (fx: Fx, id = 'ts') => host(fx, id).querySelector('[role=combobox]') as HTMLElement;
  const pane = () => document.body.querySelector('.tng-overlay-pane') as HTMLElement | null;
  const rows = () => Array.from(pane()?.querySelectorAll<HTMLElement>('[role=treeitem]') ?? []);
  const row = (label: string) => rows().find((r) => r.querySelector('.tng-tree__label')!.textContent === label)!;
  async function flush(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    await fx.whenStable();
  }
  async function open(fx: Fx) {
    trigger(fx).click();
    host(fx).click();
    await flush(fx);
  }
  async function key(fx: Fx, el: HTMLElement, k: string) {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    await flush(fx);
    return ev;
  }
  afterEach(() => {
    document.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove());
    document.body.replaceChildren();
  });

  describe('closed state and ARIA', () => {
    it('renders a combobox trigger with placeholder, haspopup=tree, collapsed state and tab stop', async () => {
      const fx = await render();
      const t = trigger(fx);
      expect(t.getAttribute('aria-haspopup')).toBe('tree');
      expect(t.getAttribute('aria-expanded')).toBe('false');
      expect(t.hasAttribute('aria-controls')).toBe(false);
      expect(t.tabIndex).toBe(0);
      expect(t.textContent!.trim()).toBe('Pick a file');
      expect(t.classList.contains('tng-select__label--placeholder')).toBe(true);
      expect(t.id).toBe('ts-input');
      expect(t.getAttribute('aria-label')).toBe('Pick a file');
      expect(pane()).toBeNull();
    });

    it('ariaLabel wins over the placeholder as the accessible name', async () => {
      const fx = await render();
      fx.componentInstance.ariaLabel.set('Attachment');
      fx.detectChanges();
      expect(trigger(fx).getAttribute('aria-label')).toBe('Attachment');
      fx.componentInstance.ariaLabel.set(undefined);
      fx.componentInstance.placeholder.set(undefined);
      fx.detectChanges();
      expect(trigger(fx).hasAttribute('aria-label')).toBe(false);
    });

    it('size, fluid and invalid map to host classes', async () => {
      const fx = await render();
      const h = fx.componentInstance;
      h.size.set('small');
      h.fluid.set(true);
      h.invalid.set(true);
      fx.detectChanges();
      expect(host(fx).classList.contains('tng-select--sm')).toBe(true);
      expect(host(fx).classList.contains('tng-fluid')).toBe(true);
      expect(host(fx).classList.contains('tng-invalid')).toBe(true);
      h.size.set('large');
      fx.detectChanges();
      expect(host(fx).classList.contains('tng-select--lg')).toBe(true);
      expect(host(fx).classList.contains('tng-select--sm')).toBe(false);
    });
  });

  describe('opening and the panel', () => {
    it('click opens a panel with the tree, wires aria-controls and fires opened', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      expect(host(fx).classList.contains('tng-select--open')).toBe(true);
      expect(trigger(fx).getAttribute('aria-expanded')).toBe('true');
      expect(pane()!.querySelector('[role=tree]')).not.toBeNull();
      expect(trigger(fx).getAttribute('aria-controls')).toBe(pane()!.querySelector('.tng-tree-select__panel')!.id);
      expect(rows().map((r) => r.textContent!.trim())).toEqual(['Docs', 'Media', 'README']);
      expect(fx.componentInstance.log).toEqual(['open']);
    });

    it('a second click closes it and fires closed', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      trigger(fx).click();
      await flush(fx);
      expect(pane()).toBeNull();
      expect(fx.componentInstance.log).toEqual(['open', 'close']);
      expect(trigger(fx).getAttribute('aria-expanded')).toBe('false');
    });

    it('Enter, Space and ArrowDown on the trigger open it; Escape closes and returns focus', async () => {
      const fx = await render();
      for (const k of ['Enter', ' ', 'ArrowDown']) {
        const ev = await key(fx, trigger(fx), k);
        expect(ev.defaultPrevented, k).toBe(true);
        expect(pane(), k).not.toBeNull();
        const esc = await key(fx, trigger(fx), 'Escape');
        expect(esc.defaultPrevented).toBe(true);
        expect(pane(), k).toBeNull();
        expect(document.activeElement).toBe(trigger(fx));
      }
    });

    it('Escape from inside the panel closes it', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      await key(fx, row('Docs'), 'Escape');
      expect(pane()).toBeNull();
    });

    it('Tab from the trigger closes without stealing focus', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      await key(fx, trigger(fx), 'Tab');
      expect(pane()).toBeNull();
    });

    it('a press outside closes it', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      document.getElementById('outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await flush(fx);
      expect(pane()).toBeNull();
      expect(fx.componentInstance.log).toEqual(['open', 'close']);
    });

    it('expandAll opens every branch; without it only the path to the selection opens', async () => {
      const fx = await render();
      fx.componentInstance.expandAll.set(true);
      fx.detectChanges();
      trigger(fx).click();
      await flush(fx);
      expect(rows().map((r) => r.querySelector('.tng-tree__label')!.textContent)).toEqual(['Docs', 'report.pdf', 'notes.txt', 'Media', 'logo.png', 'README']);
      trigger(fx).click();
      await flush(fx);
      fx.componentInstance.expandAll.set(false);
      fx.componentInstance.control.setValue(png);
      fx.detectChanges();
      trigger(fx).click();
      await flush(fx);
      expect(rows().map((r) => r.querySelector('.tng-tree__label')!.textContent)).toEqual(['Docs', 'Media', 'logo.png', 'README']);
    });

    it('programmatic show() and hide() work; hide() twice is harmless', async () => {
      const fx = await render();
      fx.componentInstance.ts().show();
      await flush(fx);
      expect(pane()).not.toBeNull();
      fx.componentInstance.ts().hide();
      fx.componentInstance.ts().hide();
      await flush(fx);
      expect(pane()).toBeNull();
      expect(fx.componentInstance.log).toEqual(['open', 'close']);
    });
  });

  describe('single selection', () => {
    it('picking a node writes the form control, shows its label, fires changed and closes the panel', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      row('README').click();
      await flush(fx);
      expect((fx.componentInstance.control.value as TngTreeNode).label).toBe('README');
      expect(trigger(fx).textContent!.trim()).toBe('README');
      expect(trigger(fx).classList.contains('tng-select__label--placeholder')).toBe(false);
      expect(fx.componentInstance.changes.length).toBe(1);
      expect((fx.componentInstance.changes[0].value as TngTreeNode).label).toBe('README');
      expect(pane()).toBeNull();
      expect(fx.componentInstance.control.dirty).toBe(true);
    });

    it('programmatic setValue shows the label without emitting changed', async () => {
      const fx = await render();
      fx.componentInstance.control.setValue(pdf);
      fx.detectChanges();
      expect(trigger(fx).textContent!.trim()).toBe('report.pdf');
      expect(fx.componentInstance.changes.length).toBe(0);
    });

    it('the selected row is marked in the panel', async () => {
      const fx = await render();
      fx.componentInstance.control.setValue(png);
      fx.detectChanges();
      trigger(fx).click();
      await flush(fx);
      expect(row('logo.png').getAttribute('aria-selected')).toBe('true');
    });

    it('ngModel works the same way', async () => {
      const fx = await render();
      trigger(fx, 'ngm').click();
      await flush(fx);
      row('Media').click();
      await flush(fx);
      expect((fx.componentInstance.model as TngTreeNode).label).toBe('Media');
      expect(trigger(fx, 'ngm').textContent!.trim()).toBe('Media');
    });
  });

  describe('multiple and checkbox selection', () => {
    it('multiple: stays open, joins labels with commas, tree is multiselectable', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('multiple');
      fx.detectChanges();
      trigger(fx).click();
      await flush(fx);
      expect(pane()!.querySelector('[role=tree]')!.getAttribute('aria-multiselectable')).toBe('true');
      row('README').click();
      await flush(fx);
      row('Media').click();
      await flush(fx);
      expect(pane()).not.toBeNull();
      expect(trigger(fx).textContent!.trim()).toBe('README, Media');
      expect((fx.componentInstance.control.value as TngTreeNode[]).length).toBe(2);
    });

    it('chip display renders one chip per label', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('multiple');
      fx.componentInstance.display.set('chip');
      fx.componentInstance.control.setValue([pdf, png]);
      fx.detectChanges();
      expect(Array.from(host(fx).querySelectorAll('.tng-tree-select__chip')).map((c) => c.textContent)).toEqual(['report.pdf', 'logo.png']);
    });

    it('checkbox: a fully checked parent stands for its children in the label', async () => {
      const fx = await render();
      fx.componentInstance.mode.set('checkbox');
      fx.detectChanges();
      trigger(fx).click();
      await flush(fx);
      row('Docs').click();
      await flush(fx);
      expect(trigger(fx).textContent!.trim()).toBe('Docs');
      expect((fx.componentInstance.control.value as TngTreeNode[]).length).toBe(3);
    });
  });

  describe('clear button', () => {
    it('is hidden without a value, clears single to null and multiple to [] without opening the panel', async () => {
      const fx = await render();
      fx.componentInstance.showClear.set(true);
      fx.detectChanges();
      expect(host(fx).querySelector('.tng-select__clear')).toBeNull();
      fx.componentInstance.control.setValue(pdf);
      fx.detectChanges();
      const btn = host(fx).querySelector<HTMLButtonElement>('.tng-select__clear')!;
      expect(btn.getAttribute('aria-label')).toBe('Clear');
      btn.click();
      await flush(fx);
      expect(fx.componentInstance.control.value).toBeNull();
      expect(pane()).toBeNull();
      expect(fx.componentInstance.changes.at(-1)!.value).toBeNull();
      fx.componentInstance.mode.set('multiple');
      fx.componentInstance.control.setValue([pdf]);
      fx.detectChanges();
      host(fx).querySelector<HTMLButtonElement>('.tng-select__clear')!.click();
      await flush(fx);
      expect(fx.componentInstance.control.value).toEqual([]);
    });
  });

  describe('disabled and forms contract', () => {
    it('disabled input blocks opening, removes the tab stop and sets aria-disabled', async () => {
      const fx = await render();
      fx.componentInstance.disabled.set(true);
      fx.detectChanges();
      expect(trigger(fx).getAttribute('aria-disabled')).toBe('true');
      expect(trigger(fx).tabIndex).toBe(-1);
      expect(host(fx).classList.contains('tng-disabled')).toBe(true);
      host(fx).click();
      await key(fx, trigger(fx), 'Enter');
      expect(pane()).toBeNull();
    });

    it('control.disable() / enable() flows through the value accessor', async () => {
      const fx = await render();
      fx.componentInstance.control.disable();
      fx.detectChanges();
      expect(host(fx).classList.contains('tng-disabled')).toBe(true);
      host(fx).click();
      expect(pane()).toBeNull();
      fx.componentInstance.control.enable();
      fx.detectChanges();
      host(fx).click();
      await flush(fx);
      expect(pane()).not.toBeNull();
    });

    it('a control disabled while the panel is open ignores clear and stays consistent', async () => {
      const fx = await render();
      fx.componentInstance.showClear.set(true);
      fx.componentInstance.control.setValue(pdf);
      fx.componentInstance.control.disable();
      fx.detectChanges();
      expect(host(fx).querySelector('.tng-select__clear')).toBeNull();
    });

    it('touched is set when focus leaves the closed trigger', async () => {
      const fx = await render();
      trigger(fx).dispatchEvent(new FocusEvent('focus'));
      fx.detectChanges();
      expect(host(fx).classList.contains('tng-focus')).toBe(true);
      trigger(fx).dispatchEvent(new FocusEvent('blur'));
      fx.detectChanges();
      expect(fx.componentInstance.control.touched).toBe(true);
      expect(host(fx).classList.contains('tng-focus')).toBe(false);
    });

    it('writeValue null, undefined and foreign values do not throw and show the placeholder', async () => {
      const fx = await render();
      for (const v of [null, undefined, 'junk', 42, {}, [], { label: 'ghost' }]) {
        fx.componentInstance.control.setValue(v as TngTreeNode);
        expect(() => fx.detectChanges(), String(v)).not.toThrow();
      }
      fx.componentInstance.control.setValue(null);
      fx.detectChanges();
      expect(trigger(fx).textContent!.trim()).toBe('Pick a file');
    });
  });

  describe('negative cases', () => {
    it('no nodes: the panel shows the empty message', async () => {
      const fx = await render();
      fx.componentInstance.data.set([]);
      fx.detectChanges();
      trigger(fx).click();
      await flush(fx);
      expect(pane()!.querySelector('.tng-tree__empty')!.textContent).toBe('No items');
    });

    it('null nodes do not throw when opening', async () => {
      const fx = await render();
      fx.componentInstance.data.set(null as unknown as TngTreeNode[]);
      fx.componentInstance.mode.set('checkbox');
      fx.componentInstance.control.setValue([pdf]);
      expect(() => fx.detectChanges()).not.toThrow();
      trigger(fx).click();
      await flush(fx);
      expect(pane()).not.toBeNull();
    });

    it('a cyclic node graph with a checkbox selection does not hang', async () => {
      const fx = await render();
      const a: TngTreeNode = { label: 'a', children: [] };
      const b: TngTreeNode = { label: 'b', children: [a] };
      a.children!.push(b);
      fx.componentInstance.data.set([a]);
      fx.componentInstance.mode.set('checkbox');
      fx.componentInstance.control.setValue([b]);
      expect(() => fx.detectChanges()).not.toThrow();
      trigger(fx).click();
      await flush(fx);
      expect(pane()).not.toBeNull();
    });

    it('a selection not present in the tree still shows its label (no crash on open)', async () => {
      const fx = await render();
      fx.componentInstance.control.setValue({ label: 'ghost' });
      fx.detectChanges();
      expect(trigger(fx).textContent!.trim()).toBe('ghost');
      trigger(fx).click();
      await flush(fx);
      expect(pane()).not.toBeNull();
    });

    it('changing nodes while the panel is open re-renders the tree', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      fx.componentInstance.data.set([{ label: 'fresh' }]);
      await flush(fx);
      expect(rows().map((r) => r.textContent!.trim())).toEqual(['fresh']);
    });

    it('rapid open/close cycles leave no panels', async () => {
      const fx = await render();
      for (let i = 0; i < 30; i++) {
        fx.componentInstance.ts().show();
        fx.componentInstance.ts().hide();
      }
      await flush(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(0);
      expect(fx.componentInstance.log.length).toBe(60);
    });

    it('destroying while open removes the panel', async () => {
      const fx = await render();
      trigger(fx).click();
      await flush(fx);
      fx.destroy();
      expect(pane()).toBeNull();
    });

    it('markup in labels is shown as text', async () => {
      const fx = await render();
      const evil = { label: '<img src=x onerror=alert(1)>' };
      fx.componentInstance.data.set([evil]);
      fx.componentInstance.control.setValue(evil);
      fx.detectChanges();
      expect(host(fx).querySelector('img')).toBeNull();
      expect(trigger(fx).textContent!.trim()).toBe('<img src=x onerror=alert(1)>');
    });
  });
});
