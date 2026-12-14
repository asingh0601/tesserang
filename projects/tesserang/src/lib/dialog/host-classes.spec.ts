import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDialog } from './dialog';
import { tngFocusInitial, tngSyncHostClasses } from './modal-utils';

@Component({
  imports: [TngDialog],
  template: `
    <tng-dialog [(visible)]="open" header="Title" [class]="cls()" maskClass="from-input">
      <div tngHeader><button type="button" id="chip">copy</button></div>
      <input id="first" />
    </tng-dialog>
  `,
})
class Host {
  readonly open = signal(false);
  readonly cls = signal('wide narrow');
}

describe('classes of an overlay host', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('are copied to the mask of an open dialog and kept in sync', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    f.componentInstance.open.set(true);
    f.detectChanges();
    await f.whenStable();
    await new Promise((r) => setTimeout(r, 0));
    const mask = document.body.querySelector<HTMLElement>('.tng-dialog__mask')!;
    expect(mask).toBeTruthy();
    expect(mask.classList.contains('wide')).toBe(true);
    expect(mask.classList.contains('from-input')).toBe(true);
    expect(mask.classList.contains('tng-dialog-host')).toBe(false);
    f.componentInstance.cls.set('wide other');
    f.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
    expect(mask.classList.contains('narrow')).toBe(false);
    expect(mask.classList.contains('other')).toBe(true);
  });

  it('tngSyncHostClasses stops and removes what it copied', async () => {
    const host = document.createElement('div');
    host.className = 'a ng-star tng-foo-host';
    const target = document.createElement('div');
    const stop = tngSyncHostClasses(host, target);
    expect(Array.from(target.classList)).toEqual(['a']);
    stop();
    expect(target.classList.contains('a')).toBe(false);
  });
});

describe('initial focus', () => {
  it('prefers a control of the body over one in the header', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div class="tng-dialog__header"><button id="chip">c</button></div><div class="tng-dialog__body"><input id="body" /></div>';
    document.body.appendChild(root);
    const rects = () => [{} as DOMRect] as unknown as DOMRectList;
    root.querySelectorAll('button,input').forEach((e) => ((e as HTMLElement).getClientRects = rects));
    tngFocusInitial(root);
    expect(document.activeElement?.id).toBe('body');
    root.remove();
  });

  it('uses an element marked tngAutoFocus first', () => {
    const root = document.createElement('div');
    root.innerHTML = '<input id="a" /><input id="b" tngAutoFocus />';
    document.body.appendChild(root);
    tngFocusInitial(root);
    expect(document.activeElement?.id).toBe('b');
    root.remove();
  });
});
