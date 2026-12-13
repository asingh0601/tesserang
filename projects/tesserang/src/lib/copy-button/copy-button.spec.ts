import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCopyButton, TngCopyValue, tngCopyText } from './copy-button';

@Component({
  imports: [TngCopyButton],
  template: `<tng-copy-button [value]="value()" variant="text" [timeout]="500" (copied)="done.set($event)" (failed)="err.set(true)" />`,
})
class Host {
  readonly value = signal<TngCopyValue>('hello');
  readonly done = signal('');
  readonly err = signal(false);
}

describe('tngCopyText', () => {
  it('uses navigator.clipboard when it works', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await tngCopyText('abc', document, { clipboard: { writeText } } as unknown as Navigator)).toBe(true);
    expect(writeText).toHaveBeenCalledWith('abc');
  });

  it('falls back to a hidden textarea when the clipboard rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const exec = vi.fn().mockReturnValue(true);
    (document as unknown as { execCommand: unknown }).execCommand = exec;
    expect(await tngCopyText('abc', document, { clipboard: { writeText } } as unknown as Navigator)).toBe(true);
    expect(exec).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea[aria-hidden="true"]')).toBeNull();
  });

  it('reports failure when nothing works', async () => {
    (document as unknown as { execCommand: unknown }).execCommand = vi.fn().mockReturnValue(false);
    expect(await tngCopyText('abc', document, undefined)).toBe(false);
  });
});

describe('TngCopyButton', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }

  it('copies, shows the copied state and announces it, then returns to idle', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const f = await render();
    const el: HTMLElement = f.nativeElement;
    const btn = el.querySelector('button') as HTMLButtonElement;
    expect(btn.textContent).toContain('Copy');
    btn.click();
    await vi.advanceTimersByTimeAsync(0);
    f.detectChanges();
    expect(writeText).toHaveBeenCalledWith('hello');
    expect(f.componentInstance.done()).toBe('hello');
    expect(btn.textContent).toContain('Copied');
    expect(el.querySelector('[role="status"]')?.textContent).toBe('Copied');
    await vi.advanceTimersByTimeAsync(600);
    f.detectChanges();
    expect(btn.textContent).toContain('Copy');
    expect(btn.textContent).not.toContain('Copied');
  });

  it('calls a value function at click time', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const f = await render();
    let n = 0;
    f.componentInstance.value.set(() => `v${++n}`);
    f.detectChanges();
    (f.nativeElement.querySelector('button') as HTMLButtonElement).click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith('v1');
  });

  it('shows the error state when copying fails', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('no')) } });
    (document as unknown as { execCommand: unknown }).execCommand = vi.fn().mockReturnValue(false);
    const f = await render();
    (f.nativeElement.querySelector('button') as HTMLButtonElement).click();
    await vi.advanceTimersByTimeAsync(0);
    f.detectChanges();
    expect(f.componentInstance.err()).toBe(true);
    expect(f.nativeElement.querySelector('tng-copy-button').classList.contains('tng-copy--error')).toBe(true);
    expect(f.nativeElement.querySelector('[role="status"]').textContent).toBe('Copy failed');
  });

  it('fails (instead of copying the word "undefined") when the value is null or a function returns nothing, and copies numbers as text', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const f = await render();
    const btn = f.nativeElement.querySelector('button') as HTMLButtonElement;
    for (const v of [null, undefined, () => undefined, () => Promise.reject(new Error('x'))]) {
      f.componentInstance.value.set(v as unknown as TngCopyValue);
      f.componentInstance.err.set(false);
      f.detectChanges();
      btn.click();
      await vi.advanceTimersByTimeAsync(0);
      expect(f.componentInstance.err()).toBe(true);
    }
    expect(writeText).not.toHaveBeenCalled();
    f.componentInstance.value.set(42 as unknown as TngCopyValue);
    f.detectChanges();
    btn.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith('42');
  });
});
