import { booleanAttribute, DestroyRef, Directive, inject, input, output, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { tngInjectStyle } from '../common/inject-style';
import { tngFilterFiles, tngOptionalNumber, TngPickedFileRejection } from './file-rules';

const CSS = `
.tng-file-drop { position: relative; }
.tng-file-drop--over { outline: 2px dashed var(--tng-primary); outline-offset: -2px; border-radius: var(--tng-radius); }
.tng-file-drop--over::after {
  content: attr(data-tng-drop-label); position: absolute; inset: 0; z-index: 2; display: flex; align-items: center; justify-content: center;
  padding: 0.5rem; text-align: center; font-weight: 600; pointer-events: none; border-radius: inherit;
  color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 12%, var(--tng-surface));
}
.tng-file-drop--over:not([data-tng-drop-label])::after, .tng-file-drop--over[data-tng-drop-label='']::after { content: none; }
`;

/**
 * Makes any element a drop target for files: a card, a chat input row, a whole panel. While files are dragged over
 * it the element gets the class `tng-file-drop--over` (dashed outline, plus the text of `dropOverlay` when set) and
 * the dropped files come out of `filesDropped`. Files that fail `accept`, `maxFileSize` or `maxFiles` come out of
 * `rejected`. Text and links dragged over the element are ignored.
 *
 * @example
 * ```html
 * <div class="chat-row" tngFileDrop accept=".pdf,image/*" dropOverlay="Drop files to attach" (filesDropped)="attach($event)">...</div>
 * ```
 */
@Directive({
  selector: '[tngFileDrop]',
  exportAs: 'tngFileDrop',
  host: {
    class: 'tng-file-drop',
    '[class.tng-file-drop--over]': 'over()',
    '[attr.data-tng-drop-label]': 'over() && dropOverlay() ? dropOverlay() : null',
    '(dragenter)': 'onEnter($event)',
    '(dragover)': 'onOver($event)',
    '(dragleave)': 'onLeave()',
    '(drop)': 'onDrop($event)',
  },
})
export class TngFileDrop {
  private depth = 0;

  /** Same syntax as the HTML `accept` attribute: `.pdf,image/*`. Files of other types are rejected. */
  readonly accept = input<string>();
  /** Takes every dropped file. Without it only the first valid file is kept. */
  readonly multiple = input(true, { transform: booleanAttribute });
  /** Largest file in bytes; bigger files are rejected. */
  readonly maxFileSize = input<number | null, unknown>(null, { transform: tngOptionalNumber });
  /** Largest number of files taken from one drop; empty means no limit. */
  readonly maxFiles = input<number | null, unknown>(null, { transform: tngOptionalNumber });
  /** Ignores drops and shows no drag-over state. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Text drawn over the element while files are dragged over it; empty draws only the outline. */
  readonly dropOverlay = input<string>('');

  /** Emits the files that passed the rules when the user drops them. */
  readonly filesDropped = output<File[]>();
  /** Emits the files that failed the type, size or count rules, with the reason. */
  readonly rejected = output<TngPickedFileRejection[]>();

  /** True while files are dragged over the element. */
  protected readonly over = signal(false);

  constructor() {
    const doc = inject(DOCUMENT);
    tngInjectStyle(doc, 'tng-file-drop-style', CSS);
    inject(DestroyRef).onDestroy(() => (this.depth = 0));
  }

  private hasFiles(e: DragEvent): boolean {
    return !this.disabled() && !!e.dataTransfer && Array.from(e.dataTransfer.types ?? []).includes('Files');
  }

  protected onEnter(e: DragEvent): void {
    if (!this.hasFiles(e)) return;
    e.preventDefault();
    this.depth++;
    this.over.set(true);
  }

  protected onOver(e: DragEvent): void {
    if (!this.hasFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    this.over.set(true);
  }

  protected onLeave(): void {
    if (!this.over()) return;
    this.depth = Math.max(0, this.depth - 1);
    if (this.depth === 0) this.over.set(false);
  }

  protected onDrop(e: DragEvent): void {
    if (this.disabled()) return;
    const files = Array.from(e.dataTransfer?.files ?? []);
    this.depth = 0;
    this.over.set(false);
    if (!files.length) return;
    e.preventDefault();
    const { accepted, rejected } = tngFilterFiles(files, { accept: this.accept(), maxFileSize: this.maxFileSize(), maxFiles: this.maxFiles(), multiple: this.multiple() });
    if (accepted.length) this.filesDropped.emit(accepted);
    if (rejected.length) this.rejected.emit(rejected);
  }
}
