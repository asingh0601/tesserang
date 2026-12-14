import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import {
  TngCue,
  tngActiveCues,
  tngChapterAt,
  tngDownsamplePeaks,
  tngFormatMediaTime,
  tngMediaKind,
  tngParseVtt,
  tngPlaylistStep,
  tngPreviousAction,
  tngSeekBy,
  tngSeekDigit,
  tngSeekForKey,
  tngTimeFromPointer,
} from './media-player-utils';

/** One address of a media file; give several (different formats) and the browser picks the first it can play. */
export interface TngMediaSource {
  /** The file address. */
  src: string;
  /** The MIME type, for example `video/webm`; helps the browser skip a format it cannot play. */
  type?: string;
}

/** A captions or subtitles file (WebVTT, or SRT) offered in the captions menu. */
export interface TngMediaTrack {
  /** The address of the WebVTT file. */
  src: string;
  /** The name shown in the captions menu. */
  label: string;
  /** The language code, for example `en`. */
  lang?: string;
  /** `captions` or `subtitles`; both are listed the same way. */
  kind?: 'captions' | 'subtitles';
  /** Turns this track on when the item loads. */
  default?: boolean;
}

/** A named point in the timeline. */
export interface TngMediaChapter {
  /** The start in seconds. */
  time: number;
  /** The title shown in the chapter menu and next to the time. */
  title: string;
}

/** One entry of a playlist. Fields left out fall back to the matching input of the player. */
export interface TngMediaItem {
  /** The file address. */
  src?: string;
  /** Alternative formats of the same file. */
  sources?: TngMediaSource[];
  /** `audio`, `video` or `auto`. */
  type?: 'auto' | 'audio' | 'video';
  /** The title. */
  title?: string;
  /** The artist or author (audio). */
  artist?: string;
  /** A cover image address (audio) shown next to the title. */
  artwork?: string;
  /** A poster image address (video). */
  poster?: string;
  /** The length in seconds, shown in the playlist before the file is loaded. */
  duration?: number;
  /** Captions files. */
  tracks?: TngMediaTrack[];
  /** Captions given inline as cue objects. */
  cues?: TngCue[];
  /** Chapters. */
  chapters?: TngMediaChapter[];
  /** Precomputed waveform peaks (0 to 1). */
  peaks?: number[];
}

/** Why the media could not be played. */
export interface TngMediaFailure {
  /** `unsupported` also covers a missing file (404); `network` and `decode` come from the browser's media error. */
  code: 'aborted' | 'network' | 'decode' | 'unsupported';
  /** The message shown to the user. */
  message: string;
}

/** The payload of the `timeUpdate` output. */
export interface TngMediaTime {
  /** The playback position in seconds. */
  currentTime: number;
  /** The length in seconds (0 when not known yet). */
  duration: number;
}

/** How captions are drawn. */
export interface TngCaptionStyle {
  /** The text size. */
  size?: 'small' | 'medium' | 'large';
  /** `box` puts the text on a dark box, `shadow` gives it an outline, `none` leaves it bare. */
  background?: 'box' | 'shadow' | 'none';
}

/** Every user-visible text of the player. */
export interface TngMediaPlayerLabels {
  player: string;
  play: string;
  pause: string;
  previous: string;
  next: string;
  seek: string;
  seekValue: string;
  mute: string;
  unmute: string;
  volume: string;
  speed: string;
  captions: string;
  captionsOff: string;
  captionsInline: string;
  captionsFailed: string;
  chapters: string;
  loop: string;
  fullscreen: string;
  exitFullscreen: string;
  pictureInPicture: string;
  exitPictureInPicture: string;
  playlist: string;
  loading: string;
  errorAborted: string;
  errorNetwork: string;
  errorDecode: string;
  errorUnsupported: string;
  statusPlaying: string;
  statusPaused: string;
  statusEnded: string;
}

const DEFAULT_LABELS: TngMediaPlayerLabels = {
  player: 'Media player',
  play: 'Play',
  pause: 'Pause',
  previous: 'Previous',
  next: 'Next',
  seek: 'Seek',
  seekValue: '{current} of {total}',
  mute: 'Mute',
  unmute: 'Unmute',
  volume: 'Volume',
  speed: 'Playback speed',
  captions: 'Captions',
  captionsOff: 'Off',
  captionsInline: 'Captions',
  captionsFailed: 'Captions could not be loaded.',
  chapters: 'Chapters',
  loop: 'Loop',
  fullscreen: 'Full screen',
  exitFullscreen: 'Exit full screen',
  pictureInPicture: 'Picture in picture',
  exitPictureInPicture: 'Exit picture in picture',
  playlist: 'Playlist',
  loading: 'Loading',
  errorAborted: 'Playback was stopped.',
  errorNetwork: 'The media could not be downloaded. Check the connection and the address.',
  errorDecode: 'The media is damaged or cannot be decoded.',
  errorUnsupported: 'This media could not be loaded or its format is not supported.',
  statusPlaying: 'Playing',
  statusPaused: 'Paused',
  statusEnded: 'Ended',
};

const ICONS: Record<string, string> = {
  play: 'M8 5v14l11-7z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  prev: 'M6 6h2v12H6zM20 6v12L9.5 12z',
  next: 'M16 6h2v12h-2zM4 6v12l10.5-6z',
  muted: 'M4 9v6h4l5 4V5L8 9z M17 9.5l5 5 M22 9.5l-5 5',
  low: 'M4 9v6h4l5 4V5L8 9z M16.5 9.5a4 4 0 010 5',
  high: 'M4 9v6h4l5 4V5L8 9z M16.5 9.5a4 4 0 010 5 M19 7a8 8 0 010 10',
  fullscreen: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
  exitFullscreen: 'M9 4v5H4 M15 4v5h5 M9 20v-5H4 M15 20v-5h5',
  pip: 'M3 5h18v14H3z M12 12h7v5h-7z',
  loop: 'M17 2l4 4-4 4 M3 11V9a3 3 0 013-3h15 M7 22l-4-4 4-4 M21 13v2a3 3 0 01-3 3H3',
  cc: 'M3 5h18v14H3z M10.5 10.2a2.2 2.2 0 100 3.6 M17.5 10.2a2.2 2.2 0 100 3.6',
  list: 'M8 6h13 M8 12h13 M8 18h13 M3.5 6h.01 M3.5 12h.01 M3.5 18h.01',
  note: 'M9 18V5l12-2v13 M9 18a3 3 0 11-6 0 3 3 0 016 0z M21 16a3 3 0 11-6 0 3 3 0 016 0z',
  warn: 'M12 9v4 M12 17h.01 M12 3l10 18H2z',
};
const SOLID = new Set(['play', 'pause', 'prev', 'next']);

/** An icon used by the player only (not part of the documented API). */
@Component({
  selector: 'tng-mp-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-mp__icon', 'aria-hidden': 'true' },
  template: `<svg viewBox="0 0 24 24" width="22" height="22" [class.is-solid]="solid()"><path [attr.d]="path()" /></svg>`,
})
export class TngMpIcon {
  /** The icon name. */
  readonly name = input.required<string>();
  protected readonly path = computed(() => ICONS[this.name()] ?? '');
  protected readonly solid = computed(() => SOLID.has(this.name()));
}

interface ResolvedItem {
  key: string;
  src: string;
  sources: TngMediaSource[];
  kind: 'audio' | 'video';
  title: string;
  artist: string;
  artwork: string;
  poster: string;
  tracks: TngMediaTrack[];
  cues: TngCue[];
  chapters: TngMediaChapter[];
  peaks: number[];
  duration: number;
}

interface CaptionOption {
  label: string;
  track: TngMediaTrack | null;
  default: boolean;
}

const MAX_WAVEFORM_BYTES = 40 * 1024 * 1024;
const WAVE_BARS = 200;

/**
 * A custom audio and video player around the native media element: seek bar with buffered ranges, volume, speed, captions (own WebVTT
 * parser and overlay), chapters, loop, picture in picture, full screen, a playlist, the Media Session API and an optional waveform.
 * Keyboard shortcuts work while focus is inside the player or the pointer rests on it: Space or K play and pause, arrows seek 5 s
 * (Shift: 30 s), J and L seek 10 s, Home and End, digits 0 to 9 jump to tenths, Up and Down change the volume (focus only), M mute,
 * F full screen, C captions, Shift+N and Shift+P next and previous, less-than and greater-than change the speed.
 * `autoplay` starts muted so browsers allow it.
 *
 * @example
 * ```html
 * <tng-media-player />
 * ```
 */
@Component({
  selector: 'tng-media-player',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngMpIcon],
  styleUrl: './media-player.scss',
  host: {
    class: 'tng-media-player',
    role: 'group',
    '[attr.aria-label]': 'item().title || L().player',
    '(mouseenter)': 'hovered.set(true)',
    '(mouseleave)': 'hovered.set(false)',
    '(document:keydown)': 'onKey($event)',
    '(document:click)': 'onDocClick($event)',
    '(document:fullscreenchange)': 'syncFullscreen()',
    '(document:webkitfullscreenchange)': 'syncFullscreen()',
  },
  template: `
    <div
      #frame
      class="tng-mp"
      [class.tng-mp--video]="isVideo()"
      [class.tng-mp--audio]="!isVideo()"
      [class.is-idle]="hidden()"
      [class.is-fullscreen]="fullscreen()"
      [class.is-css-fullscreen]="cssFullscreen()"
      [class.is-playing]="playing()"
      [style.--tng-mp-ratio]="aspectRatio()"
      (pointermove)="wake()"
      (pointerdown)="wake()"
    >
      @for (it of itemList(); track it.key) {
        @if (isVideo()) {
          <video
            #media
            class="tng-mp__media"
            playsinline
            [attr.src]="it.src || null"
            [attr.poster]="it.poster || null"
            [attr.crossorigin]="crossOrigin()"
            [preload]="preload()"
            [autoplay]="autoplayAttr()"
            [loop]="loopOn()"
            [volume]="volume()"
            [muted]="muted()"
            [playbackRate]="rate()"
            (loadedmetadata)="onMeta()"
            (durationchange)="onMeta()"
            (timeupdate)="onTime()"
            (progress)="readBuffered()"
            (play)="onPlay()"
            (playing)="onPlaying()"
            (pause)="onPause()"
            (ended)="onEnded()"
            (waiting)="waiting.set(true)"
            (canplay)="waiting.set(false)"
            (seeked)="onTime()"
            (volumechange)="onVolume()"
            (ratechange)="onRate()"
            (error)="onMediaError()"
            (enterpictureinpicture)="pip.set(true)"
            (leavepictureinpicture)="pip.set(false)"
          >
            @for (s of it.sources; track s.src; let last = $last) {
              <source [attr.src]="s.src" [attr.type]="s.type || null" (error)="last && onMediaError()" />
            }
          </video>
        } @else {
          <audio
            #media
            class="tng-mp__media"
            [attr.src]="it.src || null"
            [attr.crossorigin]="crossOrigin()"
            [preload]="preload()"
            [autoplay]="autoplayAttr()"
            [loop]="loopOn()"
            [volume]="volume()"
            [muted]="muted()"
            [playbackRate]="rate()"
            (loadedmetadata)="onMeta()"
            (durationchange)="onMeta()"
            (timeupdate)="onTime()"
            (progress)="readBuffered()"
            (play)="onPlay()"
            (playing)="onPlaying()"
            (pause)="onPause()"
            (ended)="onEnded()"
            (waiting)="waiting.set(true)"
            (canplay)="waiting.set(false)"
            (seeked)="onTime()"
            (volumechange)="onVolume()"
            (ratechange)="onRate()"
            (error)="onMediaError()"
          >
            @for (s of it.sources; track s.src; let last = $last) {
              <source [attr.src]="s.src" [attr.type]="s.type || null" (error)="last && onMediaError()" />
            }
          </audio>
        }
      }

      @if (isVideo()) {
        <div class="tng-mp__stage">
          <button type="button" class="tng-mp__surface" [attr.aria-label]="playing() ? L().pause : L().play" (click)="toggle()" (dblclick)="toggleFullscreen()"></button>
          @if (waiting() && !error() && !isEnded()) {
            <span class="tng-mp__spinner" role="status" [attr.aria-label]="L().loading"></span>
          } @else if (!playing() && !error()) {
            <span class="tng-mp__big" aria-hidden="true"><tng-mp-icon name="play" /></span>
          }
          @if (cueLines().length) {
            <div class="tng-mp__cues" [class.tng-mp__cues--small]="cueStyle().size === 'small'" [class.tng-mp__cues--large]="cueStyle().size === 'large'" [attr.data-bg]="cueStyle().background" aria-hidden="true">
              @for (line of cueLines(); track $index) {
                <span class="tng-mp__cue">{{ line }}</span>
              }
            </div>
          }
        </div>
      } @else {
        <div class="tng-mp__head">
          <span class="tng-mp__art" aria-hidden="true">
            @if (item().artwork) {
              <img [src]="item().artwork" alt="" />
            } @else {
              <tng-mp-icon name="note" />
            }
          </span>
          <span class="tng-mp__meta">
            <span class="tng-mp__title">{{ item().title || L().player }}</span>
            @if (item().artist) {
              <span class="tng-mp__artist">{{ item().artist }}</span>
            }
          </span>
          @if (waiting() && !error() && !isEnded()) {
            <span class="tng-mp__spinner tng-mp__spinner--inline" role="status" [attr.aria-label]="L().loading"></span>
          }
        </div>
      }

      @if (error(); as err) {
        <div class="tng-mp__error" role="alert">
          <tng-mp-icon name="warn" />
          <span>{{ err.message }}</span>
        </div>
      }

      <div class="tng-mp__controls">
        @if (showWave()) {
          <div
            #seek
            class="tng-mp__seek tng-mp__seek--wave"
            role="slider"
            tabindex="0"
            [attr.aria-label]="L().seek"
            aria-valuemin="0"
            [attr.aria-valuemax]="duration()"
            [attr.aria-valuenow]="shownTime()"
            [attr.aria-valuetext]="seekText()"
            (keydown)="onSeekKey($event)"
            (pointerdown)="onSeekDown($event)"
            (pointermove)="onSeekMove($event)"
            (pointerup)="onSeekUp($event)"
            (pointercancel)="onSeekUp($event)"
            (pointerleave)="hover.set(null)"
          >
            @for (p of wavePeaks(); track $index) {
              <span class="tng-mp__bar" [class.is-played]="$index < playedBars()" [style.height.%]="barHeight(p)"></span>
            }
            @if (hover(); as h) {
              <span class="tng-mp__tip" [style.left.px]="h.x">{{ fmt(h.t) }}</span>
            }
          </div>
        } @else {
          <div
            #seek
            class="tng-mp__seek"
            role="slider"
            tabindex="0"
            [attr.aria-label]="L().seek"
            aria-valuemin="0"
            [attr.aria-valuemax]="duration()"
            [attr.aria-valuenow]="shownTime()"
            [attr.aria-valuetext]="seekText()"
            (keydown)="onSeekKey($event)"
            (pointerdown)="onSeekDown($event)"
            (pointermove)="onSeekMove($event)"
            (pointerup)="onSeekUp($event)"
            (pointercancel)="onSeekUp($event)"
            (pointerleave)="hover.set(null)"
          >
            <span class="tng-mp__rail">
              @for (r of buffered(); track $index) {
                <span class="tng-mp__buf" [style.left.%]="r.left" [style.width.%]="r.width"></span>
              }
              <span class="tng-mp__played" [style.width.%]="percent()"></span>
              @for (c of chapterMarks(); track $index) {
                <span class="tng-mp__mark" [style.left.%]="c"></span>
              }
            </span>
            <span class="tng-mp__thumb" [style.left.%]="percent()"></span>
            @if (hover(); as h) {
              <span class="tng-mp__tip" [style.left.px]="h.x">{{ fmt(h.t) }}</span>
            }
          </div>
        }

        <div class="tng-mp__row">
          @if (hasPlaylist()) {
            <button type="button" class="tng-mp__btn" [attr.aria-label]="L().previous" (click)="previous()"><tng-mp-icon name="prev" /></button>
          }
          <button type="button" class="tng-mp__btn tng-mp__btn--play" [attr.aria-label]="playing() ? L().pause : L().play" (click)="toggle()">
            <tng-mp-icon [name]="playing() ? 'pause' : 'play'" />
          </button>
          @if (hasPlaylist()) {
            <button type="button" class="tng-mp__btn" [attr.aria-label]="L().next" [disabled]="nextIndex() < 0" (click)="next()"><tng-mp-icon name="next" /></button>
          }
          <span class="tng-mp__time">
            <span>{{ fmt(shownTime()) }}</span>
            <span class="tng-mp__sep" aria-hidden="true">/</span>
            <span>{{ fmt(duration()) }}</span>
            @if (chapterTitle()) {
              <span class="tng-mp__chapter">{{ chapterTitle() }}</span>
            }
          </span>
          <span class="tng-mp__spacer"></span>

          <span class="tng-mp__vol">
            <button type="button" class="tng-mp__btn" [attr.aria-label]="muted() ? L().unmute : L().mute" [attr.aria-pressed]="muted()" (click)="toggleMute()">
              <tng-mp-icon [name]="muted() || volume() === 0 ? 'muted' : volume() < 0.5 ? 'low' : 'high'" />
            </button>
            <input
              type="range"
              class="tng-mp__range"
              min="0"
              max="1"
              step="0.05"
              [attr.aria-label]="L().volume"
              [value]="muted() ? 0 : volume()"
              [style.--tng-mp-fill.%]="(muted() ? 0 : volume()) * 100"
              (input)="setVolume($event)"
            />
          </span>

          <span class="tng-mp__menuwrap">
            <button type="button" class="tng-mp__btn tng-mp__btn--text" aria-haspopup="menu" [attr.aria-expanded]="openMenu() === 'speed'" [attr.aria-label]="L().speed + ': ' + rate() + '×'" (click)="toggleMenu('speed', $event)">{{ rate() }}×</button>
            @if (openMenu() === 'speed') {
              <div class="tng-mp__menu" role="menu" [attr.aria-label]="L().speed" (keydown)="onMenuKey($event)">
                @for (s of speeds(); track s) {
                  <button type="button" role="menuitemradio" class="tng-mp__item" [attr.aria-checked]="s === rate()" [attr.tabindex]="s === rate() ? 0 : -1" (click)="setRate(s)">{{ s }}×</button>
                }
              </div>
            }
          </span>

          @if (captionOptions().length) {
            <span class="tng-mp__menuwrap">
              <button type="button" class="tng-mp__btn" [class.is-on]="captionIndex() >= 0" aria-haspopup="menu" [attr.aria-expanded]="openMenu() === 'captions'" [attr.aria-label]="L().captions" (click)="toggleMenu('captions', $event)"><tng-mp-icon name="cc" /></button>
              @if (openMenu() === 'captions') {
                <div class="tng-mp__menu" role="menu" [attr.aria-label]="L().captions" (keydown)="onMenuKey($event)">
                  <button type="button" role="menuitemradio" class="tng-mp__item" [attr.aria-checked]="captionIndex() < 0" [attr.tabindex]="captionIndex() < 0 ? 0 : -1" (click)="setCaption(-1)">{{ L().captionsOff }}</button>
                  @for (o of captionOptions(); track $index) {
                    <button type="button" role="menuitemradio" class="tng-mp__item" [attr.aria-checked]="captionIndex() === $index" [attr.tabindex]="captionIndex() === $index ? 0 : -1" (click)="setCaption($index)">{{ o.label }}</button>
                  }
                </div>
              }
            </span>
          }

          @if (item().chapters.length) {
            <span class="tng-mp__menuwrap">
              <button type="button" class="tng-mp__btn" aria-haspopup="menu" [attr.aria-expanded]="openMenu() === 'chapters'" [attr.aria-label]="L().chapters" (click)="toggleMenu('chapters', $event)"><tng-mp-icon name="list" /></button>
              @if (openMenu() === 'chapters') {
                <div class="tng-mp__menu tng-mp__menu--wide" role="menu" [attr.aria-label]="L().chapters" (keydown)="onMenuKey($event)">
                  @for (c of item().chapters; track $index) {
                    <button type="button" role="menuitem" class="tng-mp__item" [class.is-current]="chapterIndex() === $index" [attr.aria-current]="chapterIndex() === $index ? 'true' : null" [attr.tabindex]="$first ? 0 : -1" (click)="goToChapter(c)">
                      <span class="tng-mp__ctime">{{ fmt(c.time) }}</span>{{ c.title }}
                    </button>
                  }
                </div>
              }
            </span>
          }

          <button type="button" class="tng-mp__btn tng-mp__btn--opt" [class.is-on]="loopOn()" [attr.aria-pressed]="loopOn()" [attr.aria-label]="L().loop" (click)="loopOn.set(!loopOn())"><tng-mp-icon name="loop" /></button>
          @if (canPip()) {
            <button type="button" class="tng-mp__btn tng-mp__btn--opt" [class.is-on]="pip()" [attr.aria-pressed]="pip()" [attr.aria-label]="pip() ? L().exitPictureInPicture : L().pictureInPicture" (click)="togglePip()"><tng-mp-icon name="pip" /></button>
          }
          @if (isVideo()) {
            <button type="button" class="tng-mp__btn" [attr.aria-label]="fullscreen() ? L().exitFullscreen : L().fullscreen" [attr.aria-pressed]="fullscreen()" (click)="toggleFullscreen()">
              <tng-mp-icon [name]="fullscreen() ? 'exitFullscreen' : 'fullscreen'" />
            </button>
          }
        </div>
      </div>

      @if (!isVideo() && cueLines().length) {
        <div class="tng-mp__cues" [attr.data-bg]="cueStyle().background" aria-hidden="true">
          @for (line of cueLines(); track $index) {
            <span class="tng-mp__cue">{{ line }}</span>
          }
        </div>
      }
    </div>

    @if (hasPlaylist() && showPlaylist()) {
      <ul class="tng-mp__list" [attr.aria-label]="L().playlist">
        @for (p of playlist(); track $index) {
          <li>
            <button type="button" class="tng-mp__entry" [class.is-current]="$index === index()" [attr.aria-current]="$index === index() ? 'true' : null" (click)="select($index)">
              <span class="tng-mp__no">
                @if ($index === index() && playing()) {
                  <tng-mp-icon name="pause" />
                } @else {
                  {{ $index + 1 }}
                }
              </span>
              <span class="tng-mp__etitle">{{ p.title || p.src }}@if (p.artist) {<small>{{ p.artist }}</small>}</span>
              @if (p.duration) {
                <span class="tng-mp__edur">{{ fmt(p.duration) }}</span>
              }
            </button>
          </li>
        }
      </ul>
    }

    <span class="tng-mp__live" aria-live="polite" role="status">{{ announce() }}</span>
  `,
})
export class TngMediaPlayer {
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The file address (one file). Use `sources` for several formats of the same file, or `playlist` for several items. */
  readonly src = input<string>('');
  /** Alternative formats of the same file; the browser plays the first it supports. */
  readonly sources = input<TngMediaSource[]>([]);
  /** `audio`, `video` or `auto` (decided from the MIME type or file extension; an unknown address is treated as video). */
  readonly type = input<'auto' | 'audio' | 'video'>('auto');
  /** The title shown on the audio player, in the media session and as the name of the player. */
  readonly title = input<string>('');
  /** The artist or author shown on the audio player and in the media session. */
  readonly artist = input<string>('');
  /** A cover image address for audio. */
  readonly artwork = input<string>('');
  /** A poster image address shown before a video plays. */
  readonly poster = input<string>('');
  /** How much the browser loads before the user presses play. */
  readonly preload = input<'none' | 'metadata' | 'auto'>('metadata');
  /** Starts playing as soon as possible; the player starts muted so browsers allow it (the user can unmute). */
  readonly autoplay = input(false, { transform: booleanAttribute });
  /** Repeats the current item. The loop button changes it at run time. */
  readonly loop = input(false, { transform: booleanAttribute });
  /** The `crossorigin` attribute of the media element, for media from another origin that sends CORS headers. */
  readonly crossOrigin = input<'anonymous' | 'use-credentials' | null>(null);
  /** The width to height ratio of the video area, as a CSS ratio. */
  readonly aspectRatio = input<string>('16 / 9');
  /** Captions files offered in the captions menu. */
  readonly tracks = input<TngMediaTrack[]>([]);
  /** Captions given inline as cue objects (shown as one more entry of the captions menu). */
  readonly cues = input<TngCue[]>([]);
  /** Size and background of the captions text. */
  readonly captionStyle = input<TngCaptionStyle>({});
  /** Chapters of the media; they appear as marks on the seek bar and in a menu. */
  readonly chapters = input<TngMediaChapter[]>([]);
  /** Several items played one after the other, with next and previous buttons and a list. */
  readonly playlist = input<TngMediaItem[]>([]);
  /** Shows the playlist list under the player. */
  readonly showPlaylist = input(true, { transform: booleanAttribute });
  /** Starts again from the first item after the last one ends. */
  readonly loopPlaylist = input(false, { transform: booleanAttribute });
  /** The index of the current playlist item (two-way). */
  readonly index = model(0);
  /** Decodes the audio file with Web Audio and shows a click-to-seek waveform (audio only; falls back to the plain bar on failure). */
  readonly waveform = input(false, { transform: booleanAttribute });
  /** Precomputed waveform peaks from 0 to 1; used instead of decoding the file. */
  readonly peaks = input<number[]>([]);
  /** The playback speeds in the speed menu. */
  readonly speeds = input<number[]>([0.5, 0.75, 1, 1.25, 1.5, 2]);
  /** Publishes the title, artist and artwork to the system media controls (Media Session API) while playing. */
  readonly mediaSession = input(true, { transform: booleanAttribute });
  /** The volume from 0 to 1 (two-way). */
  readonly volume = model(1);
  /** Whether the sound is off (two-way). */
  readonly muted = model(false);
  /** Seconds to seek with the arrow keys (Shift seeks six times as far). */
  readonly seekStep = input(5, { transform: numberAttribute });
  /** Replaces any of the texts of the player (for translation). */
  readonly labels = input<Partial<TngMediaPlayerLabels>>({});

  /** Emits when playback starts or resumes. */
  readonly played = output<void>();
  /** Emits when playback is paused. */
  readonly paused = output<void>();
  /** Emits when the media has played to its end. */
  readonly ended = output<void>();
  /** Emits the position about every 250 ms while it changes. */
  readonly timeUpdate = output<TngMediaTime>();
  /** Emits when the media cannot be loaded or played. */
  readonly failed = output<TngMediaFailure>();

  private readonly media = viewChild<ElementRef<HTMLMediaElement>>('media');
  private readonly frame = viewChild<ElementRef<HTMLElement>>('frame');

  private readonly i18n = inject(TngI18n);

  protected readonly L = computed<TngMediaPlayerLabels>(() => {
    const own = this.labels();
    const i = this.i18n;
    const D = DEFAULT_LABELS;
    return {
      player: tngText(i, 'tng.mediaPlayer.labels.player', own.player, D.player),
      play: tngText(i, 'tng.mediaPlayer.labels.play', own.play, D.play),
      pause: tngText(i, 'tng.mediaPlayer.labels.pause', own.pause, D.pause),
      previous: tngText(i, 'tng.mediaPlayer.labels.previous', own.previous, D.previous),
      next: tngText(i, 'tng.mediaPlayer.labels.next', own.next, D.next),
      seek: tngText(i, 'tng.mediaPlayer.labels.seek', own.seek, D.seek),
      seekValue: tngText(i, 'tng.mediaPlayer.labels.seekValue', own.seekValue, D.seekValue),
      mute: tngText(i, 'tng.mediaPlayer.labels.mute', own.mute, D.mute),
      unmute: tngText(i, 'tng.mediaPlayer.labels.unmute', own.unmute, D.unmute),
      volume: tngText(i, 'tng.mediaPlayer.labels.volume', own.volume, D.volume),
      speed: tngText(i, 'tng.mediaPlayer.labels.speed', own.speed, D.speed),
      captions: tngText(i, 'tng.mediaPlayer.labels.captions', own.captions, D.captions),
      captionsOff: tngText(i, 'tng.mediaPlayer.labels.captionsOff', own.captionsOff, D.captionsOff),
      captionsInline: tngText(i, 'tng.mediaPlayer.labels.captionsInline', own.captionsInline, D.captionsInline),
      captionsFailed: tngText(i, 'tng.mediaPlayer.labels.captionsFailed', own.captionsFailed, D.captionsFailed),
      chapters: tngText(i, 'tng.mediaPlayer.labels.chapters', own.chapters, D.chapters),
      loop: tngText(i, 'tng.mediaPlayer.labels.loop', own.loop, D.loop),
      fullscreen: tngText(i, 'tng.mediaPlayer.labels.fullscreen', own.fullscreen, D.fullscreen),
      exitFullscreen: tngText(i, 'tng.mediaPlayer.labels.exitFullscreen', own.exitFullscreen, D.exitFullscreen),
      pictureInPicture: tngText(i, 'tng.mediaPlayer.labels.pictureInPicture', own.pictureInPicture, D.pictureInPicture),
      exitPictureInPicture: tngText(i, 'tng.mediaPlayer.labels.exitPictureInPicture', own.exitPictureInPicture, D.exitPictureInPicture),
      playlist: tngText(i, 'tng.mediaPlayer.labels.playlist', own.playlist, D.playlist),
      loading: tngText(i, 'tng.mediaPlayer.labels.loading', own.loading, D.loading),
      errorAborted: tngText(i, 'tng.mediaPlayer.labels.errorAborted', own.errorAborted, D.errorAborted),
      errorNetwork: tngText(i, 'tng.mediaPlayer.labels.errorNetwork', own.errorNetwork, D.errorNetwork),
      errorDecode: tngText(i, 'tng.mediaPlayer.labels.errorDecode', own.errorDecode, D.errorDecode),
      errorUnsupported: tngText(i, 'tng.mediaPlayer.labels.errorUnsupported', own.errorUnsupported, D.errorUnsupported),
      statusPlaying: tngText(i, 'tng.mediaPlayer.labels.statusPlaying', own.statusPlaying, D.statusPlaying),
      statusPaused: tngText(i, 'tng.mediaPlayer.labels.statusPaused', own.statusPaused, D.statusPaused),
      statusEnded: tngText(i, 'tng.mediaPlayer.labels.statusEnded', own.statusEnded, D.statusEnded),
    };
  });
  protected readonly hovered = signal(false);
  protected readonly time = signal(0);
  protected readonly duration = signal(0);
  protected readonly playing = signal(false);
  protected readonly isEnded = signal(false);
  protected readonly waiting = signal(false);
  protected readonly rate = signal(1);
  protected readonly loopOn = linkedSignal(() => this.loop());
  protected readonly error = signal<TngMediaFailure | null>(null);
  protected readonly buffered = signal<{ left: number; width: number }[]>([]);
  protected readonly openMenu = signal<'speed' | 'captions' | 'chapters' | null>(null);
  protected readonly idle = signal(false);
  protected readonly nativeFs = signal(false);
  protected readonly cssFullscreen = signal(false);
  protected readonly pip = signal(false);
  protected readonly scrubbing = signal(false);
  protected readonly scrubTime = signal(0);
  protected readonly hover = signal<{ x: number; t: number } | null>(null);
  protected readonly announce = signal('');
  protected readonly pendingPlay = signal(false);
  private readonly startedOnce = signal(false);
  private readonly decodedPeaks = signal<number[]>([]);
  private readonly activeCues = signal<TngCue[]>([]);
  private readonly captionCache = new Map<string, TngCue[]>();
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private lastEmit = 0;
  private repairing = false;

  protected readonly fullscreen = computed(() => this.nativeFs() || this.cssFullscreen());
  protected readonly hasPlaylist = computed(() => this.playlist().length > 1);
  protected readonly nextIndex = computed(() => tngPlaylistStep(this.index(), this.playlist().length, 1, this.loopPlaylist()));
  protected readonly canPip = computed(() => this.browser && this.isVideo() && !!(this.doc as Document & { pictureInPictureEnabled?: boolean }).pictureInPictureEnabled);

  /** The current item with the playlist entry and the standalone inputs merged. */
  protected readonly item = computed<ResolvedItem>(() => {
    const list = this.playlist();
    const i = list.length ? Math.min(Math.max(0, this.index()), list.length - 1) : -1;
    const it = i >= 0 ? list[i] : null;
    const src = it ? (it.src ?? '') : this.src();
    const sources = it ? (it.sources ?? []) : this.sources();
    return {
      key: `${i}|${src}|${sources.map((s) => s.src).join(',')}`,
      src,
      sources,
      kind: tngMediaKind(it?.type ?? this.type(), src, sources),
      title: it?.title ?? this.title(),
      artist: it?.artist ?? this.artist(),
      artwork: it?.artwork ?? this.artwork(),
      poster: it?.poster ?? this.poster(),
      tracks: it?.tracks ?? this.tracks(),
      cues: it?.cues ?? this.cues(),
      chapters: [...(it?.chapters ?? this.chapters())].sort((a, b) => a.time - b.time),
      peaks: it?.peaks ?? this.peaks(),
      duration: it?.duration ?? 0,
    };
  });
  protected readonly itemList = computed(() => [this.item()]);
  protected readonly isVideo = computed(() => this.item().kind === 'video');
  protected readonly autoplayAttr = computed(() => this.pendingPlay() || (this.autoplay() && !this.startedOnce()));

  protected readonly shownTime = computed(() => (this.scrubbing() ? this.scrubTime() : this.time()));
  protected readonly percent = computed(() => (this.duration() > 0 ? Math.min(100, (this.shownTime() / this.duration()) * 100) : 0));
  protected readonly seekText = computed(() => this.L().seekValue.replace('{current}', this.fmt(this.shownTime())).replace('{total}', this.fmt(this.duration())));
  protected readonly chapterIndex = computed(() => tngChapterAt(this.item().chapters, this.shownTime()));
  protected readonly chapterTitle = computed(() => this.item().chapters[this.chapterIndex()]?.title ?? '');
  protected readonly chapterMarks = computed(() => {
    const d = this.duration();
    return d > 0 ? this.item().chapters.filter((c) => c.time > 0 && c.time < d).map((c) => (c.time / d) * 100) : [];
  });

  protected readonly captionOptions = computed<CaptionOption[]>(() => {
    const it = this.item();
    const out: CaptionOption[] = it.tracks.map((t) => ({ label: t.label, track: t, default: !!t.default }));
    if (it.cues.length) out.push({ label: this.L().captionsInline, track: null, default: !it.tracks.length });
    return out;
  });
  /** The chosen captions entry (-1 is off); starts at the default entry whenever the item or the entries change. */
  protected readonly captionIndex = linkedSignal<number>(() => this.captionOptions().findIndex((o) => o.default));
  protected readonly cueStyle = computed(() => ({ size: this.captionStyle().size ?? 'medium', background: this.captionStyle().background ?? 'box' }));
  protected readonly cueLines = computed(() => {
    if (this.captionIndex() < 0) return [];
    const lines: string[] = [];
    for (const c of tngActiveCues(this.activeCues(), this.time())) lines.push(...c.text.split('\n'));
    return lines;
  });

  protected readonly wavePeaks = computed(() => {
    const given = this.item().peaks;
    const src = given.length ? given : this.decodedPeaks();
    return src.length > WAVE_BARS * 2 ? tngDownsamplePeaks(src, WAVE_BARS) : src;
  });
  protected readonly showWave = computed(() => !this.isVideo() && this.wavePeaks().length > 0);
  protected readonly playedBars = computed(() => Math.round((this.percent() / 100) * this.wavePeaks().length));

  protected readonly hidden = computed(() => this.isVideo() && this.idle() && this.playing() && !this.openMenu() && !this.scrubbing());

  constructor() {
    // A new item starts from a clean state.
    effect(() => {
      const it = this.item();
      untracked(() => {
        this.time.set(0);
        this.duration.set(it.duration);
        this.playing.set(false);
        this.isEnded.set(false);
        this.waiting.set(false);
        this.error.set(null);
        this.buffered.set([]);
        this.decodedPeaks.set([]);
        this.pip.set(false);
        this.openMenu.set(null);
        this.idle.set(false);
      });
    });

    // Autoplay starts muted, because browsers block autoplay with sound.
    effect(() => {
      if (this.autoplay()) untracked(() => this.muted.set(true));
    });

    // Captions: load the chosen file (or take the inline cues).
    effect((onCleanup) => {
      const idx = this.captionIndex();
      const opt = this.captionOptions()[idx];
      const it = this.item();
      untracked(() => this.activeCues.set([]));
      if (!opt) return;
      if (!opt.track) {
        untracked(() => this.activeCues.set([...it.cues].sort((a, b) => a.start - b.start)));
        return;
      }
      const url = opt.track.src;
      const cached = this.captionCache.get(url);
      if (cached) {
        untracked(() => this.activeCues.set(cached));
        return;
      }
      if (!this.browser) return;
      const ac = new AbortController();
      onCleanup(() => ac.abort());
      fetch(url, { signal: ac.signal })
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
        .then((text) => {
          const cues = tngParseVtt(text);
          this.captionCache.set(url, cues);
          this.activeCues.set(cues);
        })
        .catch((e: unknown) => {
          if ((e as { name?: string })?.name !== 'AbortError') this.announce.set(this.L().captionsFailed);
        });
    });

    // Waveform: decode the audio once per item, cancel when the item changes.
    effect((onCleanup) => {
      const it = this.item();
      const want = this.waveform() && it.kind === 'audio' && !it.peaks.length;
      if (!want || !this.browser) return;
      const src = it.src || it.sources[0]?.src;
      if (!src) return;
      const ac = new AbortController();
      onCleanup(() => ac.abort());
      this.decodePeaks(src, ac.signal)
        .then((p) => {
          if (!ac.signal.aborted) this.decodedPeaks.set(p);
        })
        .catch(() => undefined);
    });

    // Media Session metadata for the item that is playing.
    effect(() => {
      const it = this.item();
      if (this.playing()) untracked(() => this.publishSession(it));
    });

    this.destroyRef.onDestroy(() => {
      if (this.idleTimer) clearTimeout(this.idleTimer);
      this.clearSession();
    });
  }

  // ----- public methods -----

  /** Starts or resumes playback. */
  play(): void {
    const el = this.el();
    if (!el) return;
    this.startedOnce.set(true);
    const p = el.play();
    if (p && typeof p.catch === 'function') p.catch(() => undefined);
  }

  /** Pauses playback. */
  pause(): void {
    this.el()?.pause();
  }

  /** Plays when paused and pauses when playing. */
  toggle(): void {
    const el = this.el();
    if (!el) return;
    if (el.paused || el.ended) this.play();
    else this.pause();
  }

  /** Moves to a time in seconds (kept inside the media). */
  seek(seconds: number): void {
    const el = this.el();
    if (!el) return;
    const t = tngSeekBy(0, seconds, this.duration() || el.duration);
    el.currentTime = t;
    this.time.set(t);
  }

  /** Goes to the next playlist item (and keeps playing). */
  next(): void {
    const n = this.nextIndex();
    if (n >= 0) this.goTo(n, !this.el()?.paused);
  }

  /** Restarts the item when it has played a few seconds, otherwise goes to the previous playlist item. */
  previous(): void {
    const a = tngPreviousAction(this.time(), this.index(), this.playlist().length, this.loopPlaylist());
    if (a.restart) this.seek(0);
    else this.goTo(a.index, !this.el()?.paused);
  }

  /** Enters or leaves full screen (video); falls back to filling the page where the browser has no full screen API. */
  toggleFullscreen(): void {
    if (!this.isVideo()) return;
    const frame = this.frame()?.nativeElement as (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | undefined;
    if (!frame) return;
    if (this.cssFullscreen()) {
      this.cssFullscreen.set(false);
      return;
    }
    const d = this.doc as Document & { webkitExitFullscreen?: () => void };
    if (this.nativeFs()) {
      try {
        const r = d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.();
        if (r && typeof (r as Promise<void>).catch === 'function') (r as Promise<void>).catch(() => undefined);
      } catch {
        // ignore
      }
      return;
    }
    if (!frame.requestFullscreen && !frame.webkitRequestFullscreen) {
      this.fallbackFullscreen();
      return;
    }
    try {
      const req = frame.requestFullscreen ? frame.requestFullscreen() : frame.webkitRequestFullscreen?.();
      if (req && typeof (req as Promise<void>).catch === 'function') (req as Promise<void>).catch(() => this.fallbackFullscreen());
    } catch {
      this.fallbackFullscreen();
    }
  }

  // ----- helpers for the template -----

  protected fmt(seconds: number): string {
    return tngFormatMediaTime(seconds);
  }

  protected barHeight(p: number): number {
    return Math.max(8, Math.round(p * 100));
  }

  protected select(i: number): void {
    if (i === this.index()) this.toggle();
    else this.goTo(i, true);
  }

  protected goToChapter(c: TngMediaChapter): void {
    this.seek(c.time);
    this.closeMenu(true);
  }

  protected toggleMute(): void {
    this.muted.set(!this.muted());
    this.announce.set(this.muted() ? this.L().unmute : this.L().mute);
  }

  protected setVolume(e: Event): void {
    const v = Number((e.target as HTMLInputElement).value);
    if (!Number.isFinite(v)) return;
    this.volume.set(Math.min(1, Math.max(0, v)));
    this.muted.set(v === 0);
  }

  protected setRate(r: number): void {
    this.rate.set(r);
    this.closeMenu(true);
  }

  protected setCaption(i: number): void {
    this.captionIndex.set(i);
    this.closeMenu(true);
  }

  protected wake(): void {
    this.idle.set(false);
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (!this.isVideo() || !this.playing()) return;
    this.idleTimer = setTimeout(() => this.idle.set(true), 2800);
  }

  // ----- media events -----

  protected onMeta(): void {
    const el = this.el();
    if (!el) return;
    if (Number.isFinite(el.duration)) this.duration.set(el.duration);
    else if (el.duration === Infinity && el.currentSrc.startsWith('blob:')) this.repairDuration(el);
    this.readBuffered();
  }

  /** Recordings made with MediaRecorder report an infinite length; seeking far past the end makes the browser work it out. */
  private repairDuration(el: HTMLMediaElement): void {
    if (this.repairing) return;
    this.repairing = true;
    const done = () => {
      el.removeEventListener('timeupdate', done);
      el.currentTime = 0;
      this.repairing = false;
      if (Number.isFinite(el.duration)) this.duration.set(el.duration);
    };
    el.addEventListener('timeupdate', done);
    el.currentTime = 1e101;
  }

  protected onTime(): void {
    const el = this.el();
    if (!el) return;
    if (!this.scrubbing()) this.time.set(el.currentTime);
    const now = Date.now();
    if (now - this.lastEmit >= 250) {
      this.lastEmit = now;
      this.timeUpdate.emit({ currentTime: el.currentTime, duration: Number.isFinite(el.duration) ? el.duration : 0 });
    }
    this.readBuffered();
  }

  protected onPlay(): void {
    this.playing.set(true);
    this.isEnded.set(false);
    this.startedOnce.set(true);
    this.pendingPlay.set(false);
    this.announce.set(this.L().statusPlaying);
    this.wake();
    this.played.emit();
  }

  protected onPlaying(): void {
    this.waiting.set(false);
    this.playing.set(true);
  }

  protected onPause(): void {
    const el = this.el();
    if (el?.ended) return;
    this.playing.set(false);
    this.idle.set(false);
    this.announce.set(this.L().statusPaused);
    this.setSessionState('paused');
    this.paused.emit();
  }

  protected onEnded(): void {
    this.playing.set(false);
    this.isEnded.set(true);
    this.idle.set(false);
    this.announce.set(this.L().statusEnded);
    this.setSessionState('none');
    this.ended.emit();
    if (!this.loopOn()) {
      const n = this.nextIndex();
      if (n >= 0 && this.hasPlaylist()) this.goTo(n, true);
    }
  }

  protected onVolume(): void {
    const el = this.el();
    if (!el) return;
    if (Math.abs(el.volume - this.volume()) > 0.001) this.volume.set(el.volume);
    if (el.muted !== this.muted()) this.muted.set(el.muted);
  }

  protected onRate(): void {
    const el = this.el();
    if (el && el.playbackRate !== this.rate()) this.rate.set(el.playbackRate);
  }

  protected onMediaError(): void {
    const el = this.el();
    const L = this.L();
    let failure: TngMediaFailure;
    switch (el?.error?.code) {
      case 1:
        failure = { code: 'aborted', message: L.errorAborted };
        break;
      case 2:
        failure = { code: 'network', message: L.errorNetwork };
        break;
      case 3:
        failure = { code: 'decode', message: L.errorDecode };
        break;
      default:
        failure = { code: 'unsupported', message: L.errorUnsupported };
    }
    if (this.error()) return;
    this.error.set(failure);
    this.playing.set(false);
    this.waiting.set(false);
    this.announce.set(failure.message);
    this.failed.emit(failure);
  }

  protected readBuffered(): void {
    const el = this.el();
    const d = el?.duration;
    if (!el || !d || !Number.isFinite(d)) return;
    const out: { left: number; width: number }[] = [];
    for (let i = 0; i < el.buffered.length; i++) {
      const s = el.buffered.start(i);
      const e = el.buffered.end(i);
      out.push({ left: (s / d) * 100, width: ((e - s) / d) * 100 });
    }
    const prev = this.buffered();
    if (prev.length !== out.length || out.some((r, i) => Math.abs(r.width - prev[i].width) > 0.2 || Math.abs(r.left - prev[i].left) > 0.2)) this.buffered.set(out);
  }

  // ----- seek bar -----

  protected onSeekDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    const bar = e.currentTarget as HTMLElement;
    bar.setPointerCapture?.(e.pointerId);
    bar.focus({ preventScroll: true });
    this.scrubbing.set(true);
    this.scrubTo(e);
  }

  protected onSeekMove(e: PointerEvent): void {
    const bar = e.currentTarget as HTMLElement;
    const r = bar.getBoundingClientRect();
    const t = tngTimeFromPointer(e.clientX, r.left, r.width, this.duration());
    this.hover.set({ x: Math.min(Math.max(e.clientX - r.left, 0), r.width), t });
    if (this.scrubbing()) this.scrubTo(e);
  }

  protected onSeekUp(e: PointerEvent): void {
    if (!this.scrubbing()) return;
    this.scrubTo(e);
    this.scrubbing.set(false);
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  }

  private scrubTo(e: PointerEvent): void {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const t = tngTimeFromPointer(e.clientX, r.left, r.width, this.duration());
    this.scrubTime.set(t);
    const el = this.el();
    if (el) el.currentTime = t;
  }

  protected onSeekKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = tngSeekForKey(e.key, e.shiftKey, this.time(), this.duration() || this.el()?.duration || 0, this.seekStep(), this.seekStep() * 6);
    if (t === null) return;
    e.preventDefault();
    e.stopPropagation();
    const el = this.el();
    if (el) el.currentTime = t;
    this.time.set(t);
  }

  // ----- menus -----

  protected toggleMenu(name: 'speed' | 'captions' | 'chapters', e: Event): void {
    e.stopPropagation();
    if (this.openMenu() === name) {
      this.closeMenu(true);
      return;
    }
    const wrap = (e.currentTarget as HTMLElement | null)?.closest('.tng-mp__menuwrap');
    this.openMenu.set(name);
    afterNextRender(
      () => {
        const target = wrap?.querySelector<HTMLElement>('[role^="menuitem"][tabindex="0"]') ?? wrap?.querySelector<HTMLElement>('[role^="menuitem"]');
        target?.focus();
      },
      { injector: this.injector },
    );
    this.wake();
  }

  protected closeMenu(restoreFocus: boolean): void {
    const wrap = this.host.nativeElement.querySelector('.tng-mp__menu')?.closest('.tng-mp__menuwrap');
    const trigger = wrap?.querySelector<HTMLElement>('button[aria-haspopup]');
    this.openMenu.set(null);
    if (restoreFocus) trigger?.focus();
  }

  protected onMenuKey(e: KeyboardEvent): void {
    const menu = e.currentTarget as HTMLElement;
    const items = Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));
    const at = items.indexOf(this.doc.activeElement as HTMLElement);
    let to = -1;
    switch (e.key) {
      case 'ArrowDown':
        to = (at + 1) % items.length;
        break;
      case 'ArrowUp':
        to = (at - 1 + items.length) % items.length;
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = items.length - 1;
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        this.closeMenu(true);
        return;
      case 'Tab':
        this.closeMenu(false);
        return;
      default:
        e.stopPropagation();
        return;
    }
    e.preventDefault();
    e.stopPropagation();
    items[to]?.focus();
  }

  protected onDocClick(e: MouseEvent): void {
    if (!this.openMenu()) return;
    const wrap = (e.target as Element | null)?.closest?.('.tng-mp__menuwrap');
    if (!wrap || !this.host.nativeElement.contains(wrap)) this.openMenu.set(null);
  }

  // ----- keyboard -----

  protected onKey(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    const inside = !!target && this.host.nativeElement.contains(target);
    if (!inside && !this.hovered()) return;
    if (!inside && target?.closest?.('input,textarea,select,button,a,[contenteditable],[role="slider"],[role="textbox"],[role="menu"],dialog')) return;
    const tag = target?.tagName;
    const onButton = tag === 'BUTTON' || tag === 'A';
    const onRange = tag === 'INPUT' && (target as HTMLInputElement).type === 'range';
    if (this.cssFullscreen() && e.key === 'Escape') {
      this.cssFullscreen.set(false);
      return;
    }
    const key = e.key;
    const lower = key.length === 1 ? key.toLowerCase() : key;
    const handled = (fn: () => void) => {
      e.preventDefault();
      fn();
      this.wake();
    };
    if (onRange && /^(Arrow|Home|End|Page|\d)/.test(key)) return;
    if (key === ' ' || lower === 'k') {
      if (key === ' ' && onButton) return;
      return handled(() => this.toggle());
    }
    switch (lower) {
      case 'ArrowLeft':
        return handled(() => this.seekRelative(-(e.shiftKey ? this.seekStep() * 6 : this.seekStep())));
      case 'ArrowRight':
        return handled(() => this.seekRelative(e.shiftKey ? this.seekStep() * 6 : this.seekStep()));
      case 'ArrowUp':
        if (!inside) return;
        return handled(() => this.nudgeVolume(0.05));
      case 'ArrowDown':
        if (!inside) return;
        return handled(() => this.nudgeVolume(-0.05));
      case 'Home':
        return handled(() => this.seek(0));
      case 'End':
        return handled(() => this.seek(this.duration()));
      case 'j':
        return handled(() => this.seekRelative(-10));
      case 'l':
        return handled(() => this.seekRelative(10));
      case 'm':
        return handled(() => this.toggleMute());
      case 'f':
        if (!this.isVideo()) return;
        return handled(() => this.toggleFullscreen());
      case 'c':
        if (!this.captionOptions().length) return;
        return handled(() => this.captionIndex.set(this.captionIndex() >= 0 ? -1 : 0));
      case 'n':
        if (!e.shiftKey || !this.hasPlaylist()) return;
        return handled(() => this.next());
      case 'p':
        if (!e.shiftKey || !this.hasPlaylist()) return;
        return handled(() => this.previous());
      case '<':
      case '>': {
        const list = [...this.speeds()].sort((a, b) => a - b);
        let at = list.findIndex((s) => s >= this.rate());
        if (at < 0) at = list.length - 1;
        const i = lower === '>' ? Math.min(list.length - 1, list[at] > this.rate() || at === list.length - 1 ? at : at + 1) : Math.max(0, at - 1);
        return handled(() => this.rate.set(list[i] ?? 1));
      }
    }
    if (/^[0-9]$/.test(key)) return handled(() => this.seek(tngSeekDigit(Number(key), this.duration())));
  }

  private seekRelative(delta: number): void {
    this.seek(tngSeekBy(this.el()?.currentTime ?? this.time(), delta, this.duration() || this.el()?.duration || 0));
  }

  private nudgeVolume(delta: number): void {
    const v = Math.round(Math.min(1, Math.max(0, this.volume() + delta)) * 100) / 100;
    this.volume.set(v);
    this.muted.set(v === 0);
  }

  // ----- fullscreen and picture in picture -----

  protected syncFullscreen(): void {
    const d = this.doc as Document & { webkitFullscreenElement?: Element };
    const el = d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
    this.nativeFs.set(!!el && el === this.frame()?.nativeElement);
  }

  private fallbackFullscreen(): void {
    const video = this.el() as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (video && typeof video.webkitEnterFullscreen === 'function') {
      try {
        video.webkitEnterFullscreen();
        return;
      } catch {
        // fall through to the in-page mode
      }
    }
    this.cssFullscreen.set(true);
  }

  protected togglePip(): void {
    const d = this.doc as Document & { pictureInPictureElement?: Element | null; exitPictureInPicture?: () => Promise<void> };
    const v = this.el() as (HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> }) | null;
    if (d.pictureInPictureElement) d.exitPictureInPicture?.().catch(() => undefined);
    else v?.requestPictureInPicture?.().catch(() => undefined);
  }

  // ----- playlist -----

  private goTo(i: number, play: boolean): void {
    if (play) this.pendingPlay.set(true);
    this.index.set(i);
  }

  // ----- media session -----

  private publishSession(it: ResolvedItem): void {
    if (!this.browser || !this.mediaSession()) return;
    const ms = (navigator as Navigator & { mediaSession?: MediaSession }).mediaSession;
    if (!ms) return;
    try {
      if (typeof MediaMetadata !== 'undefined') {
        const art = it.artwork || it.poster;
        ms.metadata = new MediaMetadata({ title: it.title, artist: it.artist, artwork: art ? [{ src: art }] : [] });
      }
      ms.playbackState = 'playing';
      const set = (a: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
        try {
          ms.setActionHandler(a, fn);
        } catch {
          // an action the browser does not know
        }
      };
      set('play', () => this.play());
      set('pause', () => this.pause());
      set('seekbackward', () => this.seekRelative(-this.seekStep()));
      set('seekforward', () => this.seekRelative(this.seekStep()));
      set('seekto', (d) => {
        if (d.seekTime != null) this.seek(d.seekTime);
      });
      set('previoustrack', this.hasPlaylist() ? () => this.previous() : null);
      set('nexttrack', this.hasPlaylist() ? () => this.next() : null);
    } catch {
      // the Media Session API is optional
    }
  }

  private setSessionState(state: MediaSessionPlaybackState): void {
    if (!this.browser) return;
    const ms = (navigator as Navigator & { mediaSession?: MediaSession }).mediaSession;
    if (ms) ms.playbackState = state;
  }

  private clearSession(): void {
    if (!this.browser || !this.mediaSession() || !this.playing()) return;
    const ms = (navigator as Navigator & { mediaSession?: MediaSession }).mediaSession;
    if (!ms) return;
    try {
      ms.metadata = null;
      for (const a of ['play', 'pause', 'seekbackward', 'seekforward', 'seekto', 'previoustrack', 'nexttrack'] as MediaSessionAction[]) ms.setActionHandler(a, null);
    } catch {
      // ignore
    }
  }

  // ----- waveform -----

  private async decodePeaks(src: string, signal: AbortSignal): Promise<number[]> {
    const res = await fetch(src, { signal });
    if (!res.ok) throw new Error('fetch');
    const len = Number(res.headers.get('content-length') ?? 0);
    if (len > MAX_WAVEFORM_BYTES) throw new Error('too large');
    const buf = await res.arrayBuffer();
    if (signal.aborted) throw new Error('aborted');
    const w = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
    const Ctx = w.OfflineAudioContext ?? w.webkitOfflineAudioContext;
    if (!Ctx) throw new Error('no web audio');
    const ctx = new Ctx(1, 1, 44100);
    const audio = await new Promise<AudioBuffer>((resolve, reject) => ctx.decodeAudioData(buf, resolve, reject));
    if (signal.aborted) throw new Error('aborted');
    let out: number[] = [];
    for (let c = 0; c < Math.min(audio.numberOfChannels, 2); c++) {
      const p = tngDownsamplePeaks(audio.getChannelData(c), WAVE_BARS);
      out = out.length ? out.map((v, i) => Math.max(v, p[i])) : p;
    }
    return out;
  }

  private el(): HTMLMediaElement | null {
    return this.media()?.nativeElement ?? null;
  }
}
