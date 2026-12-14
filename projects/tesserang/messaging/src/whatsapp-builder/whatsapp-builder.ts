import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { TngI18n, tngText, tngUid } from 'tesserang';
import { TNG_WHATSAPP_DEFAULT_LABELS, TNG_WHATSAPP_EMOJIS, TngWhatsappEmojiGroup, TngWhatsappLabels } from './whatsapp-labels';
import {
  TngWhatsappButton,
  TngWhatsappCategory,
  TngWhatsappCloudApiPayload,
  TngWhatsappEdit,
  TngWhatsappHeader,
  TngWhatsappHeaderType,
  TngWhatsappImportResult,
  TngWhatsappIssue,
  TngWhatsappLimits,
  TngWhatsappMark,
  TngWhatsappTemplate,
  TngWhatsappVariableStyle,
  tngWhatsappEmptyTemplate,
  tngWhatsappFormat,
  tngWhatsappFromPayload,
  tngWhatsappInsert,
  tngWhatsappIssueText,
  tngWhatsappLength,
  tngWhatsappLimits,
  tngWhatsappNextVariable,
  tngWhatsappParseFormatting,
  tngWhatsappRenderFormatting,
  tngWhatsappSetExample,
  tngWhatsappSubstitute,
  tngWhatsappToCloudApiPayload,
  tngWhatsappValidate,
  tngWhatsappVariableKeys,
  tngWhatsappWrap,
} from './whatsapp-template';

/** Labels you may override: any subset, and any subset of the validation `messages`. */
export type TngWhatsappLabelsInput = Partial<Omit<TngWhatsappLabels, 'messages'>> & { messages?: Record<string, string> };

/** A language option of the language select. */
export interface TngWhatsappLanguage {
  value: string;
  label: string;
}

const DEFAULT_LANGUAGES: TngWhatsappLanguage[] = [
  { value: 'en_US', label: 'English (US)' },
  { value: 'en_GB', label: 'English (UK)' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'pt_BR', label: 'Portuguese (Brazil)' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'hi', label: 'Hindi' },
  { value: 'id', label: 'Indonesian' },
  { value: 'ar', label: 'Arabic' },
];

type ButtonKind = TngWhatsappButton['type'];

/**
 * A composer for WhatsApp Business message templates with a live phone-style preview. It is a user interface
 * only: it never sends a message, never calls any WhatsApp or Meta API and uses no brand artwork. Sending and
 * template approval are done through the official platform by your application, not by this component.
 * Keyboard in the body: Ctrl or Cmd+B bold, +I italic, +Shift+X strikethrough, +Shift+M monospace.
 *
 * @example
 * ```html
 * <tng-whatsapp-builder />
 * ```
 */
@Component({
  selector: 'tng-whatsapp-builder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  host: {
    class: 'tng-wab',
    '[class.tng-disabled]': 'disabled()',
    '[class.tng-wab--readonly]': 'readonly()',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <ng-template #ico let-n>
      @switch (n) {
        @case ('reply') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 8V4l-7 7 7 7v-4c5 0 8 1.5 11 6-1-6-4-11-11-12z" /></svg>
        }
        @case ('link') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
        }
        @case ('phone') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z" /></svg>
        }
        @case ('copy') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></svg>
        }
        @case ('image') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 17l-5-5-9 8" /></svg>
        }
        @case ('video') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9.5v5l4.5-2.5z" /></svg>
        }
        @case ('document') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></svg>
        }
        @case ('location') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
        }
        @case ('smile') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M8 14.5a5 5 0 0 0 8 0M9 9.5h.01M15 9.5h.01" /></svg>
        }
        @case ('up') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6" /></svg>
        }
        @case ('down') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10l6 6 6-6" /></svg>
        }
        @case ('close') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        }
        @case ('plus') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        }
      }
    </ng-template>

    <div class="tng-wab__layout">
    @if (!readonly()) {
      <div class="tng-wab__form">
        <section class="tng-wab__sec" [attr.aria-labelledby]="id('s-meta')">
          <h3 class="tng-wab__h" [id]="id('s-meta')">{{ lab().name }}</h3>
          <div class="tng-wab__field">
            <label class="tng-wab__label" [for]="id('name')">{{ lab().name }}</label>
            <input class="tng-wab__input" [id]="id('name')" data-tng-field="name" type="text" autocomplete="off" spellcheck="false"
              [value]="tpl().name" [disabled]="disabled()" [attr.aria-invalid]="hasError('name')" [attr.aria-describedby]="id('name-c') + ' ' + id('name-h')"
              (input)="setName(val($event))" />
            <div class="tng-wab__meta">
              <span class="tng-wab__hint" [id]="id('name-h')">{{ lab().nameHint }}</span>
              <span class="tng-wab__count" [id]="id('name-c')" [class.is-over]="counts().name > lim().nameMaxLength">{{ counts().name }} / {{ lim().nameMaxLength }}</span>
            </div>
          </div>
          <div class="tng-wab__row">
            <div class="tng-wab__field">
              <label class="tng-wab__label" [for]="id('language')">{{ lab().language }}</label>
              <select class="tng-wab__input" [id]="id('language')" data-tng-field="language" [disabled]="disabled()" (change)="setLanguage(val($event))">
                @for (l of languageOptions(); track l.value) {
                  <option [value]="l.value" [selected]="l.value === tpl().language">{{ l.label }}</option>
                }
              </select>
            </div>
            <div class="tng-wab__field">
              <label class="tng-wab__label" [for]="id('category')">{{ lab().category }}</label>
              <select class="tng-wab__input" [id]="id('category')" data-tng-field="category" [disabled]="disabled()" (change)="setCategory(val($event))">
                <option value="marketing" [selected]="tpl().category === 'marketing'">{{ lab().categoryMarketing }}</option>
                <option value="utility" [selected]="tpl().category === 'utility'">{{ lab().categoryUtility }}</option>
                <option value="authentication" [selected]="tpl().category === 'authentication'">{{ lab().categoryAuthentication }}</option>
              </select>
            </div>
            <div class="tng-wab__field">
              <label class="tng-wab__label" [for]="id('style')">{{ lab().variableStyle }}</label>
              <select class="tng-wab__input" [id]="id('style')" data-tng-field="style" [disabled]="disabled()" (change)="setStyle(val($event))">
                <option value="number" [selected]="variableStyle() === 'number'">{{ lab().styleNumber }}</option>
                <option value="name" [selected]="variableStyle() === 'name'">{{ lab().styleName }}</option>
              </select>
            </div>
          </div>
        </section>

        <section class="tng-wab__sec" [attr.aria-labelledby]="id('s-header')">
          <h3 class="tng-wab__h" [id]="id('s-header')">{{ lab().header }}</h3>
          <div class="tng-wab__field">
            <label class="tng-wab__label" [for]="id('htype')">{{ lab().headerType }}</label>
            <select class="tng-wab__input" [id]="id('htype')" data-tng-field="header.type" [disabled]="disabled()" (change)="setHeaderType(val($event))">
              @for (t of headerTypes(); track t.value) {
                <option [value]="t.value" [selected]="hdr().type === t.value">{{ t.label }}</option>
              }
            </select>
          </div>
          @if (hdr().type === 'text') {
            <div class="tng-wab__field">
              <label class="tng-wab__label" [for]="id('htext')">{{ lab().headerTextField }}</label>
              <input class="tng-wab__input" [id]="id('htext')" data-tng-field="header.text" type="text" autocomplete="off"
                [value]="hdr().text ?? ''" [disabled]="disabled()" [attr.aria-invalid]="hasError('header.text')" [attr.aria-describedby]="id('htext-c')"
                (input)="patchHeader({ text: val($event) })" />
              <div class="tng-wab__meta">
                <span></span>
                <span class="tng-wab__count" [id]="id('htext-c')" [class.is-over]="counts().header > lim().headerTextMaxLength">{{ counts().header }} / {{ lim().headerTextMaxLength }}</span>
              </div>
            </div>
            @if (headerVars().length) {
              <div class="tng-wab__field">
                <label class="tng-wab__label" [for]="id('hex')">{{ lab().headerExample }}</label>
                <input class="tng-wab__input" [id]="id('hex')" data-tng-field="header.example" type="text" autocomplete="off"
                  [value]="hdr().example ?? ''" [disabled]="disabled()" [attr.aria-invalid]="hasError('header.example')" (input)="patchHeader({ example: val($event) })" />
              </div>
            }
          } @else if (hdr().type === 'image' || hdr().type === 'video' || hdr().type === 'document') {
            @if (hdr().type === 'image') {
              <div class="tng-wab__field">
                <label class="tng-wab__label" [for]="id('hurl')">{{ lab().mediaUrl }}</label>
                <input class="tng-wab__input" [id]="id('hurl')" data-tng-field="header.mediaUrl" type="url" autocomplete="off" spellcheck="false"
                  placeholder="https://" [value]="hdr().mediaUrl ?? ''" [disabled]="disabled()" [attr.aria-describedby]="id('hurl-h')"
                  (input)="patchHeader({ mediaUrl: val($event) })" />
                <span class="tng-wab__hint" [id]="id('hurl-h')">{{ lab().mediaUrlHint }}</span>
              </div>
            }
            <div class="tng-wab__field">
              <label class="tng-wab__label" [for]="id('hex')">{{ lab().mediaExample }}</label>
              <input class="tng-wab__input" [id]="id('hex')" data-tng-field="header.example" type="text" autocomplete="off" spellcheck="false"
                [value]="hdr().example ?? ''" [disabled]="disabled()" (input)="patchHeader({ example: val($event) })" />
            </div>
          }
        </section>

        <section class="tng-wab__sec" [attr.aria-labelledby]="id('s-body')">
          <h3 class="tng-wab__h" [id]="id('s-body')">{{ lab().body }}</h3>
          <div class="tng-wab__toolbar" role="toolbar" [attr.aria-label]="lab().toolbar">
            <button type="button" class="tng-wab__tool" [attr.aria-label]="lab().bold" [title]="lab().bold + ' (Ctrl+B)'" [disabled]="disabled()" (click)="wrap('bold')"><b aria-hidden="true">B</b></button>
            <button type="button" class="tng-wab__tool" [attr.aria-label]="lab().italic" [title]="lab().italic + ' (Ctrl+I)'" [disabled]="disabled()" (click)="wrap('italic')"><i aria-hidden="true">I</i></button>
            <button type="button" class="tng-wab__tool" [attr.aria-label]="lab().strike" [title]="lab().strike + ' (Ctrl+Shift+X)'" [disabled]="disabled()" (click)="wrap('strike')"><s aria-hidden="true">S</s></button>
            <button type="button" class="tng-wab__tool" [attr.aria-label]="lab().mono" [title]="lab().mono + ' (Ctrl+Shift+M)'" [disabled]="disabled()" (click)="wrap('mono')"><code aria-hidden="true">M</code></button>
            <span class="tng-wab__sep" aria-hidden="true"></span>
            <button type="button" class="tng-wab__tool tng-wab__tool--text" [disabled]="disabled()" (click)="insertVariable()">
              <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'plus' }" />{{ lab().addVariable }}
            </button>
            <span class="tng-wab__emoji-wrap">
              <button type="button" #emojiBtn class="tng-wab__tool" [attr.aria-label]="lab().emoji" [title]="lab().emoji" aria-haspopup="true"
                [attr.aria-expanded]="emojiOpen()" [attr.aria-controls]="emojiOpen() ? id('emoji') : null" [disabled]="disabled()" (click)="toggleEmoji()">
                <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'smile' }" />
              </button>
              @if (emojiOpen()) {
                <div class="tng-wab__emoji" [id]="id('emoji')" role="group" [attr.aria-label]="lab().emojiPanel" tabindex="-1" (keydown)="onEmojiKey($event)">
                  @for (g of emojiGroups(); track g.label) {
                    <div class="tng-wab__emoji-group">
                      <div class="tng-wab__emoji-title">{{ g.label }}</div>
                      <div class="tng-wab__emoji-grid">
                        @for (e of g.items; track e.char) {
                          <button type="button" class="tng-wab__emo" [attr.aria-label]="e.name" [title]="e.name" (click)="pickEmoji(e.char)">{{ e.char }}</button>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </span>
          </div>
          <textarea #bodyEl class="tng-wab__input tng-wab__textarea" [id]="id('body')" data-tng-field="body" rows="6" spellcheck="true"
            [attr.aria-label]="lab().body" [value]="tpl().body.text" [disabled]="disabled()"
            [attr.aria-invalid]="hasError('body')" [attr.aria-describedby]="id('body-c')"
            (input)="setBodyText(val($event))" (keydown)="onBodyKey($event)"></textarea>
          <div class="tng-wab__meta">
            <span></span>
            <span class="tng-wab__count" [id]="id('body-c')" [class.is-over]="counts().body > lim().bodyMaxLength">{{ counts().body }} / {{ lim().bodyMaxLength }}</span>
          </div>
          @if (bodyVars().length) {
            <fieldset class="tng-wab__examples">
              <legend class="tng-wab__label">{{ lab().examples }}</legend>
              @for (v of bodyVars(); track v.key) {
                <div class="tng-wab__field">
                  <label class="tng-wab__sublabel" [for]="id('ex' + v.index)">{{ exampleLabel(v.key) }}</label>
                  <input class="tng-wab__input" [id]="id('ex' + v.index)" [attr.data-tng-field]="'body.example.' + v.index" type="text" autocomplete="off"
                    [value]="tpl().body.examples[v.index] ?? ''" [disabled]="disabled()" [attr.aria-invalid]="hasError('body.example.' + v.index)"
                    (input)="setExample(v.index, val($event))" />
                </div>
              }
            </fieldset>
          }
        </section>

        <section class="tng-wab__sec" [attr.aria-labelledby]="id('s-footer')">
          <h3 class="tng-wab__h" [id]="id('s-footer')">{{ lab().footer }}</h3>
          <div class="tng-wab__field">
            <label class="tng-wab__label tng-wab__label--sr" [for]="id('footer')">{{ lab().footer }}</label>
            <input class="tng-wab__input" [id]="id('footer')" data-tng-field="footer" type="text" autocomplete="off"
              [value]="tpl().footer?.text ?? ''" [disabled]="disabled()" [attr.aria-invalid]="hasError('footer')" [attr.aria-describedby]="id('footer-c')"
              (input)="setFooter(val($event))" />
            <div class="tng-wab__meta">
              <span></span>
              <span class="tng-wab__count" [id]="id('footer-c')" [class.is-over]="counts().footer > lim().footerMaxLength">{{ counts().footer }} / {{ lim().footerMaxLength }}</span>
            </div>
          </div>
        </section>

        <section class="tng-wab__sec" [attr.aria-labelledby]="id('s-buttons')">
          <h3 class="tng-wab__h" [id]="id('s-buttons')">{{ lab().buttons }}</h3>
          <div class="tng-wab__adds">
            <button type="button" class="tng-wab__add" data-tng-field="buttons" [disabled]="disabled() || !canAdd('quick_reply')" (click)="addButton('quick_reply')">
              <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'plus' }" />{{ lab().addQuickReply }}
            </button>
            <button type="button" class="tng-wab__add" [disabled]="disabled() || !canAdd('url')" (click)="addButton('url')">
              <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'plus' }" />{{ lab().addUrl }}
            </button>
            <button type="button" class="tng-wab__add" [disabled]="disabled() || !canAdd('phone')" (click)="addButton('phone')">
              <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'plus' }" />{{ lab().addPhone }}
            </button>
            <button type="button" class="tng-wab__add" [disabled]="disabled() || !canAdd('copy_code')" (click)="addButton('copy_code')">
              <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'plus' }" />{{ lab().addCopyCode }}
            </button>
          </div>
          @if (!btns().length) {
            <p class="tng-wab__empty">{{ lab().noButtons }}</p>
          }
          <ol class="tng-wab__buttons">
            @for (b of btns(); track $index; let i = $index; let first = $first; let last = $last) {
              <li class="tng-wab__button">
                <div class="tng-wab__button-head">
                  <span class="tng-wab__badge">{{ i + 1 }}. {{ buttonKindLabel(b.type) }}</span>
                  <span class="tng-wab__button-actions">
                    <button type="button" class="tng-wab__mini" [attr.aria-label]="lab().moveUp + ' ' + (i + 1)" [title]="lab().moveUp" [disabled]="disabled() || first" (click)="moveButton(i, -1)">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'up' }" />
                    </button>
                    <button type="button" class="tng-wab__mini" [attr.aria-label]="lab().moveDown + ' ' + (i + 1)" [title]="lab().moveDown" [disabled]="disabled() || last" (click)="moveButton(i, 1)">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'down' }" />
                    </button>
                    <button type="button" class="tng-wab__mini tng-wab__mini--danger" [attr.aria-label]="lab().remove + ' ' + (i + 1)" [title]="lab().remove" [disabled]="disabled()" (click)="removeButton(i)">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'close' }" />
                    </button>
                  </span>
                </div>
                @if (b.type !== 'copy_code') {
                  <div class="tng-wab__field">
                    <label class="tng-wab__sublabel" [for]="id('b' + i + 't')">{{ lab().buttonText }}</label>
                    <input class="tng-wab__input" [id]="id('b' + i + 't')" [attr.data-tng-field]="'button.' + i + '.text'" type="text" autocomplete="off"
                      [value]="b.text" [disabled]="disabled()" [attr.aria-invalid]="hasError('button.' + i + '.text')" [attr.aria-describedby]="id('b' + i + 'c')"
                      (input)="patchButton(i, { text: val($event) })" />
                    <div class="tng-wab__meta">
                      <span></span>
                      <span class="tng-wab__count" [id]="id('b' + i + 'c')" [class.is-over]="len(b.text) > lim().buttonTextMaxLength">{{ len(b.text) }} / {{ lim().buttonTextMaxLength }}</span>
                    </div>
                  </div>
                }
                @if (b.type === 'url') {
                  <div class="tng-wab__field">
                    <label class="tng-wab__sublabel" [for]="id('b' + i + 'u')">{{ lab().buttonUrl }}</label>
                    <input class="tng-wab__input" [id]="id('b' + i + 'u')" [attr.data-tng-field]="'button.' + i + '.url'" type="url" autocomplete="off" spellcheck="false"
                      [placeholder]="urlPlaceholder" [value]="b.url" [disabled]="disabled()" [attr.aria-invalid]="hasError('button.' + i + '.url')"
                      (input)="patchButton(i, { url: val($event) })" />
                  </div>
                  @if (urlHasVariable(b.url)) {
                    <div class="tng-wab__field">
                      <label class="tng-wab__sublabel" [for]="id('b' + i + 'e')">{{ lab().buttonUrlExample }}</label>
                      <input class="tng-wab__input" [id]="id('b' + i + 'e')" [attr.data-tng-field]="'button.' + i + '.example'" type="url" autocomplete="off" spellcheck="false"
                        placeholder="https://example.com/orders/12345" [value]="b.example ?? ''" [disabled]="disabled()" [attr.aria-invalid]="hasError('button.' + i + '.example')"
                        (input)="patchButton(i, { example: val($event) })" />
                    </div>
                  }
                } @else if (b.type === 'phone') {
                  <div class="tng-wab__field">
                    <label class="tng-wab__sublabel" [for]="id('b' + i + 'p')">{{ lab().buttonPhone }}</label>
                    <input class="tng-wab__input" [id]="id('b' + i + 'p')" [attr.data-tng-field]="'button.' + i + '.phone'" type="tel" autocomplete="off"
                      placeholder="+15550100" [value]="b.phone" [disabled]="disabled()" [attr.aria-invalid]="hasError('button.' + i + '.phone')"
                      (input)="patchButton(i, { phone: val($event) })" />
                  </div>
                } @else if (b.type === 'copy_code') {
                  <div class="tng-wab__field">
                    <label class="tng-wab__sublabel" [for]="id('b' + i + 'e')">{{ lab().buttonCopyExample }}</label>
                    <input class="tng-wab__input" [id]="id('b' + i + 'e')" [attr.data-tng-field]="'button.' + i + '.example'" type="text" autocomplete="off" spellcheck="false"
                      [value]="b.example" [disabled]="disabled()" [attr.aria-invalid]="hasError('button.' + i + '.example')" [attr.aria-describedby]="id('b' + i + 'c')"
                      (input)="patchButton(i, { example: val($event) })" />
                    <div class="tng-wab__meta">
                      <span></span>
                      <span class="tng-wab__count" [id]="id('b' + i + 'c')" [class.is-over]="len(b.example) > lim().copyCodeMaxLength">{{ len(b.example) }} / {{ lim().copyCodeMaxLength }}</span>
                    </div>
                  </div>
                }
              </li>
            }
          </ol>
        </section>

        <section class="tng-wab__sec tng-wab__checks" [attr.aria-labelledby]="id('s-checks')">
          <h3 class="tng-wab__h" [id]="id('s-checks')">{{ lab().validation }}</h3>
          <p class="tng-wab__summary" role="status" aria-live="polite" [class.is-valid]="valid()">{{ summary() }}</p>
          @if (issueRows().length) {
            <ul class="tng-wab__issues">
              @for (it of issueRows(); track $index) {
                <li>
                  <button type="button" class="tng-wab__issue" [class]="'tng-wab__issue is-' + it.severity" [title]="lab().goToField" (click)="focusField(it.field)">
                    <span class="tng-wab__sev">{{ severityLabel(it.severity) }}</span>
                    <span>{{ it.text }}</span>
                  </button>
                </li>
              }
            </ul>
          } @else {
            <p class="tng-wab__empty">{{ lab().noIssues }}</p>
          }
        </section>
      </div>
    }

    <aside class="tng-wab__preview" role="group" [attr.aria-label]="lab().preview">
      <div class="tng-wab__ptools">
        <div class="tng-wab__seg" role="group" [attr.aria-label]="lab().previewMode">
          <button type="button" [attr.aria-pressed]="previewMode() === 'examples'" (click)="previewMode.set('examples')">{{ lab().showExamples }}</button>
          <button type="button" [attr.aria-pressed]="previewMode() === 'variables'" (click)="previewMode.set('variables')">{{ lab().showVariables }}</button>
        </div>
        <div class="tng-wab__seg" role="group" [attr.aria-label]="lab().chatTheme">
          <button type="button" [attr.aria-pressed]="chatTheme() === 'light'" (click)="chatTheme.set('light')">{{ lab().chatLight }}</button>
          <button type="button" [attr.aria-pressed]="chatTheme() === 'dark'" (click)="chatTheme.set('dark')">{{ lab().chatDark }}</button>
        </div>
      </div>
      <div class="tng-wab__phone" [class.is-dark]="chatTheme() === 'dark'">
        <div class="tng-wab__screen">
          <div class="tng-wab__bar" aria-hidden="true">
            <span class="tng-wab__avatar">{{ initial() }}</span>
            <span class="tng-wab__who">{{ businessName() || lab().businessName }}</span>
          </div>
          <div class="tng-wab__chat">
            <div class="tng-wab__msg">
              <div class="tng-wab__bubble">
                @switch (hdr().type) {
                  @case ('text') {
                    @if (previewHeaderText()) {
                      <div class="tng-wab__h-text">{{ previewHeaderText() }}</div>
                    }
                  }
                  @case ('image') {
                    <div class="tng-wab__media">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'image' }" />
                      <span class="tng-wab__media-label">{{ lab().mediaPlaceholder }}</span>
                      @if (showImage()) {
                        <img class="tng-wab__img" [src]="imageUrl()" alt="" referrerpolicy="no-referrer" loading="lazy" (error)="failedUrl.set(imageUrl())" />
                      }
                    </div>
                  }
                  @case ('video') {
                    <div class="tng-wab__media">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'video' }" />
                      <span class="tng-wab__media-label">{{ lab().mediaPlaceholder }}</span>
                    </div>
                  }
                  @case ('document') {
                    <div class="tng-wab__media tng-wab__media--doc">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'document' }" />
                      <span class="tng-wab__media-label">{{ lab().mediaPlaceholder }}</span>
                    </div>
                  }
                  @case ('location') {
                    <div class="tng-wab__media tng-wab__media--map">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: 'location' }" />
                      <span class="tng-wab__media-label">{{ lab().mediaPlaceholder }}</span>
                    </div>
                  }
                }
                <div #bodyHost class="tng-wab__text"></div>
                @if (footerText()) {
                  <div class="tng-wab__foot">{{ footerText() }}</div>
                }
                <div class="tng-wab__time">{{ timestamp() }}</div>
              </div>
              @if (btns().length) {
                <ul class="tng-wab__pbtns">
                  @for (b of btns(); track $index) {
                    <li class="tng-wab__pbtn">
                      <ng-container *ngTemplateOutlet="ico; context: { $implicit: buttonIcon(b.type) }" />
                      <span>{{ buttonPreviewLabel(b) }}</span>
                    </li>
                  }
                </ul>
              }
            </div>
          </div>
        </div>
      </div>
    </aside>
    </div>
  `,
  styleUrl: './whatsapp-builder.scss',
})
export class TngWhatsappBuilder {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly i18n = inject(TngI18n);

  /** The template being edited (two-way: `[(template)]`); `templateChange` fires on every edit. */
  readonly template = model<TngWhatsappTemplate>(tngWhatsappEmptyTemplate());
  /** `number` for `{{1}}` variables or `name` for `{{first_name}}` (two-way). */
  readonly variableStyle = model<TngWhatsappVariableStyle>('number');
  /**
   * Overrides of the limits and rules (any subset). The defaults are written from memory of the public Cloud API
   * documentation and may change: check the current WhatsApp Business Platform docs.
   */
  readonly limits = input<Partial<TngWhatsappLimits>>({});
  /** Overrides of the visible texts and validation messages, for translation. */
  readonly labels = input<TngWhatsappLabelsInput>({});
  /** Languages offered by the language select; the current language is always offered too. */
  readonly languages = input<TngWhatsappLanguage[]>(DEFAULT_LANGUAGES);
  /** Emoji groups of the picker (a built-in set is the default; nothing is loaded from the network). */
  readonly emojis = input<readonly TngWhatsappEmojiGroup[]>(TNG_WHATSAPP_EMOJIS);
  /** Shows only the preview, with no form. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables every field. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Name shown in the preview's chat header. */
  readonly businessName = input('');
  /** Time shown under the message in the preview. */
  readonly timestamp = input('10:24');
  /** Whether the preview shows the examples in place of the variables or the variables as written (two-way). */
  readonly previewMode = model<'examples' | 'variables'>('examples');
  /** Chat theme of the preview, independent of the page theme (two-way). */
  readonly chatTheme = model<'light' | 'dark'>('light');

  /** Emits whether the template has no errors; fires on start and whenever the result changes. */
  readonly validityChange = output<boolean>();

  protected readonly urlPlaceholder = 'https://example.com/orders/' + '{{1}}';
  protected readonly emojiOpen = signal(false);
  protected readonly failedUrl = signal('');
  private readonly uid = tngUid('tng-wab');

  private readonly bodyEl = viewChild<ElementRef<HTMLTextAreaElement>>('bodyEl');
  private readonly bodyHost = viewChild<ElementRef<HTMLElement>>('bodyHost');
  private readonly emojiBtn = viewChild<ElementRef<HTMLButtonElement>>('emojiBtn');

  protected readonly tpl = computed<TngWhatsappTemplate>(() => {
    const t = this.template() ?? tngWhatsappEmptyTemplate();
    return { ...t, name: t.name ?? '', body: { text: t.body?.text ?? '', examples: t.body?.examples ?? [] } };
  });
  protected readonly lab = computed<TngWhatsappLabels>(() => {
    const l = this.labels() ?? {};
    const user = l as Record<string, unknown>;
    const text: Record<string, string> = {};
    for (const [k, en] of Object.entries(TNG_WHATSAPP_DEFAULT_LABELS)) {
      if (k === 'messages') continue;
      text[k] = tngText(this.i18n, 'tng.whatsappBuilder.labels.' + k, user[k] as string | undefined, en as string);
    }
    const msgs: Record<string, string> = {};
    for (const [code, en] of Object.entries(TNG_WHATSAPP_DEFAULT_LABELS.messages)) {
      msgs[code] = tngText(this.i18n, 'tng.whatsappBuilder.labels.messages.' + code, l.messages?.[code], en);
    }
    return { ...TNG_WHATSAPP_DEFAULT_LABELS, ...l, ...text, messages: { ...TNG_WHATSAPP_DEFAULT_LABELS.messages, ...(l.messages ?? {}), ...msgs } } as TngWhatsappLabels;
  });
  protected readonly lim = computed(() => tngWhatsappLimits(this.limits()));
  protected readonly hdr = computed<TngWhatsappHeader>(() => this.tpl().header ?? { type: 'none' });
  protected readonly btns = computed<TngWhatsappButton[]>(() => this.tpl().buttons ?? []);
  protected readonly emojiGroups = computed(() => this.emojis());
  protected readonly languageOptions = computed(() => {
    const raw = this.languages();
    const list =
      raw === DEFAULT_LANGUAGES ? raw.map((x) => ({ value: x.value, label: tngText(this.i18n, 'tng.whatsappBuilder.languages.' + x.value, undefined, x.label) })) : raw;
    const cur = this.tpl().language;
    return cur && !list.some((l) => l.value === cur) ? [...list, { value: cur, label: cur }] : list;
  });
  protected readonly headerTypes = computed(() => {
    const l = this.lab();
    return [
      { value: 'none', label: l.headerNone },
      { value: 'text', label: l.headerText },
      { value: 'image', label: l.headerImage },
      { value: 'video', label: l.headerVideo },
      { value: 'document', label: l.headerDocument },
      { value: 'location', label: l.headerLocation },
    ];
  });

  protected readonly issues = computed(() => tngWhatsappValidate(this.tpl(), this.variableStyle(), this.lim()));
  /** True when the template has no finding with severity error. */
  readonly valid = computed(() => !this.issues().some((i) => i.severity === 'error'));
  protected readonly issueRows = computed(() => this.issues().map((i) => ({ ...i, text: tngWhatsappIssueText(i, this.lab().messages) })));
  protected readonly summary = computed(() => {
    const list = this.issues();
    const e = list.filter((i) => i.severity === 'error').length;
    const w = list.filter((i) => i.severity === 'warning').length;
    const n = list.length - e - w;
    const l = this.lab();
    if (!list.length) return l.summaryValid;
    return (e === 0 ? l.summaryValid + ' ' : '') + tngWhatsappFormat(l.summaryIssues, { errors: e, warnings: w, infos: n });
  });
  protected readonly counts = computed(() => ({
    name: this.tpl().name.length,
    header: tngWhatsappLength(this.hdr().text ?? ''),
    body: tngWhatsappLength(this.tpl().body.text),
    footer: tngWhatsappLength(this.tpl().footer?.text ?? ''),
  }));
  protected readonly bodyVars = computed(() => tngWhatsappVariableKeys(this.tpl().body.text, this.variableStyle()));
  protected readonly headerVars = computed(() => (this.hdr().type === 'text' ? tngWhatsappVariableKeys(this.hdr().text ?? '', this.variableStyle()) : []));

  protected readonly previewNodes = computed(() => {
    const text = this.tpl().body.text;
    const shown = this.previewMode() === 'examples' ? tngWhatsappSubstitute(text, this.variableStyle(), this.tpl().body.examples) : text;
    return tngWhatsappParseFormatting(shown);
  });
  protected readonly previewHeaderText = computed(() => {
    const h = this.hdr();
    const text = h.text ?? '';
    return this.previewMode() === 'examples' ? tngWhatsappSubstitute(text, this.variableStyle(), [h.example ?? '']) : text;
  });
  protected readonly footerText = computed(() => this.tpl().footer?.text ?? '');
  protected readonly imageUrl = computed(() => {
    const h = this.hdr();
    const u = h.type === 'image' ? (h.mediaUrl ?? '').trim() : '';
    if (!/^https:\/\/\S+$/i.test(u)) return '';
    try {
      return new URL(u).protocol === 'https:' ? u : '';
    } catch {
      return '';
    }
  });
  protected readonly showImage = computed(() => !!this.imageUrl() && this.failedUrl() !== this.imageUrl());
  protected readonly initial = computed(() => (this.businessName() || this.lab().businessName).trim().charAt(0).toUpperCase() || '?');

  constructor() {
    effect(() => {
      const el = this.bodyHost()?.nativeElement;
      const nodes = this.previewNodes();
      if (!el) return;
      while (el.firstChild) el.removeChild(el.firstChild);
      tngWhatsappRenderFormatting(nodes, this.doc, el);
    });
    effect(() => {
      const v = this.valid();
      untracked(() => this.validityChange.emit(v));
    });
  }

  // ---- public methods

  /** Builds the JSON body used to create the template; a convenience that matches the documented shape at the time of writing, so verify it before use. */
  toCloudApiPayload(): TngWhatsappCloudApiPayload {
    return tngWhatsappToCloudApiPayload(this.tpl(), this.variableStyle());
  }

  /** Loads a creation body (object or JSON text) into the builder, best effort, and returns what was skipped. */
  loadPayload(payload: unknown): TngWhatsappImportResult {
    const r = tngWhatsappFromPayload(payload);
    this.variableStyle.set(r.variableStyle);
    this.template.set(r.template);
    return r;
  }

  /** Returns the current findings, the same list the checks panel shows. */
  validate(): TngWhatsappIssue[] {
    return this.issues();
  }

  /** Inserts the next variable at the caret of the body. */
  insertVariable(): void {
    if (this.disabled() || this.readonly()) return;
    const ta = this.bodyEl()?.nativeElement;
    const text = this.tpl().body.text;
    const token = tngWhatsappNextVariable(text, this.variableStyle());
    this.apply(tngWhatsappInsert(text, ta?.selectionStart ?? text.length, ta?.selectionEnd ?? text.length, token));
  }

  /** Focuses the control of a field name from a finding, for example `body`, `header.text` or `button.0.url`. */
  focusField(field: string): void {
    const nodes = this.host.nativeElement.querySelectorAll<HTMLElement>('[data-tng-field]');
    for (const el of Array.from(nodes)) {
      if (el.getAttribute('data-tng-field') === field) {
        el.focus();
        return;
      }
    }
    if (field.startsWith('header')) this.host.nativeElement.querySelector<HTMLElement>('[data-tng-field="header.type"]')?.focus();
  }

  // ---- template helpers

  protected id(name: string): string {
    return `${this.uid}-${name}`;
  }
  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
  protected len(s: string | undefined): number {
    return tngWhatsappLength(s ?? '');
  }
  protected hasError(field: string): 'true' | null {
    return this.issues().some((i) => i.field === field && i.severity === 'error') ? 'true' : null;
  }
  protected exampleLabel(key: string): string {
    return tngWhatsappFormat(this.lab().exampleFor, { token: `{{${key}}}` });
  }
  protected severityLabel(s: string): string {
    const l = this.lab();
    return s === 'error' ? l.severityError : s === 'warning' ? l.severityWarning : l.severityInfo;
  }
  protected urlHasVariable(url: string): boolean {
    return (url ?? '').trim().endsWith('{{1}}');
  }
  protected buttonKindLabel(t: ButtonKind): string {
    const l = this.lab();
    return t === 'quick_reply' ? l.quickReply : t === 'url' ? l.urlButton : t === 'phone' ? l.phoneButton : l.copyCodeButton;
  }
  protected buttonIcon(t: ButtonKind): string {
    return t === 'quick_reply' ? 'reply' : t === 'url' ? 'link' : t === 'phone' ? 'phone' : 'copy';
  }
  protected buttonPreviewLabel(b: TngWhatsappButton): string {
    return b.type === 'copy_code' ? this.lab().copyCodeLabel : b.text;
  }
  protected canAdd(type: ButtonKind): boolean {
    const L = this.lim();
    const list = this.btns();
    const n = list.filter((b) => b.type === type).length;
    const max = type === 'quick_reply' ? L.maxQuickReplies : type === 'url' ? L.maxUrlButtons : type === 'phone' ? L.maxPhoneButtons : L.maxCopyCodeButtons;
    return list.length < L.maxButtons && n < max;
  }

  // ---- edits

  private update(fn: (t: TngWhatsappTemplate) => TngWhatsappTemplate): void {
    if (this.disabled() || this.readonly()) return;
    this.template.set(fn(this.tpl()));
  }

  protected setName(name: string): void {
    this.update((t) => ({ ...t, name }));
  }
  protected setLanguage(language: string): void {
    this.update((t) => ({ ...t, language }));
  }
  protected setCategory(value: string): void {
    this.update((t) => ({ ...t, category: value as TngWhatsappCategory }));
  }
  protected setStyle(value: string): void {
    this.variableStyle.set(value === 'name' ? 'name' : 'number');
  }
  protected setHeaderType(value: string): void {
    this.update((t) => ({ ...t, header: { ...(t.header ?? { type: 'none' }), type: value as TngWhatsappHeaderType } }));
  }
  protected patchHeader(patch: Partial<TngWhatsappHeader>): void {
    this.update((t) => ({ ...t, header: { ...(t.header ?? { type: 'none' }), ...patch } }));
  }
  protected setBodyText(text: string): void {
    this.update((t) => ({ ...t, body: { ...t.body, text } }));
  }
  protected setExample(index: number, value: string): void {
    this.update((t) => ({ ...t, body: { ...t.body, examples: tngWhatsappSetExample(t.body.examples, index, value) } }));
  }
  protected setFooter(text: string): void {
    this.update((t) => ({ ...t, footer: { text } }));
  }
  protected addButton(type: ButtonKind): void {
    if (!this.canAdd(type)) return;
    const b: TngWhatsappButton =
      type === 'quick_reply' ? { type, text: '' } : type === 'url' ? { type, text: '', url: '' } : type === 'phone' ? { type, text: '', phone: '' } : { type, example: '' };
    this.update((t) => ({ ...t, buttons: [...(t.buttons ?? []), b] }));
  }
  protected removeButton(i: number): void {
    this.update((t) => ({ ...t, buttons: (t.buttons ?? []).filter((_, k) => k !== i) }));
  }
  protected moveButton(i: number, dir: -1 | 1): void {
    this.update((t) => {
      const list = [...(t.buttons ?? [])];
      const j = i + dir;
      if (j < 0 || j >= list.length) return t;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...t, buttons: list };
    });
  }
  protected patchButton(i: number, patch: Record<string, string>): void {
    this.update((t) => ({ ...t, buttons: (t.buttons ?? []).map((b, k) => (k === i ? ({ ...b, ...patch } as TngWhatsappButton) : b)) }));
  }

  // ---- body editing

  private apply(edit: TngWhatsappEdit): void {
    const ta = this.bodyEl()?.nativeElement;
    this.setBodyText(edit.text);
    if (ta) {
      ta.value = edit.text;
      ta.focus();
      ta.setSelectionRange(edit.start, edit.end);
    }
  }

  protected wrap(mark: TngWhatsappMark): void {
    if (this.disabled()) return;
    const ta = this.bodyEl()?.nativeElement;
    const text = this.tpl().body.text;
    this.apply(tngWhatsappWrap(text, ta?.selectionStart ?? text.length, ta?.selectionEnd ?? text.length, mark));
  }

  protected onBodyKey(e: KeyboardEvent): void {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    const mark: TngWhatsappMark | null =
      !e.shiftKey && k === 'b' ? 'bold' : !e.shiftKey && k === 'i' ? 'italic' : e.shiftKey && k === 'x' ? 'strike' : e.shiftKey && k === 'm' ? 'mono' : null;
    if (mark) {
      e.preventDefault();
      this.wrap(mark);
    }
  }

  // ---- emoji

  protected toggleEmoji(): void {
    const open = !this.emojiOpen();
    this.emojiOpen.set(open);
    if (open) {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.tng-wab__emo')?.focus(), { injector: this.injector });
    }
  }

  protected pickEmoji(char: string): void {
    const ta = this.bodyEl()?.nativeElement;
    const text = this.tpl().body.text;
    this.emojiOpen.set(false);
    this.apply(tngWhatsappInsert(text, ta?.selectionStart ?? text.length, ta?.selectionEnd ?? text.length, char));
  }

  protected onEmojiKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.emojiOpen.set(false);
      this.emojiBtn()?.nativeElement.focus();
      return;
    }
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const all = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tng-wab__emo'));
    const i = all.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const cols = 8;
    const next = e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowUp' ? i - cols : e.key === 'ArrowDown' ? i + cols : e.key === 'Home' ? 0 : all.length - 1;
    all[Math.max(0, Math.min(all.length - 1, next))]?.focus();
  }

  protected onDocumentClick(e: Event): void {
    if (!this.emojiOpen()) return;
    const t = e.target as Node | null;
    const wrap = this.host.nativeElement.querySelector('.tng-wab__emoji-wrap');
    if (t && wrap && !wrap.contains(t)) this.emojiOpen.set(false);
  }
}
