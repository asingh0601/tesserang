import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  contentChild,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';

/** Look of `tng-file-upload`: the dashed drop `zone`, a single `button` (no zone, no list), or an `inline` button with the file list under it. */
export type TngFileUploadVariant = 'zone' | 'button' | 'inline';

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
  extra?: unknown;
}

/** What the per-file `#item` template receives (the file is also its implicit value). */
export interface TngFileItemContext {
  /** The file of this row. */
  $implicit: File;
  /** The file of this row. */
  file: File;
  /** Position in the list. */
  index: number;
  /** Upload state of this row. */
  status: TngFileStatus;
  /** The extra value attached to this file (for example a folder or category). */
  extra: unknown;
  /** Attaches an extra value to this file; it is passed to `uploadHandler` and emitted by `extraChange`. */
  setExtra: (value: unknown) => void;
}

/** A selected file with its status and extra value. */
export interface TngFileEntry {
  file: File;
  status: TngFileStatus;
  extra: unknown;
}

/**
 * Receives the files to send and resolves when finished; reject (or throw) to mark them failed.
 * The second argument holds the extra value of each file (see the `#item` slot).
 */
export type TngUploadHandler = (files: File[], extras: ReadonlyMap<File, unknown>) => void | Promise<unknown>;

/**
 * A drag and drop zone with a file picker (or, with `variant="button"`, only a button). It only collects files (the model is a `File[]`); nothing is sent
 * unless you pass an `uploadHandler`, which gets the pending files when the Upload button is pressed.
 *
 * @example
 * ```html
 * <tng-file-upload [multiple]="true" [uploadHandler]="uploadHandler" (uploaded)="done($event)" />
 * ```
 */
@Component({
  selector: 'tng-file-upload',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './file-upload.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngFileUpload), multi: true }],
  host: {
    class: 'tng-file-upload',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-busy]': 'busy()',
    '[class.tng-file-upload--button]': 'variant() === \'button\'',
    '[class.tng-file-upload--inline]': 'variant() === \'inline\'',
    '[attr.aria-busy]': 'busy() || null',
    '(paste)': 'onPaste($event)',
  },
  template: `
    @if (variant() !== 'zone') {
      <button
        type="button"
        class="tng-file-upload__trigger"
        [class.tng-file-upload__trigger--busy]="busy() || loading()"
        [disabled]="isDisabled()"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-busy]="busy() || loading() || null"
        (click)="openPicker($event)"
        (blur)="onTouched()"
      >
        <ng-content>{{ tx().chooseLabel }}</ng-content>
      </button>
      <input
        #picker
        type="file"
        class="tng-file-upload__native"
        tabindex="-1"
        aria-hidden="true"
        [multiple]="multiple()"
        [attr.accept]="accept() || null"
        [attr.capture]="captureAttr()"
        [attr.name]="name() || null"
        [disabled]="isDisabled()"
        (click)="$event.stopPropagation()"
        (change)="onPicked($event)"
      />
    } @else {
    <div
      class="tng-file-upload__zone"
      [class.tng-file-upload__zone--over]="over()"
      [attr.role]="isDisabled() ? null : 'button'"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.aria-label]="ariaLabel() || tx().dropLabel"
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
      <span class="tng-file-upload__prompt">{{ tx().dropLabel }}</span>
      <span class="tng-file-upload__button">{{ tx().chooseLabel }}</span>
      @if (hintText()) {
        <span class="tng-file-upload__hint">{{ hintText() }}</span>
      }
      <input
        #picker
        type="file"
        class="tng-file-upload__native"
        tabindex="-1"
        aria-hidden="true"
        [multiple]="multiple()"
        [attr.accept]="accept() || null"
        [attr.capture]="captureAttr()"
        [attr.name]="name() || null"
        [disabled]="isDisabled()"
        (click)="$event.stopPropagation()"
        (change)="onPicked($event)"
      />
    </div>
    }

    @if (errors().length) {
      <ul class="tng-file-upload__errors" role="alert">
        @for (er of errors(); track $index) {
          <li>{{ er }}</li>
        }
      </ul>
    }

    @if (busy()) {
      <div class="tng-file-upload__progress" role="progressbar" [attr.aria-label]="tx().status.uploading"><span class="tng-file-upload__progress-bar"></span></div>
    }

    @if (entries().length && variant() !== 'button') {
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
            @if (itemRef(); as tpl) {
              <span class="tng-file-upload__extra">
                <ng-container *ngTemplateOutlet="tpl; context: itemContext(en, i)" />
              </span>
            }
            @if (!isDisabled() && en.status !== 'uploading') {
              <button type="button" class="tng-file-upload__remove" [attr.aria-label]="tx().removeLabel + ' ' + en.file.name" (click)="remove(i, $event)">
                <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
              </button>
            }
          </li>
        }
      </ul>
      @if (!isDisabled() && (uploadHandler() || showClear())) {
        <div class="tng-file-upload__actions">
          @if (uploadHandler() && !autoUpload()) {
            <button type="button" class="tng-file-upload__action tng-file-upload__action--primary" [disabled]="busy() || !pendingCount()" (click)="upload()">
              {{ tx().uploadLabel }}
            </button>
          }
          <button type="button" class="tng-file-upload__action" [disabled]="busy()" (click)="onClear($event)">{{ tx().clearLabel }}</button>
        </div>
      }
    }
  `,
})
export class TngFileUpload implements ControlValueAccessor, OnDestroy {
  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');

  /**
   * Look of the control. `zone` (default) is the dashed drop zone with the prompt, hint and file list; `button` is
   * only a button (the projected content is its label, no list, no zone); `inline` is the same button with the file
   * list under it. Use the `tngFileDrop` directive on any element to add dropping to the button variants.
   */
  readonly variant = input<TngFileUploadVariant>('zone');
  /** Shows the button of the `button` and `inline` variants as busy while your own code works on the files (the built-in upload handler sets it by itself). */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Allows choosing more than one file. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Same syntax as the HTML attribute: `.pdf,image/*`. */
  readonly accept = input<string>();
  /**
   * Opens the camera on phones instead of the file chooser: `'environment'` (rear camera), `'user'` (front camera) or `true` (the
   * browser's choice). Combine with `accept="image/*"`.
   */
  readonly capture = input<'user' | 'environment' | boolean>(false);
  /** The line under the button. Empty (`hint=""`) hides it, any text replaces it; by default it lists the accepted types, size and file count. */
  readonly hint = input<string | null>(null);
  /** Largest file in bytes; bigger files are rejected. */
  readonly maxFileSize = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Largest number of files accepted; empty means no limit. */
  readonly maxFiles = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Called with the pending files when Upload is pressed; the Upload button shows only when set. */
  readonly uploadHandler = input<TngUploadHandler | null>(null);
  /** Uploads as soon as files are added (needs `uploadHandler`); the list shows a busy bar until the handler finishes. */
  readonly autoUpload = input(false, { transform: booleanAttribute });
  /** Adds files pasted from the clipboard while the control has focus. */
  readonly pasteFiles = input(false, { transform: booleanAttribute });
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
  /** Emits the file and its new extra value when an `#item` template calls `setExtra`. */
  readonly extraChange = output<{ file: File; value: unknown }>();

  protected readonly entries = signal<Entry[]>([]);
  protected readonly errors = signal<string[]>([]);
  protected readonly over = signal(false);
  private readonly busyState = signal(false);
  protected readonly busy = this.busyState.asReadonly();
  /** True while the upload handler is running. */
  readonly uploading = this.busyState.asReadonly();
  /** Optional per-file template: `<ng-template #item let-file let-setExtra="setExtra">`, drawn in each row. */
  protected readonly itemRef = contentChild('item', { read: TemplateRef });
  /** The selected files with their status and extra value. */
  readonly fileEntries = computed<TngFileEntry[]>(() => this.entries().map((e) => ({ file: e.file, status: e.status, extra: e.extra })));
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly pendingCount = computed(() => this.entries().filter((e) => e.status === 'pending' || e.status === 'error').length);
  private readonly i18n = inject(TngI18n);
  /** The built-in texts, translated unless the app passed its own. */
  protected readonly tx = computed(() => {
    const T = (key: string, value: string, fallback: string) => tngText(this.i18n, 'tng.fileUpload.' + key, value, fallback);
    const st = this.statusLabels();
    return {
      dropLabel: T('dropLabel', this.dropLabel(), 'Drag and drop files here, or'),
      chooseLabel: T('chooseLabel', this.chooseLabel(), 'Choose files'),
      uploadLabel: T('uploadLabel', this.uploadLabel(), 'Upload'),
      clearLabel: T('clearLabel', this.clearLabel(), 'Clear'),
      removeLabel: T('removeLabel', this.removeLabel(), 'Remove'),
      typeMessage: T('typeMessage', this.typeMessage(), '{name}: file type not allowed'),
      sizeMessage: T('sizeMessage', this.sizeMessage(), '{name}: larger than {max}'),
      countMessage: T('countMessage', this.countMessage(), '{name}: too many files (maximum {max})'),
      status: {
        pending: T('statusLabels.pending', st.pending, 'Pending'),
        uploading: T('statusLabels.uploading', st.uploading, 'Uploading'),
        done: T('statusLabels.done', st.done, 'Uploaded'),
        error: T('statusLabels.error', st.error, 'Failed'),
      } as Record<TngFileStatus, string>,
    };
  });
  protected readonly captureAttr = computed(() => {
    const c = this.capture();
    return c === true ? '' : c || null;
  });
  protected readonly hintText = computed(() => {
    const own = this.hint();
    return own !== null ? own : this.autoHint();
  });
  private readonly autoHint = computed(() => {
    const parts: string[] = [];
    if (this.accept()) parts.push(this.accept()!);
    if (this.maxFileSize()) parts.push(tngText(this.i18n, 'tng.fileUpload.hintMaxSize', undefined, 'max {size}', { size: this.size(this.maxFileSize()!) }));
    if (this.maxFiles() && this.multiple()) parts.push(tngText(this.i18n, 'tng.fileUpload.hintMaxFiles', undefined, 'up to {count} files', { count: this.maxFiles()! }));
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
    return this.tx().status[s];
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
    if (accepted.length && this.autoUpload() && this.uploadHandler()) void this.upload();
  }

  protected itemContext(en: Entry, index: number): TngFileItemContext {
    return { $implicit: en.file, file: en.file, index, status: en.status, extra: en.extra, setExtra: (v) => this.setExtra(en.file, v) };
  }

  /** Attaches an extra value (such as a folder) to a selected file. */
  setExtra(file: File, value: unknown): void {
    if (!this.entries().some((e) => e.file === file)) return;
    this.entries.update((l) => l.map((e) => (e.file === file ? { ...e, extra: value } : e)));
    this.extraChange.emit({ file, value });
  }

  /** The extra value attached to a file, or undefined. */
  getExtra(file: File): unknown {
    return this.entries().find((e) => e.file === file)?.extra;
  }

  protected onPaste(e: ClipboardEvent): void {
    if (!this.pasteFiles() || this.isDisabled()) return;
    const files = Array.from(e.clipboardData?.files ?? []);
    if (!files.length) return;
    e.preventDefault();
    this.addFiles(files);
  }

  private message(r: TngFileRejection): string {
    const t = this.tx();
    const tpl = r.reason === 'type' ? t.typeMessage : r.reason === 'size' ? t.sizeMessage : t.countMessage;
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

  protected onClear(e: Event): void {
    e.stopPropagation();
    this.clear();
  }

  /** Removes every selected file (not while an upload is running). */
  clear(): void {
    if (this.busyState()) return;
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
    if (!handler || this.busyState()) return;
    const files = this.entries().filter((e) => e.status === 'pending' || e.status === 'error').map((e) => e.file);
    if (!files.length) return;
    this.busyState.set(true);
    this.setStatus(files, 'uploading');
    let failure: { error: unknown } | null = null;
    try {
      const extras = new Map<File, unknown>(this.entries().filter((e) => files.includes(e.file)).map((e) => [e.file, e.extra]));
      await handler(files, extras);
      this.setStatus(files, 'done');
    } catch (error) {
      this.setStatus(files, 'error');
      failure = { error };
    }
    // Not busy any more before the outputs fire, so a listener can call clear() (for example to empty the list after a success).
    this.busyState.set(false);
    if (failure) this.uploadFailed.emit({ files, error: failure.error });
    else this.uploaded.emit(files);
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
