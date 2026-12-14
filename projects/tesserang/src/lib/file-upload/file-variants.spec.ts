import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFileUpload, TngFileUploadVariant } from './file-upload';
import { TngFilePicker } from './file-picker';
import { TngFileDrop } from './file-drop';
import { TngPickedFileRejection, tngFileMatchesAccept, tngFilterFiles } from './file-rules';

const file = (name: string, type = 'text/plain', size?: number) => {
  const f = new File(['x'], name, { type });
  if (size !== undefined) Object.defineProperty(f, 'size', { value: size });
  return f;
};

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngFileUpload, TngFilePicker, TngFileDrop],
  template: `
    <tng-file-upload id="u" [variant]="variant()" [loading]="loading()" accept=".pdf" [multiple]="true" (selected)="selected.push($event)" (rejected)="uploadRejected.push($event)">Attach</tng-file-upload>
    <button id="p" type="button" tngFilePicker [accept]="accept()" [multiple]="multiple()" [maxFileSize]="max()" [maxFiles]="maxFiles()" [disabled]="disabled()" (filesPicked)="picked.push($event)" (rejected)="pickRejected.push($event)">Pick</button>
    <div id="d" tngFileDrop [accept]="accept()" [multiple]="multiple()" [maxFileSize]="max()" [disabled]="disabled()" [dropOverlay]="overlay()" (filesDropped)="dropped.push($event)" (rejected)="dropRejected.push($event)">Zone</div>
  `,
})
class Host {
  variant = signal<TngFileUploadVariant>('button');
  loading = signal(false);
  accept = signal<string | undefined>('.pdf,image/*');
  multiple = signal(true);
  max = signal<number | null>(null);
  maxFiles = signal<number | null>(null);
  disabled = signal(false);
  overlay = signal('Drop files to attach');
  selected: File[][] = [];
  uploadRejected: TngPickedFileRejection[][] = [];
  picked: File[][] = [];
  pickRejected: TngPickedFileRejection[][] = [];
  dropped: File[][] = [];
  dropRejected: TngPickedFileRejection[][] = [];
}

describe('file rules', () => {
  it('matches extensions, exact types and wildcards', () => {
    expect(tngFileMatchesAccept(file('a.PDF'), '.pdf')).toBe(true);
    expect(tngFileMatchesAccept(file('a.png', 'image/png'), 'image/*')).toBe(true);
    expect(tngFileMatchesAccept(file('a.txt', 'text/plain'), 'application/pdf')).toBe(false);
    expect(tngFileMatchesAccept(file('a.txt'), '')).toBe(true);
  });

  it('sorts accepted and rejected with the reasons', () => {
    const r = tngFilterFiles([file('a.pdf'), file('b.exe'), file('c.pdf', 'application/pdf', 999), file('d.pdf'), file('e.pdf')], { accept: '.pdf', maxFileSize: 500, maxFiles: 2, multiple: true });
    expect(r.accepted.map((f) => f.name)).toEqual(['a.pdf', 'd.pdf']);
    expect(r.rejected.map((x) => x.reason)).toEqual(['type', 'size', 'count']);
  });

  it('without multiple only one file is kept', () => {
    const r = tngFilterFiles([file('a.pdf'), file('b.pdf')], { multiple: false });
    expect(r.accepted.length).toBe(1);
    expect(r.rejected[0].reason).toBe('count');
  });
});

describe('tng-file-upload variants', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const u = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#u') as HTMLElement;
  const native = (fx: { nativeElement: HTMLElement }) => u(fx).querySelector('input[type=file]') as HTMLInputElement;

  function choose(el: HTMLInputElement, files: File[]) {
    Object.defineProperty(el, 'files', { value: files, configurable: true });
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  it('button variant draws only a button with the projected label, no zone', async () => {
    const fx = await render();
    const b = u(fx).querySelector('button.tng-file-upload__trigger') as HTMLButtonElement;
    expect(b.textContent!.trim()).toBe('Attach');
    expect(u(fx).querySelector('.tng-file-upload__zone')).toBeNull();
    expect(u(fx).classList.contains('tng-file-upload--button')).toBe(true);
  });

  it('the button opens the native chooser and files come out of selected, no list in button mode', async () => {
    const fx = await render();
    const spy = vi.spyOn(native(fx), 'click');
    (u(fx).querySelector('button') as HTMLButtonElement).click();
    expect(spy).toHaveBeenCalled();
    choose(native(fx), [file('a.pdf', 'application/pdf'), file('b.exe')]);
    fx.detectChanges();
    expect(fx.componentInstance.selected[0].map((f) => f.name)).toEqual(['a.pdf']);
    expect(fx.componentInstance.uploadRejected[0][0].reason).toBe('type');
    expect(u(fx).querySelector('.tng-file-upload__list')).toBeNull();
    expect(u(fx).querySelector('.tng-file-upload__errors')).not.toBeNull();
  });

  it('inline variant keeps the file list under the button', async () => {
    const fx = await render();
    fx.componentInstance.variant.set('inline');
    fx.detectChanges();
    choose(native(fx), [file('a.pdf', 'application/pdf')]);
    fx.detectChanges();
    expect(u(fx).querySelector('.tng-file-upload__list')).not.toBeNull();
    expect(u(fx).querySelector('.tng-file-upload__zone')).toBeNull();
  });

  it('zone is still the default look and loading marks the button busy', async () => {
    const fx = await render();
    fx.componentInstance.variant.set('zone');
    fx.detectChanges();
    expect(u(fx).querySelector('.tng-file-upload__zone')).not.toBeNull();
    fx.componentInstance.variant.set('button');
    fx.componentInstance.loading.set(true);
    fx.detectChanges();
    const b = u(fx).querySelector('button') as HTMLButtonElement;
    expect(b.getAttribute('aria-busy')).toBe('true');
    expect(b.classList.contains('tng-file-upload__trigger--busy')).toBe(true);
  });
});

describe('tngFilePicker', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }

  it('a click creates a hidden file input with the attributes and clicks it', async () => {
    const fx = await render();
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    (fx.nativeElement.querySelector('#p') as HTMLElement).click();
    const input = document.body.querySelector('input[type=file][hidden]') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.multiple).toBe(true);
    expect(input.getAttribute('accept')).toBe('.pdf,image/*');
    expect(click).toHaveBeenCalled();
    click.mockRestore();
    fx.destroy();
    expect(document.body.querySelector('input[type=file][hidden]')).toBeNull();
  });

  it('emits accepted files and rejections after a choice', async () => {
    const fx = await render();
    fx.componentInstance.max.set(100);
    fx.detectChanges();
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    (fx.nativeElement.querySelector('#p') as HTMLElement).click();
    click.mockRestore();
    const input = document.body.querySelector('input[type=file][hidden]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file('a.pdf', 'application/pdf'), file('b.zip', 'application/zip'), file('c.pdf', 'application/pdf', 500)], configurable: true });
    input.dispatchEvent(new Event('change'));
    expect(fx.componentInstance.picked[0].map((f) => f.name)).toEqual(['a.pdf']);
    expect(fx.componentInstance.pickRejected[0].map((r) => r.reason)).toEqual(['type', 'size']);
  });

  it('does nothing while disabled', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    (fx.nativeElement.querySelector('#p') as HTMLElement).click();
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
    expect((fx.nativeElement.querySelector('#p') as HTMLElement).getAttribute('aria-disabled')).toBe('true');
  });
});

describe('tngFileDrop', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const zone = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#d') as HTMLElement;
  function drag(el: HTMLElement, type: string, files: File[] | null, kind: 'Files' | 'text/plain' = 'Files') {
    const e = new Event(type, { cancelable: true, bubbles: true });
    const list = files ?? [];
    Object.defineProperty(e, 'dataTransfer', { value: { types: [kind], files: list, dropEffect: 'none' } });
    el.dispatchEvent(e);
    return e;
  }

  it('shows the drag-over state with the overlay text while files are over, and clears it on leave', async () => {
    const fx = await render();
    drag(zone(fx), 'dragenter', null);
    fx.detectChanges();
    expect(zone(fx).classList.contains('tng-file-drop--over')).toBe(true);
    expect(zone(fx).getAttribute('data-tng-drop-label')).toBe('Drop files to attach');
    drag(zone(fx), 'dragleave', null);
    fx.detectChanges();
    expect(zone(fx).classList.contains('tng-file-drop--over')).toBe(false);
    expect(zone(fx).getAttribute('data-tng-drop-label')).toBeNull();
  });

  it('nested enter and leave events keep the state until the last leave', async () => {
    const fx = await render();
    drag(zone(fx), 'dragenter', null);
    drag(zone(fx), 'dragenter', null);
    drag(zone(fx), 'dragleave', null);
    fx.detectChanges();
    expect(zone(fx).classList.contains('tng-file-drop--over')).toBe(true);
    drag(zone(fx), 'dragleave', null);
    fx.detectChanges();
    expect(zone(fx).classList.contains('tng-file-drop--over')).toBe(false);
  });

  it('ignores text drags', async () => {
    const fx = await render();
    drag(zone(fx), 'dragenter', null, 'text/plain');
    fx.detectChanges();
    expect(zone(fx).classList.contains('tng-file-drop--over')).toBe(false);
  });

  it('a drop emits the accepted files and the rejected ones', async () => {
    const fx = await render();
    drag(zone(fx), 'dragenter', null);
    const e = drag(zone(fx), 'drop', [file('a.pdf', 'application/pdf'), file('b.exe')]);
    fx.detectChanges();
    expect(e.defaultPrevented).toBe(true);
    expect(fx.componentInstance.dropped[0].map((f) => f.name)).toEqual(['a.pdf']);
    expect(fx.componentInstance.dropRejected[0][0].reason).toBe('type');
    expect(zone(fx).classList.contains('tng-file-drop--over')).toBe(false);
  });

  it('a single drop (multiple off) keeps one file', async () => {
    const fx = await render();
    fx.componentInstance.multiple.set(false);
    fx.detectChanges();
    drag(zone(fx), 'drop', [file('a.pdf', 'application/pdf'), file('b.pdf', 'application/pdf')]);
    expect(fx.componentInstance.dropped[0].length).toBe(1);
    expect(fx.componentInstance.dropRejected[0][0].reason).toBe('count');
  });

  it('disabled ignores the drag and the drop', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    drag(zone(fx), 'dragenter', null);
    fx.detectChanges();
    expect(zone(fx).classList.contains('tng-file-drop--over')).toBe(false);
    const e = drag(zone(fx), 'drop', [file('a.pdf', 'application/pdf')]);
    expect(e.defaultPrevented).toBe(false);
    expect(fx.componentInstance.dropped.length).toBe(0);
  });
});
