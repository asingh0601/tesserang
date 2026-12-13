import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type TngFileRejectReason = 'type' | 'size' | 'count';

export interface TngFileRejection {
  file: File;
  reason: TngFileRejectReason;
}

export type TngFileStatus = 'pending' | 'uploading' | 'done' | 'error';

interface Entry {
  file: File;
  status: TngFileStatus;
  preview: string | null;
}

/** Receives the files to send and resolves when finished; reject (or throw) to mark them failed. */
export type TngUploadHandler = (files: File[]) => void | Promise<unknown>;

/**
 * A drag and drop zone with a file picker. It only collects files (the model is a `File[]`); nothing is sent
 * unless you pass an `uploadHandler`, which gets the pending files when the Upload button is pressed.
 *
 * @example
 * ```html
 * <tng-file-upload [multiple]="true" [uploadHandler]="uploadHandler" (uploaded)="done($event)" />
 * ```
 */
@Component({
  selector: 'tng-file-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './file-upload.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngFileUpload), multi: true }],
  host: {
    class: 'tng-file-upload',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
  },
  template: `
    <div
      class="tng-file-upload__zone"
      [class.tng-file-upload__zone--over]="over()"
      [attr.role]="isDisabled() ? null : 'button'"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.aria-label]="ariaLabel() || dropLabel()"
      [attr.aria-disabled]="isDisabled() || null"
      (click)="openPicker()"
      (keydown.enter)="openPicker($event)"
      (keydown.space)="openPicker($event)"
      (dragover)="onDragOver($event)"
      (dragleave)="onDragLeave($event)"
      (drop)="onDrop($event)"
      (blur)="onTouched()"
    >
      <svg class="tng-file-upload__icon" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" /></svg>
      <span class="tng-file-upload__prompt">{{ dropLabel() }}</span>
      <span class="tng-file-upload__button">{{ chooseLabel() }}</span>
      @if (hint()) {
        <span class="tng-file-upload__hint">{{ hint() }}</span>
      }
      <input
        #picker
        type="file"
        class="tng-file-upload__native"
        tabindex="-1"
        aria-hidden="true"
        [multiple]="multiple()"
        [attr.accept]="accept() || null"
        [attr.name]="name() || null"
        [disabled]="isDisabled()"
        (click)="$event.stopPropagation()"
        (change)="onPicked($event)"
      />
    </div>

    @if (errors().length) {
      <ul class="tng-file-upload__errors" role="alert">
        @for (er of errors(); track $index) {
          <li>{{ er }}</li>
        }
      </ul>
    }

    @if (entries().length) {
      <ul class="tng-file-upload__list">
        @for (en of entries(); track en.file; let i = $index) {
          <li class="tng-file-upload__item" [class]="'tng-file-upload__item--' + en.status">
            @if (en.preview) {
              <img class="tng-file-upload__thumb" [src]="en.preview" alt="" />
            } @else {
              <span class="tng-file-upload__thumb tng-file-upload__thumb--generic" aria-hidden="true">{{ ext(en.file) }}</span>
            }
            <span class="tng-file-upload__meta">
              <span class="tng-file-upload__name">{{ en.file.name }}</span>
              <span class="tng-file-upload__size">{{ size(en.file.size) }}@if (en.status !== 'pending') { · {{ statusLabel(en.status) }} }</span>
            </span>
            @if (!isDisabled() && en.status !== 'uploading') {
              <button type="button" class="tng-file-upload__remove" [attr.aria-label]="removeLabel() + ' ' + en.file.name" (click)="remove(i, $event)">
                <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
              </button>
            }
          </li>
        }
      </ul>
      @if (!isDisabled() && (uploadHandler() || showClear())) {
        <div class="tng-file-upload__actions">
          @if (uploadHandler()) {
            <button type="button" class="tng-file-upload__action tng-file-upload__action--primary" [disabled]="busy() || !pendingCount()" (click)="upload()">
              {{ uploadLabel() }}
            </button>
          }
          <button type="button" class="tng-file-upload__action" [disabled]="busy()" (click)="clear($event)">{{ clearLabel() }}</button>
        </div>
      }
    }
  `,
})
export class TngFileUpload implements ControlValueAccessor, OnDestroy {
  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');

  /** Allows choosing more than one file. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Same syntax as the HTML attribute: `.pdf,image/*`. */
  readonly accept = input<string>();
  /** Largest file in bytes; bigger files are rejected. */
  readonly maxFileSize = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Largest number of files accepted; empty means no limit. */
  readonly maxFiles = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Called with the pending files when Upload is pressed; the Upload button shows only when set. */
  readonly uploadHandler = input<TngUploadHandler | null>(null);
  /** Shows the list of selected files with their status. */
  readonly showPreview = input(true, { transform: booleanAttribute });
  /** Shows the Clear button that removes all selected files. */
  readonly showClear = input(true, { transform: booleanAttribute });
  /** Name set on the inner input element. */
  readonly name = input<string>();
  /** Disables the control so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string>();

  /** Text of the drop zone prompt. */
  readonly dropLabel = input('Drag and drop files here, or');
  /** Text of the button that opens the file picker. */
  readonly chooseLabel = input('Choose files');
  /** Text of the Upload button. */
  readonly uploadLabel = input('Upload');
  /** Text of the Clear button. */
  readonly clearLabel = input('Clear');
  /** Accessible label of the button that removes one file. */
  readonly removeLabel = input('Remove');
  /** Message for a file of a disallowed type; {name} is replaced by the file name. */
  readonly typeMessage = input('{name}: file type not allowed');
  /** Message for a file over the size limit; {name} and {max} are replaced. */
  readonly sizeMessage = input('{name}: larger than {max}');
  /** Message for files over the count limit; {name} and {max} are replaced. */
  readonly countMessage = input('{name}: too many files (maximum {max})');
  /** Text shown for each upload status: pending, uploading, done and error. */
  readonly statusLabels = input<Record<TngFileStatus, string>>({ pending: 'Pending', uploading: 'Uploading', done: 'Uploaded', error: 'Failed' });

  /** Valid files that were just added. */
  readonly selected = output<File[]>();
  /** Emits the rejected files with the reason, when files fail the type, size or count checks. */
  readonly rejected = output<TngFileRejection[]>();
  /** Emits the file the user removed from the list. */
  readonly removed = output<File>();
  /** Emits the uploaded files after the upload handler succeeds. */
  readonly uploaded = output<File[]>();
  /** Emits the files and the error when the upload handler fails. */
  readonly uploadFailed = output<{ files: File[]; error: unknown }>();

  protected readonly entries = signal<Entry[]>([]);
  protected readonly errors = signal<string[]>([]);
  protected readonly over = signal(false);
  protected readonly busy = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly pendingCount = computed(() => this.entries().filter((e) => e.status === 'pending' || e.status === 'error').length);
  protected readonly hint = computed(() => {
    const parts: string[] = [];
    if (this.accept()) parts.push(this.accept()!);
    if (this.maxFileSize()) parts.push(`max ${this.size(this.maxFileSize()!)}`);
    if (this.maxFiles() && this.multiple()) parts.push(`up to ${this.maxFiles()} files`);
    return parts.join(' · ');
  });

  private onModelChange: (v: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnDestroy(): void {
    this.entries().forEach((e) => this.revoke(e));
  }

  protected size(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let v = bytes / 1024;
    let u = 0;
    while (v >= 1024 && u < units.length - 1) {
      v /= 1024;
      u++;
    }
    return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[u]}`;
  }

  protected ext(f: File): string {
    const m = /\.([a-z0-9]{1,5})$/i.exec(f.name);
    return (m ? m[1] : 'file').toUpperCase();
  }

  protected statusLabel(s: TngFileStatus): string {
    return this.statusLabels()[s];
  }

  private matchesAccept(f: File): boolean {
    const rules = (this.accept() ?? '').split(',').map((r) => r.trim().toLowerCase()).filter(Boolean);
    if (!rules.length) return true;
    const name = f.name.toLowerCase();
    const type = (f.type || '').toLowerCase();
    return rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r));
  }

  private revoke(e: Entry): void {
    if (e.preview) URL.revokeObjectURL(e.preview);
  }

  private publish(list: Entry[]): void {
    this.entries.set(list);
    this.onModelChange(list.map((e) => e.file));
  }

  private addFiles(files: File[]): void {
    if (this.isDisabled() || !files.length) return;
    const rejections: TngFileRejection[] = [];
    const accepted: File[] = [];
    let list = this.multiple() ? [...this.entries()] : [];
    if (!this.multiple()) {
      this.entries().forEach((e) => this.revoke(e));
      files = files.slice(0, 1);
    }
    const limit = this.multiple() ? this.maxFiles() : null;
    for (const f of files) {
      if (!this.matchesAccept(f)) rejections.push({ file: f, reason: 'type' });
      else if (this.maxFileSize() !== null && f.size > this.maxFileSize()!) rejections.push({ file: f, reason: 'size' });
      else if (limit !== null && list.length + accepted.length >= limit) rejections.push({ file: f, reason: 'count' });
      else accepted.push(f);
    }
    const fresh: Entry[] = accepted.map((file) => ({
      file,
      status: 'pending',
      preview: this.showPreview() && file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }));
    list = [...list, ...fresh];
    this.errors.set(rejections.map((r) => this.message(r)));
    this.publish(list);
    if (accepted.length) this.selected.emit(accepted);
    if (rejections.length) this.rejected.emit(rejections);
  }

  private message(r: TngFileRejection): string {
    const tpl = r.reason === 'type' ? this.typeMessage() : r.reason === 'size' ? this.sizeMessage() : this.countMessage();
    const max = r.reason === 'size' ? this.size(this.maxFileSize() ?? 0) : String(this.maxFiles() ?? '');
    return tpl.replace('{name}', r.file.name).replace('{max}', max);
  }

  protected openPicker(e?: Event): void {
    if (this.isDisabled()) return;
    e?.preventDefault();
    this.picker().nativeElement.click();
  }

  protected onPicked(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.onTouched();
    this.addFiles(Array.from(input.files ?? []));
    input.value = ''; // lets the same file be chosen again
  }

  protected onDragOver(e: DragEvent): void {
    if (this.isDisabled()) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    this.over.set(true);
  }

  protected onDragLeave(e: DragEvent): void {
    const zone = e.currentTarget as HTMLElement;
    if (!e.relatedTarget || !zone.contains(e.relatedTarget as Node)) this.over.set(false);
  }

  protected onDrop(e: DragEvent): void {
    e.preventDefault();
    this.over.set(false);
    this.onTouched();
    this.addFiles(Array.from(e.dataTransfer?.files ?? []));
  }

  protected remove(index: number, e: Event): void {
    e.stopPropagation();
    this.onTouched();
    const list = [...this.entries()];
    const [gone] = list.splice(index, 1);
    this.revoke(gone);
    this.errors.set([]);
    this.publish(list);
    this.removed.emit(gone.file);
  }

  protected clear(e: Event): void {
    e.stopPropagation();
    this.onTouched();
    this.entries().forEach((x) => this.revoke(x));
    this.errors.set([]);
    this.publish([]);
  }

  private setStatus(files: File[], status: TngFileStatus): void {
    this.entries.update((l) => l.map((e) => (files.includes(e.file) ? { ...e, status } : e)));
  }

  /** Runs the `uploadHandler` on the pending files. */
  async upload(): Promise<void> {
    const handler = this.uploadHandler();
    if (!handler || this.busy()) return;
    const files = this.entries().filter((e) => e.status === 'pending' || e.status === 'error').map((e) => e.file);
    if (!files.length) return;
    this.busy.set(true);
    this.setStatus(files, 'uploading');
    try {
      await handler(files);
      this.setStatus(files, 'done');
      this.uploaded.emit(files);
    } catch (error) {
      this.setStatus(files, 'error');
      this.uploadFailed.emit({ files, error });
    } finally {
      this.busy.set(false);
    }
  }

  writeValue(v: unknown): void {
    this.entries().forEach((e) => this.revoke(e));
    const files = Array.isArray(v) ? (v as File[]).filter((f) => f instanceof Blob) : [];
    this.entries.set(
      files.map((file) => ({ file, status: 'pending' as const, preview: this.showPreview() && file.type.startsWith('image/') ? URL.createObjectURL(file) : null })),
    );
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
