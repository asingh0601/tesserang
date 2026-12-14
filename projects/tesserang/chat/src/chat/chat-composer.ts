import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  TemplateRef,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, TngTextPipe, tngText } from 'tesserang';
import { TngChatAttachmentIssue, TngChatFileStatus, tngChatFileSize, tngChatFilterFiles } from './chat-logic';

let nextId = 0;

/** What the composer emits when the user sends. */
export interface TngChatSend {
  /** The trimmed text. */
  text: string;
  /** The attached files (empty when none). */
  files: File[];
}

/**
 * The prompt box of a chat: an auto-growing textarea, attachments (button, drag and drop, pasted images with size and type
 * limits), a character limit and a send button that turns into a stop button while the assistant is busy. Enter sends and
 * Shift+Enter adds a line (or switch to Ctrl+Enter); Enter during IME composition never sends. Works with `[(value)]`,
 * `ngModel`, reactive forms and Signal Forms.
 *
 * @example
 * ```html
 * <tng-chat-composer [(value)]="draft" [busy]="busy()" (send)="ask($event)" (stop)="cancel()" />
 * ```
 */
@Component({
  selector: 'tng-chat-composer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './chat-composer.scss',
  imports: [TngTextPipe, NgTemplateOutlet],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngChatComposer), multi: true }],
  host: {
    class: 'tng-composer',
    '[class.tng-composer--drag]': 'dragging()',
    '[class.tng-composer--disabled]': 'isDisabled()',
    '[class.tng-composer--readonly]': 'readonly()',
    '[class.tng-composer--over]': 'overLimit()',
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
  },
  template: `
    @if (files().length) {
      <ul class="tng-composer__files" [attr.aria-label]="filesLabel() | tngText: 'tng.chatComposer.filesLabel' : 'Attachments'">
        @for (f of files(); track f) {
          <li class="tng-composer__file" [attr.data-status]="status(f)?.status ?? null" [class.tng-composer__file--error]="status(f)?.status === 'error'">
            @if (previewFor(f); as src) {
              <img class="tng-composer__thumb" [src]="src" alt="" />
            } @else {
              <span class="tng-composer__thumb tng-composer__thumb--doc" aria-hidden="true">{{ ext(f) }}</span>
            }
            <span class="tng-composer__file-text">
              <span class="tng-composer__file-name">{{ f.name }}</span>
              <span class="tng-composer__file-size">
                @if (status(f); as st) {
                  @if (st.status === 'uploading') {
                    {{ st.progress != null ? Math.round(st.progress * 100) + '%' : '…' }}
                  } @else if (st.status === 'error') {
                    {{ st.message || 'Failed' }}
                  } @else {
                    {{ size(f) }}
                  }
                } @else {
                  {{ size(f) }}
                }
              </span>
            </span>
            @if (!isDisabled() && !readonly()) {
              <button type="button" class="tng-composer__remove" [attr.aria-label]="(removeLabel() | tngText: 'tng.chatComposer.removeLabel' : 'Remove') + ' ' + f.name" (click)="remove(f)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            }
          </li>
        }
      </ul>
    }
    @if (issue()) {
      <p class="tng-composer__issue" role="alert">{{ issue() }}</p>
    }
    <div class="tng-composer__box">
      <textarea
        #ta
        class="tng-composer__input"
        [id]="inputId"
        [rows]="rows()"
        [value]="value()"
        [placeholder]="placeholder() | tngText: 'tng.chatComposer.placeholder' : 'Message the assistant…'"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [attr.aria-label]="ariaLabel() | tngText: 'tng.chatComposer.ariaLabel' : 'Message'"
        [attr.aria-invalid]="overLimit() ? 'true' : null"
        [attr.aria-describedby]="describedBy()"
        enterkeyhint="send"
        (input)="onInput($event)"
        (keydown)="onKeydown($event)"
        (compositionstart)="composing = true"
        (compositionend)="composing = false"
        (paste)="onPaste($event)"
        (blur)="touch()"
      ></textarea>
      <div class="tng-composer__bar">
        @if (attachments() && !isDisabled() && !readonly()) {
          <button type="button" class="tng-composer__btn" [attr.aria-label]="attachLabel() | tngText: 'tng.chatComposer.attachLabel' : 'Attach files'" [title]="attachLabel() | tngText: 'tng.chatComposer.attachLabel' : 'Attach files'" (click)="picker.click()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6" /></svg>
          </button>
          <input #picker type="file" class="tng-composer__picker" tabindex="-1" aria-hidden="true" [accept]="accept()" [multiple]="maxFiles() !== 1" (change)="onPick($event)" />
        }
        @if (leadingTpl(); as tpl) {
          <span class="tng-composer__leading"><ng-container [ngTemplateOutlet]="tpl" /></span>
        }
        <span class="tng-composer__spacer"></span>
        @if (maxLength() > 0) {
          <span class="tng-composer__count" [id]="id + '-c'" [class.tng-composer__count--over]="overLimit()" [class.tng-composer__count--near]="nearLimit()">
            {{ length() }} / {{ maxLength() }}
          </span>
        }
        @if (busy() && showStop()) {
          <button type="button" class="tng-composer__send tng-composer__send--stop" [attr.aria-label]="stopLabel() | tngText: 'tng.chatComposer.stopLabel' : 'Stop generating'" [title]="stopLabel() | tngText: 'tng.chatComposer.stopLabel' : 'Stop generating'" [disabled]="isDisabled()" (click)="stop.emit()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" /></svg>
          </button>
        } @else {
          <button type="button" class="tng-composer__send" [attr.aria-label]="sendLabel() | tngText: 'tng.chatComposer.sendLabel' : 'Send message'" [title]="sendLabel() | tngText: 'tng.chatComposer.sendLabel' : 'Send message'" [disabled]="!canSend()" (click)="submit()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        }
      </div>
    </div>
    @if (overLimit()) {
      <span class="tng-composer__sr" role="status">{{ overLimitLabel() | tngText: 'tng.chatComposer.overLimitLabel' : 'The message is too long.' }}</span>
    }
    @if (dragging()) {
      <div class="tng-composer__drop" aria-hidden="true">{{ dropLabel() | tngText: 'tng.chatComposer.dropLabel' : 'Drop files to attach' }}</div>
    }
    @if (hint()) {
      <p class="tng-composer__hint" [id]="id + '-h'">{{ hint() }}</p>
    }
  `,
})
export class TngChatComposer implements ControlValueAccessor {
  private readonly i18n = inject(TngI18n);
  private readonly ta = viewChild<ElementRef<HTMLTextAreaElement>>('ta');
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly previews = new Map<File, string>();
  private dragDepth = 0;
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};
  protected composing = false;
  protected readonly id = `tng-composer-${++nextId}`;
  protected readonly inputId = `${this.id}-i`;
  protected readonly cvaDisabled = signal(false);
  protected readonly dragging = signal(false);
  protected readonly issue = signal('');

  /** The text in the box, two-way bindable. */
  readonly value = model('');
  /** Files waiting to be sent, two-way bindable (cleared after a send). */
  readonly files = model<File[]>([]);
  /**
   * Upload state per file for status chips (upload on pick): a map from the `File` to `{ status: 'uploading' | 'ready' | 'error', progress?, message? }`.
   * While a file is `uploading` sending is paused; an `error` chip shows `message` and can still be removed.
   */
  readonly fileStatus = input<ReadonlyMap<File, TngChatFileStatus> | null>(null);
  /** Extra controls placed in the button bar after the attach button (for example a "packet" button). */
  readonly leadingTpl = contentChild<TemplateRef<void>>('leading');
  /** Shows the stop button while `busy` (default). Off keeps the send button, disabled, so the box cannot cancel. */
  readonly showStop = input(true, { transform: booleanAttribute });
  protected readonly Math = Math;
  protected status(f: File): TngChatFileStatus | undefined {
    return this.fileStatus()?.get(f);
  }
  /** Placeholder text. */
  readonly placeholder = input('Message the assistant…');
  /** Accessible name of the text box. */
  readonly ariaLabel = input('Message');
  /** Shows the assistant as working: the send button becomes a stop button and sending is paused. */
  readonly busy = input(false, { transform: booleanAttribute });
  /** Disables the whole composer. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Makes the text read-only (selectable, not editable, cannot send). */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Which key sends: `enter` (Shift+Enter adds a line) or `mod-enter` (Ctrl or Cmd+Enter sends, Enter adds a line). */
  readonly sendOn = input<'enter' | 'mod-enter'>('enter');
  /** Rows shown when the box is empty. */
  readonly rows = input(1, { transform: numberAttribute });
  /** Rows the box may grow to before it scrolls. */
  readonly maxRows = input(8, { transform: numberAttribute });
  /** Maximum number of characters; 0 means no limit. Over the limit the counter turns red and sending is disabled. */
  readonly maxLength = input(0, { transform: numberAttribute });
  /** Allows attaching files (button, drop and paste). */
  readonly attachments = input(true, { transform: booleanAttribute });
  /** Accepted files as in the HTML `accept` attribute, for example `image/*,.pdf`; empty accepts everything. */
  readonly accept = input('');
  /** Largest file in bytes; 0 means no limit. */
  readonly maxFileSize = input(10 * 1024 * 1024, { transform: numberAttribute });
  /** Most files at a time; 0 means no limit. */
  readonly maxFiles = input(5, { transform: numberAttribute });
  /** Clears the text and files after sending. */
  readonly clearOnSend = input(true, { transform: booleanAttribute });
  /** Small text under the box, for example "Enter to send, Shift+Enter for a new line". */
  readonly hint = input('');
  /** Label of the send button. */
  readonly sendLabel = input('Send message');
  /** Label of the stop button. */
  readonly stopLabel = input('Stop generating');
  /** Label of the attach button. */
  readonly attachLabel = input('Attach files');
  /** Prefix of the accessible name of a remove button ("Remove photo.png"). */
  readonly removeLabel = input('Remove');
  /** Accessible name of the attachment list. */
  readonly filesLabel = input('Attachments');
  /** Text of the drop overlay. */
  readonly dropLabel = input('Drop files to attach');
  /** Spoken when the text is over `maxLength`. */
  readonly overLimitLabel = input('The message is too long.');
  /** Error text for a file of the wrong type; `{0}` is the file name. */
  readonly typeErrorText = input('{0} is not an accepted file type.');
  /** Error text for a file that is too large; `{0}` is the file name, `{1}` the limit. */
  readonly sizeErrorText = input('{0} is larger than {1}.');
  /** Error text when too many files are attached; `{0}` is the file name, `{1}` the limit. */
  readonly countErrorText = input('{0} was not added: at most {1} files.');
  /** Emits the text and files when the user sends. */
  readonly send = output<TngChatSend>();
  /** Emits when the stop button is pressed. */
  readonly stop = output<void>();
  /** Emits for every file that was refused, with the reason. */
  readonly attachmentRejected = output<TngChatAttachmentIssue>();
  /** Emits the files that were accepted when they are added (button, drop or paste): start uploading them here. */
  readonly filesAdded = output<File[]>();
  /** Emits a file the user removed from the list: cancel its upload here. */
  readonly fileRemoved = output<File>();

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly length = computed(() => this.value().length);
  protected readonly overLimit = computed(() => this.maxLength() > 0 && this.length() > this.maxLength());
  protected readonly nearLimit = computed(() => this.maxLength() > 0 && this.length() >= this.maxLength() * 0.9 && !this.overLimit());
  protected readonly uploading = computed(() => {
    const m = this.fileStatus();
    return !!m && this.files().some((f) => m.get(f)?.status === 'uploading');
  });
  protected readonly canSend = computed(
    () => !this.isDisabled() && !this.readonly() && !this.busy() && !this.overLimit() && !this.uploading() && (this.value().trim().length > 0 || this.files().length > 0),
  );
  protected readonly describedBy = computed(() => {
    const ids = [this.maxLength() > 0 ? `${this.id}-c` : '', this.hint() ? `${this.id}-h` : ''].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });

  constructor() {
    effect(() => {
      this.value();
      this.rows();
      this.maxRows();
      untracked(() => this.resize());
    });
    effect(() => {
      const keep = new Set(this.files());
      untracked(() => {
        for (const [f, url] of this.previews) {
          if (!keep.has(f)) {
            this.revoke(url);
            this.previews.delete(f);
          }
        }
      });
    });
    afterNextRender(() => this.resize());
    inject(DestroyRef).onDestroy(() => {
      for (const url of this.previews.values()) this.revoke(url);
      this.previews.clear();
    });
  }

  /** Moves focus into the text box. */
  focus(): void {
    this.ta()?.nativeElement.focus();
  }

  /** Sends now, as if the send button was pressed; does nothing when sending is not possible. */
  submit(): void {
    if (!this.canSend()) return;
    const payload: TngChatSend = { text: this.value().trim(), files: [...this.files()] };
    this.send.emit(payload);
    if (this.clearOnSend()) {
      this.setValue('');
      this.files.set([]);
      this.issue.set('');
    }
    this.focus();
  }

  /** Adds files as if they were dropped, applying the type, size and count limits. */
  addFiles(list: readonly File[]): void {
    if (!this.attachments() || this.isDisabled() || this.readonly() || !list.length) return;
    const { accepted, issues } = tngChatFilterFiles(list, this.files().length, { accept: this.accept(), maxFileSize: this.maxFileSize(), maxFiles: this.maxFiles() });
    if (accepted.length) {
      this.files.update((f) => [...f, ...accepted]);
      this.filesAdded.emit(accepted);
    }
    if (issues.length) {
      for (const i of issues) this.attachmentRejected.emit(i);
      this.issue.set(this.issueText(issues[0]) + (issues.length > 1 ? ` (+${issues.length - 1})` : ''));
    } else {
      this.issue.set('');
    }
  }

  /** Removes one waiting file. */
  remove(file: File): void {
    this.files.update((f) => f.filter((x) => x !== file));
    this.fileRemoved.emit(file);
    this.issue.set('');
    this.focus();
  }

  private issueText(i: TngChatAttachmentIssue): string {
    switch (i.reason) {
      case 'type':
        return tngText(this.i18n, 'tng.chatComposer.typeErrorText', this.typeErrorText(), '{0} is not an accepted file type.').replace('{0}', i.file.name);
      case 'size':
        return tngText(this.i18n, 'tng.chatComposer.sizeErrorText', this.sizeErrorText(), '{0} is larger than {1}.')
          .replace('{0}', i.file.name)
          .replace('{1}', tngChatFileSize(this.maxFileSize()));
      default:
        return tngText(this.i18n, 'tng.chatComposer.countErrorText', this.countErrorText(), '{0} was not added: at most {1} files.')
          .replace('{0}', i.file.name)
          .replace('{1}', String(this.maxFiles()));
    }
  }

  protected size(f: File): string {
    return tngChatFileSize(f.size);
  }
  protected ext(f: File): string {
    const m = /\.([a-z0-9]{1,4})$/i.exec(f.name);
    return (m ? m[1] : 'file').toUpperCase();
  }

  protected previewFor(f: File): string | null {
    if (!this.browser || !f.type.startsWith('image/') || typeof URL.createObjectURL !== 'function') return null;
    let url = this.previews.get(f);
    if (!url) {
      url = URL.createObjectURL(f);
      this.previews.set(f, url);
    }
    return url;
  }

  private revoke(url: string): void {
    if (this.browser && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
  }

  private setValue(v: string): void {
    this.value.set(v);
    this.onChange(v);
  }

  protected onInput(e: Event): void {
    this.setValue((e.target as HTMLTextAreaElement).value);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Enter' || e.isComposing || this.composing || e.keyCode === 229) return;
    const send = this.sendOn() === 'enter' ? !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey : e.ctrlKey || e.metaKey;
    if (!send) return;
    e.preventDefault();
    this.submit();
  }

  protected onPaste(e: ClipboardEvent): void {
    const files = Array.from(e.clipboardData?.files ?? []);
    if (!files.length || !this.attachments() || this.isDisabled() || this.readonly()) return;
    if (!(e.clipboardData?.getData('text') ?? '')) e.preventDefault();
    this.addFiles(files);
  }

  protected onPick(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.addFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  private hasFiles(e: DragEvent): boolean {
    return !!e.dataTransfer && Array.from(e.dataTransfer.types ?? []).includes('Files');
  }
  private canDrop(e: DragEvent): boolean {
    return this.attachments() && !this.isDisabled() && !this.readonly() && this.hasFiles(e);
  }

  protected onDragEnter(e: DragEvent): void {
    if (!this.canDrop(e)) return;
    e.preventDefault();
    this.dragDepth++;
    this.dragging.set(true);
  }
  protected onDragOver(e: DragEvent): void {
    if (!this.canDrop(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  }
  protected onDragLeave(e: DragEvent): void {
    if (!this.hasFiles(e)) return;
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (!this.dragDepth) this.dragging.set(false);
  }
  protected onDrop(e: DragEvent): void {
    if (!this.hasFiles(e)) return;
    e.preventDefault();
    this.dragDepth = 0;
    this.dragging.set(false);
    this.addFiles(Array.from(e.dataTransfer?.files ?? []));
  }

  private resize(): void {
    const el = this.ta()?.nativeElement;
    if (!el || !this.browser) return;
    el.style.height = 'auto';
    const cs = getComputedStyle(el);
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5 || 24;
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const max = line * Math.max(1, this.maxRows()) + pad;
    const h = Math.min(el.scrollHeight, max);
    if (h > 0) el.style.height = `${h}px`;
    el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
  }

  // ---- ControlValueAccessor
  /** @internal */
  writeValue(v: string | null): void {
    this.value.set(v ?? '');
  }
  /** @internal */
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  /** @internal */
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  /** @internal */
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
  protected touch(): void {
    this.onTouched();
  }
}
