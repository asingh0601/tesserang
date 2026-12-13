import { ChangeDetectionStrategy, Component, ElementRef, inject, input, model, ViewEncapsulation } from '@angular/core';

/**
 * A trigger plus a floating panel that closes on an outside click or Escape.
 * `<tng-popup #p><button trigger [attr.aria-expanded]="p.open()">Open</button> panel content</tng-popup>`
 *
 * @example
 * ```html
 * <tng-popup />
 * ```
 */
@Component({
  selector: 'tng-popup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-popup',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'close()',
  },
  template: `
    <span class="tng-popup__trigger" (click)="toggle()"><ng-content select="[trigger]" /></span>
    @if (open()) {
      <div class="tng-popup__panel" [class.tng-popup__panel--start]="align() === 'start'" [style.width]="width() || null">
        <ng-content />
      </div>
    }
  `,
  styles: `
    .tng-popup {
      position: relative;
      display: inline-flex;
    }
    .tng-popup__trigger {
      display: inline-flex;
    }
    .tng-popup__panel {
      position: absolute;
      top: calc(100% + 0.4rem);
      right: 0;
      z-index: 60;
      min-width: 10rem;
      max-width: calc(100vw - 1rem);
      max-height: 70vh;
      overflow-y: auto;
      border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius);
      background: var(--tng-surface);
      color: var(--tng-text);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
    }
    .tng-popup__panel--start {
      right: auto;
      left: 0;
    }
  `,
})
export class TngPopup {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Two-way open state of the popup. */
  readonly open = model(false);
  /** Edge of the trigger the popup aligns to: start or end (default). */
  readonly align = input<'start' | 'end'>('end');
  /** Width of the popup as a CSS length; sized to its content when unset. */
  readonly width = input<string>();

  toggle(): void {
    this.open.update((v) => !v);
  }

  close(): void {
    const el = this.host.nativeElement;
    const active = el.ownerDocument.activeElement;
    // focus sat inside the panel that is about to be removed: return it to the trigger so it is not lost
    const restore = this.open() && !!active && active !== el && el.contains(active) && !!el.querySelector('.tng-popup__panel')?.contains(active);
    this.open.set(false);
    if (restore) el.querySelector<HTMLElement>('.tng-popup__trigger button, .tng-popup__trigger [tabindex]')?.focus();
  }

  protected onDocumentClick(e: Event): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close();
  }
}
