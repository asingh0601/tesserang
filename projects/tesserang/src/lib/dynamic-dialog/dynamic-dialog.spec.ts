import { ApplicationRef, Component, inject, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TNG_DIALOG_DATA, TngDialogRef, TngDialogService } from './dynamic-dialog';

@Component({
  selector: 'test-body',
  template: `<p class="body-text">Hello {{ data.name }} {{ suffix() }}</p><button class="done" (click)="ref.close('saved')">Done</button>`,
})
class Body {
  readonly data = inject(TNG_DIALOG_DATA) as { name: string };
  readonly ref = inject(TngDialogRef);
  readonly suffix = input('');
}

describe('TngDialogService', () => {
  let service: TngDialogService;
  let app: ApplicationRef;

  const dialogs = () => document.querySelectorAll('.tng-dialog');
  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

  beforeEach(() => {
    service = TestBed.inject(TngDialogService);
    app = TestBed.inject(ApplicationRef);
  });

  afterEach(() => {
    service.closeAll();
    TestBed.resetTestingModule();
  });

  it('opens a component in a dialog with the header, data and inputs', async () => {
    const ref = service.open(Body, { header: 'Greeting', width: '20rem', data: { name: 'Ada' }, inputs: { suffix: '!' } });
    app.tick();
    await app.whenStable();
    expect(dialogs().length).toBe(1);
    expect(document.querySelector('.tng-dialog__title')?.textContent).toContain('Greeting');
    expect(document.querySelector('.body-text')?.textContent).toBe('Hello Ada !');
    expect(ref.componentInstance).toBeInstanceOf(Body);
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('closes with a result from the component, completes onClose and cleans up', async () => {
    const ref = service.open<Body, unknown, string>(Body, { data: { name: 'Ada' } });
    app.tick();
    const results: (string | undefined)[] = [];
    ref.onClose.subscribe((r) => results.push(r));
    (document.querySelector('.done') as HTMLElement).click();
    app.tick();
    expect(results).toEqual(['saved']);
    expect(ref.result()).toBe('saved');
    expect(ref.closed()).toBe(true);
    expect(dialogs().length).toBe(0);
    expect(document.querySelector('.tng-dynamic-dialog-host')).toBeNull();
    expect(document.body.style.overflow).not.toBe('hidden');
    // a late subscriber still gets the result
    let late: string | undefined;
    ref.onClose.subscribe((r) => (late = r));
    expect(late).toBe('saved');
  });

  it('dismisses with undefined on Escape, the close button and the backdrop', async () => {
    const a = service.open(Body, { data: { name: 'a' } });
    app.tick();
    await app.whenStable();
    escape();
    app.tick();
    expect(a.closed()).toBe(true);
    expect(a.result()).toBeUndefined();

    const b = service.open(Body, { data: { name: 'b' } });
    app.tick();
    (document.querySelector('.tng-dialog__close') as HTMLElement).click();
    app.tick();
    expect(b.closed()).toBe(true);

    const c = service.open(Body, { data: { name: 'c' }, dismissableMask: true });
    app.tick();
    document.querySelector('.tng-dialog__mask')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    app.tick();
    expect(c.closed()).toBe(true);
    expect(dialogs().length).toBe(0);
  });

  it('honours closable and closeOnEscape', async () => {
    const a = service.open(Body, { data: { name: 'a' }, closable: false });
    app.tick();
    await app.whenStable();
    expect(document.querySelector('.tng-dialog__close')).toBeNull();
    escape();
    app.tick();
    expect(a.closed()).toBe(false);
    a.close();

    const b = service.open(Body, { data: { name: 'b' }, closeOnEscape: false });
    app.tick();
    escape();
    app.tick();
    expect(b.closed()).toBe(false);
  });

  it('stacks dialogs and gives Escape to the top one only', async () => {
    const first = service.open(Body, { header: 'one', data: { name: '1' } });
    app.tick();
    await app.whenStable();
    const second = service.open(Body, { header: 'two', data: { name: '2' } });
    app.tick();
    await app.whenStable();
    expect(dialogs().length).toBe(2);
    expect(service.openCount).toBe(2);

    escape();
    app.tick();
    expect(second.closed()).toBe(true);
    expect(first.closed()).toBe(false);
    expect(dialogs().length).toBe(1);
    // the page stays locked while one is still open
    expect(document.body.style.overflow).toBe('hidden');

    escape();
    app.tick();
    expect(first.closed()).toBe(true);
    expect(dialogs().length).toBe(0);
    expect(service.openCount).toBe(0);
  });

  it('close is idempotent', () => {
    const ref = service.open(Body, { data: { name: 'a' } });
    app.tick();
    ref.close('x');
    ref.close('y');
    expect(ref.result()).toBe('x');
  });
});
