import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, NgModel, ReactiveFormsModule } from '@angular/forms';
import { TngCascadeSelect, TngCascadeSelectChange } from './cascade-select';

const TREE = [
  {
    name: 'Spain',
    children: [
      { name: 'Madrid', code: 'MAD' },
      { name: 'Bilbao', code: 'BIL', disabled: true },
      { name: 'Cadiz', code: 'CAD' },
    ],
  },
  { name: 'France', children: [{ name: 'Paris', code: 'PAR' }] },
  { name: 'Monaco', code: 'MC' },
  { name: 'Nowhere', children: [] },
  { name: 'Atlantis', code: 'ATL', disabled: true },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngCascadeSelect, FormsModule, ReactiveFormsModule],
  template: `
    <tng-cascade-select
      id="cs"
      [(ngModel)]="picked"
      [options]="options()"
      optionLabel="name"
      [optionValue]="optionValue()"
      [dataKey]="dataKey()"
      [placeholder]="placeholder()"
      [showClear]="clear()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      [size]="size()"
      [tabindex]="tab()"
      clearLabel="Reset"
      ariaLabel="Place"
      inputId="placeBox"
      (changed)="changes.push($event)"
      (opened)="opened = opened + 1"
      (closed)="closed = closed + 1"
    />
    <tng-cascade-select id="rf" [formControl]="control" [options]="options()" optionLabel="name" optionValue="code" />
  `,
})
class Host {
  picked: unknown = null;
  options = signal<readonly unknown[] | null | undefined>(TREE);
  optionValue = signal<string | null>('code');
  dataKey = signal<string | null>(null);
  placeholder = signal('Choose');
  clear = signal(false);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(false);
  size = signal<'small' | 'large' | null>(null);
  tab = signal<number | string>(0);
  changes: TngCascadeSelectChange[] = [];
  opened = 0;
  closed = 0;
  control = new FormControl<unknown>('PAR');
}

describe('TngCascadeSelect', () => {
  beforeEach(() => {
    // jsdom has no scrollIntoView
    Element.prototype.scrollIntoView = () => undefined;
  });
  afterEach(() => {
    document.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove());
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const root = (fx: Fx, id = 'cs') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const trigger = (fx: Fx, id = 'cs') => root(fx, id).querySelector('.tng-select__label') as HTMLElement;
  const cols = () => Array.from(document.querySelectorAll<HTMLElement>('.tng-overlay-pane ul.tng-cascade-select__col'));
  const colTexts = (c: number) => Array.from(cols()[c]?.querySelectorAll('li') ?? []).map((l) => l.textContent!.trim());
  const cell = (c: number, i: number) => cols()[c].querySelectorAll<HTMLElement>('li')[i];
  async function settle(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
  }
  async function key(fx: Fx, k: string, id = 'cs') {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    trigger(fx, id).dispatchEvent(ev);
    await settle(fx);
    return ev;
  }
  async function open(fx: Fx, id = 'cs') {
    root(fx, id).click();
    await settle(fx);
  }
  async function set(fx: Fx, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    await settle(fx);
  }
  async function click(fx: Fx, c: number, i: number) {
    cell(c, i).click();
    await settle(fx);
  }

  it('renders a closed combobox with the placeholder, name, id and tab stop', async () => {
    const fx = await render();
    const t = trigger(fx);
    expect(t.getAttribute('role')).toBe('combobox');
    expect(t.getAttribute('aria-haspopup')).toBe('listbox');
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(t.getAttribute('aria-label')).toBe('Place');
    expect(t.id).toBe('placeBox');
    expect(t.getAttribute('tabindex')).toBe('0');
    expect(t.textContent!.trim()).toBe('Choose');
    expect(t.classList.contains('tng-select__label--placeholder')).toBe(true);
    expect(cols().length).toBe(0);
  });

  it('the accessible name falls back to the placeholder', async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.Default,
      imports: [TngCascadeSelect],
      template: `<tng-cascade-select [options]="[]" placeholder="Pick one" />`,
    })
    class NoLabel {}
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [NoLabel] });
    const f = TestBed.createComponent(NoLabel);
    f.detectChanges();
    expect(f.nativeElement.querySelector('[role="combobox"]').getAttribute('aria-label')).toBe('Pick one');
  });

  it('clicking opens the first column, emits opened and links aria-controls to the panel', async () => {
    const fx = await render();
    await open(fx);
    expect(fx.componentInstance.opened).toBe(1);
    expect(colTexts(0)).toEqual(['Spain', 'France', 'Monaco', 'Nowhere', 'Atlantis']);
    expect(trigger(fx).getAttribute('aria-expanded')).toBe('true');
    const panel = document.querySelector('.tng-cascade-select__panel')!;
    expect(trigger(fx).getAttribute('aria-controls')).toBe(panel.id);
    expect(root(fx).classList.contains('tng-select--open')).toBe(true);
    expect(cols()[0].getAttribute('role')).toBe('listbox');
  });

  it('clicking the host again closes it and emits closed', async () => {
    const fx = await render();
    await open(fx);
    await open(fx);
    expect(cols().length).toBe(0);
    expect(fx.componentInstance.closed).toBe(1);
    expect(trigger(fx).getAttribute('aria-expanded')).toBe('false');
  });

  it('the first enabled option is active on open', async () => {
    const fx = await render();
    await open(fx);
    expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 0).id);
    expect(cell(0, 0).classList.contains('tng-focus')).toBe(true);
  });

  it('branch cells carry aria-haspopup and aria-expanded, leaves do not', async () => {
    const fx = await render();
    await open(fx);
    expect(cell(0, 0).getAttribute('aria-haspopup')).toBe('listbox');
    expect(cell(0, 0).getAttribute('aria-expanded')).toBe('false');
    expect(cell(0, 2).hasAttribute('aria-haspopup')).toBe(false);
    expect(cell(0, 2).hasAttribute('aria-expanded')).toBe(false);
    await click(fx, 0, 0);
    expect(cell(0, 0).getAttribute('aria-expanded')).toBe('true');
  });

  it('an option with an empty children array is a leaf', async () => {
    const fx = await render();
    await open(fx);
    expect(cell(0, 3).hasAttribute('aria-haspopup')).toBe(false);
  });

  it('clicking a branch opens its children in a new column; another branch replaces them', async () => {
    const fx = await render();
    await open(fx);
    await click(fx, 0, 0);
    expect(cols().length).toBe(2);
    expect(colTexts(1)).toEqual(['Madrid', 'Bilbao', 'Cadiz']);
    await click(fx, 0, 1);
    expect(cols().length).toBe(2);
    expect(colTexts(1)).toEqual(['Paris']);
  });

  it('hovering a branch opens it, hovering a leaf closes deeper columns', async () => {
    const fx = await render();
    await open(fx);
    cell(0, 0).dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(cols().length).toBe(2);
    cell(0, 2).dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(cols().length).toBe(1);
  });

  it('hovering a disabled option does nothing', async () => {
    const fx = await render();
    await open(fx);
    cell(0, 4).dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(cell(0, 4).classList.contains('tng-focus')).toBe(false);
  });

  it('clicking a leaf picks its value, emits changed with the option, shows the label and closes', async () => {
    const fx = await render();
    await open(fx);
    await click(fx, 0, 0);
    await click(fx, 1, 0);
    expect(fx.componentInstance.picked).toBe('MAD');
    expect(fx.componentInstance.changes.length).toBe(1);
    expect(fx.componentInstance.changes[0].value).toBe('MAD');
    expect((fx.componentInstance.changes[0].option as { name: string }).name).toBe('Madrid');
    expect(trigger(fx).textContent!.trim()).toBe('Madrid');
    expect(trigger(fx).classList.contains('tng-select__label--placeholder')).toBe(false);
    expect(cols().length).toBe(0);
    expect(fx.componentInstance.closed).toBe(1);
  });

  it('a leaf at the first level can be picked directly', async () => {
    const fx = await render();
    await open(fx);
    await click(fx, 0, 2);
    expect(fx.componentInstance.picked).toBe('MC');
  });

  it('disabled cells have aria-disabled and cannot be clicked', async () => {
    const fx = await render();
    await open(fx);
    expect(cell(0, 4).getAttribute('aria-disabled')).toBe('true');
    expect(cell(0, 4).classList.contains('tng-disabled')).toBe(true);
    await click(fx, 0, 4);
    expect(fx.componentInstance.picked).toBeNull();
    expect(cols().length).toBe(1);
    await click(fx, 0, 0);
    await click(fx, 1, 1);
    expect(fx.componentInstance.picked).toBeNull();
    expect(cols().length).toBe(2);
  });

  it('the selected leaf is marked aria-selected when reopened', async () => {
    const fx = await render();
    await open(fx);
    await click(fx, 0, 0);
    await click(fx, 1, 2);
    await open(fx);
    await click(fx, 0, 0);
    expect(cell(1, 2).getAttribute('aria-selected')).toBe('true');
    expect(cell(1, 0).getAttribute('aria-selected')).toBe('false');
  });

  describe('keyboard', () => {
    it('ArrowDown, ArrowUp, Enter and Space on the closed control open it and prevent the default', async () => {
      for (const k of ['ArrowDown', 'ArrowUp', 'Enter', ' ']) {
        const fx = await render();
        expect((await key(fx, k)).defaultPrevented, k).toBe(true);
        expect(cols().length, k).toBe(1);
        fx.destroy();
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [Host] });
      }
    });

    it('other keys on the closed control do nothing', async () => {
      const fx = await render();
      expect((await key(fx, 'a')).defaultPrevented).toBe(false);
      expect((await key(fx, 'Escape')).defaultPrevented).toBe(false);
      expect(cols().length).toBe(0);
    });

    it('ArrowDown and ArrowUp move through enabled options and skip disabled ones, stopping at the ends', async () => {
      const fx = await render();
      await key(fx, 'ArrowDown');
      await key(fx, 'ArrowDown');
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 1).id);
      await key(fx, 'ArrowDown');
      await key(fx, 'ArrowDown');
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 3).id);
      await key(fx, 'ArrowDown');
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 3).id);
      await key(fx, 'ArrowUp');
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 2).id);
    });

    it('Home and End jump to the first and last enabled option', async () => {
      const fx = await render();
      await key(fx, 'Enter');
      await key(fx, 'End');
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 3).id);
      await key(fx, 'Home');
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 0).id);
    });

    it('ArrowRight opens a branch and moves into its first enabled child; ArrowLeft goes back to the parent', async () => {
      const fx = await render();
      await key(fx, 'Enter');
      await key(fx, 'ArrowRight');
      expect(cols().length).toBe(2);
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(1, 0).id);
      await key(fx, 'ArrowDown');
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(1, 2).id);
      await key(fx, 'ArrowLeft');
      expect(cols().length).toBe(1);
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 0).id);
    });

    it('ArrowRight on a leaf and ArrowLeft in the first column do nothing', async () => {
      const fx = await render();
      await key(fx, 'Enter');
      await key(fx, 'ArrowDown');
      await key(fx, 'ArrowDown');
      await key(fx, 'ArrowRight');
      expect(cols().length).toBe(1);
      await key(fx, 'ArrowLeft');
      expect(cols().length).toBe(1);
      expect(trigger(fx).getAttribute('aria-activedescendant')).toBe(cell(0, 2).id);
    });

    it('Enter on a branch opens it; Enter on a leaf picks it', async () => {
      const fx = await render();
      await key(fx, 'Enter');
      await key(fx, 'Enter');
      expect(cols().length).toBe(2);
      await key(fx, 'ArrowDown');
      await key(fx, 'Enter');
      expect(fx.componentInstance.picked).toBe('CAD');
      expect(cols().length).toBe(0);
    });

    it('Space behaves like Enter inside the open list', async () => {
      const fx = await render();
      await key(fx, 'Enter');
      await key(fx, 'ArrowDown');
      await key(fx, 'ArrowDown');
      await key(fx, ' ');
      expect(fx.componentInstance.picked).toBe('MC');
    });

    it('Escape closes and returns focus to the trigger', async () => {
      const fx = await render();
      await key(fx, 'Enter');
      expect((await key(fx, 'Escape')).defaultPrevented).toBe(true);
      expect(cols().length).toBe(0);
      expect(document.activeElement).toBe(trigger(fx));
    });

    it('Tab closes the list without trapping focus', async () => {
      const fx = await render();
      await key(fx, 'Enter');
      expect((await key(fx, 'Tab')).defaultPrevented).toBe(false);
      expect(cols().length).toBe(0);
    });

    it('keys on a disabled control do nothing', async () => {
      const fx = await render();
      await set(fx, (h) => h.disabled.set(true));
      await key(fx, 'Enter');
      expect(cols().length).toBe(0);
    });

    it('arrow keys with an empty option list do not throw', async () => {
      const fx = await render();
      await set(fx, (h) => h.options.set([]));
      await key(fx, 'Enter');
      for (const k of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Enter']) await key(fx, k);
      expect(fx.componentInstance.picked).toBeNull();
    });
  });

  describe('state and inputs', () => {
    it('size, invalid, fluid and disabled map to classes and aria', async () => {
      const fx = await render();
      await set(fx, (h) => {
        h.size.set('small');
        h.invalid.set(true);
        h.fluid.set(true);
        h.disabled.set(true);
      });
      const r = root(fx);
      expect(['tng-select--sm', 'tng-invalid', 'tng-fluid', 'tng-disabled'].every((c) => r.classList.contains(c))).toBe(true);
      expect(trigger(fx).getAttribute('aria-disabled')).toBe('true');
      expect(trigger(fx).getAttribute('tabindex')).toBe('-1');
      await set(fx, (h) => h.size.set('large'));
      expect(r.classList.contains('tng-select--lg')).toBe(true);
    });

    it('a disabled control does not open on click', async () => {
      const fx = await render();
      await set(fx, (h) => h.disabled.set(true));
      await open(fx);
      expect(cols().length).toBe(0);
      expect(fx.componentInstance.opened).toBe(0);
    });

    it('tabindex input is applied (numeric strings too)', async () => {
      const fx = await render();
      await set(fx, (h) => h.tab.set('3'));
      expect(trigger(fx).getAttribute('tabindex')).toBe('3');
    });

    it('showClear shows a labelled button only with a selection, and clears without opening', async () => {
      const fx = await render();
      await set(fx, (h) => h.clear.set(true));
      expect(root(fx).querySelector('.tng-select__clear')).toBeNull();
      await open(fx);
      await click(fx, 0, 2);
      const btn = root(fx).querySelector('.tng-select__clear') as HTMLButtonElement;
      expect(btn.getAttribute('aria-label')).toBe('Reset');
      btn.click();
      await settle(fx);
      expect(fx.componentInstance.picked).toBeNull();
      expect(fx.componentInstance.changes.at(-1)).toMatchObject({ value: null, option: null });
      expect(cols().length).toBe(0);
      expect(trigger(fx).textContent!.trim()).toBe('Choose');
    });

    it('changing options while open does not throw and shows the new first column', async () => {
      const fx = await render();
      await open(fx);
      await set(fx, (h) => h.options.set([{ name: 'Only', code: 'O' }]));
      expect(colTexts(0)).toEqual(['Only']);
    });

    it('null and undefined options give an empty list', async () => {
      const fx = await render();
      await set(fx, (h) => h.options.set(null));
      await open(fx);
      expect(colTexts(0)).toEqual([]);
      await set(fx, (h) => h.options.set(undefined));
      expect(colTexts(0)).toEqual([]);
    });

    it('a value that matches no option shows the placeholder', async () => {
      const fx = await render();
      fx.componentInstance.picked = 'NOPE';
      await settle(fx);
      await settle(fx);
      expect(trigger(fx).textContent!.trim()).toBe('Choose');
    });

    it('a branch value is never shown as the label, and whole-object values match by dataKey', async () => {
      @Component({
        changeDetection: ChangeDetectionStrategy.Default,
        imports: [TngCascadeSelect, ReactiveFormsModule],
        template: `<tng-cascade-select [formControl]="c" [options]="tree" optionLabel="name" [dataKey]="key()" />`,
      })
      class Objects {
        tree = TREE;
        key = signal<string | null>(null);
        c = new FormControl<unknown>(TREE[0]);
      }
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [Objects] });
      const f = TestBed.createComponent(Objects);
      f.detectChanges();
      await f.whenStable();
      const label = () => (f.nativeElement.querySelector('.tng-select__label') as HTMLElement).textContent!.trim();
      expect(label()).toBe('');
      f.componentInstance.c.setValue({ name: 'x', code: 'PAR' });
      f.detectChanges();
      expect(label()).toBe('');
      f.componentInstance.key.set('code');
      f.detectChanges();
      expect(label()).toBe('Paris');
      f.componentInstance.c.setValue(TREE[2]);
      f.detectChanges();
      expect(label()).toBe('Monaco');
    });

    it('a tree whose branch has no label field still renders the placeholder', async () => {
      const a: Record<string, unknown> = { name: 'A' };
      a['children'] = [{ name: 'leaf', code: 'L' }];
      const fx = await render();
      await set(fx, (h) => h.options.set([a]));
      expect(trigger(fx).textContent!.trim()).toBe('Choose');
    });

    it('rapid open and close cycles leave no stray panels', async () => {
      const fx = await render();
      for (let i = 0; i < 8; i++) await open(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(0);
      await open(fx);
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
    });

    it('a pointerdown outside closes it, inside keeps it open', async () => {
      const fx = await render();
      await open(fx);
      cell(0, 0).dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await settle(fx);
      expect(cols().length).toBe(1);
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await settle(fx);
      expect(cols().length).toBe(0);
      expect(fx.componentInstance.closed).toBe(1);
    });

    it('destroying while open removes the panel and does not throw', async () => {
      const fx = await render();
      await open(fx);
      expect(() => fx.destroy()).not.toThrow();
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(0);
    });

    it('show() and hide() work from code; show() on a disabled control is ignored', async () => {
      const fx = await render();
      const cmp = fx.debugElement.children[0].componentInstance as TngCascadeSelect;
      cmp.show();
      await settle(fx);
      expect(cols().length).toBe(1);
      cmp.show();
      expect(fx.componentInstance.opened).toBe(1);
      cmp.hide();
      await settle(fx);
      expect(cols().length).toBe(0);
      cmp.hide();
      await set(fx, (h) => h.disabled.set(true));
      cmp.show();
      expect(cols().length).toBe(0);
    });

    it('blur marks ngModel touched, but not while the list is open', async () => {
      const fx = await render();
      const model = fx.debugElement.children[0].injector.get(NgModel);
      await open(fx);
      trigger(fx).dispatchEvent(new Event('blur'));
      expect(model.touched).toBe(false);
      await open(fx);
      trigger(fx).dispatchEvent(new Event('blur'));
      expect(model.touched).toBe(true);
    });
  });

  describe('ControlValueAccessor (reactive forms)', () => {
    it('shows the label of the initial value and follows setValue and reset', async () => {
      const fx = await render();
      expect(trigger(fx, 'rf').textContent!.trim()).toBe('Paris');
      fx.componentInstance.control.setValue('CAD');
      await settle(fx);
      expect(trigger(fx, 'rf').textContent!.trim()).toBe('Cadiz');
      fx.componentInstance.control.setValue(null);
      await settle(fx);
      expect(trigger(fx, 'rf').textContent!.trim()).toBe('');
    });

    it('picking writes to the control and marks it dirty', async () => {
      const fx = await render();
      await open(fx, 'rf');
      await click(fx, 0, 1);
      await click(fx, 1, 0);
      expect(fx.componentInstance.control.value).toBe('PAR');
      await open(fx, 'rf');
      await click(fx, 0, 2);
      expect(fx.componentInstance.control.value).toBe('MC');
      expect(fx.componentInstance.control.dirty).toBe(true);
    });

    it('disable() blocks opening, enable() restores it', async () => {
      const fx = await render();
      fx.componentInstance.control.disable();
      await settle(fx);
      expect(root(fx, 'rf').classList.contains('tng-disabled')).toBe(true);
      await open(fx, 'rf');
      expect(cols().length).toBe(0);
      fx.componentInstance.control.enable();
      await settle(fx);
      await open(fx, 'rf');
      expect(cols().length).toBe(1);
    });

    it('closing marks the control touched', async () => {
      const fx = await render();
      expect(fx.componentInstance.control.touched).toBe(false);
      await open(fx, 'rf');
      await key(fx, 'Tab', 'rf');
      expect(fx.componentInstance.control.touched).toBe(true);
    });
  });
});
