import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngHotkey, TngHotkeyCheatsheet, TngHotkeyService } from './hotkey';
import { tngFormatStep, tngHotkeyId, tngMatchesStep, tngParseHotkey, tngParseStep } from './hotkey-utils';

function key(init: KeyboardEventInit & { key: string }, target?: EventTarget): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  if (target) Object.defineProperty(e, 'target', { value: target });
  return e;
}

describe('hotkey combo parsing', () => {
  it('parses modifiers and the main key', () => {
    expect(tngParseStep('ctrl+shift+p', false)).toEqual({ key: 'p', ctrl: true, meta: false, alt: false, shift: true });
    expect(tngParseStep('Alt+Enter', false)).toEqual({ key: 'enter', ctrl: false, meta: false, alt: true, shift: false });
  });

  it('maps mod to Cmd on Apple and Ctrl elsewhere', () => {
    expect(tngParseStep('mod+s', true)).toMatchObject({ meta: true, ctrl: false, key: 's' });
    expect(tngParseStep('mod+s', false)).toMatchObject({ meta: false, ctrl: true, key: 's' });
  });

  it('resolves aliases and literal plus', () => {
    expect(tngParseStep('esc', false)?.key).toBe('escape');
    expect(tngParseStep('ctrl+space', false)?.key).toBe(' ');
    expect(tngParseStep('ctrl++', false)).toMatchObject({ key: '+', ctrl: true });
    expect(tngParseStep('?', false)?.key).toBe('?');
  });

  it('rejects an empty combo and two main keys', () => {
    expect(tngParseStep('', false)).toBeNull();
    expect(tngParseStep('ctrl+', false)).toBeNull();
    expect(tngParseStep('a+b', false)).toBeNull();
    expect(tngParseHotkey('g then ', false)).toEqual([]);
  });

  it('parses sequences', () => {
    const steps = tngParseHotkey('g then h', false);
    expect(steps.map((s) => s.key)).toEqual(['g', 'h']);
    expect(tngHotkeyId(steps)).toBe('g>h');
  });

  it('formats key caps per platform', () => {
    expect(tngFormatStep(tngParseStep('mod+shift+k', true)!, true)).toEqual(['⇧', '⌘', 'K']);
    expect(tngFormatStep(tngParseStep('mod+shift+k', false)!, false)).toEqual(['Ctrl', 'Shift', 'K']);
    expect(tngFormatStep(tngParseStep('escape', false)!, false)).toEqual(['Esc']);
  });
});

describe('hotkey matching', () => {
  const step = (c: string) => tngParseStep(c, false)!;

  it('requires the exact modifiers', () => {
    expect(tngMatchesStep({ key: 's', code: 'KeyS', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }, step('ctrl+s'))).toBe(true);
    expect(tngMatchesStep({ key: 's', code: 'KeyS', ctrlKey: true, metaKey: false, altKey: false, shiftKey: true }, step('ctrl+s'))).toBe(false);
    expect(tngMatchesStep({ key: 's', code: 'KeyS', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }, step('ctrl+s'))).toBe(false);
  });

  it('matches letters in upper case (Shift or Caps Lock)', () => {
    expect(tngMatchesStep({ key: 'P', code: 'KeyP', ctrlKey: true, metaKey: false, altKey: false, shiftKey: true }, step('ctrl+shift+p'))).toBe(true);
  });

  it('falls back to the physical key when event.key is not Latin', () => {
    expect(tngMatchesStep({ key: 'ф', code: 'KeyA', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }, step('ctrl+a'))).toBe(true);
    expect(tngMatchesStep({ key: 'ß', code: 'KeyS', ctrlKey: false, metaKey: false, altKey: true, shiftKey: false }, step('alt+s'))).toBe(true);
  });

  it('follows the layout when event.key is Latin (code is not used)', () => {
    // Dvorak: the physical KeyS position types "o"
    expect(tngMatchesStep({ key: 'o', code: 'KeyS', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }, step('ctrl+s'))).toBe(false);
    expect(tngMatchesStep({ key: 's', code: 'KeyO', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }, step('ctrl+s'))).toBe(true);
  });

  it('ignores Shift for punctuation such as ?', () => {
    expect(tngMatchesStep({ key: '?', code: 'Slash', ctrlKey: false, metaKey: false, altKey: false, shiftKey: true }, step('?'))).toBe(true);
    expect(tngMatchesStep({ key: '?', code: 'Slash', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }, step('?'))).toBe(true);
  });
});

describe('TngHotkeyService', () => {
  let service: TngHotkeyService;
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(TngHotkeyService);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('fires a single combo and prevents default', () => {
    const fn = vi.fn();
    service.register('ctrl+s', fn);
    const e = key({ key: 's', code: 'KeyS', ctrlKey: true });
    service.handleKeydown(e);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(e.defaultPrevented).toBe(true);
  });

  it('does not prevent default when asked not to', () => {
    service.register('ctrl+s', () => undefined, { preventDefault: false });
    const e = key({ key: 's', code: 'KeyS', ctrlKey: true });
    service.handleKeydown(e);
    expect(e.defaultPrevented).toBe(false);
  });

  it('runs a two step sequence within the window', () => {
    const fn = vi.fn();
    service.register('g then h', fn);
    service.handleKeydown(key({ key: 'g', code: 'KeyG' }));
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(900);
    service.handleKeydown(key({ key: 'h', code: 'KeyH' }));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('forgets a sequence after one second', () => {
    const fn = vi.fn();
    service.register('g then h', fn);
    service.handleKeydown(key({ key: 'g', code: 'KeyG' }));
    vi.advanceTimersByTime(1100);
    service.handleKeydown(key({ key: 'h', code: 'KeyH' }));
    expect(fn).not.toHaveBeenCalled();
  });

  it('resets a sequence on a wrong key and ignores modifier presses in between', () => {
    const fn = vi.fn();
    service.register('g then h', fn);
    service.handleKeydown(key({ key: 'g', code: 'KeyG' }));
    service.handleKeydown(key({ key: 'Shift', code: 'ShiftLeft', shiftKey: true }));
    service.handleKeydown(key({ key: 'x', code: 'KeyX' }));
    service.handleKeydown(key({ key: 'h', code: 'KeyH' }));
    expect(fn).not.toHaveBeenCalled();
    service.handleKeydown(key({ key: 'g', code: 'KeyG' }));
    service.handleKeydown(key({ key: 'h', code: 'KeyH' }));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('supports three steps', () => {
    const fn = vi.fn();
    service.register('g then i then n', fn);
    for (const k of ['g', 'i', 'n']) service.handleKeydown(key({ key: k }));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('skips inputs unless allowInInputs is set', () => {
    const plain = vi.fn();
    const always = vi.fn();
    service.register('ctrl+k', plain);
    service.register('ctrl+j', always, { allowInInputs: true });
    const input = document.createElement('input');
    document.body.appendChild(input);
    service.handleKeydown(key({ key: 'k', ctrlKey: true }, input));
    service.handleKeydown(key({ key: 'j', ctrlKey: true }, input));
    expect(plain).not.toHaveBeenCalled();
    expect(always).toHaveBeenCalledTimes(1);
    input.remove();
  });

  it('limits an element scoped shortcut to events inside that element', () => {
    const fn = vi.fn();
    const box = document.createElement('div');
    const inner = document.createElement('button');
    box.appendChild(inner);
    document.body.appendChild(box);
    service.register('x', fn, { scope: box });
    service.handleKeydown(key({ key: 'x' }, document.body));
    expect(fn).not.toHaveBeenCalled();
    service.handleKeydown(key({ key: 'x' }, inner));
    expect(fn).toHaveBeenCalledTimes(1);
    box.remove();
  });

  it('listens on the document once and removes it with the last shortcut', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const off1 = service.register('a', () => undefined);
    const off2 = service.register('b', () => undefined);
    expect(add.mock.calls.filter((c) => c[0] === 'keydown').length).toBe(1);
    off1();
    expect(remove.mock.calls.filter((c) => c[0] === 'keydown').length).toBe(0);
    off2();
    expect(remove.mock.calls.filter((c) => c[0] === 'keydown').length).toBe(1);
  });

  it('exposes the registered shortcuts as a signal and updates it', () => {
    const off = service.register('mod+s', () => undefined, { description: 'Save', group: 'File' });
    expect(service.shortcuts().length).toBe(1);
    expect(service.shortcuts()[0]).toMatchObject({ combo: 'mod+s', description: 'Save', group: 'File', scope: 'global' });
    off();
    expect(service.shortcuts().length).toBe(0);
  });

  it('warns once about a conflict', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    service.register('ctrl+s', () => undefined);
    service.register('ctrl+s', () => undefined);
    service.register('ctrl+s', () => undefined);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('warns about a combo that is the start of a sequence', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    service.register('g', () => undefined);
    service.register('g then h', () => undefined);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('does not warn for the same combo on different elements', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const a = document.createElement('div');
    const b = document.createElement('div');
    service.register('x', () => undefined, { scope: a });
    service.register('x', () => undefined, { scope: b });
    expect(warn).not.toHaveBeenCalled();
  });
});

@Component({
  imports: [TngHotkey, TngHotkeyCheatsheet],
  template: `
    <button tngHotkey="ctrl+s" description="Save the file" group="File" [disabled]="off()" (triggered)="saved.set(saved() + 1)">Save</button>
    <tng-hotkey-cheatsheet />
  `,
})
class Host {
  readonly off = signal(false);
  readonly saved = signal(0);
}

describe('tngHotkey directive and cheat sheet', () => {
  it('fires triggered from the document listener and stops when disabled', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true }));
    expect(f.componentInstance.saved()).toBe(1);
    f.componentInstance.off.set(true);
    f.detectChanges();
    await f.whenStable();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true }));
    expect(f.componentInstance.saved()).toBe(1);
    f.destroy();
    expect(TestBed.inject(TngHotkeyService).shortcuts().length).toBe(0);
  });

  it('opens the cheat sheet with ? and lists described shortcuts by group', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '?', shiftKey: true, bubbles: true }));
    f.detectChanges();
    await f.whenStable();
    const root: HTMLElement = f.nativeElement.ownerDocument.body;
    const headings = Array.from(root.querySelectorAll('.tng-hotkeys__heading')).map((h) => h.textContent?.trim());
    expect(headings).toEqual(['File', 'Help']);
    expect(root.querySelectorAll('.tng-hotkeys__row').length).toBe(2);
    expect(root.querySelectorAll('.tng-hotkeys__row kbd').length).toBeGreaterThanOrEqual(3);
    f.destroy();
  });
});
