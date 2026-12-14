import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  computed,
  contentChild,
  signal,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TngAvatar } from '../avatar/avatar';
import { TngI18n, tngText } from '../i18n/i18n';
import { tngFullDate, tngRelativeTime, tngTimeMs, TngTimeValue } from '../common/relative-time';

/** Who wrote a comment. */
export interface TngCommentAuthor {
  /** Stable user id; a comment is editable and deletable when this equals `currentUserId`. */
  id?: string | number;
  /** Display name. */
  name: string;
  /** Optional picture URL; initials are shown without it. */
  avatar?: string;
}

/** A comment with its replies. */
export interface TngComment {
  /** Unique id. */
  id: string | number;
  /** The author. */
  author: TngCommentAuthor;
  /** Plain text. It is never rendered as HTML. */
  text: string;
  /** When the comment was written. */
  createdAt: TngTimeValue;
  /** True once the text was edited. */
  edited?: boolean;
  /** Replies, newest last. */
  replies?: TngComment[];
  /** A short tag shown next to the author, for example `Internal`; plain text. */
  badge?: string;
  /** Marks the comment (for example an internal note): it gets a tinted background and the `is-flagged` class. */
  flagged?: boolean;
  /** Anything your app needs to keep with the comment; filled from `draftData` when the thread creates it. Never rendered. */
  data?: unknown;
}

/** What the `submitHandler` receives. */
export interface TngCommentDraft {
  /** The trimmed text. */
  text: string;
  /** Id of the comment being answered; null for a new top-level comment. */
  parentId: string | number | null;
  /** The comment the thread would add; return it (or one with the server's id) to use it. */
  comment: TngComment;
  /** The value of `draftData` at the time of sending (set by a `#composerExtras` control); undefined when unused. */
  data?: unknown;
}

/** Payload of the `replied` output. */
export interface TngCommentReply {
  /** Id of the comment that was answered. */
  parentId: string | number;
  /** The new reply. */
  comment: TngComment;
}

/** A piece of comment text: plain text or a link. */
interface TextPart {
  text: string;
  url?: string;
}

const URL_RE = /https?:\/\/[^\s<>"']+/gi;
let nextUid = 0;
let nextCommentId = 0;

/**
 * A nested comment thread with a composer, replies, edit and delete for the current user's own comments, relative
 * times, and collapsing of long lists. The text is rendered as plain text (links are built as DOM nodes, never as HTML).
 * The component never mutates what you pass in: it writes a new array to `comments`.
 *
 * @example
 * ```html
 * <tng-comment-thread [comments]="comments" [readonly]="true" [collapseAfter]="2" [maxDepth]="2" />
 * ```
 */
@Component({
  selector: 'tng-comment-thread',
  imports: [NgTemplateOutlet, TngAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-comments' },
  styleUrl: './comment-thread.scss',
  template: `
    <section [attr.aria-label]="tx().label" tabindex="-1" data-focus="thread">
      @if (!readonly()) {
        <form class="tng-comments__composer" (submit)="$event.preventDefault(); postTop()">
          <textarea
            class="tng-comments__input"
            rows="3"
            [value]="topDraft()"
            [placeholder]="tx().placeholder"
            [attr.aria-label]="tx().composerLabel"
            [readOnly]="busy()"
            (input)="topDraft.set(val($event))"
            (keydown.control.enter)="postTop()"
            (keydown.meta.enter)="postTop()"
          ></textarea>
          @if (extrasTpl(); as ex) {
            <div class="tng-comments__extras"><ng-container [ngTemplateOutlet]="ex" [ngTemplateOutletContext]="{ $implicit: draftData(), set: setDraftData, parentId: null }" /></div>
          }
          <div class="tng-comments__row">
            <button type="button" class="tng-comments__btn" [disabled]="!topDraft().trim() || busy()" (click)="topDraft.set('')">{{ tx().cancelLabel }}</button>
            <button type="submit" class="tng-comments__btn is-primary" [disabled]="!topDraft().trim() || busy()" [attr.aria-busy]="busy() ? true : null">{{ busy() ? tx().sendingLabel : tx().postLabel }}</button>
          </div>
          @if (error()) {
            <p class="tng-comments__error" role="alert">{{ error() }}</p>
          }
        </form>
      }
      @if (!rootList().length) {
        <p class="tng-comments__empty">{{ tx().emptyLabel }}</p>
      }
      <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: rootList(), depth: 0, key: 'root' }" />
    </section>

    <ng-template #list let-items let-depth="depth" let-key="key">
      @if (items.length) {
        <ul class="tng-comments__list" [class.is-nested]="depth > 0">
          @for (c of visible(items, key); track c.id) {
            <li class="tng-comments__item">
              <article class="tng-comments__comment" [class.is-flagged]="c.flagged" [attr.data-comment]="c.id">
                <span class="tng-comments__avatar" aria-hidden="true"><tng-avatar size="sm" [label]="c.author.name" [image]="c.author.avatar ?? null" /></span>
                <div class="tng-comments__main">
                  <header class="tng-comments__head">
                    @if (authorTpl(); as at) {
                      <ng-container [ngTemplateOutlet]="at" [ngTemplateOutletContext]="{ $implicit: c, author: c.author }" />
                    } @else {
                      <strong class="tng-comments__name">{{ c.author.name }}</strong>
                    }
                    @if (c.badge) {
                      <span class="tng-comments__badge">{{ c.badge }}</span>
                    }
                    <time class="tng-comments__time" [attr.datetime]="iso(c.createdAt)" [attr.title]="fullTime(c.createdAt)">{{ rel(c.createdAt) }}</time>
                    @if (c.edited) {
                      <span class="tng-comments__edited">({{ tx().editedLabel }})</span>
                    }
                  </header>
                  @if (active()?.mode === 'edit' && active()?.id === c.id) {
                    <form (submit)="$event.preventDefault(); saveEdit(c)">
                      <textarea
                        class="tng-comments__input"
                        rows="3"
                        [value]="draft()"
                        [attr.aria-label]="tx().editLabel + ': ' + c.author.name"
                        [attr.data-focus]="'edit-field-' + c.id"
                        (input)="draft.set(val($event))"
                        (keydown.control.enter)="saveEdit(c)"
                        (keydown.meta.enter)="saveEdit(c)"
                        (keydown.escape)="closeActive('edit-' + c.id)"
                      ></textarea>
                      <div class="tng-comments__row">
                        <button type="button" class="tng-comments__btn" (click)="closeActive('edit-' + c.id)">{{ tx().cancelLabel }}</button>
                        <button type="submit" class="tng-comments__btn is-primary" [disabled]="!draft().trim()">{{ tx().saveLabel }}</button>
                      </div>
                    </form>
                  } @else {
                    <p class="tng-comments__text">@for (p of parts(c.text); track $index) {@if (p.url) {<a [href]="p.url" target="_blank" rel="noopener noreferrer nofollow">{{ p.text }}</a>} @else {<span>{{ p.text }}</span>}}</p>
                  }
                  @if (!readonly() && !(active()?.mode === 'edit' && active()?.id === c.id)) {
                    @if (active()?.mode === 'delete' && active()?.id === c.id) {
                      <div class="tng-comments__actions" role="group" [attr.aria-label]="tx().confirmDeleteLabel">
                        <span class="tng-comments__confirm">{{ tx().confirmDeleteLabel }}</span>
                        <button type="button" class="tng-comments__link is-danger" [attr.data-focus]="'confirm-' + c.id" (click)="remove(c)">{{ tx().deleteLabel }}</button>
                        <button type="button" class="tng-comments__link" (click)="closeActive('delete-' + c.id)">{{ tx().cancelLabel }}</button>
                      </div>
                    } @else {
                      <div class="tng-comments__actions">
                        @if (!flat() && depth + 1 < maxDepth()) {
                          <button type="button" class="tng-comments__link" [attr.data-focus]="'reply-' + c.id" [attr.aria-label]="tx().replyLabel + ': ' + c.author.name" [attr.aria-expanded]="active()?.mode === 'reply' && active()?.id === c.id" (click)="openReply(c)">{{ tx().replyLabel }}</button>
                        }
                        @if (isOwn(c)) {
                          <button type="button" class="tng-comments__link" [attr.data-focus]="'edit-' + c.id" (click)="openEdit(c)">{{ tx().editLabel }}</button>
                          <button type="button" class="tng-comments__link is-danger" [attr.data-focus]="'delete-' + c.id" (click)="openDelete(c)">{{ tx().deleteLabel }}</button>
                        }
                      </div>
                    }
                  }
                  @if (active()?.mode === 'reply' && active()?.id === c.id) {
                    <form class="tng-comments__replybox" (submit)="$event.preventDefault(); sendReply(c)">
                      <textarea
                        class="tng-comments__input"
                        rows="2"
                        [value]="draft()"
                        [placeholder]="tx().replyPlaceholder"
                        [attr.aria-label]="tx().replyLabel + ': ' + c.author.name"
                        [attr.data-focus]="'reply-field-' + c.id"
                        [readOnly]="busy()"
                        (input)="draft.set(val($event))"
                        (keydown.control.enter)="sendReply(c)"
                        (keydown.meta.enter)="sendReply(c)"
                        (keydown.escape)="closeActive('reply-' + c.id)"
                      ></textarea>
                      @if (extrasTpl(); as ex) {
                        <div class="tng-comments__extras"><ng-container [ngTemplateOutlet]="ex" [ngTemplateOutletContext]="{ $implicit: draftData(), set: setDraftData, parentId: c.id }" /></div>
                      }
                      <div class="tng-comments__row">
                        <button type="button" class="tng-comments__btn" (click)="closeActive('reply-' + c.id)">{{ tx().cancelLabel }}</button>
                        <button type="submit" class="tng-comments__btn is-primary" [disabled]="!draft().trim() || busy()" [attr.aria-busy]="busy() ? true : null">{{ busy() ? tx().sendingLabel : tx().postLabel }}</button>
                      </div>
                    </form>
                  }
                </div>
              </article>
              @if (c.replies?.length) {
                <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: c.replies, depth: depth + 1, key: c.id }" />
              }
            </li>
          }
        </ul>
        @if (collapseAfter() > 0 && items.length > collapseAfter()) {
          <button type="button" class="tng-comments__more" [attr.aria-expanded]="isOpen(key)" (click)="toggleOpen(key)">
            {{ isOpen(key) ? tx().showFewerLabel : fill(tx().showMoreLabel, items.length - collapseAfter()) }}
          </button>
        }
      }
    </ng-template>
  `,
})
export class TngCommentThread {
  /** Two-way list of top-level comments. The component writes a new array instead of changing the one you pass. */
  readonly comments = model<TngComment[]>([]);
  /** Id of the signed-in user. Comments whose author id matches can be edited and deleted. */
  readonly currentUserId = input<string | number | null>(null);
  /** Display name used for comments the user posts. */
  readonly currentUserName = input('You');
  /** Picture URL used for comments the user posts. */
  readonly currentUserAvatar = input<string | undefined>(undefined);
  /** How many levels of replies may nest; a comment at the last level has no Reply button. */
  readonly maxDepth = input(4, { transform: numberAttribute });
  /** Lists longer than this show a "Show more" button for the rest; 0 shows every comment. */
  readonly collapseAfter = input(5, { transform: numberAttribute });
  /** Turns http and https URLs in the text into links. */
  readonly linkify = input(true);
  /** Hides the composer and every action, leaving a read-only thread. */
  readonly readonly = input(false);
  /** Locale for relative times and dates, for example en-GB; defaults to the browser locale. */
  readonly locale = input<string | undefined>(undefined);
  /** Accessible name of the thread. */
  readonly label = input('Comments');
  /** Accessible name of the new comment field. */
  readonly composerLabel = input('Add a comment');
  /** Placeholder of the new comment field. */
  readonly placeholder = input('Write a comment...');
  /** Placeholder of the reply field. */
  readonly replyPlaceholder = input('Write a reply...');
  /** Label of the button that sends a comment or reply. */
  readonly postLabel = input('Post');
  /** Saves a new comment or reply on your server. The comment is added only after the promise resolves (a `false` result cancels it, a comment object replaces it); a rejection keeps the text and shows `errorLabel`. Without it comments are added at once. */
  readonly submitHandler = input<((draft: TngCommentDraft) => Promise<unknown> | unknown) | null>(null);
  /** Label of the Post button while `submitHandler` runs. */
  readonly sendingLabel = input('Sending...');
  /** Error shown when `submitHandler` rejects. */
  readonly errorLabel = input('Could not send. Your comment was kept.');
  /** Flat list: replies stored in the data are shown in one list in order, and no Reply button is offered. */
  readonly flat = input(false);
  /** Value that a `#composerExtras` control (a checkbox such as "internal note") collects; sent as `draft.data` and stored on the new comment's `data`, then cleared. Two-way bindable. */
  readonly draftData = model<unknown>(undefined);
  /** Builds the tooltip of a comment's time (for example in the signed-in user's time zone). Default: the locale's full date. */
  readonly timeFormatter = input<((value: TngTimeValue) => string) | null>(null);
  /** Template (`#composerExtras`) for controls in the composer, for example a checkbox. Context: `$implicit` is the current `draftData`, `set(value)` changes it, `parentId` is the id of the comment being answered (null for the top composer). */
  private readonly extrasRef = contentChild('composerExtras', { read: TemplateRef });
  /** Template (`#author`) that replaces the author name in a comment's header, for example with a hover card. Context: `$implicit` is the comment, `author` its author. */
  private readonly authorRef = contentChild('author', { read: TemplateRef });
  protected readonly extrasTpl = computed(() => this.extrasRef() ?? null);
  protected readonly authorTpl = computed(() => this.authorRef() ?? null);
  protected readonly setDraftData = (v: unknown): void => this.draftData.set(v);

  /** Label of the Reply button. */
  readonly replyLabel = input('Reply');
  /** Label of the Edit button. */
  readonly editLabel = input('Edit');
  /** Label of the Delete button. */
  readonly deleteLabel = input('Delete');
  /** Label of the Cancel button. */
  readonly cancelLabel = input('Cancel');
  /** Label of the button that saves an edit. */
  readonly saveLabel = input('Save');
  /** Text marking an edited comment, shown in parentheses. */
  readonly editedLabel = input('edited');
  /** Text shown when there are no comments. */
  readonly emptyLabel = input('No comments yet. Be the first to write one.');
  /** Question shown before a delete is confirmed. */
  readonly confirmDeleteLabel = input('Delete this comment?');
  /** Label of the button that reveals hidden comments; `{count}` is replaced by the number. */
  readonly showMoreLabel = input('Show {count} more');
  /** Label of the button that collapses an expanded list. */
  readonly showFewerLabel = input('Show fewer');

  /** Emits a new top-level comment after it was added to `comments`. */
  readonly commentAdded = output<TngComment>();
  /** Emits the updated comment after an edit was saved. */
  readonly commentEdited = output<TngComment>();
  /** Emits the removed comment (with its replies) after a delete was confirmed. */
  readonly commentDeleted = output<TngComment>();
  /** Emits the parent id and the new reply after a reply was added. */
  readonly replied = output<TngCommentReply>();

  /** Emits when `submitHandler` rejected; the text is kept. */
  readonly submitFailed = output<unknown>();

  /** The comments as an array: null or undefined (data not loaded yet) counts as empty. */
  private readonly tree = computed<TngComment[]>(() => (Array.isArray(this.comments()) ? this.comments().filter((c) => !!c) : []));
  /** What is shown at the top level: the tree, or with `flat` every comment and reply in one list. */
  protected readonly rootList = computed<TngComment[]>(() => {
    const t = this.tree();
    if (!this.flat()) return t;
    const out: TngComment[] = [];
    const walk = (list: TngComment[]): void => {
      for (const c of list) {
        if (!c) continue;
        out.push(c.replies?.length ? { ...c, replies: undefined } : c);
        if (c.replies?.length) walk(c.replies);
      }
    };
    walk(t);
    return out;
  });
  protected readonly topDraft = signal('');
  protected readonly draft = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly active = signal<{ mode: 'reply' | 'edit' | 'delete'; id: string | number } | null>(null);
  private readonly open = signal<ReadonlySet<string | number>>(new Set());
  private readonly now = signal(Date.now());
  private readonly uid = ++nextUid;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TngI18n);

  /** The built-in texts, translated unless the app passed its own. */
  protected readonly tx = computed(() => {
    const T = (key: string, value: string, fallback: string) => tngText(this.i18n, 'tng.commentThread.' + key, value, fallback);
    return {
      label: T('label', this.label(), 'Comments'),
      composerLabel: T('composerLabel', this.composerLabel(), 'Add a comment'),
      placeholder: T('placeholder', this.placeholder(), 'Write a comment...'),
      replyPlaceholder: T('replyPlaceholder', this.replyPlaceholder(), 'Write a reply...'),
      postLabel: T('postLabel', this.postLabel(), 'Post'),
      replyLabel: T('replyLabel', this.replyLabel(), 'Reply'),
      editLabel: T('editLabel', this.editLabel(), 'Edit'),
      deleteLabel: T('deleteLabel', this.deleteLabel(), 'Delete'),
      cancelLabel: T('cancelLabel', this.cancelLabel(), 'Cancel'),
      saveLabel: T('saveLabel', this.saveLabel(), 'Save'),
      editedLabel: T('editedLabel', this.editedLabel(), 'edited'),
      emptyLabel: T('emptyLabel', this.emptyLabel(), 'No comments yet. Be the first to write one.'),
      confirmDeleteLabel: T('confirmDeleteLabel', this.confirmDeleteLabel(), 'Delete this comment?'),
      showMoreLabel: T('showMoreLabel', this.showMoreLabel(), 'Show {count} more'),
      sendingLabel: T('sendingLabel', this.sendingLabel(), 'Sending...'),
      errorLabel: T('errorLabel', this.errorLabel(), 'Could not send. Your comment was kept.'),
      showFewerLabel: T('showFewerLabel', this.showFewerLabel(), 'Show fewer'),
    };
  });

  constructor() {
    afterNextRender(() => {
      const t = setInterval(() => this.now.set(Date.now()), 60000);
      this.destroyRef.onDestroy(() => clearInterval(t));
    });
  }

  protected val(e: Event): string {
    return (e.target as HTMLTextAreaElement).value;
  }

  protected isOwn(c: TngComment): boolean {
    const id = this.currentUserId();
    return id !== null && id !== undefined && c.author.id !== undefined && c.author.id === id;
  }

  protected rel(v: TngTimeValue): string {
    return tngRelativeTime(v, this.now(), this.locale());
  }
  protected fullTime(v: TngTimeValue): string {
    const f = this.timeFormatter();
    return f ? f(v) : tngFullDate(v, this.locale());
  }
  protected iso(v: TngTimeValue): string | null {
    const t = tngTimeMs(v);
    return Number.isNaN(t) ? null : new Date(t).toISOString();
  }

  protected fill(pattern: string, count: number): string {
    return pattern.replace('{count}', String(count));
  }

  /** Splits text into plain parts and http(s) links. */
  protected parts(value: unknown): TextPart[] {
    const text = typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);
    if (!this.linkify()) return [{ text }];
    const out: TextPart[] = [];
    let last = 0;
    for (const m of text.matchAll(URL_RE)) {
      let raw = m[0];
      const start = m.index ?? 0;
      const trimmed = raw.replace(/[.,;:!?)\]]+$/, '');
      raw = trimmed;
      let ok = false;
      try {
        const u = new URL(raw);
        ok = u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        ok = false;
      }
      if (!ok) continue;
      if (start > last) out.push({ text: text.slice(last, start) });
      out.push({ text: raw, url: raw });
      last = start + raw.length;
    }
    if (last < text.length) out.push({ text: text.slice(last) });
    return out.length ? out : [{ text }];
  }

  protected visible(items: TngComment[], key: string | number): TngComment[] {
    const n = this.collapseAfter();
    const shown = n > 0 && items.length > n && !this.isOpen(key) ? items.slice(0, n) : items;
    // A malformed entry (no author, no text) must not break the whole thread: show it with safe defaults.
    return shown.some((c) => !c.author || typeof c.text !== 'string') ? shown.map((c) => (!c.author || typeof c.text !== 'string' ? { ...c, author: c.author ?? { name: '' }, text: typeof c.text === 'string' ? c.text : String(c.text ?? '') } : c)) : shown;
  }
  protected isOpen(key: string | number): boolean {
    return this.open().has(key);
  }
  protected toggleOpen(key: string | number): void {
    this.open.update((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  }

  protected openReply(c: TngComment): void {
    this.draft.set('');
    this.active.set({ mode: 'reply', id: c.id });
    this.focus('reply-field-' + c.id);
  }
  protected openEdit(c: TngComment): void {
    this.draft.set(c.text);
    this.active.set({ mode: 'edit', id: c.id });
    this.focus('edit-field-' + c.id);
  }
  protected openDelete(c: TngComment): void {
    this.active.set({ mode: 'delete', id: c.id });
    this.focus('confirm-' + c.id);
  }
  /** Closes the open reply, edit or delete prompt and returns focus to the button that opened it. */
  protected closeActive(returnTo: string): void {
    this.active.set(null);
    this.draft.set('');
    this.focus(returnTo);
  }

  protected postTop(): void {
    const text = this.topDraft().trim();
    if (!text || this.busy()) return;
    if (!this.submitHandler()) return this.addTop(this.create(text));
    void this.submit(text, null).then((c) => c && this.addTop(c));
  }

  private addTop(comment: TngComment): void {
    this.comments.set([...this.tree(), comment]);
    this.topDraft.set('');
    this.draftData.set(undefined);
    this.commentAdded.emit(comment);
  }

  /** Runs `submitHandler`: resolves to the comment to add, or null when it was cancelled or failed. */
  private async submit(text: string, parentId: string | number | null): Promise<TngComment | null> {
    const data = this.draftData();
    let comment = this.create(text);
    this.busy.set(true);
    this.error.set('');
    try {
      const r = await this.submitHandler()!({ text, parentId, comment, data });
      if (r === false) return null;
      if (r && typeof r === 'object' && 'id' in r && 'author' in r) comment = r as TngComment;
      return comment;
    } catch (e) {
      this.error.set(this.tx().errorLabel);
      this.submitFailed.emit(e);
      return null;
    } finally {
      this.busy.set(false);
    }
  }

  protected sendReply(parent: TngComment): void {
    const text = this.draft().trim();
    if (!text || this.busy()) return;
    if (!this.submitHandler()) return this.addReply(parent, this.create(text));
    void this.submit(text, parent.id).then((c) => c && this.addReply(parent, c));
  }

  private addReply(parent: TngComment, comment: TngComment): void {
    this.comments.set(this.mapTree(this.tree(), (c) => (c.id === parent.id ? { ...c, replies: [...(c.replies ?? []), comment] } : c)));
    this.open.update((s) => new Set(s).add(parent.id));
    this.active.set(null);
    this.draft.set('');
    this.draftData.set(undefined);
    this.replied.emit({ parentId: parent.id, comment });
    this.focus('reply-' + parent.id);
  }

  protected saveEdit(c: TngComment): void {
    const text = this.draft().trim();
    if (!text) return;
    if (text === c.text) return this.closeActive('edit-' + c.id);
    const updated: TngComment = { ...c, text, edited: true };
    this.comments.set(this.mapTree(this.tree(), (x) => (x.id === c.id ? updated : x)));
    this.active.set(null);
    this.draft.set('');
    this.commentEdited.emit(updated);
    this.focus('edit-' + c.id);
  }

  protected remove(c: TngComment): void {
    this.comments.set(this.mapTree(this.tree(), (x) => (x.id === c.id ? null : x)));
    this.active.set(null);
    this.commentDeleted.emit(c);
    this.focus('thread');
  }

  private create(text: string): TngComment {
    return {
      id: `tng-c-${this.uid}-${Date.now().toString(36)}-${++nextCommentId}`,
      author: { id: this.currentUserId() ?? undefined, name: tngText(this.i18n, 'tng.commentThread.currentUserName', this.currentUserName(), 'You'), avatar: this.currentUserAvatar() },
      text,
      createdAt: new Date().toISOString(),
      ...(this.draftData() !== undefined ? { data: this.draftData() } : {}),
    };
  }

  /** Rebuilds the tree without touching the input: `fn` returns the replacement, or null to drop the comment. */
  private mapTree(list: TngComment[], fn: (c: TngComment) => TngComment | null): TngComment[] {
    const out: TngComment[] = [];
    for (const c of list) {
      const r = fn(c);
      if (!r) continue;
      out.push(r.replies?.length ? { ...r, replies: this.mapTree(r.replies, fn) } : r);
    }
    return out;
  }

  private focus(key: string): void {
    afterNextRender(
      () => {
        const el = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-focus]')).find((e) => e.getAttribute('data-focus') === key);
        el?.focus();
      },
      { injector: this.injector },
    );
  }
}
