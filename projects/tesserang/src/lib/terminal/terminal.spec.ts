import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TngTerminal } from './terminal';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTerminal],
  template: `
    <tng-terminal
      #term
      [prompt]="prompt()"
      [welcomeMessage]="welcome()"
      [ariaLabel]="label()"
      [historyLimit]="limit()"
      (command)="commands.push($event)"
    />
  `,
})
class Host {
  term = viewChild.required(TngTerminal);
  prompt = signal('$');
  welcome = signal('');
  label = signal('Terminal');
  limit = signal(100);
  commands: string[] = [];
}

describe('TngTerminal', () => {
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
  const root = (fx: Fx) => fx.nativeElement as HTMLElement;
  const field = (fx: Fx) => root(fx).querySelector('input.tng-terminal__input') as HTMLInputElement;
  const lines = (fx: Fx) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-terminal__screen .tng-terminal__line'));
  const lineText = (fx: Fx) => lines(fx).map((l) => l.textContent!.trim());
  async function flush(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  async function type(fx: Fx, v: string) {
    field(fx).value = v;
    field(fx).dispatchEvent(new Event('input', { bubbles: true }));
    await flush(fx);
  }
  async function key(fx: Fx, k: string, init: KeyboardEventInit = {}) {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    field(fx).dispatchEvent(ev);
    await flush(fx);
    return ev;
  }
  async function run(fx: Fx, cmd: string) {
    await type(fx, cmd);
    await key(fx, 'Enter');
  }
  afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('smoke: a log region with an accessible name, a prompt and a text input with typing aids off', async () => {
    const fx = await render();
    const screen = root(fx).querySelector('.tng-terminal__screen')!;
    expect(screen.getAttribute('role')).toBe('log');
    expect(screen.getAttribute('aria-live')).toBe('polite');
    expect(screen.getAttribute('aria-label')).toBe('Terminal');
    expect(field(fx).type).toBe('text');
    expect(field(fx).getAttribute('aria-label')).toBe('Terminal');
    expect(field(fx).getAttribute('autocomplete')).toBe('off');
    expect(field(fx).getAttribute('spellcheck')).toBe('false');
    expect(root(fx).querySelector('.tng-terminal__row .tng-terminal__prompt')!.textContent).toBe('$');
    expect(lines(fx).length).toBe(0);
  });

  it('prompt, welcome message and aria label inputs', async () => {
    const fx = await render();
    fx.componentInstance.prompt.set('>>');
    fx.componentInstance.welcome.set('Type help');
    fx.componentInstance.label.set('Konsole');
    await flush(fx);
    expect(root(fx).querySelector('.tng-terminal__row .tng-terminal__prompt')!.textContent).toBe('>>');
    expect(lineText(fx)).toEqual(['Type help']);
    expect(lines(fx)[0].className).toContain('--info');
    expect(root(fx).querySelector('.tng-terminal__screen')!.getAttribute('aria-label')).toBe('Konsole');
  });

  it('Enter emits the trimmed command, echoes it with the prompt and clears the input', async () => {
    const fx = await render();
    await run(fx, '  ls -la  ');
    expect(fx.componentInstance.commands).toEqual(['ls -la']);
    expect(lines(fx)[0].className).toContain('--command');
    expect(lines(fx)[0].querySelector('.tng-terminal__prompt')!.getAttribute('aria-hidden')).toBe('true');
    expect(lineText(fx)).toEqual(['$ls -la']);
    expect(field(fx).value).toBe('');
  });

  it('empty and whitespace-only lines emit nothing and add nothing to the history', async () => {
    const fx = await render();
    await key(fx, 'Enter');
    await run(fx, '    ');
    expect(fx.componentInstance.commands).toEqual([]);
    expect(lines(fx).length).toBe(0);
    await key(fx, 'ArrowUp');
    expect(field(fx).value).toBe('');
  });

  it('respond() writes response lines, splits on newlines, info() writes info lines', async () => {
    const fx = await render();
    await run(fx, 'help');
    fx.componentInstance.term().respond('line one\nline two');
    fx.componentInstance.term().info('note');
    await flush(fx);
    expect(lineText(fx)).toEqual(['$help', 'line one', 'line two', 'note']);
    expect(lines(fx)[1].className).toContain('--response');
    expect(lines(fx)[3].className).toContain('--info');
  });

  it('ArrowUp/ArrowDown walk the history and restore the draft that was being typed', async () => {
    const fx = await render();
    await run(fx, 'one');
    await run(fx, 'two');
    await run(fx, 'three');
    await type(fx, 'dra');
    const up = await key(fx, 'ArrowUp');
    expect(up.defaultPrevented).toBe(true);
    expect(field(fx).value).toBe('three');
    await key(fx, 'ArrowUp');
    expect(field(fx).value).toBe('two');
    await key(fx, 'ArrowUp');
    expect(field(fx).value).toBe('one');
    await key(fx, 'ArrowUp');
    expect(field(fx).value).toBe('one'); // stops at the oldest
    await key(fx, 'ArrowDown');
    expect(field(fx).value).toBe('two');
    await key(fx, 'ArrowDown');
    await key(fx, 'ArrowDown');
    expect(field(fx).value).toBe('dra');
    await key(fx, 'ArrowDown');
    expect(field(fx).value).toBe('dra');
  });

  it('ArrowUp then Enter re-runs the previous command', async () => {
    const fx = await render();
    await run(fx, 'status');
    await key(fx, 'ArrowUp');
    await key(fx, 'Enter');
    expect(fx.componentInstance.commands).toEqual(['status', 'status']);
  });

  it('the history keeps only historyLimit commands', async () => {
    const fx = await render();
    fx.componentInstance.limit.set(2);
    await flush(fx);
    await run(fx, 'a');
    await run(fx, 'b');
    await run(fx, 'c');
    await key(fx, 'ArrowUp');
    await key(fx, 'ArrowUp');
    await key(fx, 'ArrowUp');
    expect(field(fx).value).toBe('b');
  });

  it('historyLimit 0 or negative keeps no history and does not throw', async () => {
    const fx = await render();
    for (const l of [0, -3]) {
      fx.componentInstance.limit.set(l);
      await flush(fx);
      await run(fx, 'x');
      await key(fx, 'ArrowUp');
      expect(field(fx).value).toBe('');
    }
    expect(fx.componentInstance.commands.length).toBe(2);
  });

  it('Ctrl+L clears the screen but keeps the history; a plain "l" does nothing special', async () => {
    const fx = await render();
    await run(fx, 'keep');
    const plain = await key(fx, 'l');
    expect(plain.defaultPrevented).toBe(false);
    expect(lines(fx).length).toBe(1);
    const ev = await key(fx, 'L', { ctrlKey: true });
    expect(ev.defaultPrevented).toBe(true);
    expect(lines(fx).length).toBe(0);
    await key(fx, 'ArrowUp');
    expect(field(fx).value).toBe('keep');
  });

  it('clear() empties the screen and the welcome message stays', async () => {
    const fx = await render();
    fx.componentInstance.welcome.set('hello');
    await run(fx, 'x');
    fx.componentInstance.term().clear();
    await flush(fx);
    expect(lineText(fx)).toEqual(['hello']);
  });

  it('Enter during IME composition is ignored', async () => {
    const fx = await render();
    await type(fx, 'nihon');
    await key(fx, 'Enter', { isComposing: true });
    expect(fx.componentInstance.commands).toEqual([]);
    expect(field(fx).value).toBe('nihon');
  });

  it('clicking the terminal focuses the input unless text is selected', async () => {
    const fx = await render();
    root(fx).querySelector('tng-terminal')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(document.activeElement).toBe(field(fx));
    field(fx).blur();
    const sel = vi.spyOn(document, 'getSelection').mockReturnValue({ isCollapsed: false } as Selection);
    fx.componentInstance.term().focus();
    expect(document.activeElement).not.toBe(field(fx));
    sel.mockRestore();
  });

  describe('hostile and extreme input', () => {
    it('markup in commands and responses is shown as text', async () => {
      const fx = await render();
      await run(fx, '<img src=x onerror=alert(1)>');
      fx.componentInstance.term().respond('<script>alert(1)</script>');
      fx.componentInstance.term().info('<b>bold</b>');
      await flush(fx);
      expect(root(fx).querySelector('img')).toBeNull();
      expect(root(fx).querySelector('script')).toBeNull();
      expect(root(fx).querySelector('.tng-terminal__screen b')).toBeNull();
      expect(lineText(fx)[1]).toBe('<script>alert(1)</script>');
    });

    it('escape sequences, control characters and RTL marks pass through as plain text', async () => {
      const fx = await render();
      const nasty = '\u001b[2J\u001b[31mred\u0000\u0007 ‮ evil';
      fx.componentInstance.term().respond(nasty);
      await flush(fx);
      expect(lines(fx)[0].textContent).toContain('red');
      expect(root(fx).querySelectorAll('.tng-terminal__line').length).toBe(1);
    });

    it('a 200,000 character command is accepted as one line', async () => {
      const fx = await render();
      const big = 'x'.repeat(200_000);
      await run(fx, big);
      expect(fx.componentInstance.commands[0].length).toBe(200_000);
    });

    it('the scrollback is capped at 1000 lines (oldest dropped)', async () => {
      const fx = await render();
      fx.componentInstance.term().respond(Array.from({ length: 1500 }, (_, i) => `l${i}`).join('\n'));
      await flush(fx);
      expect(lines(fx).length).toBe(1000);
      expect(lineText(fx)[0]).toBe('l500');
      expect(lineText(fx)[999]).toBe('l1499');
    });

    it('respond with non-string values never throws', async () => {
      const fx = await render();
      const t = fx.componentInstance.term();
      for (const v of [null, undefined, 42, {}, [], '']) t.respond(v as unknown as string);
      await flush(fx);
      expect(lines(fx).length).toBeGreaterThan(0);
    });

    it('respond before any command and several rapid Enter presses keep ordering', async () => {
      const fx = await render();
      fx.componentInstance.term().respond('first');
      for (let i = 0; i < 20; i++) await run(fx, `c${i}`);
      expect(fx.componentInstance.commands.length).toBe(20);
      expect(lineText(fx)[0]).toBe('first');
      expect(lineText(fx)[20]).toBe('$c19');
    });

    it('other keys do nothing special', async () => {
      const fx = await render();
      for (const k of ['Tab', 'Escape', 'a', 'Delete', 'ArrowLeft']) {
        const ev = await key(fx, k);
        expect(ev.defaultPrevented, k).toBe(false);
      }
    });
  });

  describe('scrolling and lifecycle', () => {
    it('scrolls the screen to the bottom after new output', async () => {
      vi.useFakeTimers();
      const fx = await render();
      const screen = root(fx).querySelector('.tng-terminal__screen') as HTMLElement;
      Object.defineProperty(screen, 'scrollHeight', { configurable: true, get: () => 777 });
      fx.componentInstance.term().respond('x');
      await vi.advanceTimersByTimeAsync(5);
      expect(screen.scrollTop).toBe(777);
    });

    it('destroying with a scroll timer pending does not throw', async () => {
      vi.useFakeTimers();
      const fx = await render();
      fx.componentInstance.term().respond('x');
      fx.destroy();
      await expect(vi.advanceTimersByTimeAsync(10)).resolves.not.toThrow();
    });
  });
});
