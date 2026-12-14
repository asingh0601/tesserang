import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngFileRejection, TngFileUpload, TngUploadHandler } from './file-upload';

const file = (name: string, size = 10, type = 'text/plain') => {
  const f = new File(['x'.repeat(Math.min(size, 50))], name, { type });
  if (size > 50) Object.defineProperty(f, 'size', { value: size });
  return f;
};

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngFileUpload, FormsModule, ReactiveFormsModule],
  template: `
    <tng-file-upload
      id="a"
      #a
      [multiple]="multiple()"
      [accept]="accept()"
      [maxFileSize]="maxSize()"
      [maxFiles]="maxFiles()"
      [uploadHandler]="handler()"
      [showPreview]="preview()"
      [showClear]="showClear()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      ariaLabel="Attachments"
      name="docs"
      (selected)="selected.push($event)"
      (rejected)="rejected.push($event)"
      (removed)="removed.push($event)"
      (uploaded)="uploaded.push($event)"
      (uploadFailed)="failed.push($event)"
    />
    <tng-file-upload id="m" [multiple]="true" [(ngModel)]="model" />
    <tng-file-upload id="r" [multiple]="true" [formControl]="control" />
  `,
})
class Host {
  a = viewChild.required<TngFileUpload>('a');
  multiple = signal(true);
  accept = signal<string | undefined>(undefined);
  maxSize = signal<number | string | null>(null);
  maxFiles = signal<number | string | null>(null);
  handler = signal<TngUploadHandler | null>(null);
  preview = signal(true);
  showClear = signal(true);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(false);
  selected: File[][] = [];
  rejected: TngFileRejection[][] = [];
  removed: File[] = [];
  uploaded: File[][] = [];
  failed: { files: File[]; error: unknown }[] = [];
  model: File[] = [];
  control = new FormControl<File[]>([]);
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngFileUpload],
  template: `
    <tng-file-upload
      #u
      [multiple]="true"
      [autoUpload]="auto()"
      [pasteFiles]="paste()"
      [uploadHandler]="handler"
      (extraChange)="extras.push($event)"
    >
      <ng-template #item let-file let-setExtra="setExtra" let-extra="extra">
        <button type="button" class="cat" (click)="setExtra('invoices')">{{ extra ?? 'none' }}</button>
      </ng-template>
    </tng-file-upload>
  `,
})
class SlotHost {
  u = viewChild.required<TngFileUpload>('u');
  paste = signal(true);
  auto = signal(true);
  extras: { file: File; value: unknown }[] = [];
  calls: { files: File[]; extras: ReadonlyMap<File, unknown> }[] = [];
  release!: () => void;
  handler: TngUploadHandler = (files, extras) => {
    this.calls.push({ files, extras });
    return new Promise<void>((r) => (this.release = r));
  };
}

describe('TngFileUpload extras', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [SlotHost] });
    const fx = TestBed.createComponent(SlotHost);
    fx.detectChanges();
    await fx.whenStable();
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const el = fx.nativeElement as HTMLElement;
    const pick = async (files: File[]) => {
      const input = el.querySelector('input[type=file]') as HTMLInputElement;
      Object.defineProperty(input, 'files', { value: files, configurable: true });
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
    };
    return { fx, host: fx.componentInstance, el, flush, pick };
  }

  it('uploads on pick, shows a busy state and finishes when the handler resolves', async () => {
    const { host, el, flush, pick } = await setup();
    const f = new File(['x'], 'a.txt', { type: 'text/plain' });
    await pick([f]);
    expect(host.calls.length).toBe(1);
    expect(host.u().uploading()).toBe(true);
    expect(el.querySelector('[role=progressbar]')).not.toBeNull();
    expect(el.querySelector('tng-file-upload')!.getAttribute('aria-busy')).toBe('true');
    host.release();
    await flush();
    expect(host.u().uploading()).toBe(false);
    expect(el.querySelector('[role=progressbar]')).toBeNull();
    expect(host.u().fileEntries()[0].status).toBe('done');
  });

  it('clear() empties the list', async () => {
    const { host, el, flush, pick } = await setup();
    await pick([new File(['x'], 'a.txt')]);
    host.release();
    await flush();
    host.u().clear();
    await flush();
    expect(el.querySelectorAll('.tng-file-upload__item').length).toBe(0);
  });

  it('adds pasted files only when pasteFiles is on', async () => {
    const { host, el, flush } = await setup();
    const paste = () => {
      const e = new Event('paste', { bubbles: true, cancelable: true });
      Object.assign(e, { clipboardData: { files: [new File(['x'], 'shot.png', { type: 'image/png' })] } });
      el.querySelector('tng-file-upload')!.dispatchEvent(e);
      return e;
    };
    host.paste.set(false);
    await flush();
    expect(paste().defaultPrevented).toBe(false);
    expect(host.u().fileEntries().length).toBe(0);
    host.paste.set(true);
    await flush();
    expect(paste().defaultPrevented).toBe(true);
    expect(host.u().fileEntries().map((e) => e.file.name)).toEqual(['shot.png']);
  });

  it('renders the item slot per file and passes the extra value to the handler', async () => {
    const { host, el, flush, pick } = await setup();
    host.auto.set(false);
    await flush();
    await pick([new File(['x'], 'a.txt')]);
    const btn = el.querySelector('.cat') as HTMLButtonElement;
    expect(btn.textContent!.trim()).toBe('none');
    btn.click();
    await flush();
    expect(host.extras[0].value).toBe('invoices');
    expect(host.u().getExtra(host.extras[0].file)).toBe('invoices');
    expect((el.querySelector('.cat') as HTMLElement).textContent!.trim()).toBe('invoices');
    const p = host.u().upload();
    expect(host.calls.length).toBe(1);
    expect(host.calls[0].extras.get(host.extras[0].file)).toBe('invoices');
    host.release();
    await p;
  });
});

describe('TngFileUpload', () => {
  let urlCount = 0;
  const revoked: string[] = [];
  beforeEach(() => {
    urlCount = 0;
    revoked.length = 0;
    (URL as unknown as Record<string, unknown>)['createObjectURL'] = () => `blob:test/${++urlCount}`;
    (URL as unknown as Record<string, unknown>)['revokeObjectURL'] = (u: string) => revoked.push(u);
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    await flush();
    const el = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const q = (id: string, s: string) => el(id).querySelector(s) as HTMLElement | null;
    const qa = (id: string, s: string) => Array.from(el(id).querySelectorAll(s)) as HTMLElement[];
    const pick = async (id: string, files: File[]) => {
      const input = q(id, 'input[type=file]') as HTMLInputElement;
      Object.defineProperty(input, 'files', { value: files, configurable: true });
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
    };
    const dnd = (target: HTMLElement, type: string, files: File[] = [], extra: Record<string, unknown> = {}) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, { dataTransfer: { files, dropEffect: '' }, ...extra });
      target.dispatchEvent(e);
      return e;
    };
    const names = (id: string) => qa(id, '.tng-file-upload__name').map((n) => n.textContent);
    return { fx, host, flush, el, q, qa, pick, dnd, names };
  }

  describe('rendering and a11y', () => {
    it('renders a focusable button-like zone with a label, prompt and choose text', async () => {
      const { q } = await render();
      const zone = q('a', '.tng-file-upload__zone')!;
      expect(zone.getAttribute('role')).toBe('button');
      expect(zone.getAttribute('tabindex')).toBe('0');
      expect(zone.getAttribute('aria-label')).toBe('Attachments');
      expect(zone.hasAttribute('aria-disabled')).toBe(false);
      expect(q('a', '.tng-file-upload__prompt')!.textContent).toBe('Drag and drop files here, or');
      expect(q('a', '.tng-file-upload__button')!.textContent).toBe('Choose files');
      const native = q('a', 'input[type=file]') as HTMLInputElement;
      expect(native.getAttribute('aria-hidden')).toBe('true');
      expect(native.tabIndex).toBe(-1);
      expect(native.getAttribute('name')).toBe('docs');
      expect(native.multiple).toBe(true);
    });

    it('falls back to the prompt as the accessible name', async () => {
      const { fx, q } = await render();
      const bare = TestBed.createComponent(TngFileUpload);
      bare.detectChanges();
      expect(bare.nativeElement.querySelector('.tng-file-upload__zone').getAttribute('aria-label')).toBe('Drag and drop files here, or');
      expect(q('a', '.tng-file-upload__zone')).not.toBeNull();
      expect(fx).toBeTruthy();
    });

    it('accept, maxFileSize and maxFiles show a hint', async () => {
      const { host, flush, q } = await render();
      expect(q('a', '.tng-file-upload__hint')).toBeNull();
      host.accept.set('.pdf,image/*');
      host.maxSize.set(2048);
      host.maxFiles.set(3);
      await flush();
      expect(q('a', '.tng-file-upload__hint')!.textContent).toBe('.pdf,image/* · max 2.0 KB · up to 3 files');
      expect((q('a', 'input[type=file]') as HTMLInputElement).getAttribute('accept')).toBe('.pdf,image/*');
    });

    it('the host reflects disabled, invalid and fluid classes', async () => {
      const { host, flush, el } = await render();
      host.disabled.set(true);
      host.invalid.set(true);
      host.fluid.set(true);
      await flush();
      expect(el('a').classList.contains('tng-disabled')).toBe(true);
      expect(el('a').classList.contains('tng-invalid')).toBe(true);
      expect(el('a').classList.contains('tng-fluid')).toBe(true);
    });
  });

  describe('keyboard and picker', () => {
    it('Enter and Space on the zone open the native picker', async () => {
      const { q } = await render();
      const native = q('a', 'input[type=file]') as HTMLInputElement;
      const click = vi.spyOn(native, 'click').mockImplementation(() => {});
      const zone = q('a', '.tng-file-upload__zone')!;
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      zone.dispatchEvent(enter);
      const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
      zone.dispatchEvent(space);
      expect(click).toHaveBeenCalledTimes(2);
      expect(enter.defaultPrevented).toBe(true);
      expect(space.defaultPrevented).toBe(true);
    });

    it('clicking the zone opens the picker, but a click on the native input does not loop', async () => {
      const { q } = await render();
      const native = q('a', 'input[type=file]') as HTMLInputElement;
      const click = vi.spyOn(native, 'click').mockImplementation(() => {});
      q('a', '.tng-file-upload__zone')!.click();
      expect(click).toHaveBeenCalledTimes(1);
      click.mockRestore();
      let zoneClicks = 0;
      q('a', '.tng-file-upload__zone')!.addEventListener('click', () => zoneClicks++);
      native.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(zoneClicks).toBe(0);
    });

    it('when disabled: no role, tabindex -1, aria-disabled, no picker, native input disabled', async () => {
      const { host, flush, q } = await render();
      host.disabled.set(true);
      await flush();
      const zone = q('a', '.tng-file-upload__zone')!;
      expect(zone.hasAttribute('role')).toBe(false);
      expect(zone.getAttribute('tabindex')).toBe('-1');
      expect(zone.getAttribute('aria-disabled')).toBe('true');
      const native = q('a', 'input[type=file]') as HTMLInputElement;
      expect(native.disabled).toBe(true);
      const click = vi.spyOn(native, 'click').mockImplementation(() => {});
      zone.click();
      expect(click).not.toHaveBeenCalled();
    });
  });

  describe('selecting files', () => {
    it('lists picked files with name, size and a generic extension thumb, and emits selected', async () => {
      const { host, pick, q, names } = await render();
      await pick('a', [file('report.pdf', 2048, 'application/pdf'), file('notes')]);
      expect(names('a')).toEqual(['report.pdf', 'notes']);
      expect(q('a', '.tng-file-upload__size')!.textContent).toBe('2.0 KB');
      expect(host.selected.length).toBe(1);
      expect(host.selected[0].length).toBe(2);
      const thumbs = Array.from(document.querySelectorAll('#a .tng-file-upload__thumb--generic')).map((t) => t.textContent);
      expect(thumbs).toEqual(['PDF', 'FILE']);
    });

    it('formats sizes in B, KB, MB, GB', async () => {
      const { pick, qa } = await render();
      await pick('a', [file('a', 500), file('b', 1536), file('c', 5 * 1024 * 1024), file('d', 3 * 1024 ** 3), file('e', 5000 * 1024 ** 4)]);
      expect(qa('a', '.tng-file-upload__size').map((s) => s.textContent)).toEqual(['500 B', '1.5 KB', '5.0 MB', '3.0 GB', '5000 TB']);
    });

    it('shows an image preview with empty alt and revokes it on removal', async () => {
      const { pick, qa, q } = await render();
      await pick('a', [file('p.png', 10, 'image/png')]);
      const img = q('a', 'img.tng-file-upload__thumb')!;
      expect(img.getAttribute('src')).toBe('blob:test/1');
      expect(img.getAttribute('alt')).toBe('');
      qa('a', '.tng-file-upload__remove')[0].click();
      expect(revoked).toEqual(['blob:test/1']);
    });

    it('showPreview false creates no object URLs', async () => {
      const { host, flush, pick, q } = await render();
      host.preview.set(false);
      await flush();
      await pick('a', [file('p.png', 10, 'image/png')]);
      expect(urlCount).toBe(0);
      expect(q('a', 'img')).toBeNull();
    });

    it('multiple appends to the list; single mode replaces it and keeps only the first file', async () => {
      const { host, flush, pick, names } = await render();
      await pick('a', [file('one.txt')]);
      await pick('a', [file('two.txt')]);
      expect(names('a')).toEqual(['one.txt', 'two.txt']);
      host.multiple.set(false);
      await flush();
      await pick('a', [file('three.txt'), file('four.txt')]);
      expect(names('a')).toEqual(['three.txt']);
    });

    it('picking nothing (cancelled dialog) does not emit or touch the list', async () => {
      const { host, pick, names } = await render();
      await pick('a', [file('one.txt')]);
      await pick('a', []);
      expect(names('a')).toEqual(['one.txt']);
      expect(host.selected.length).toBe(1);
    });

    it('clears the native input after picking so the same file can be chosen again', async () => {
      const { pick, q } = await render();
      await pick('a', [file('one.txt')]);
      expect((q('a', 'input[type=file]') as HTMLInputElement).value).toBe('');
    });
  });

  describe('validation', () => {
    it('rejects by extension, mime type and wildcard, with alert messages and the rejected event', async () => {
      const { host, flush, pick, q, names } = await render();
      host.accept.set('.pdf, image/*, text/csv');
      await flush();
      await pick('a', [file('a.PDF'), file('b.png', 10, 'image/png'), file('c.csv', 10, 'text/csv'), file('d.exe', 10, 'application/x-msdownload'), file('e.txt')]);
      expect(names('a')).toEqual(['a.PDF', 'b.png', 'c.csv']);
      expect(host.rejected[0].map((r) => [r.file.name, r.reason])).toEqual([
        ['d.exe', 'type'],
        ['e.txt', 'type'],
      ]);
      const alert = q('a', '.tng-file-upload__errors')!;
      expect(alert.getAttribute('role')).toBe('alert');
      expect(alert.textContent).toContain('d.exe: file type not allowed');
    });

    it('rejects files over maxFileSize, and a size of exactly the limit passes', async () => {
      const { host, flush, pick, names } = await render();
      host.maxSize.set(100);
      await flush();
      await pick('a', [file('ok', 100), file('big', 101)]);
      expect(names('a')).toEqual(['ok']);
      expect(host.rejected[0][0].reason).toBe('size');
    });

    it('maxFileSize as a numeric string works; an empty string or NaN means no limit', async () => {
      const { host, flush, pick, names } = await render();
      host.maxSize.set('5');
      await flush();
      await pick('a', [file('big', 10)]);
      expect(names('a')).toEqual([]);
      host.maxSize.set('');
      await flush();
      await pick('a', [file('big2', 10)]);
      expect(names('a')).toEqual(['big2']);
      host.maxSize.set('abc');
      await flush();
      await pick('a', [file('big3', 1000)]);
      expect(names('a')).toEqual(['big2', 'big3']);
    });

    it('rejects files beyond maxFiles counting those already listed', async () => {
      const { host, flush, pick, names } = await render();
      host.maxFiles.set(2);
      await flush();
      await pick('a', [file('1'), file('2'), file('3')]);
      await pick('a', [file('4')]);
      expect(names('a')).toEqual(['1', '2']);
      expect(host.rejected.flat().map((r) => r.reason)).toEqual(['count', 'count']);
    });

    it('messages use the custom templates and replace {name} and {max}', async () => {
      const { host, flush, pick, q } = await render();
      host.maxSize.set(1024);
      await flush();
      await pick('a', [file('big.bin', 2048)]);
      expect(q('a', '.tng-file-upload__errors')!.textContent).toContain('big.bin: larger than 1.0 KB');
    });

    it('a following successful pick clears the old errors', async () => {
      const { host, flush, pick, q } = await render();
      host.accept.set('.pdf');
      await flush();
      await pick('a', [file('bad.txt')]);
      expect(q('a', '.tng-file-upload__errors')).not.toBeNull();
      await pick('a', [file('good.pdf')]);
      expect(q('a', '.tng-file-upload__errors')).toBeNull();
    });

    it('a file with an empty mime type is matched by extension only', async () => {
      const { host, flush, pick, names } = await render();
      host.accept.set('image/*');
      await flush();
      await pick('a', [file('mystery', 10, '')]);
      expect(names('a')).toEqual([]);
    });

    it('a file name with no extension or odd characters renders safely as text', async () => {
      const { pick, q } = await render();
      await pick('a', [file('<img src=x onerror=1>.txt')]);
      expect(q('a', '.tng-file-upload__name')!.textContent).toBe('<img src=x onerror=1>.txt');
      expect(q('a', '.tng-file-upload__name img')).toBeNull();
    });
  });

  describe('drag and drop', () => {
    it('dragover marks the zone and sets the copy effect; dragleave outside removes it', async () => {
      const { q, dnd, flush } = await render();
      const zone = q('a', '.tng-file-upload__zone')!;
      const over = dnd(zone, 'dragover');
      await flush();
      expect(over.defaultPrevented).toBe(true);
      expect((over as unknown as { dataTransfer: { dropEffect: string } }).dataTransfer.dropEffect).toBe('copy');
      expect(zone.classList.contains('tng-file-upload__zone--over')).toBe(true);
      dnd(zone, 'dragleave', [], { relatedTarget: null });
      await flush();
      expect(zone.classList.contains('tng-file-upload__zone--over')).toBe(false);
    });

    it('dragleave onto a child keeps the highlight', async () => {
      const { q, dnd, flush } = await render();
      const zone = q('a', '.tng-file-upload__zone')!;
      dnd(zone, 'dragover');
      dnd(zone, 'dragleave', [], { relatedTarget: q('a', '.tng-file-upload__prompt') });
      await flush();
      expect(zone.classList.contains('tng-file-upload__zone--over')).toBe(true);
    });

    it('drop adds the files and clears the highlight', async () => {
      const { q, dnd, flush, names } = await render();
      const zone = q('a', '.tng-file-upload__zone')!;
      dnd(zone, 'dragover');
      dnd(zone, 'drop', [file('dropped.txt')]);
      await flush();
      expect(names('a')).toEqual(['dropped.txt']);
      expect(zone.classList.contains('tng-file-upload__zone--over')).toBe(false);
    });

    it('a drop without files (text, or no dataTransfer) is ignored without throwing', async () => {
      const { q, dnd, flush, host } = await render();
      const zone = q('a', '.tng-file-upload__zone')!;
      expect(() => dnd(zone, 'drop', [])).not.toThrow();
      const bare = new Event('drop', { bubbles: true, cancelable: true });
      expect(() => zone.dispatchEvent(bare)).not.toThrow();
      await flush();
      expect(host.selected).toEqual([]);
    });

    it('disabled: dragover is not accepted and a drop adds nothing', async () => {
      const { host, flush, q, dnd, names } = await render();
      host.disabled.set(true);
      await flush();
      const zone = q('a', '.tng-file-upload__zone')!;
      expect(dnd(zone, 'dragover').defaultPrevented).toBe(false);
      dnd(zone, 'drop', [file('x.txt')]);
      await flush();
      expect(names('a')).toEqual([]);
    });
  });

  describe('removing and clearing', () => {
    it('the remove button has a labelled name, removes the file and emits removed', async () => {
      const { host, flush, pick, qa, names } = await render();
      await pick('a', [file('a.txt'), file('b.txt')]);
      const btns = qa('a', '.tng-file-upload__remove');
      expect(btns[1].getAttribute('aria-label')).toBe('Remove b.txt');
      btns[0].click();
      await flush();
      expect(host.removed.map((f) => f.name)).toEqual(['a.txt']);
      expect(names('a')).toEqual(['b.txt']);
    });

    it('Clear empties the list and the errors; showClear false hides it', async () => {
      const { host, flush, pick, qa, q, names } = await render();
      host.accept.set('.txt');
      await flush();
      await pick('a', [file('a.txt'), file('b.png')]);
      expect(q('a', '.tng-file-upload__errors')).not.toBeNull();
      const clear = qa('a', '.tng-file-upload__action').find((b) => b.textContent!.trim() === 'Clear')!;
      clear.click();
      await flush();
      expect(names('a')).toEqual([]);
      expect(q('a', '.tng-file-upload__errors')).toBeNull();
      await pick('a', [file('c.txt')]);
      host.showClear.set(false);
      await flush();
      expect(q('a', '.tng-file-upload__actions')).toBeNull();
    });

    it('buttons inside the list do not open the picker', async () => {
      const { pick, qa, q } = await render();
      await pick('a', [file('a.txt')]);
      const native = q('a', 'input[type=file]') as HTMLInputElement;
      const click = vi.spyOn(native, 'click').mockImplementation(() => {});
      qa('a', '.tng-file-upload__remove')[0].click();
      expect(click).not.toHaveBeenCalled();
    });

    it('when disabled there are no remove or action buttons', async () => {
      const { host, flush, pick, q } = await render();
      host.handler.set(() => undefined);
      await pick('a', [file('a.txt')]);
      host.disabled.set(true);
      await flush();
      expect(q('a', '.tng-file-upload__remove')).toBeNull();
      expect(q('a', '.tng-file-upload__actions')).toBeNull();
    });
  });

  describe('upload handler', () => {
    it('shows an Upload button only with a handler, disabled while nothing is pending', async () => {
      const { host, flush, pick, qa } = await render();
      await pick('a', [file('a.txt')]);
      expect(qa('a', '.tng-file-upload__action--primary').length).toBe(0);
      host.handler.set(() => undefined);
      await flush();
      const btn = qa('a', '.tng-file-upload__action--primary')[0] as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
      expect(btn.textContent!.trim()).toBe('Upload');
    });

    it('passes the pending files to the handler, shows statuses and emits uploaded', async () => {
      const { host, flush, pick, qa } = await render();
      let resolve!: () => void;
      const seen: File[][] = [];
      host.handler.set((files) => {
        seen.push(files);
        return new Promise<void>((r) => (resolve = r));
      });
      await flush();
      await pick('a', [file('a.txt'), file('b.txt')]);
      const btn = () => qa('a', '.tng-file-upload__action--primary')[0] as HTMLButtonElement;
      btn().click();
      await flush();
      expect(seen[0].map((f) => f.name)).toEqual(['a.txt', 'b.txt']);
      expect(qa('a', '.tng-file-upload__item--uploading').length).toBe(2);
      expect(btn().disabled).toBe(true);
      expect(qa('a', '.tng-file-upload__remove').length).toBe(0);
      expect(qa('a', '.tng-file-upload__size')[0].textContent).toContain('Uploading');
      resolve();
      await flush();
      expect(qa('a', '.tng-file-upload__item--done').length).toBe(2);
      expect(host.uploaded[0].length).toBe(2);
      expect(btn().disabled).toBe(true);
      expect(qa('a', '.tng-file-upload__size')[0].textContent).toContain('Uploaded');
    });

    it('a rejected promise or a thrown error marks the files failed, emits uploadFailed, and a retry sends them again', async () => {
      const { host, flush, pick, qa } = await render();
      let attempt = 0;
      host.handler.set(async () => {
        attempt++;
        if (attempt === 1) throw new Error('network');
        if (attempt === 2) throw 'plain string';
      });
      await flush();
      await pick('a', [file('a.txt')]);
      const btn = () => qa('a', '.tng-file-upload__action--primary')[0] as HTMLButtonElement;
      btn().click();
      await flush();
      expect(qa('a', '.tng-file-upload__item--error').length).toBe(1);
      expect((host.failed[0].error as Error).message).toBe('network');
      expect(btn().disabled).toBe(false);
      btn().click();
      await flush();
      expect(host.failed[1].error).toBe('plain string');
      btn().click();
      await flush();
      expect(qa('a', '.tng-file-upload__item--done').length).toBe(1);
      expect(host.uploaded.length).toBe(1);
    });

    it('a synchronous throw in the handler is also reported', async () => {
      const { host, flush, pick, qa } = await render();
      host.handler.set(() => {
        throw new Error('sync');
      });
      await flush();
      await pick('a', [file('a.txt')]);
      (qa('a', '.tng-file-upload__action--primary')[0] as HTMLButtonElement).click();
      await flush();
      expect(host.failed.length).toBe(1);
    });

    it('rapid double click on Upload calls the handler once', async () => {
      const { host, flush, pick, qa } = await render();
      let calls = 0;
      host.handler.set(() => {
        calls++;
        return new Promise(() => {});
      });
      await flush();
      await pick('a', [file('a.txt')]);
      const btn = qa('a', '.tng-file-upload__action--primary')[0] as HTMLButtonElement;
      btn.click();
      btn.click();
      void host.a().upload();
      expect(calls).toBe(1);
    });

    it('upload() with no handler or nothing pending is a no-op', async () => {
      const { host, pick } = await render();
      await expect(host.a().upload()).resolves.toBeUndefined();
      let calls = 0;
      host.handler.set(() => void calls++);
      await pick('a', []);
      await host.a().upload();
      expect(calls).toBe(0);
    });

    it('Clear is disabled while uploading', async () => {
      const { host, flush, pick, qa } = await render();
      host.handler.set(() => new Promise(() => {}));
      await flush();
      await pick('a', [file('a.txt')]);
      (qa('a', '.tng-file-upload__action--primary')[0] as HTMLButtonElement).click();
      await flush();
      const clear = qa('a', '.tng-file-upload__action').find((b) => b.textContent!.trim() === 'Clear') as HTMLButtonElement;
      expect(clear.disabled).toBe(true);
    });

    it('destroying while the upload is pending does not throw when it later finishes', async () => {
      const { fx, host, flush, pick, qa } = await render();
      let resolve!: () => void;
      host.handler.set(() => new Promise<void>((r) => (resolve = r)));
      await flush();
      await pick('a', [file('a.txt')]);
      (qa('a', '.tng-file-upload__action--primary')[0] as HTMLButtonElement).click();
      await flush();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      fx.destroy();
      resolve();
      await Promise.resolve();
      await Promise.resolve();
      warn.mockRestore();
    });
  });

  describe('ControlValueAccessor', () => {
    it('ngModel receives the File array on every change', async () => {
      const { host, pick, flush } = await render();
      await pick('m', [file('a.txt'), file('b.txt')]);
      expect(host.model.map((f) => f.name)).toEqual(['a.txt', 'b.txt']);
      await flush();
      expect(document.querySelectorAll('#m .tng-file-upload__item').length).toBe(2);
    });

    it('the reactive control gets values on add and remove and is told about touch', async () => {
      const { host, pick, qa, flush } = await render();
      await pick('r', [file('a.txt'), file('b.txt')]);
      expect(host.control.value!.length).toBe(2);
      expect(host.control.touched).toBe(true);
      qa('r', '.tng-file-upload__remove')[0].click();
      await flush();
      expect(host.control.value!.map((f) => f.name)).toEqual(['b.txt']);
    });

    it('writeValue shows the files, and reset() clears the list and revokes previews', async () => {
      const { host, flush, names } = await render();
      host.control.setValue([file('w.png', 10, 'image/png'), file('x.txt')]);
      await flush();
      expect(names('r')).toEqual(['w.png', 'x.txt']);
      host.control.reset();
      await flush();
      expect(names('r')).toEqual([]);
      expect(revoked.length).toBe(1);
    });

    it('writeValue with null, a string or an object shows an empty list', async () => {
      const { host, flush, names } = await render();
      for (const v of [null, 'x', {}, 5, undefined]) {
        host.control.setValue(v as never);
        await flush();
        expect(names('r')).toEqual([]);
      }
    });

    it('writeValue with a null entry does not throw', async () => {
      const { host, flush, names } = await render();
      expect(() => host.control.setValue([null, file('ok.txt')] as never)).not.toThrow();
      await flush();
      expect(names('r')).toEqual(['ok.txt']);
    });

    it('control.disable() disables the zone and the native input; enable() restores', async () => {
      const { host, flush, q } = await render();
      host.control.disable();
      await flush();
      expect(q('r', '.tng-file-upload__zone')!.getAttribute('aria-disabled')).toBe('true');
      expect((q('r', 'input[type=file]') as HTMLInputElement).disabled).toBe(true);
      host.control.enable();
      await flush();
      expect(q('r', '.tng-file-upload__zone')!.hasAttribute('aria-disabled')).toBe(false);
    });

    it('blur on the zone marks the control touched', async () => {
      const { host, q } = await render();
      expect(host.control.touched).toBe(false);
      q('r', '.tng-file-upload__zone')!.dispatchEvent(new Event('blur'));
      expect(host.control.touched).toBe(true);
    });
  });

  describe('negative cases', () => {
    it('destroying revokes every preview URL', async () => {
      const { fx, pick } = await render();
      await pick('a', [file('a.png', 10, 'image/png'), file('b.png', 10, 'image/png')]);
      fx.destroy();
      expect(revoked.sort()).toEqual(['blob:test/1', 'blob:test/2']);
    });

    it('a huge file list in one drop renders and counts correctly', async () => {
      const { pick, qa } = await render();
      await pick('a', Array.from({ length: 300 }, (_, i) => file(`f${i}.txt`)));
      expect(qa('a', '.tng-file-upload__item').length).toBe(300);
    });

    it('a zero byte file is accepted and shows 0 B', async () => {
      const { pick, q } = await render();
      await pick('a', [new File([], 'empty.txt', { type: 'text/plain' })]);
      expect(q('a', '.tng-file-upload__size')!.textContent).toBe('0 B');
    });

    it('maxFileSize 0 rejects every non-empty file', async () => {
      const { host, flush, pick, names } = await render();
      host.maxSize.set(0);
      await flush();
      await pick('a', [file('a.txt', 1), new File([], 'empty.txt')]);
      expect(names('a')).toEqual(['empty.txt']);
    });
  });
});
