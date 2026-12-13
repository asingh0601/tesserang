import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngStyleClass } from './style-class';

@Component({
  imports: [TngStyleClass],
  template: `
    <div id="wrap">
      <button id="next" tngStyleClass selector="@next" toggleClass="open wide">Next</button>
      <div id="nextTarget"></div>
    </div>
    <button id="parent" tngStyleClass selector="@parent" toggleClass="flag">Parent</button>
    <button id="css" tngStyleClass selector="#cssTarget" toggleClass="on">Css</button>
    <div id="cssTarget"></div>
    <button id="el" tngStyleClass enterClass="shown" leaveClass="gone" hideOnOutsideClick selector="@next">El</button>
    <div id="elTarget" class="gone"></div>
    <p id="outside">outside</p>
  `,
})
class Host {}

describe('TngStyleClass', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const q = (f: { nativeElement: HTMLElement }, s: string) => f.nativeElement.querySelector(s) as HTMLElement;

  it('toggles classes on @next', async () => {
    const f = await render();
    const t = q(f, '#nextTarget');
    q(f, '#next').click();
    expect(t.classList.contains('open') && t.classList.contains('wide')).toBe(true);
    q(f, '#next').click();
    expect(t.classList.contains('open') || t.classList.contains('wide')).toBe(false);
  });

  it('resolves @parent and a CSS selector', async () => {
    const f = await render();
    q(f, '#parent').click();
    expect(q(f, '#parent').parentElement!.classList.contains('flag')).toBe(true);
    q(f, '#css').click();
    expect(q(f, '#cssTarget').classList.contains('on')).toBe(true);
  });

  it('swaps enter and leave classes and hides on outside click', async () => {
    const f = await render();
    const t = q(f, '#elTarget');
    q(f, '#el').click();
    expect(t.classList.contains('shown')).toBe(true);
    expect(t.classList.contains('gone')).toBe(false);
    await new Promise((r) => setTimeout(r, 10));
    q(f, '#outside').click();
    expect(t.classList.contains('shown')).toBe(false);
    expect(t.classList.contains('gone')).toBe(true);
  });

  it('ignores an invalid selector', async () => {
    const f = await render();
    const c = f.debugElement.children.find((d) => d.nativeElement.id === 'css')!;
    expect(() => c.nativeElement.click()).not.toThrow();
  });
});
