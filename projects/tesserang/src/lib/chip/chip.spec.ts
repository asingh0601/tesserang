import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngChip } from './chip';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngChip],
  template: `
    <tng-chip id="c" [label]="label()" [icon]="icon()" [image]="image()" [imageAlt]="alt()" [removable]="removable()" [disabled]="disabled()" [removeLabel]="removeLabel()" (removed)="removed = removed + 1" />
    <tng-chip id="proj" label="L"><i id="slot">extra</i></tng-chip>
  `,
})
class Host {
  label = signal('Angular');
  icon = signal('');
  image = signal<string | null>(null);
  alt = signal('');
  removable = signal(false);
  disabled = signal(false);
  removeLabel = signal('Remove');
  removed = 0;
}

describe('TngChip', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const chip = (fx: { nativeElement: HTMLElement }, id = 'c') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const btn = (fx: { nativeElement: HTMLElement }) => chip(fx).querySelector('.tng-chip__remove') as HTMLButtonElement | null;
  async function update(fx: Awaited<ReturnType<typeof render>>, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    fx.detectChanges();
    await fx.whenStable();
  }
  function key(el: HTMLElement, k: string) {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    return ev;
  }

  it('renders the label, base class, and is not focusable or removable by default', async () => {
    const fx = await render();
    expect(chip(fx).querySelector('.tng-chip__label')!.textContent).toBe('Angular');
    expect(chip(fx).classList.contains('tng-chip')).toBe(true);
    expect(chip(fx).hasAttribute('tabindex')).toBe(false);
    expect(btn(fx)).toBeNull();
    expect(chip(fx).hasAttribute('aria-disabled')).toBe(false);
  });

  it('projected content is shown next to the label', async () => {
    const fx = await render();
    expect(chip(fx, 'proj').querySelector('#slot')!.textContent).toBe('extra');
    expect(chip(fx, 'proj').querySelector('.tng-chip__label')!.textContent).toContain('L');
  });

  it('an image takes precedence over an icon and carries its alt text', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.icon.set('user');
      h.image.set('/p.png');
      h.alt.set('Portrait');
    });
    const img = chip(fx).querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/p.png');
    expect(img.getAttribute('alt')).toBe('Portrait');
    expect(chip(fx).querySelector('tng-icon')).toBeNull();
  });

  it('shows an icon when there is no image', async () => {
    const fx = await render();
    await update(fx, (h) => h.icon.set('user'));
    expect(chip(fx).querySelector('tng-icon')).not.toBeNull();
    expect(chip(fx).querySelector('img')).toBeNull();
  });

  it('removable adds a focusable chip and a labelled remove button', async () => {
    const fx = await render();
    await update(fx, (h) => h.removable.set(true));
    expect(chip(fx).getAttribute('tabindex')).toBe('0');
    expect(chip(fx).classList.contains('tng-chip--removable')).toBe(true);
    expect(btn(fx)!.getAttribute('aria-label')).toBe('Remove Angular');
    expect(btn(fx)!.getAttribute('type')).toBe('button');
    expect(btn(fx)!.getAttribute('tabindex')).toBe('-1');
  });

  it('removeLabel is translatable and an empty label leaves no trailing space', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.removable.set(true);
      h.removeLabel.set('Quitar');
    });
    expect(btn(fx)!.getAttribute('aria-label')).toBe('Quitar Angular');
    await update(fx, (h) => h.label.set(''));
    expect(btn(fx)!.getAttribute('aria-label')).toBe('Quitar');
  });

  it('clicking the remove button emits removed once and does not bubble', async () => {
    const fx = await render();
    await update(fx, (h) => h.removable.set(true));
    let bubbled = false;
    fx.nativeElement.addEventListener('click', () => (bubbled = true));
    btn(fx)!.click();
    expect(fx.componentInstance.removed).toBe(1);
    expect(bubbled).toBe(false);
  });

  it('Delete and Backspace on the chip emit removed and prevent the default', async () => {
    const fx = await render();
    await update(fx, (h) => h.removable.set(true));
    expect(key(chip(fx), 'Delete').defaultPrevented).toBe(true);
    expect(key(chip(fx), 'Backspace').defaultPrevented).toBe(true);
    expect(fx.componentInstance.removed).toBe(2);
  });

  it('other keys do nothing', async () => {
    const fx = await render();
    await update(fx, (h) => h.removable.set(true));
    for (const k of ['Enter', ' ', 'Escape', 'ArrowLeft', 'a']) expect(key(chip(fx), k).defaultPrevented, k).toBe(false);
    expect(fx.componentInstance.removed).toBe(0);
  });

  it('a non-removable chip ignores Delete', async () => {
    const fx = await render();
    expect(key(chip(fx), 'Delete').defaultPrevented).toBe(false);
    expect(fx.componentInstance.removed).toBe(0);
  });

  it('disabled: aria-disabled, class, no tab stop, disabled button, no events', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.removable.set(true);
      h.disabled.set(true);
    });
    expect(chip(fx).getAttribute('aria-disabled')).toBe('true');
    expect(chip(fx).classList.contains('tng-disabled')).toBe(true);
    expect(chip(fx).hasAttribute('tabindex')).toBe(false);
    expect(btn(fx)!.disabled).toBe(true);
    btn(fx)!.click();
    key(chip(fx), 'Delete');
    expect(fx.componentInstance.removed).toBe(0);
  });

  it('a disabled button forwarded click is still guarded in the handler', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.removable.set(true);
      h.disabled.set(true);
    });
    btn(fx)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fx.componentInstance.removed).toBe(0);
  });

  it('rapid repeated remove clicks emit once per click', async () => {
    const fx = await render();
    await update(fx, (h) => h.removable.set(true));
    for (let i = 0; i < 5; i++) btn(fx)!.click();
    expect(fx.componentInstance.removed).toBe(5);
  });

  it('escapes markup in the label', async () => {
    const fx = await render();
    await update(fx, (h) => h.label.set('<script>x</script>'));
    expect(chip(fx).querySelector('script')).toBeNull();
  });
});
