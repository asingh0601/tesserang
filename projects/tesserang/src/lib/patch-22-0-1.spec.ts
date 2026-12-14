import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngButton } from './button/button';
import { TngFileUpload } from './file-upload/file-upload';
import { TngIcon } from './shell/icon';
import { TngStat } from './stat/stat';
import { TngIconRegistry } from './icons/icon-registry';

@Component({ imports: [TngIcon], template: `<tng-icon [name]="name()" />` })
class IconHost {
  name = signal('lucide:home');
}

describe('tng-icon while its set loads', () => {
  it('keeps the svg that is already there for the same name, and swaps it when the set arrives', async () => {
    const reg = TestBed.inject(TngIconRegistry);
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    reg.addLoader('lucide', async () => {
      await gate;
      return { prefix: 'lucide', icons: { home: { body: '<path d="M1 1h2"/>' } }, width: 24, height: 24 } as never;
    });
    const f = TestBed.createComponent(IconHost);
    // an svg as the server would have rendered it
    const host = f.nativeElement.querySelector('tng-icon') ?? f.nativeElement;
    f.detectChanges();
    const served = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    served.setAttribute('data-tng-icon', 'lucide:home');
    host.appendChild(served);
    f.detectChanges();
    await f.whenStable();
    expect(host.contains(served)).toBe(true);
    f.componentInstance.name.set('lucide:other');
    f.detectChanges();
    await f.whenStable();
    expect(host.contains(served)).toBe(false);
    release();
  });
});

@Component({
  imports: [TngFileUpload],
  template: `<tng-file-upload [multiple]="true" [uploadHandler]="handler" [autoUpload]="auto()" [hint]="hint()" [capture]="capture()" (uploaded)="onUp()" />`,
})
class UploadHost {
  auto = signal(true);
  hint = signal<string | null>(null);
  capture = signal<'user' | 'environment' | boolean>(false);
  cmp!: TngFileUpload;
  handler = async () => undefined;
  onUp = () => this.cmp.clear();
}

describe('tng-file-upload (22.0.1)', () => {
  const file = () => new File(['x'], 'a.png', { type: 'image/png' });

  it('does not show the Upload button when files upload by themselves', async () => {
    const f = TestBed.createComponent(UploadHost);
    f.detectChanges();
    const cmp = f.debugElement.children[0].componentInstance as TngFileUpload;
    f.componentInstance.cmp = cmp;
    const input = f.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file()], configurable: true });
    input.dispatchEvent(new Event('change'));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.querySelector('.tng-file-upload__action--primary')).toBeNull();
    // the uploaded handler called clear(): the list is empty now
    expect(f.nativeElement.querySelectorAll('.tng-file-upload__item, li.tng-file-upload__file').length).toBe(0);
  });

  it('hint replaces or hides the automatic line, and capture reaches the native input', () => {
    const f = TestBed.createComponent(UploadHost);
    f.componentInstance.hint.set('Photos only');
    f.componentInstance.capture.set('environment');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-file-upload__hint')?.textContent).toBe('Photos only');
    expect(el.querySelector('input[type=file]')?.getAttribute('capture')).toBe('environment');
    f.componentInstance.hint.set('');
    f.componentInstance.capture.set(true);
    f.detectChanges();
    expect(el.querySelector('.tng-file-upload__hint')).toBeNull();
    expect(el.querySelector('input[type=file]')?.getAttribute('capture')).toBe('');
  });
});

@Component({
  imports: [TngStat],
  template: `<tng-stat label="Churn" value="3%" [delta]="-2" goodWhen="down" deltaLabel="vs last month" />`,
})
class StatHost {}

@Component({ imports: [TngButton], template: `<button tng-button severity="danger" variant="outline">Delete</button>` })
class ButtonHost {}

describe('stat and button (22.0.1)', () => {
  it('a fall is good news when goodWhen is down, and the label follows the chip', () => {
    const f = TestBed.createComponent(StatHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-stat__delta')?.classList.contains('is-up')).toBe(true);
    expect(el.querySelector('.tng-stat__delta-label')?.textContent).toBe('vs last month');
  });

  it('the danger severity is a class on the outline variant', () => {
    const f = TestBed.createComponent(ButtonHost);
    f.detectChanges();
    const b = f.nativeElement.querySelector('button') as HTMLElement;
    expect(b.classList.contains('tng-button--sev-danger') && b.classList.contains('tng-button--outline')).toBe(true);
  });
});
