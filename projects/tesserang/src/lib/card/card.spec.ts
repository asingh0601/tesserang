import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCard } from './card';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngCard],
  template: `
    <tng-card id="full" [title]="title()" [subtitle]="subtitle()">
      <button actions id="act">Edit</button>
      <p id="body">Body text</p>
      <span footer id="foot">Footer</span>
    </tng-card>
    <tng-card id="bare"><p>just body</p></tng-card>
  `,
})
class Host {
  title = signal('Invoice 1042');
  subtitle = signal('Due 30 June');
}

describe('TngCard', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const q = (fx: { nativeElement: HTMLElement }, sel: string) => fx.nativeElement.querySelector(sel) as HTMLElement | null;
  async function update(fx: Awaited<ReturnType<typeof render>>, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    fx.detectChanges();
    await fx.whenStable();
  }

  it('renders title as a heading, subtitle, body, actions and footer in their slots', async () => {
    const fx = await render();
    expect(q(fx, '#full .tng-card__title')!.tagName).toBe('H3');
    expect(q(fx, '#full .tng-card__title')!.textContent).toBe('Invoice 1042');
    expect(q(fx, '#full .tng-card__sub')!.textContent).toBe('Due 30 June');
    expect(q(fx, '#full .tng-card__body #body')).not.toBeNull();
    expect(q(fx, '#full .tng-card__head #act')).not.toBeNull();
    expect(q(fx, '#full .tng-card__foot #foot')).not.toBeNull();
    expect(q(fx, '#full')!.classList.contains('tng-card')).toBe(true);
  });

  it('without title and subtitle there is no header at all', async () => {
    const fx = await render();
    expect(q(fx, '#bare .tng-card__head')).toBeNull();
    expect(q(fx, '#bare .tng-card__body')!.textContent).toContain('just body');
  });

  it('shows only the subtitle or only the title when one is empty', async () => {
    const fx = await render();
    await update(fx, (h) => h.title.set(''));
    expect(q(fx, '#full .tng-card__title')).toBeNull();
    expect(q(fx, '#full .tng-card__sub')).not.toBeNull();
    await update(fx, (h) => {
      h.title.set('T');
      h.subtitle.set('');
    });
    expect(q(fx, '#full .tng-card__title')).not.toBeNull();
    expect(q(fx, '#full .tng-card__sub')).toBeNull();
  });

  it('both empty removes the header again', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.title.set('');
      h.subtitle.set('');
    });
    expect(q(fx, '#full .tng-card__head')).toBeNull();
  });

  it('the footer element stays in the DOM but is empty when nothing is projected (hidden by :empty CSS)', async () => {
    const fx = await render();
    const foot = q(fx, '#bare .tng-card__foot')!;
    expect(foot.childNodes.length).toBe(0);
  });

  it('escapes markup in title and subtitle', async () => {
    const fx = await render();
    await update(fx, (h) => h.title.set('<b>x</b>'));
    expect(q(fx, '#full .tng-card__title b')).toBeNull();
    expect(q(fx, '#full .tng-card__title')!.textContent).toBe('<b>x</b>');
  });
});
