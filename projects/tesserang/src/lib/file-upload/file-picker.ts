import { booleanAttribute, DestroyRef, Directive, inject, input, output } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { tngFilterFiles, tngOptionalNumber, TngPickedFileRejection } from './file-rules';

/**
 * Turns any button or link into a file picker without a visible input or a drop zone: a click opens the system file
 * chooser (created on demand, never in the template) and the chosen files come out of `filesPicked`. Files that fail
 * `accept`, `maxFileSize` or `maxFiles` come out of `rejected` instead.
 *
 * @example
 * ```html
 * <button tng-button tngFilePicker accept=".pdf" (filesPicked)="attach($event)">Attach PDF</button>
 * ```
 */
@Directive({
  selector: '[tngFilePicker]',
  exportAs: 'tngFilePicker',
  host: {
    '(click)': 'open($event)',
    '[attr.aria-disabled]': 'disabled() || null',
  },
})
export class TngFilePicker {
  private readonly doc = inject(DOCUMENT);
  private input: HTMLInputElement | null = null;

  /** Same syntax as the HTML attribute: `.pdf,image/*`. Files of other types are rejected. */
  readonly accept = input<string>();
  /** Allows choosing more than one file. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Opens the camera on phones: `'environment'` (rear), `'user'` (front) or `true`. Combine with `accept="image/*"`. */
  readonly capture = input<'user' | 'environment' | boolean>(false);
  /** Largest file in bytes; bigger files are rejected. */
  readonly maxFileSize = input<number | null, unknown>(null, { transform: tngOptionalNumber });
  /** Largest number of files taken from one choice; empty means no limit. */
  readonly maxFiles = input<number | null, unknown>(null, { transform: tngOptionalNumber });
  /** Stops the button from opening the chooser. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Emits the files that passed the rules, after the user closes the chooser with a choice. */
  readonly filesPicked = output<File[]>();
  /** Emits the files that failed the type, size or count rules, with the reason. */
  readonly rejected = output<TngPickedFileRejection[]>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.input?.remove());
  }

  /** Opens the file chooser; call it from code when the click is not on the host. */
  open(e?: Event): void {
    if (this.disabled()) {
      e?.preventDefault();
      return;
    }
    e?.preventDefault();
    const el = this.ensureInput();
    if (!el) return;
    el.multiple = this.multiple();
    const accept = this.accept();
    if (accept) el.setAttribute('accept', accept);
    else el.removeAttribute('accept');
    const c = this.capture();
    if (c) el.setAttribute('capture', c === true ? '' : c);
    else el.removeAttribute('capture');
    el.value = '';
    el.click();
  }

  private ensureInput(): HTMLInputElement | null {
    if (this.input) return this.input;
    const body = this.doc.body;
    if (!body) return null;
    const el = this.doc.createElement('input');
    el.type = 'file';
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    el.hidden = true;
    el.addEventListener('change', () => {
      const files = Array.from(el.files ?? []);
      el.value = '';
      if (!files.length) return;
      const { accepted, rejected } = tngFilterFiles(files, { accept: this.accept(), maxFileSize: this.maxFileSize(), maxFiles: this.maxFiles(), multiple: this.multiple() });
      if (accepted.length) this.filesPicked.emit(accepted);
      if (rejected.length) this.rejected.emit(rejected);
    });
    body.appendChild(el);
    this.input = el;
    return el;
  }
}
