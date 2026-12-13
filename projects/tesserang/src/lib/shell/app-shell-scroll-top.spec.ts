import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngAppShell } from './app-shell';

@Component({
  imports: [TngAppShell],
  template: `<tng-app-shell [scrollTop]="on" [scrollTopThreshold]="threshold" scrollTopLabel="Nach oben"><p>page</p></tng-app-shell>`,
})
class Host {
  on = true;
  threshold = -1;
}

describe('TngAppShell back-to-top option', () => {
  function make(on: boolean) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(Host);
    f.componentInstance.on = on;
    f.detectChanges();
    return f;
  }

  it('renders no back-to-top button unless asked', () => {
    const f = make(false);
    expect(f.nativeElement.querySelector('tng-scroll-top')).toBeNull();
  });

  it('renders the button inside the shell when scrollTop is on', () => {
    const f = make(true);
    expect(f.nativeElement.querySelector('tng-app-shell tng-scroll-top')).not.toBeNull();
  });

  it('passes the label to the button', async () => {
    const f = make(true);
    await f.whenStable();
    const el: HTMLElement = f.nativeElement.querySelector('tng-scroll-top');
    expect(el.innerHTML).toContain('Nach oben');
  });
});
