import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';

/**
 * Adds a clear (x) button to the text box inside it. The button shows while the box has text; pressing it empties the box,
 * tells `ngModel`, reactive forms and signal forms, and puts the focus back in the box.
 *
 * @example
 * ```html
 * <tng-clearable><input tngInputText [(ngModel)]="query" placeholder="Search" /></tng-clearable>
 * ```
 */
@Component({
  selector: 'tng-clearable',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-clearable' },
  template: `
    <ng-content />
    @if (filled()) {
      <button type="button" class="tng-clearable__btn" [attr.aria-label]="label()" (click)="clear()"><tng-icon name="x" /></button>
    }
  `,
  styles: `
    .tng-clearable { position: relative; display: inline-flex; align-items: center; max-width: 100%; }
    .tng-clearable > .tng-inputtext { width: 100%; padding-inline-end: 2.1rem; }
    .tng-clearable__btn {
      position: absolute; inset-inline-end: 0.35rem; display: inline-flex; align-items: center; justify-content: center;
      width: 1.5rem; height: 1.5rem; padding: 0; border: 0; border-radius: 50%; background: transparent;
      color: var(--tng-text-muted); cursor: pointer;
    }
    .tng-clearable__btn:hover { background: var(--tng-surface-raised); color: var(--tng-text); }
    .tng-clearable__btn:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .tng-clearable__btn .tng-icon { width: 0.9rem; height: 0.9rem; }
  `,
})
export class TngClearable {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Accessible name of the clear button. */
  readonly label = input('Clear');
  /** Emits only when the person presses the clear button (not when the value changes any other way, such as typing or a form reset). */
  readonly cleared = output<void>();
  protected readonly filled = signal(false);
  private field: HTMLInputElement | HTMLTextAreaElement | null = null;
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      this.field = this.host.querySelector('input,textarea');
      const f = this.field;
      if (!f) return;
      const ac = new AbortController();
      const on = { signal: ac.signal };
      const update = () => this.filled.set(f.value.length > 0 && !f.disabled && !f.readOnly);
      f.addEventListener('input', update, on);
      f.addEventListener('change', update, on);
      // forms write values without an input event, so look again shortly and on focus
      f.addEventListener('focus', update, on);
      const t = setInterval(update, 400);
      update();
      queueMicrotask(update);
      setTimeout(update, 0);
      this.destroyRef.onDestroy(() => (clearInterval(t), ac.abort()));
    });
  }

  protected clear(): void {
    const f = this.field;
    if (!f) return;
    f.value = '';
    f.dispatchEvent(new Event('input', { bubbles: true }));
    f.dispatchEvent(new Event('change', { bubbles: true }));
    this.filled.set(false);
    f.focus();
    this.cleared.emit();
  }
}
