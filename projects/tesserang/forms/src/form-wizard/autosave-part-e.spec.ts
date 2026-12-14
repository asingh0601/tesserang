import { TestBed } from '@angular/core/testing';
import { TngAutosaveIndicator } from './autosave-indicator';

describe('tng-autosave-indicator keepSaved and zero delay', () => {
  it('idle shows "Saved at {time}" with keepSaved once savedAt is set', () => {
    const f = TestBed.createComponent(TngAutosaveIndicator);
    f.componentRef.setInput('savedAt', new Date(2026, 11, 14, 14, 5));
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).not.toContain('Saved at');
    f.componentRef.setInput('keepSaved', true);
    f.detectChanges();
    expect(el.textContent).toContain('Saved at');
    expect(el.querySelector('time')).not.toBeNull();
  });

  it('showAfter 0 shows "Saving" at once', () => {
    const f = TestBed.createComponent(TngAutosaveIndicator);
    f.componentRef.setInput('showAfter', 0);
    f.componentRef.setInput('minVisible', 0);
    f.componentRef.setInput('status', 'saving');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).getAttribute('data-state')).toBe('saving');
    f.componentRef.setInput('status', 'saved');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).getAttribute('data-state')).toBe('saved');
  });
});
