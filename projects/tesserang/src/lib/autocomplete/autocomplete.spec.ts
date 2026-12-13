import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, NgModel, ReactiveFormsModule } from '@angular/forms';
import { TngAutocomplete, TngAutocompleteSearch } from './autocomplete';

interface City {
  name: string;
  code: string;
}
const CITIES: City[] = [
  { name: 'Paris', code: 'PAR' },
  { name: 'Parma', code: 'PMF' },
  { name: 'Pretoria', code: 'PRY' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAutocomplete, FormsModule, ReactiveFormsModule],
  template: `
    <tng-autocomplete
      id="ac"
      [(ngModel)]="picked"
      [suggestions]="suggestions()"
      [field]="field()"
      [minLength]="minLength()"
      [delay]="delay()"
      [dropdown]="dropdown()"
      [forceSelection]="force()"
      [loading]="loading()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      [emptyMessage]="empty()"
      placeholder="City"
      ariaLabel="City search"
      inputId="cityBox"
      (search)="searches.push($event)"
      (selected)="selected.push($event)"
      (cleared)="cleared = cleared + 1"
    />
    <tng-autocomplete id="rf" [formControl]="control" [suggestions]="['a', 'b']" [delay]="0" />
  `,
})
class Host {
  picked: unknown = null;
  suggestions = signal<readonly unknown[] | null | undefined>(CITIES);
  field = signal<string | null>('name');
  minLength = signal<number | string>(1);
  delay = signal<number | string>(0);
  dropdown = signal(false);
  force = signal(false);
  loading = signal(false);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(false);
  empty = signal('No results found');
  searches: TngAutocompleteSearch[] = [];
  selected: unknown[] = [];
  cleared = 0;
  control = new FormControl<unknown>('a');
}

describe('TngAutocomplete', () => {
  afterEach(() => {
    vi.useRealTimers();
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
  const root = (fx: Fx, id = 'ac') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const box = (fx: Fx, id = 'ac') => root(fx, id).querySelector('input') as HTMLInputElement;
  const opts = () => Array.from(document.querySelectorAll<HTMLElement>('.tng-overlay-pane .tng-list-panel__option'));
  const optTexts = () => opts().map((o) => o.textContent!.trim());
  const emptyText = () => document.querySelector('.tng-overlay-pane .tng-list-panel__empty')?.textContent?.trim() ?? null;
  const sleep = (ms = 5) => new Promise((r) => setTimeout(r, ms));
  async function settle(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
  }
  async function type(fx: Fx, text: string, id = 'ac') {
    const el = box(fx, id);
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep();
    await settle(fx);
  }
  async function key(fx: Fx, k: string, id = 'ac') {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    box(fx, id).dispatchEvent(ev);
    await settle(fx);
    return ev;
  }
  async function set(fx: Fx, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    await settle(fx);
  }

  it('renders a combobox input with placeholder, id and accessible name, closed', async () => {
    const fx = await render();
    expect(box(fx).getAttribute('role')).toBe('combobox');
    expect(box(fx).getAttribute('aria-autocomplete')).toBe('list');
    expect(box(fx).getAttribute('aria-expanded')).toBe('false');
    expect(box(fx).getAttribute('aria-label')).toBe('City search');
    expect(box(fx).getAttribute('placeholder')).toBe('City');
    expect(box(fx).id).toBe('cityBox');
    expect(box(fx).getAttribute('autocomplete')).toBe('off');
    expect(box(fx).hasAttribute('aria-controls')).toBe(false);
    expect(opts().length).toBe(0);
  });

  it('typing emits search with the query and opens the list of the suggestions', async () => {
    const fx = await render();
    await type(fx, 'Par');
    expect(fx.componentInstance.searches.map((s) => s.query)).toEqual(['Par']);
    expect(fx.componentInstance.searches[0].originalEvent).toBeDefined();
    expect(optTexts()).toEqual(['Paris', 'Parma', 'Pretoria']);
    expect(box(fx).getAttribute('aria-expanded')).toBe('true');
    const list = document.querySelector('.tng-overlay-pane [role="listbox"]')!;
    expect(box(fx).getAttribute('aria-controls')).toBe(list.id);
  });

  it('options have unique ids, role option and the first is active (aria-activedescendant)', async () => {
    const fx = await render();
    await type(fx, 'P');
    const ids = opts().map((o) => o.id);
    expect(new Set(ids).size).toBe(3);
    expect(opts().every((o) => o.getAttribute('role') === 'option')).toBe(true);
    expect(box(fx).getAttribute('aria-activedescendant')).toBe(ids[0]);
    expect(opts()[0].getAttribute('aria-selected')).toBe('true');
    expect(opts()[1].getAttribute('aria-selected')).toBe('false');
  });

  it('ArrowDown and ArrowUp move the active option and wrap around', async () => {
    const fx = await render();
    await type(fx, 'P');
    await key(fx, 'ArrowDown');
    expect(box(fx).getAttribute('aria-activedescendant')).toBe(opts()[1].id);
    await key(fx, 'ArrowDown');
    await key(fx, 'ArrowDown');
    expect(box(fx).getAttribute('aria-activedescendant')).toBe(opts()[0].id);
    await key(fx, 'ArrowUp');
    expect(box(fx).getAttribute('aria-activedescendant')).toBe(opts()[2].id);
  });

  it('arrow keys prevent the default so the caret does not move', async () => {
    const fx = await render();
    await type(fx, 'P');
    expect((await key(fx, 'ArrowDown')).defaultPrevented).toBe(true);
    expect((await key(fx, 'ArrowUp')).defaultPrevented).toBe(true);
  });

  it('Enter picks the active option, writes the model, emits selected and closes', async () => {
    const fx = await render();
    await type(fx, 'P');
    await key(fx, 'ArrowDown');
    await key(fx, 'Enter');
    expect(fx.componentInstance.picked).toBe(CITIES[1]);
    expect(fx.componentInstance.selected).toEqual([CITIES[1]]);
    expect(box(fx).value).toBe('Parma');
    expect(opts().length).toBe(0);
    expect(box(fx).getAttribute('aria-expanded')).toBe('false');
  });

  it('Enter with the list closed does nothing special (no preventDefault)', async () => {
    const fx = await render();
    expect((await key(fx, 'Enter')).defaultPrevented).toBe(false);
    expect(fx.componentInstance.selected).toEqual([]);
  });

  it('clicking an option picks it', async () => {
    const fx = await render();
    await type(fx, 'P');
    opts()[2].click();
    await settle(fx);
    expect(fx.componentInstance.picked).toBe(CITIES[2]);
    expect(box(fx).value).toBe('Pretoria');
  });

  it('hovering an option makes it active', async () => {
    const fx = await render();
    await type(fx, 'P');
    opts()[2].dispatchEvent(new MouseEvent('mouseenter'));
    await settle(fx);
    expect(box(fx).getAttribute('aria-activedescendant')).toBe(opts()[2].id);
  });

  it('Escape closes the list and prevents the default; Tab closes it too', async () => {
    const fx = await render();
    await type(fx, 'P');
    expect((await key(fx, 'Escape')).defaultPrevented).toBe(true);
    expect(opts().length).toBe(0);
    await type(fx, 'Pa');
    await key(fx, 'Tab');
    expect(opts().length).toBe(0);
  });

  it('Escape with the list closed does not preventDefault (lets a dialog handle it)', async () => {
    const fx = await render();
    expect((await key(fx, 'Escape')).defaultPrevented).toBe(false);
  });

  it('a click outside the component closes the list', async () => {
    const fx = await render();
    await type(fx, 'P');
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await settle(fx);
    expect(opts().length).toBe(0);
  });

  it('a pointerdown inside the panel keeps it open', async () => {
    const fx = await render();
    await type(fx, 'P');
    opts()[0].dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await settle(fx);
    expect(opts().length).toBe(3);
  });

  it('displays object suggestions by field and falls back to label or the value itself', async () => {
    const fx = await render();
    await set(fx, (h) => {
      h.field.set(null);
      h.suggestions.set([{ label: 'L1' }, 'plain', 7]);
    });
    await type(fx, 'x');
    expect(optTexts()).toEqual(['L1', 'plain', '7']);
  });

  it('a dotted field path works', async () => {
    const fx = await render();
    await set(fx, (h) => {
      h.field.set('a.b');
      h.suggestions.set([{ a: { b: 'deep' } }, { a: null }]);
    });
    await type(fx, 'x');
    expect(optTexts()).toEqual(['deep', '']);
  });

  it('shows the empty message when there are no suggestions, and null or undefined suggestions do not throw', async () => {
    const fx = await render();
    await set(fx, (h) => h.suggestions.set([]));
    await type(fx, 'zzz');
    expect(opts().length).toBe(0);
    expect(emptyText()).toBe('No results found');
    expect(box(fx).getAttribute('aria-activedescendant')).toBeNull();
    await set(fx, (h) => h.empty.set('Nada'));
    expect(emptyText()).toBe('Nada');
    await set(fx, (h) => h.suggestions.set(null));
    expect(emptyText()).toBe('Nada');
    await set(fx, (h) => h.suggestions.set(undefined));
    expect(emptyText()).toBe('Nada');
  });

  it('keys with no suggestions do not throw', async () => {
    const fx = await render();
    await set(fx, (h) => h.suggestions.set([]));
    await type(fx, 'q');
    await key(fx, 'ArrowDown');
    await key(fx, 'ArrowUp');
    await key(fx, 'Enter');
    expect(fx.componentInstance.selected).toEqual([]);
  });

  it('suggestions that arrive later update the open list', async () => {
    const fx = await render();
    await set(fx, (h) => h.suggestions.set([]));
    await type(fx, 'P');
    await set(fx, (h) => h.suggestions.set([CITIES[0]]));
    expect(optTexts()).toEqual(['Paris']);
  });

  it('a custom item template is used with the option and index in context', async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.Default,
      imports: [TngAutocomplete],
      template: `
        <tng-autocomplete [suggestions]="cities" field="name" [delay]="0">
          <ng-template #item let-c let-i="index"><b class="tpl">{{ i }}:{{ c.code }}</b></ng-template>
        </tng-autocomplete>
      `,
    })
    class Tpl {
      cities = CITIES;
    }
    TestBed.configureTestingModule({ imports: [Tpl] });
    const fx = TestBed.createComponent(Tpl);
    fx.detectChanges();
    const input = fx.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'P';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep();
    fx.detectChanges();
    expect(Array.from(document.querySelectorAll('.tpl')).map((e) => e.textContent)).toEqual(['0:PAR', '1:PMF', '2:PRY']);
  });

  describe('search timing', () => {
    it('debounces: only the last query is emitted after the delay', async () => {
      vi.useFakeTimers();
      const fx = await render();
      fx.componentInstance.delay.set(200);
      fx.detectChanges();
      for (const q of ['P', 'Pa', 'Par']) {
        box(fx).value = q;
        box(fx).dispatchEvent(new Event('input', { bubbles: true }));
        vi.advanceTimersByTime(100);
      }
      expect(fx.componentInstance.searches).toEqual([]);
      vi.advanceTimersByTime(150);
      expect(fx.componentInstance.searches.map((s) => s.query)).toEqual(['Par']);
    });

    it('minLength blocks short queries and closes the list', async () => {
      const fx = await render();
      await set(fx, (h) => h.minLength.set(3));
      await type(fx, 'Pa');
      expect(fx.componentInstance.searches).toEqual([]);
      await type(fx, 'Par');
      expect(fx.componentInstance.searches.length).toBe(1);
      await type(fx, 'Pa');
      expect(opts().length).toBe(0);
    });

    it('minLength accepts a numeric string and a garbage value falls back to 1', async () => {
      const fx = await render();
      await set(fx, (h) => h.minLength.set('2'));
      await type(fx, 'P');
      expect(fx.componentInstance.searches).toEqual([]);
      await set(fx, (h) => h.minLength.set('abc'));
      await type(fx, 'P');
      expect(fx.componentInstance.searches.length).toBe(1);
    });

    it('a short query cancels a pending search', async () => {
      vi.useFakeTimers();
      const fx = await render();
      fx.componentInstance.delay.set(200);
      fx.componentInstance.minLength.set(2);
      fx.detectChanges();
      box(fx).value = 'Pa';
      box(fx).dispatchEvent(new Event('input', { bubbles: true }));
      vi.advanceTimersByTime(100);
      box(fx).value = 'P';
      box(fx).dispatchEvent(new Event('input', { bubbles: true }));
      vi.advanceTimersByTime(500);
      expect(fx.componentInstance.searches).toEqual([]);
    });

    it('destroying with a search pending cancels it (no emit, no throw)', async () => {
      vi.useFakeTimers();
      const fx = await render();
      fx.componentInstance.delay.set(200);
      fx.detectChanges();
      box(fx).value = 'P';
      box(fx).dispatchEvent(new Event('input', { bubbles: true }));
      const searches = fx.componentInstance.searches;
      fx.destroy();
      vi.advanceTimersByTime(1000);
      expect(searches).toEqual([]);
    });

    it('destroying while the list is open removes the panel from the page', async () => {
      const fx = await render();
      await type(fx, 'P');
      expect(opts().length).toBe(3);
      fx.destroy();
      expect(opts().length).toBe(0);
    });
  });

  describe('model, clearing and force selection', () => {
    it('typing writes the free text to the model when forceSelection is off', async () => {
      const fx = await render();
      await type(fx, 'Pari');
      expect(fx.componentInstance.picked).toBe('Pari');
    });

    it('emptying the box nulls the model and emits cleared', async () => {
      const fx = await render();
      await type(fx, 'P');
      await type(fx, '');
      expect(fx.componentInstance.picked).toBeNull();
      expect(fx.componentInstance.cleared).toBe(1);
      expect(opts().length).toBe(0);
    });

    it('forceSelection: typed text is not written to the model, and blur clears unpicked text', async () => {
      const fx = await render();
      await set(fx, (h) => h.force.set(true));
      await type(fx, 'Par');
      expect(fx.componentInstance.picked).toBeNull();
      box(fx).dispatchEvent(new Event('blur'));
      await settle(fx);
      expect(box(fx).value).toBe('');
      expect(fx.componentInstance.cleared).toBe(1);
    });

    it('forceSelection keeps a picked suggestion on blur', async () => {
      const fx = await render();
      await set(fx, (h) => h.force.set(true));
      await type(fx, 'P');
      opts()[0].click();
      await settle(fx);
      box(fx).dispatchEvent(new Event('blur'));
      await settle(fx);
      expect(box(fx).value).toBe('Paris');
      expect(fx.componentInstance.picked).toBe(CITIES[0]);
    });

    it('editing after a pick makes it unpicked again under forceSelection', async () => {
      const fx = await render();
      await set(fx, (h) => h.force.set(true));
      await type(fx, 'P');
      opts()[0].click();
      await settle(fx);
      await type(fx, 'Parx');
      box(fx).dispatchEvent(new Event('blur'));
      await settle(fx);
      expect(box(fx).value).toBe('');
    });

    it('writeValue shows an object by its field, a string as is, and null as empty', async () => {
      @Component({
        changeDetection: ChangeDetectionStrategy.Default,
        imports: [TngAutocomplete, ReactiveFormsModule],
        template: `<tng-autocomplete [formControl]="c" field="name" [suggestions]="[]" />`,
      })
      class Obj {
        c = new FormControl<unknown>(CITIES[1]);
      }
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [Obj] });
      const f = TestBed.createComponent(Obj);
      f.detectChanges();
      await f.whenStable();
      const input = f.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.value).toBe('Parma');
      f.componentInstance.c.setValue('text');
      f.detectChanges();
      expect(input.value).toBe('text');
      f.componentInstance.c.setValue(null);
      f.detectChanges();
      expect(input.value).toBe('');
      f.componentInstance.c.setValue(undefined);
      f.detectChanges();
      expect(input.value).toBe('');
    });
  });

  describe('dropdown button, loading and state', () => {
    it('the dropdown button requests all suggestions with an empty query and toggles the list', async () => {
      const fx = await render();
      await set(fx, (h) => h.dropdown.set(true));
      const btn = root(fx).querySelector('button') as HTMLButtonElement;
      expect(btn.getAttribute('aria-label')).toBe('Show suggestions');
      btn.click();
      await settle(fx);
      expect(fx.componentInstance.searches.map((s) => s.query)).toEqual(['']);
      expect(opts().length).toBe(3);
      btn.click();
      await settle(fx);
      expect(opts().length).toBe(0);
    });

    it('no dropdown button by default or when disabled', async () => {
      const fx = await render();
      expect(root(fx).querySelector('button')).toBeNull();
      await set(fx, (h) => {
        h.dropdown.set(true);
        h.disabled.set(true);
      });
      expect(root(fx).querySelector('button')).toBeNull();
    });

    it('ArrowDown on a closed list opens it with an empty-query search', async () => {
      const fx = await render();
      await key(fx, 'ArrowDown');
      expect(fx.componentInstance.searches.map((s) => s.query)).toEqual(['']);
      expect(opts().length).toBe(3);
    });

    it('loading shows a hidden spinner', async () => {
      const fx = await render();
      expect(root(fx).querySelector('.tng-autocomplete__spin')).toBeNull();
      await set(fx, (h) => h.loading.set(true));
      expect(root(fx).querySelector('.tng-autocomplete__spin')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('disabled disables the input and sets the class; invalid and fluid map to classes', async () => {
      const fx = await render();
      await set(fx, (h) => {
        h.disabled.set(true);
        h.invalid.set(true);
        h.fluid.set(true);
      });
      expect(box(fx).disabled).toBe(true);
      expect(root(fx).classList.contains('tng-disabled')).toBe(true);
      expect(root(fx).classList.contains('tng-invalid')).toBe(true);
      expect(root(fx).classList.contains('tng-fluid')).toBe(true);
    });

    it('focus and blur toggle the focus class and blur marks ngModel touched', async () => {
      const fx = await render();
      box(fx).dispatchEvent(new Event('focus'));
      await settle(fx);
      expect(root(fx).classList.contains('tng-focus')).toBe(true);
      box(fx).dispatchEvent(new Event('blur'));
      await settle(fx);
      expect(root(fx).classList.contains('tng-focus')).toBe(false);
      expect(fx.debugElement.children[0].injector.get(NgModel).touched).toBe(true);
    });

    it('focus() focuses the input', async () => {
      const fx = await render();
      (fx.debugElement.children[0].componentInstance as TngAutocomplete).focus();
      expect(document.activeElement).toBe(box(fx));
    });

    it('rapid repeated opening and closing leaves at most one panel', async () => {
      const fx = await render();
      for (let i = 0; i < 6; i++) {
        await key(fx, 'ArrowDown');
        await key(fx, 'Escape');
      }
      await key(fx, 'ArrowDown');
      expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
    });
  });

  describe('ControlValueAccessor (reactive forms)', () => {
    it('shows the initial value, setValue updates it, user typing flows into the control', async () => {
      const fx = await render();
      expect(box(fx, 'rf').value).toBe('a');
      fx.componentInstance.control.setValue('b');
      await settle(fx);
      expect(box(fx, 'rf').value).toBe('b');
      await type(fx, 'new', 'rf');
      expect(fx.componentInstance.control.value).toBe('new');
      expect(fx.componentInstance.control.dirty).toBe(true);
    });

    it('picking an option sets the control to it', async () => {
      const fx = await render();
      await key(fx, 'ArrowDown', 'rf');
      await key(fx, 'Enter', 'rf');
      expect(fx.componentInstance.control.value).toBe('a');
    });

    it('disable and enable reach the input, blur marks touched', async () => {
      const fx = await render();
      fx.componentInstance.control.disable();
      await settle(fx);
      expect(box(fx, 'rf').disabled).toBe(true);
      fx.componentInstance.control.enable();
      await settle(fx);
      expect(box(fx, 'rf').disabled).toBe(false);
      box(fx, 'rf').dispatchEvent(new Event('blur'));
      expect(fx.componentInstance.control.touched).toBe(true);
    });

    it('setValue(null) and reset() empty the box', async () => {
      const fx = await render();
      fx.componentInstance.control.setValue(null);
      await settle(fx);
      expect(box(fx, 'rf').value).toBe('');
      fx.componentInstance.control.reset('zz');
      await settle(fx);
      expect(box(fx, 'rf').value).toBe('zz');
    });
  });
});
