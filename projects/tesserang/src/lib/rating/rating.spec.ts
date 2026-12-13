import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { afterEach, vi } from 'vitest';
import { TngRating, TngRatingChange } from './rating';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngRating, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-rating
      id="nm"
      [(ngModel)]="score"
      [stars]="stars()"
      [allowHalf]="half()"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [showClear]="clear()"
      [clearLabel]="clearLabel()"
      [ariaLabel]="label()"
      (changed)="changes.push($event)"
    />
    <tng-rating id="rf" [formControl]="control" />
    <tng-rating id="sf" [formField]="f.rate" />
  `,
})
class Host {
  readonly score = signal<number | null>(0);
  readonly stars = signal(5);
  readonly half = signal(false);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly invalid = signal(false);
  readonly clear = signal(false);
  readonly clearLabel = signal('Clear rating');
  readonly label = signal<string | undefined>(undefined);
  changes: TngRatingChange[] = [];
  control = new FormControl<number | null>(2);
  readonly model = signal({ rate: 3 });
  readonly f = form(this.model);
}

describe('TngRating', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const el = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const stars = (id = 'nm') => Array.from(el(id).querySelectorAll('.tng-rating__star')) as HTMLElement[];
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const key = async (k: string, id = 'nm') => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      el(id).dispatchEvent(e);
      await sync();
      return e;
    };
    const fill = (i: number, id = 'nm') => (stars(id)[i].querySelector('.tng-rating__fill') as HTMLElement).style.width;
    return { fx, host, el, stars, sync, key, fill };
  }

  afterEach(() => vi.restoreAllMocks());

  describe('rendering and ARIA', () => {
    it('is a focusable slider with 5 empty stars and range attributes', async () => {
      const { el, stars } = await render();
      const r = el('nm');
      expect(r.getAttribute('role')).toBe('slider');
      expect(r.getAttribute('tabindex')).toBe('0');
      expect(r.getAttribute('aria-valuemin')).toBe('0');
      expect(r.getAttribute('aria-valuemax')).toBe('5');
      expect(r.getAttribute('aria-valuenow')).toBe('0');
      expect(r.getAttribute('aria-valuetext')).toBe('0 of 5');
      expect(r.getAttribute('aria-label')).toBe('Rating');
      expect(stars().length).toBe(5);
      expect(r.hasAttribute('aria-disabled')).toBe(false);
      expect(r.hasAttribute('aria-readonly')).toBe(false);
    });

    it('stars changes the count and aria-valuemax', async () => {
      const { host, el, stars, sync } = await render();
      host.stars.set(10);
      await sync();
      expect(stars().length).toBe(10);
      expect(el('nm').getAttribute('aria-valuemax')).toBe('10');
      expect(el('nm').getAttribute('aria-valuetext')).toBe('0 of 10');
    });

    it('ariaLabel names it', async () => {
      const { host, el, sync } = await render();
      host.label.set('Service quality');
      await sync();
      expect(el('nm').getAttribute('aria-label')).toBe('Service quality');
    });

    it('fills whole and partial stars from the model', async () => {
      const { host, sync, fill } = await render();
      host.half.set(true);
      host.score.set(2.5);
      await sync();
      expect([fill(0), fill(1), fill(2), fill(3)]).toEqual(['100%', '100%', '50%', '0%']);
      expect(host.score()).toBe(2.5);
    });

    it('invalid and readonly and disabled show their classes and ARIA', async () => {
      const { host, el, sync } = await render();
      host.invalid.set(true);
      host.readonly.set(true);
      await sync();
      expect(el('nm').classList.contains('tng-invalid')).toBe(true);
      expect(el('nm').classList.contains('tng-rating--readonly')).toBe(true);
      expect(el('nm').getAttribute('aria-readonly')).toBe('true');
      host.disabled.set(true);
      await sync();
      expect(el('nm').classList.contains('tng-disabled')).toBe(true);
      expect(el('nm').getAttribute('aria-disabled')).toBe('true');
      expect(el('nm').getAttribute('tabindex')).toBe('-1');
    });
  });

  describe('mouse', () => {
    it('clicking star n sets n, emits changed and writes the model', async () => {
      const { host, stars, sync, el } = await render();
      stars()[2].click();
      await sync();
      expect(host.score()).toBe(3);
      expect(host.changes.length).toBe(1);
      expect(host.changes[0].value).toBe(3);
      expect(host.changes[0].originalEvent).toBeInstanceOf(Event);
      expect(el('nm').getAttribute('aria-valuenow')).toBe('3');
    });

    it('clicking the current value again clears it', async () => {
      const { host, stars, sync } = await render();
      stars()[3].click();
      await sync();
      stars()[3].click();
      await sync();
      expect(host.score()).toBe(0);
      expect(host.changes.map((c) => c.value)).toEqual([4, 0]);
    });

    it('allowHalf: the left half of a star gives a half value, the right half a whole one', async () => {
      const { host, stars, sync } = await render();
      host.half.set(true);
      await sync();
      const s = stars()[1];
      vi.spyOn(s, 'getBoundingClientRect').mockReturnValue({ left: 100, right: 124, width: 24, top: 0, bottom: 24, height: 24, x: 100, y: 0, toJSON: () => ({}) });
      s.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 105 }));
      await sync();
      expect(host.score()).toBe(1.5);
      s.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 120 }));
      await sync();
      expect(host.score()).toBe(2);
    });

    it('hover previews the fill and mouseleave restores it', async () => {
      const { stars, el, sync, fill } = await render();
      stars()[3].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      await sync();
      expect(fill(3)).toBe('100%');
      el('nm').dispatchEvent(new MouseEvent('mouseleave'));
      await sync();
      expect(fill(3)).toBe('0%');
    });

    it('readonly and disabled ignore clicks and hover', async () => {
      const { host, stars, sync, fill } = await render();
      host.readonly.set(true);
      await sync();
      stars()[2].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      stars()[2].click();
      await sync();
      expect(host.score()).toBe(0);
      expect(fill(2)).toBe('0%');
      host.readonly.set(false);
      host.disabled.set(true);
      await sync();
      stars()[2].click();
      await sync();
      expect(host.changes.length).toBe(0);
    });
  });

  describe('clear button', () => {
    it('appears only with showClear, a value and an interactive control', async () => {
      const { host, el, stars, sync } = await render();
      host.clear.set(true);
      await sync();
      expect(el('nm').querySelector('.tng-rating__clear')).toBeNull();
      stars()[1].click();
      await sync();
      const btn = el('nm').querySelector('.tng-rating__clear') as HTMLButtonElement;
      expect(btn).not.toBeNull();
      expect(btn.getAttribute('aria-label')).toBe('Clear rating');
      expect(btn.tabIndex).toBe(-1);
      host.readonly.set(true);
      await sync();
      expect(el('nm').querySelector('.tng-rating__clear')).toBeNull();
    });

    it('clicking it sets 0 once, emits and does not count as a star click', async () => {
      const { host, el, stars, sync } = await render();
      host.clear.set(true);
      host.clearLabel.set('Reset');
      await sync();
      stars()[3].click();
      await sync();
      const btn = el('nm').querySelector('.tng-rating__clear') as HTMLButtonElement;
      expect(btn.getAttribute('aria-label')).toBe('Reset');
      btn.click();
      await sync();
      expect(host.score()).toBe(0);
      expect(host.changes.map((c) => c.value)).toEqual([4, 0]);
    });
  });

  describe('keyboard', () => {
    it('ArrowRight and ArrowUp add one, ArrowLeft and ArrowDown remove one', async () => {
      const { host, key } = await render();
      await key('ArrowRight');
      await key('ArrowUp');
      expect(host.score()).toBe(2);
      await key('ArrowLeft');
      await key('ArrowDown');
      expect(host.score()).toBe(0);
    });

    it('stops at 0 and at the star count', async () => {
      const { host, key } = await render();
      await key('ArrowLeft');
      expect(host.score()).toBe(0);
      await key('End');
      expect(host.score()).toBe(5);
      await key('ArrowRight');
      expect(host.score()).toBe(5);
    });

    it('Home sets 0 and End sets the maximum and both prevent scrolling', async () => {
      const { host, key } = await render();
      expect((await key('End')).defaultPrevented).toBe(true);
      expect(host.score()).toBe(5);
      expect((await key('Home')).defaultPrevented).toBe(true);
      expect(host.score()).toBe(0);
    });

    it('allowHalf moves in halves', async () => {
      const { host, key, sync } = await render();
      host.half.set(true);
      await sync();
      await key('ArrowRight');
      expect(host.score()).toBe(0.5);
      await key('ArrowRight');
      await key('ArrowRight');
      expect(host.score()).toBe(1.5);
      await key('ArrowLeft');
      expect(host.score()).toBe(1);
    });

    it('Delete and Backspace clear only when showClear is on', async () => {
      const { host, key, sync } = await render();
      await key('End');
      expect((await key('Delete')).defaultPrevented).toBe(false);
      expect(host.score()).toBe(5);
      host.clear.set(true);
      await sync();
      await key('Backspace');
      expect(host.score()).toBe(0);
    });

    it('unrelated keys are ignored', async () => {
      const { host, key } = await render();
      const e = await key('a');
      expect(e.defaultPrevented).toBe(false);
      expect(host.changes.length).toBe(0);
    });

    it('readonly and disabled ignore the keyboard', async () => {
      const { host, key, sync } = await render();
      host.readonly.set(true);
      await sync();
      await key('End');
      host.readonly.set(false);
      host.disabled.set(true);
      await sync();
      await key('End');
      expect(host.changes.length).toBe(0);
      expect(host.score()).toBe(0);
    });
  });

  describe('forms', () => {
    it('ngModel: external writes show up; null, undefined and strings are tolerated', async () => {
      const { host, el, sync } = await render();
      host.score.set(4);
      await sync();
      expect(el('nm').getAttribute('aria-valuenow')).toBe('4');
      host.score.set(null);
      await sync();
      expect(el('nm').getAttribute('aria-valuenow')).toBe('0');
      host.score.set('3' as unknown as number);
      await sync();
      expect(el('nm').getAttribute('aria-valuenow')).toBe('3');
      host.score.set('abc' as unknown as number);
      await sync();
      expect(el('nm').getAttribute('aria-valuenow')).toBe('0');
      host.score.set(undefined as unknown as number);
      await sync();
      expect(el('nm').getAttribute('aria-valuenow')).toBe('0');
    });

    it('reactive forms: reads the value, writes on interaction, disables and marks touched on blur', async () => {
      const { host, el, stars, key, sync } = await render();
      expect(el('rf').getAttribute('aria-valuenow')).toBe('2');
      stars('rf')[4].click();
      await sync();
      expect(host.control.value).toBe(5);
      await key('ArrowLeft', 'rf');
      expect(host.control.value).toBe(4);
      expect(host.control.touched).toBe(false);
      el('rf').dispatchEvent(new FocusEvent('blur'));
      expect(host.control.touched).toBe(true);
      host.control.setValue(1);
      await sync();
      expect(el('rf').getAttribute('aria-valuenow')).toBe('1');
      host.control.disable();
      await sync();
      expect(el('rf').classList.contains('tng-disabled')).toBe(true);
      expect(el('rf').getAttribute('tabindex')).toBe('-1');
      await key('End', 'rf');
      expect(host.control.value).toBe(1);
      host.control.enable();
      await sync();
      expect(el('rf').classList.contains('tng-disabled')).toBe(false);
    });

    it('reactive forms: reset and null go back to 0', async () => {
      const { host, el, sync } = await render();
      host.control.reset();
      await sync();
      expect(el('rf').getAttribute('aria-valuenow')).toBe('0');
    });

    it('signal forms: reads and writes the model', async () => {
      const { host, el, stars, sync } = await render();
      expect(el('sf').getAttribute('aria-valuenow')).toBe('3');
      stars('sf')[0].click();
      await sync();
      expect(host.model().rate).toBe(1);
      host.model.set({ rate: 5 });
      await sync();
      expect(el('sf').getAttribute('aria-valuenow')).toBe('5');
    });
  });

  describe('negative cases', () => {
    it('a written value above the maximum is shown clamped in ARIA, and Infinity too', async () => {
      const { host, el, sync } = await render();
      host.control.setValue(50);
      await sync();
      expect(el('rf').getAttribute('aria-valuenow')).toBe('5');
      expect(el('rf').getAttribute('aria-valuetext')).toBe('5 of 5');
      host.control.setValue(Infinity);
      await sync();
      expect(el('rf').getAttribute('aria-valuenow')).toBe('5');
      host.control.setValue(-4);
      await sync();
      expect(el('rf').getAttribute('aria-valuenow')).toBe('0');
    });

    it('an out of range written value is clamped on the next key press', async () => {
      const { host, el, key, sync } = await render();
      host.control.setValue(50);
      await sync();
      await key('ArrowLeft', 'rf');
      expect(host.control.value).toBe(5); // 50 - 1 clamped to the maximum
      expect(el('rf').getAttribute('aria-valuenow')).toBe('5');
    });

    it('zero, negative, NaN and fractional star counts do not throw', async () => {
      const { host, stars, sync } = await render();
      for (const n of [0, -3, NaN, 2.7]) {
        host.stars.set(n);
        await sync();
      }
      expect(stars().length).toBe(2);
      host.stars.set(0);
      await sync();
      expect(stars().length).toBe(0);
    });

    it('an infinite or absurd star count is capped instead of freezing the page', async () => {
      const { host, stars, sync } = await render();
      host.stars.set(Infinity);
      await sync();
      expect(stars().length).toBe(100);
      host.stars.set(1e9);
      await sync();
      expect(stars().length).toBe(100);
    });

    it('rapid repeated key presses and clicks end consistent', async () => {
      const { host, key, stars, sync } = await render();
      for (let i = 0; i < 30; i++) await key('ArrowRight');
      expect(host.score()).toBe(5);
      expect(host.changes.length).toBe(30); // emits even when clamped, like the model write
      for (let i = 0; i < 6; i++) stars()[1].click();
      await sync();
      expect(host.score()).toBe(0); // even number of toggles
    });

    it('destroys without throwing', async () => {
      const { fx } = await render();
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
