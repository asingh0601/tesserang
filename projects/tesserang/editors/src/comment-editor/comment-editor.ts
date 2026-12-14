import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngI18n, tngText } from 'tesserang';
import { tngMdApply, TngMdEdit, tngMdCode, tngMdWrap } from '../markdown-editor/markdown-edit';
import { tngParseMarkdown, tngRenderMarkdown } from '../markdown-editor/markdown-parser';
import { TngMention } from 'tesserang';
import {
  TngCommentRejected,
  tngCommentCheckFiles,
  tngCommentDraftClear,
  tngCommentDraftRead,
  tngCommentDraftWrite,
  tngCommentFileSize,
} from './comment-editor-logic';

export * from './comment-editor-logic';
export * from './reactions';

/** A mention found in the comment text. */
export interface TngCommentMention {
  /** The trigger it was written with, for example `'@'`. */
  trigger: string;
  /** The label that follows the trigger, for example `'Asha Rao'`. */
  label: string;
  /** The suggestion as you gave it (a string or your own object, so you can read its id). */
  item: unknown;
}

/** What the `submit` output and the `submitHandler` receive. */
export interface TngCommentSubmit {
  /** The comment text (Markdown syntax), trimmed. */
  text: string;
  /** The mentions in the text, each once. */
  mentions: TngCommentMention[];
  /** The attached files. */
  files: File[];
}

/** One attached file with its thumbnail address (images only). */
interface Attachment {
  id: number;
  file: File;
  url: string | null;
}

let nextAttachment = 0;

/**
 * A comment compose box. It grows with the text, suggests people after `@` (it uses `tng-mention`), takes attachments
 * by paste, drop or the file picker, offers bold, italic and code with Markdown syntax (also Ctrl or Cmd with B, I, E)
 * and a safe preview, sends with Ctrl or Cmd with Enter and cancels with Escape. It can edit an existing comment
 * (`editText`), keeps a draft per `draftKey`, enforces a character limit and shows a busy state. Put it under
 * `tng-comment-thread` (set the thread to `readonly` and add what `submit` gives you to its comments). Put your own
 * controls (a checkbox, a select) in the footer, before Cancel and Send, with the `tngCommentControls` attribute.
 *
 * @example
 * ```html
 * <tng-comment-editor [suggestions]="people" draftKey="ticket-42" [maxLength]="2000"
 *   (submit)="save($event)" />
 * ```
 */
@Component({
  selector: 'tng-comment-editor',
  imports: [FormsModule, TngMention],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './comment-editor.scss',
  host: { class: 'tng-ce' },
  template: `
    <div
      class="tng-ce__box"
      [class.is-drag]="drag()"
      [class.is-busy]="isBusy()"
            (dragenter)="onDrag($event)"
      (dragover)="onDrag($event)"
      (dragleave)="onLeave($event)"
      (drop)="onDrop($event)"
    >
      <div class="tng-ce__bar" role="toolbar" [attr.aria-label]="txt().toolbarLabel">
        <button type="button" class="tng-ce__tool" [attr.aria-label]="txt().boldLabel" [attr.title]="txt().boldLabel + ' (Ctrl+B)'" [disabled]="preview() || isBusy()" (click)="format('bold')"><b aria-hidden="true">B</b></button>
        <button type="button" class="tng-ce__tool" [attr.aria-label]="txt().italicLabel" [attr.title]="txt().italicLabel + ' (Ctrl+I)'" [disabled]="preview() || isBusy()" (click)="format('italic')"><i aria-hidden="true">I</i></button>
        <button type="button" class="tng-ce__tool" [attr.aria-label]="txt().codeLabel" [attr.title]="txt().codeLabel + ' (Ctrl+E)'" [disabled]="preview() || isBusy()" (click)="format('code')"><code aria-hidden="true">&lt;/&gt;</code></button>
        @if (allowFiles()) {
          <button type="button" class="tng-ce__tool" [attr.aria-label]="txt().attachLabel" [attr.title]="txt().attachLabel" [disabled]="isBusy()" (click)="pick.click()"><span aria-hidden="true">&#128206;</span></button>
          <input #pick class="tng-ce__pick" type="file" multiple tabindex="-1" aria-hidden="true" [attr.accept]="accept() || null" (change)="onPick($event)" />
        }
        @if (previewable()) {
          <button type="button" class="tng-ce__tool tng-ce__previewbtn" [attr.aria-pressed]="preview()" [disabled]="isBusy()" (click)="togglePreview()">{{ preview() ? txt().writeLabel : txt().previewLabel }}</button>
        }
      </div>

      <div class="tng-ce__field" [hidden]="preview()">
        <tng-mention
          fluid
          [ngModel]="text()"
          (ngModelChange)="onText($event)"
          [suggestions]="suggestions()"
          [triggers]="triggers()"
          [field]="field()"
          [rows]="rows()"
          [placeholder]="txt().placeholder"
          [ariaLabel]="txt().ariaLabel"
          [disabled]="isBusy()"
          [invalid]="overLimit()"
          [loading]="loadingSuggestions()"
          (searchChange)="searchChange.emit($event)"
          (keydown)="onKey($event)"
          (paste)="onPaste($event)"
        />
      </div>
      @if (preview()) {
        <div class="tng-ce__preview" role="region" tabindex="0" [attr.aria-label]="txt().previewLabel">
          @if (text().trim()) {
            <div #pv class="tng-ce__md"></div>
          } @else {
            <p class="tng-ce__nothing">{{ txt().nothingToPreviewLabel }}</p>
          }
        </div>
      }

      @if (attachments().length) {
        <ul class="tng-ce__files" [attr.aria-label]="txt().attachLabel">
          @for (a of attachments(); track a.id) {
            <li class="tng-ce__file">
              @if (a.url) {
                <img class="tng-ce__thumb" [src]="a.url" alt="" />
              } @else {
                <span class="tng-ce__thumb is-icon" aria-hidden="true">&#128196;</span>
              }
              <span class="tng-ce__fileinfo">
                <span class="tng-ce__filename">{{ a.file.name }}</span>
                <span class="tng-ce__filesize">{{ size(a.file.size) }}</span>
              </span>
              <button type="button" class="tng-ce__remove" [attr.aria-label]="txt().removeFileLabel + ': ' + a.file.name" [disabled]="isBusy()" (click)="removeFile(a.id)">&times;</button>
            </li>
          }
        </ul>
      }

      @if (problem()) {
        <p class="tng-ce__problem" role="alert">{{ problem() }}</p>
      }

      <div class="tng-ce__foot">
        <span class="tng-ce__meta">
          @if (maxLength() > 0) {
            <span class="tng-ce__count" [class.is-over]="overLimit()" aria-hidden="true">{{ text().length }} / {{ maxLength() }}</span>
          }
          @if (txt().hintLabel) {
            <span class="tng-ce__hint">{{ txt().hintLabel }}</span>
          }
        </span>
        <span class="tng-ce__actions">
          <ng-content select="[tngCommentControls]" />
          @if (showCancel()) {
            <button type="button" class="tng-ce__btn" [disabled]="working()" (click)="cancelEdit()">{{ txt().cancelLabel }}</button>
          }
          <button type="button" class="tng-ce__btn is-primary" [disabled]="!canSubmit()" [attr.aria-busy]="isBusy() ? true : null" (click)="doSubmit()">
            {{ isBusy() ? txt().sendingLabel : editing() ? txt().saveLabel : txt().submitLabel }}
          </button>
        </span>
      </div>
      <p class="tng-ce__sr" role="status" aria-live="polite">{{ live() }}</p>
    </div>
  `,
})
export class TngCommentEditor {
  /** The text. Two-way. Markdown syntax is kept as typed. */
  readonly text = model('');
  /** The people (or anything else) the trigger character suggests: strings, or objects with a label field. */
  readonly suggestions = input<readonly unknown[]>([]);
  /** The trigger characters, for example `['@', '#']`. */
  readonly triggers = input<readonly string[]>(['@']);
  /** Label field of object suggestions, for example `'name'`. */
  readonly field = input<string | null | undefined>(undefined);
  /** Shows a loading row in the suggestion list while you fetch suggestions on the server. */
  readonly loadingSuggestions = input(false, { transform: booleanAttribute });
  /** The text of the comment being edited. When set, the editor is in edit mode: it starts with this text, shows Save, and cannot save an unchanged text. */
  readonly editText = input<string | null>(null);
  /** Key of the draft: the text is kept under it (localStorage, with a memory copy) and restored next time. Not used when editing. */
  readonly draftKey = input<string | null>(null);
  /** Most characters allowed; 0 means no limit. Going over blocks sending. */
  readonly maxLength = input(0, { transform: numberAttribute });
  /** Shows a busy state from outside, for example while the parent saves. The editor also sets it itself while `submitHandler` runs. */
  readonly busy = input(false, { transform: booleanAttribute });
  /** Saves the comment. Returns a promise: the editor clears after it resolves and keeps the text (and shows `errorLabel`) when it rejects. */
  readonly submitHandler = input<((value: TngCommentSubmit) => Promise<unknown> | unknown) | null>(null);
  /** Clears the text and files after `submit` (when no `submitHandler` is set). Turn off when you clear it yourself. */
  readonly clearOnSubmit = input(true, { transform: booleanAttribute });
  /** Shows a Cancel button (always shown in edit mode). */
  readonly cancelable = input(false, { transform: booleanAttribute });
  /** Lets people attach files (button, paste and drop). */
  readonly allowFiles = input(true, { transform: booleanAttribute });
  /** Allowed file types like the `accept` attribute: `image/*,.pdf`. Empty allows everything. */
  readonly accept = input('');
  /** Most attached files; 0 means no limit. */
  readonly maxFiles = input(5, { transform: numberAttribute });
  /** Largest file in bytes; 0 means no limit. */
  readonly maxFileSize = input(10 * 1024 * 1024, { transform: numberAttribute });
  /** Shows the Preview button. */
  readonly previewable = input(true, { transform: booleanAttribute });
  /** Visible rows when empty. */
  readonly rows = input(3, { transform: numberAttribute });
  /** The box grows with the text up to this many rows, then scrolls. */
  readonly maxRows = input(12, { transform: numberAttribute });
  /** Locale used for the size text of files. */
  readonly locale = input<string | undefined>(undefined);

  /** Placeholder of the text box. */
  readonly placeholder = input('Write a comment... Type @ to mention someone');
  /** Accessible name of the text box. */
  readonly ariaLabel = input('Comment');
  /** Accessible name of the formatting toolbar. */
  readonly toolbarLabel = input('Formatting');
  /** Label of the bold button. */
  readonly boldLabel = input('Bold');
  /** Label of the italic button. */
  readonly italicLabel = input('Italic');
  /** Label of the code button. */
  readonly codeLabel = input('Code');
  /** Label of the attach button and of the file list. */
  readonly attachLabel = input('Attach files');
  /** Label of the remove file button (the file name follows). */
  readonly removeFileLabel = input('Remove');
  /** Label of the preview button. */
  readonly previewLabel = input('Preview');
  /** Label of the button that returns from the preview to the text box. */
  readonly writeLabel = input('Write');
  /** Text shown in the preview of an empty comment. */
  readonly nothingToPreviewLabel = input('Nothing to preview');
  /** Label of the send button. */
  readonly submitLabel = input('Comment');
  /** Label of the save button in edit mode. */
  readonly saveLabel = input('Save');
  /** Label of the cancel button. */
  readonly cancelLabel = input('Cancel');
  /** Label of the send button while it is busy. */
  readonly sendingLabel = input('Sending...');
  /** Short hint under the box; empty hides it. */
  readonly hintLabel = input('Ctrl+Enter to send, Esc to cancel');
  /** Text shown after a saved draft was restored. */
  readonly draftRestoredLabel = input('Draft restored');
  /** Error shown when `submitHandler` fails. */
  readonly errorLabel = input('Could not send. Your comment was kept.');
  /** Screen reader text after sending. */
  readonly sentLabel = input('Comment sent');
  /** Screen reader text when the limit is exceeded; `{count}` is replaced by the characters over. */
  readonly overLimitLabel = input('{count} characters over the limit');
  /** Screen reader text near the limit; `{count}` is replaced by the characters left. */
  readonly remainingLabel = input('{count} characters left');
  /** Error for a file of a type that is not allowed; `{name}` is replaced. */
  readonly typeErrorLabel = input('{name}: this type of file is not allowed.');
  /** Error for a file that is too big; `{name}` and `{max}` are replaced. */
  readonly sizeErrorLabel = input('{name} is larger than {max}.');
  /** Error when too many files are attached; `{max}` is replaced. */
  readonly countErrorLabel = input('You can attach at most {max} files.');
  /** Error for a file that is already attached; `{name}` is replaced. */
  readonly duplicateErrorLabel = input('{name} is already attached.');

  /** Emits the comment when the user sends it (Ctrl or Cmd with Enter, or the button). */
  readonly submit = output<TngCommentSubmit>();
  /** Emits when the user cancels (Escape or the Cancel button). The editor resets itself: text, files and draft. */
  readonly cancel = output<void>();
  /** Emits the files that were refused (type, size, count or duplicate). */
  readonly rejected = output<TngCommentRejected[]>();
  /** Emits when `submitHandler` failed; the text and files are kept. */
  readonly submitFailed = output<unknown>();
  /** Emits what the user typed after a trigger so you can load suggestions from a server. */
  readonly searchChange = output<{ trigger: string; query: string }>();

  protected readonly preview = signal(false);
  protected readonly drag = signal(false);
  protected readonly working = signal(false);
  protected readonly problem = signal('');
  protected readonly live = signal('');
  protected readonly attachments = signal<Attachment[]>([]);
  protected readonly txt = computed(() => ({
    placeholder: tngText(this.i18n, 'tng.commentEditor.placeholder', this.placeholder(), 'Write a comment... Type @ to mention someone'),
    ariaLabel: tngText(this.i18n, 'tng.commentEditor.ariaLabel', this.ariaLabel(), 'Comment'),
    toolbarLabel: tngText(this.i18n, 'tng.commentEditor.toolbarLabel', this.toolbarLabel(), 'Formatting'),
    boldLabel: tngText(this.i18n, 'tng.commentEditor.boldLabel', this.boldLabel(), 'Bold'),
    italicLabel: tngText(this.i18n, 'tng.commentEditor.italicLabel', this.italicLabel(), 'Italic'),
    codeLabel: tngText(this.i18n, 'tng.commentEditor.codeLabel', this.codeLabel(), 'Code'),
    attachLabel: tngText(this.i18n, 'tng.commentEditor.attachLabel', this.attachLabel(), 'Attach files'),
    removeFileLabel: tngText(this.i18n, 'tng.commentEditor.removeFileLabel', this.removeFileLabel(), 'Remove'),
    previewLabel: tngText(this.i18n, 'tng.commentEditor.previewLabel', this.previewLabel(), 'Preview'),
    writeLabel: tngText(this.i18n, 'tng.commentEditor.writeLabel', this.writeLabel(), 'Write'),
    nothingToPreviewLabel: tngText(this.i18n, 'tng.commentEditor.nothingToPreviewLabel', this.nothingToPreviewLabel(), 'Nothing to preview'),
    submitLabel: tngText(this.i18n, 'tng.commentEditor.submitLabel', this.submitLabel(), 'Comment'),
    saveLabel: tngText(this.i18n, 'tng.commentEditor.saveLabel', this.saveLabel(), 'Save'),
    cancelLabel: tngText(this.i18n, 'tng.commentEditor.cancelLabel', this.cancelLabel(), 'Cancel'),
    sendingLabel: tngText(this.i18n, 'tng.commentEditor.sendingLabel', this.sendingLabel(), 'Sending...'),
    hintLabel: tngText(this.i18n, 'tng.commentEditor.hintLabel', this.hintLabel(), 'Ctrl+Enter to send, Esc to cancel'),
    draftRestoredLabel: tngText(this.i18n, 'tng.commentEditor.draftRestoredLabel', this.draftRestoredLabel(), 'Draft restored'),
    errorLabel: tngText(this.i18n, 'tng.commentEditor.errorLabel', this.errorLabel(), 'Could not send. Your comment was kept.'),
    sentLabel: tngText(this.i18n, 'tng.commentEditor.sentLabel', this.sentLabel(), 'Comment sent'),
  }));
  protected readonly editing = computed(() => this.editText() !== null && this.editText() !== undefined);
  protected readonly isBusy = computed(() => this.busy() || this.working());
  protected readonly overLimit = computed(() => this.maxLength() > 0 && this.text().length > this.maxLength());
  protected readonly showCancel = computed(() => this.cancelable() || this.editing());
  protected readonly canSubmit = computed(() => {
    if (this.isBusy() || this.overLimit()) return false;
    const t = this.text().trim();
    if (!t && !this.attachments().length) return false;
    return !this.editing() || t !== (this.editText() ?? '').trim() || this.attachments().length > 0;
  });

  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mention = viewChild(TngMention);
  private readonly mentionEl = viewChild(TngMention, { read: ElementRef });
  private readonly pv = viewChild<ElementRef<HTMLElement>>('pv');
  private lastLive = '';

  constructor() {
    effect(() => {
      const t = this.editText();
      if (t !== null && t !== undefined) untracked(() => this.text.set(t));
    });
    effect(() => {
      const key = this.draftKey();
      if (!key || untracked(() => this.editing())) return;
      const d = tngCommentDraftRead(key);
      untracked(() => {
        if (d && !this.text()) {
          this.text.set(d);
          this.live.set(this.txt().draftRestoredLabel);
        }
      });
    });
    effect(() => {
      const max = this.maxLength();
      const len = this.text().length;
      const left = max - len;
      const msg =
        max <= 0
          ? ''
          : left < 0
            ? tngText(this.i18n, 'tng.commentEditor.overLimitLabel', this.overLimitLabel(), '{count} characters over the limit', { count: -left })
            : left <= Math.max(10, Math.floor(max * 0.05))
              ? tngText(this.i18n, 'tng.commentEditor.remainingLabel', this.remainingLabel(), '{count} characters left', { count: left })
              : '';
      untracked(() => {
        if (msg && msg !== this.lastLive) this.live.set(msg);
        this.lastLive = msg;
      });
    });
    afterRenderEffect(() => {
      this.text();
      this.preview();
      this.maxRows();
      this.grow();
    });
    afterRenderEffect(() => {
      const el = this.pv();
      if (!el || !this.preview()) return;
      tngRenderMarkdown(this.doc, tngParseMarkdown(this.text()), el.nativeElement);
    });
    this.destroyRef.onDestroy(() => this.attachments().forEach((a) => this.revoke(a)));
  }

  /** Moves focus into the text box. */
  focus(): void {
    this.preview.set(false);
    setTimeout(() => this.textarea()?.focus(), 0);
  }

  /** Clears the text, the files, the preview and the saved draft. */
  clear(): void {
    this.attachments().forEach((a) => this.revoke(a));
    this.attachments.set([]);
    this.text.set(this.editing() ? (this.editText() ?? '') : '');
    this.problem.set('');
    this.preview.set(false);
    const key = this.draftKey();
    if (key) tngCommentDraftClear(key);
  }

  protected size(bytes: number): string {
    return tngCommentFileSize(bytes);
  }

  protected onText(v: string): void {
    const t = typeof v === 'string' ? v : '';
    if (t === this.text()) return;
    this.text.set(t);
    const key = this.draftKey();
    if (key && !this.editing()) tngCommentDraftWrite(key, t);
  }

  protected togglePreview(): void {
    this.preview.update((p) => !p);
    if (!this.preview()) this.focus();
  }

  // ---- keyboard and formatting ----

  protected onKey(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.isComposing) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key === 'Enter') {
      e.preventDefault();
      void this.doSubmit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.cancelEdit();
    } else if (mod && !e.altKey && !e.shiftKey) {
      const k = e.key.toLowerCase();
      const kind = k === 'b' ? 'bold' : k === 'i' ? 'italic' : k === 'e' ? 'code' : null;
      if (kind) {
        e.preventDefault();
        this.format(kind);
      }
    }
  }

  /** Wraps the selection (or inserts a placeholder) with Markdown syntax. */
  protected format(kind: 'bold' | 'italic' | 'code'): void {
    const ta = this.textarea();
    if (!ta || this.isBusy()) return;
    const v = ta.value;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const edit: TngMdEdit = kind === 'bold' ? tngMdWrap(v, s, e, '**', '**', 'bold text') : kind === 'italic' ? tngMdWrap(v, s, e, '_', '_', 'italic text') : tngMdCode(v, s, e);
    ta.value = tngMdApply(v, edit);
    ta.setSelectionRange(edit.selStart, edit.selEnd);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus();
  }

  protected cancelEdit(): void {
    this.cancel.emit();
    this.clear();
  }

  // ---- submit ----

  /** Sends the comment: calls `submitHandler` when set, otherwise emits `submit`. */
  protected async doSubmit(): Promise<void> {
    if (!this.canSubmit()) return;
    const payload: TngCommentSubmit = { text: this.text().trim(), mentions: this.currentMentions(), files: this.attachments().map((a) => a.file) };
    this.problem.set('');
    const handler = this.submitHandler();
    if (handler) {
      this.working.set(true);
      try {
        await handler(payload);
      } catch (error) {
        this.working.set(false);
        this.problem.set(this.txt().errorLabel);
        this.submitFailed.emit(error);
        return;
      }
      this.working.set(false);
    }
    this.submit.emit(payload);
    this.live.set(this.txt().sentLabel);
    if (this.clearOnSubmit()) this.clear();
  }

  private currentMentions(): TngCommentMention[] {
    const seen = new Set<string>();
    const out: TngCommentMention[] = [];
    for (const m of this.mention()?.mentions() ?? []) {
      const k = JSON.stringify([m.trigger, m.label]);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ trigger: m.trigger, label: m.label, item: m.item });
    }
    return out;
  }

  // ---- files ----

  protected onPick(e: Event): void {
    const input = e.target as HTMLInputElement;
    this.addFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  protected onPaste(e: ClipboardEvent): void {
    const files = Array.from(e.clipboardData?.files ?? []);
    if (!files.length || !this.allowFiles()) return;
    if (!e.clipboardData?.getData('text/plain')) e.preventDefault();
    this.addFiles(files);
  }

  protected onDrag(e: DragEvent): void {
    if (!this.allowFiles() || this.isBusy() || !Array.from(e.dataTransfer?.types ?? []).includes('Files')) return;
    e.preventDefault();
    this.drag.set(true);
  }

  protected onLeave(e: DragEvent): void {
    const box = e.currentTarget as HTMLElement;
    if (!e.relatedTarget || !box.contains(e.relatedTarget as Node)) this.drag.set(false);
  }

  protected onDrop(e: DragEvent): void {
    if (!this.drag()) return;
    e.preventDefault();
    this.drag.set(false);
    this.addFiles(Array.from(e.dataTransfer?.files ?? []));
  }

  /** Checks files against the limits and attaches the good ones. */
  protected addFiles(files: File[]): void {
    if (!files.length || !this.allowFiles()) return;
    const { accepted, rejected } = tngCommentCheckFiles(
      files,
      this.attachments().map((a) => a.file),
      { maxFiles: this.maxFiles(), maxSize: this.maxFileSize(), accept: this.accept() },
    );
    if (accepted.length) {
      this.attachments.update((list) => [...list, ...accepted.map((file) => ({ id: ++nextAttachment, file, url: this.thumb(file) }))]);
    }
    if (rejected.length) {
      this.problem.set(this.rejectText(rejected));
      this.rejected.emit(rejected);
    } else {
      this.problem.set('');
    }
  }

  protected removeFile(id: number): void {
    const a = this.attachments().find((x) => x.id === id);
    if (a) this.revoke(a);
    this.attachments.update((l) => l.filter((x) => x.id !== id));
    this.problem.set('');
  }

  private thumb(file: File): string | null {
    try {
      return file.type.startsWith('image/') && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : null;
    } catch {
      return null;
    }
  }

  private revoke(a: Attachment): void {
    if (a.url) {
      try {
        URL.revokeObjectURL(a.url);
      } catch {
        /* already gone */
      }
    }
  }

  private rejectText(list: TngCommentRejected[]): string {
    const max = tngCommentFileSize(this.maxFileSize());
    const parts: string[] = [];
    let countShown = false;
    for (const r of list) {
      const name = r.file.name;
      if (r.reason === 'count') {
        if (!countShown) parts.push(tngText(this.i18n, 'tng.commentEditor.countErrorLabel', this.countErrorLabel(), 'You can attach at most {max} files.', { max: this.maxFiles() }));
        countShown = true;
      } else if (r.reason === 'size') parts.push(tngText(this.i18n, 'tng.commentEditor.sizeErrorLabel', this.sizeErrorLabel(), '{name} is larger than {max}.', { name, max }));
      else if (r.reason === 'type') parts.push(tngText(this.i18n, 'tng.commentEditor.typeErrorLabel', this.typeErrorLabel(), '{name}: this type of file is not allowed.', { name }));
      else parts.push(tngText(this.i18n, 'tng.commentEditor.duplicateErrorLabel', this.duplicateErrorLabel(), '{name} is already attached.', { name }));
    }
    return parts.join(' ');
  }

  // ---- the textarea inside tng-mention ----

  private textarea(): HTMLTextAreaElement | null {
    return this.mentionEl()?.nativeElement.querySelector('textarea') ?? null;
  }

  private grow(): void {
    const ta = this.textarea();
    if (!ta || !ta.offsetParent) return;
    const cs = this.doc.defaultView?.getComputedStyle(ta);
    if (!cs) return;
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.45 || 20;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    const min = line * Math.max(1, this.rows()) + pad;
    const max = Math.max(min, line * Math.max(1, this.maxRows()) + pad);
    ta.style.height = 'auto';
    const h = Math.min(max, Math.max(min, ta.scrollHeight + (parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth))));
    ta.style.height = h + 'px';
    ta.style.overflowY = ta.scrollHeight + 2 > h ? 'auto' : 'hidden';
  }
}
