import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, input, TemplateRef, ViewEncapsulation } from '@angular/core';

export interface TngTimelineEvent {
  title?: string;
  /** Shown on the opposite side of the line (usually a date). */
  date?: string;
  /** Machine readable date (`2026-12-14` or a full ISO time); with `date` text it is written as `<time datetime>`. Defaults to `date` when that parses as a date. */
  dateTime?: string | Date;
  /** Marks the event as the current one (highlighted marker, `aria-current="step"`). */
  current?: boolean;
  /**
   * Progress state for a tracker: `done` (filled marker, coloured connector), `current` (same as `current: true`) or `upcoming` (hollow, muted).
   * Without it the event keeps the default look.
   */
  state?: 'done' | 'current' | 'upcoming';
  description?: string;
  /** Marker colour, any CSS colour. */
  color?: string;
  /** Short text inside the marker (an emoji or a letter). */
  marker?: string;
  data?: unknown;
}

/**
 * Events along a line. Vertical or horizontal; the content can sit on the left, right, top, bottom or
 * alternate. Templates: `#content` (the card), `#opposite` (the other side), `#marker` (the dot).
 *
 * @example
 * ```html
 * <tng-timeline [value]="events" layout="horizontal" align="bottom">
 *   <ng-template #content let-e><strong>{{ e.title }}</strong></ng-template>
 * </tng-timeline>
 * ```
 */
@Component({
  selector: 'tng-timeline',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': '"tng-timeline tng-timeline--" + layout() + " tng-timeline--" + align()',
  },
  template: `
    <ol class="tng-timeline__list" [attr.aria-label]="ariaLabel() || null">
      @for (e of events(); track $index; let i = $index; let odd = $odd) {
        <li class="tng-timeline__event" [class.tng-timeline__event--flip]="align() === 'alternate' && odd" [class.tng-timeline__event--current]="isCurrent(e)" [class.tng-timeline__event--done]="e.state === 'done'" [class.tng-timeline__event--upcoming]="e.state === 'upcoming'" [attr.aria-current]="isCurrent(e) ? 'step' : null">
          <div class="tng-timeline__opposite" [class.tng-timeline__opposite--none]="!oppositeTpl() && !e.date">
            @if (oppositeTpl(); as t) {
              <ng-container *ngTemplateOutlet="t; context: { $implicit: e, index: i }" />
            } @else if (e.date) {
              @if (iso(e); as dt) {
                <time [attr.datetime]="dt">{{ e.date }}</time>
              } @else {
                {{ e.date }}
              }
            }
          </div>
          <div class="tng-timeline__sep" aria-hidden="true">
            @if (markerTpl(); as t) {
              <ng-container *ngTemplateOutlet="t; context: { $implicit: e, index: i }" />
            } @else {
              <span class="tng-timeline__marker" [class.tng-timeline__marker--current]="isCurrent(e)" [class.tng-timeline__marker--upcoming]="e.state === 'upcoming'" [style.background-color]="e.color || null" [style.border-color]="e.color || null">{{ e.marker }}</span>
            }
            @if (!$last) {
              <span class="tng-timeline__connector"></span>
            }
          </div>
          <div class="tng-timeline__content">
            @if (contentTpl(); as t) {
              <ng-container *ngTemplateOutlet="t; context: { $implicit: e, index: i }" />
            } @else {
              @if (e.title) {
                <strong class="tng-timeline__title">{{ e.title }}</strong>
              }
              @if (e.description) {
                <p class="tng-timeline__text">{{ e.description }}</p>
              }
            }
          </div>
        </li>
      }
    </ol>
  `,
  styles: `
    .tng-timeline { display: block; color: var(--tng-text); font-family: var(--tng-font); font-size: 0.9rem; }
    .tng-timeline__list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
    .tng-timeline__event { display: flex; flex: 1; min-height: 4.5rem; }
    .tng-timeline__opposite, .tng-timeline__content { flex: 1; padding: 0 1rem 1rem; min-width: 0; }
    .tng-timeline__opposite { color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-timeline__sep { display: flex; flex: none; flex-direction: column; align-items: center; }
    .tng-timeline__marker {
      display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
      min-width: 1.1rem; height: 1.1rem; padding: 0 0.2rem; border: 2px solid var(--tng-primary); border-radius: 999px;
      background: var(--tng-primary); color: var(--tng-on-primary); font-size: 0.65rem; font-weight: 700; line-height: 1;
    }
    .tng-timeline__marker--current { box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-timeline__event--current .tng-timeline__title { color: var(--tng-primary); }
    .tng-timeline__marker--upcoming { background: var(--tng-surface); border-color: var(--tng-border-strong); color: var(--tng-text-muted); }
    .tng-timeline__event--upcoming .tng-timeline__title, .tng-timeline__event--upcoming .tng-timeline__opposite { color: var(--tng-text-muted); }
    .tng-timeline__event--done .tng-timeline__connector { background: var(--tng-primary); }
    .tng-timeline__connector { flex: 1; width: 2px; min-height: 1.5rem; background: var(--tng-border-strong); }
    .tng-timeline__title { display: block; font-weight: 700; }
    .tng-timeline__text { margin: 0.25rem 0 0; color: var(--tng-text-muted); }

    /* Vertical: content on the right by default, so the opposite text is right aligned on the left. */
    .tng-timeline--vertical .tng-timeline__opposite { text-align: right; }
    .tng-timeline--vertical.tng-timeline--left .tng-timeline__event { flex-direction: row-reverse; }
    .tng-timeline--vertical.tng-timeline--left .tng-timeline__opposite { text-align: left; }
    .tng-timeline--vertical.tng-timeline--left .tng-timeline__content { text-align: right; }
    .tng-timeline--vertical.tng-timeline--alternate .tng-timeline__event--flip { flex-direction: row-reverse; }
    .tng-timeline--vertical.tng-timeline--alternate .tng-timeline__event--flip .tng-timeline__opposite { text-align: left; }
    .tng-timeline--vertical.tng-timeline--alternate .tng-timeline__event--flip .tng-timeline__content { text-align: right; }
    .tng-timeline--vertical:not(.tng-timeline--alternate) .tng-timeline__opposite--none { display: none; }
    .tng-timeline--vertical:not(.tng-timeline--alternate).tng-timeline--right .tng-timeline__opposite--none,
    .tng-timeline--vertical:not(.tng-timeline--alternate).tng-timeline--left .tng-timeline__opposite--none { display: none; }

    /* Horizontal: content below ("right"/"bottom") or above ("left"/"top"). */
    .tng-timeline--horizontal .tng-timeline__list { flex-direction: row; }
    .tng-timeline--horizontal .tng-timeline__event { flex-direction: column; min-height: 0; min-width: 8rem; }
    .tng-timeline--horizontal .tng-timeline__sep { flex-direction: row; width: 100%; align-items: center; }
    .tng-timeline--horizontal .tng-timeline__connector { flex: 1; width: auto; min-width: 1.5rem; height: 2px; min-height: 0; }
    .tng-timeline--horizontal .tng-timeline__opposite, .tng-timeline--horizontal .tng-timeline__content { padding: 0.75rem 0.5rem 0 0; flex: none; }
    .tng-timeline--horizontal .tng-timeline__opposite--none { display: none; }
    .tng-timeline--horizontal.tng-timeline--left .tng-timeline__event, .tng-timeline--horizontal.tng-timeline--top .tng-timeline__event { flex-direction: column-reverse; }
    .tng-timeline--horizontal.tng-timeline--alternate .tng-timeline__event--flip { flex-direction: column-reverse; }
    .tng-timeline--horizontal.tng-timeline--left .tng-timeline__content, .tng-timeline--horizontal.tng-timeline--top .tng-timeline__content,
    .tng-timeline--horizontal.tng-timeline--alternate .tng-timeline__event--flip .tng-timeline__content { padding: 0 0.5rem 0.75rem 0; }
    .tng-timeline--horizontal { overflow-x: auto; }

    @media (max-width: 540px) {
      .tng-timeline--vertical.tng-timeline--alternate .tng-timeline__event--flip { flex-direction: row; }
      .tng-timeline--vertical.tng-timeline--alternate .tng-timeline__event--flip .tng-timeline__opposite { text-align: right; }
      .tng-timeline--vertical.tng-timeline--alternate .tng-timeline__event--flip .tng-timeline__content { text-align: left; }
    }
  `,
})
export class TngTimeline {
  /** Events to display, in order. */
  readonly value = input<TngTimelineEvent[]>([]);
  /** The events as an array: null or undefined (data not loaded yet) and empty entries are skipped. */
  protected readonly events = computed<TngTimelineEvent[]>(() => (Array.isArray(this.value()) ? this.value().filter((e) => !!e) : []));
  /** Direction of the timeline: vertical (default) or horizontal. */
  readonly layout = input<'vertical' | 'horizontal'>('vertical');
  /** Which side the content sits on. `left`/`top` and `right`/`bottom` are interchangeable per layout. */
  readonly align = input<'left' | 'right' | 'top' | 'bottom' | 'alternate'>('right');
  protected isCurrent(e: TngTimelineEvent): boolean {
    return !!e.current || e.state === 'current';
  }
  /** The `datetime` value of an event's date: `dateTime`, else `date` when it is a parsable date, else nothing. */
  protected iso(e: TngTimelineEvent): string | null {
    const raw = e.dateTime ?? e.date;
    if (raw === undefined || raw === '') return null;
    if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw.toISOString();
    if (e.dateTime === undefined && !/^\d{4}-\d{2}-\d{2}/.test(raw)) return null;
    return raw;
  }
  /** Accessible name of the timeline. */
  readonly ariaLabel = input('');

  /** Template for an entry's content. Context: `$implicit` is the entry, `index` its position. */
  readonly contentTpl = contentChild<TemplateRef<unknown>>('content');
  /** Template for the opposite side of an entry. Context: `$implicit` is the entry, `index` its position. */
  readonly oppositeTpl = contentChild<TemplateRef<unknown>>('opposite');
  /** Template for an entry's marker. Context: `$implicit` is the entry, `index` its position. */
  readonly markerTpl = contentChild<TemplateRef<unknown>>('marker');
}
