import { afterNextRender, Component, signal } from '@angular/core';
import { TngCue, TngMediaFailure, TngMediaItem, TngMediaPlayer, TngMediaTime } from 'tesserang/media';
import { DemoBlock } from '../shared/demo-block';
import { makeToneWav, makeVideo, makeVtt } from '../shared/demo-media';

@Component({
  imports: [TngMediaPlayer, DemoBlock],
  template: `
    <h1>Media player</h1>
    <p class="lead">
      An audio and video player built on the native media element, with its own accessible controls: seek bar with buffered ranges,
      volume, speed, captions, chapters, a playlist, full screen, picture in picture and an optional waveform. Every demo below makes its own
      media in your browser, so the site ships no audio or video files.
    </p>

    <web-demo title="Audio with a waveform" [code]="audioCode" [ts]="audioTs">
      @if (tone(); as url) {
        <tng-media-player
          [src]="url"
          type="audio"
          title="Morning tone"
          artist="Generated in your browser"
          [waveform]="true"
          (played)="log('played')"
          (paused)="log('paused')"
          (ended)="log('ended')"
          (timeUpdate)="time.set($event)"
        />
      } @else {
        <p class="muted">Preparing the demo audio...</p>
      }
      <p class="muted">Last event: <code>{{ last() }}</code> at <code>{{ time().currentTime.toFixed(1) }} s</code> of <code>{{ time().duration.toFixed(1) }} s</code></p>
    </web-demo>

    <web-demo title="Video with captions and chapters" [code]="videoCode" [ts]="videoTs">
      @if (video(); as url) {
        <tng-media-player
          [src]="url"
          type="video"
          title="Demo clip"
          [tracks]="tracks()"
          [cues]="cues"
          [chapters]="chapters"
          [captionStyle]="{ size: 'medium', background: 'box' }"
        />
      } @else if (videoFailed()) {
        <p class="muted">This browser cannot record a demo clip (MediaRecorder or WebM is missing).</p>
      } @else {
        <p class="muted">Recording a 10 second demo clip in your browser...</p>
      }
      <p class="muted">Move the pointer over the video, or press <kbd>C</kbd> for captions, <kbd>F</kbd> for full screen.</p>
    </web-demo>

    <web-demo title="Playlist" [code]="playlistCode" [ts]="playlistTs">
      @if (items().length) {
        <tng-media-player type="audio" [playlist]="items()" [(index)]="current" [loopPlaylist]="true" />
        <p class="muted">Playing item <code>{{ current() + 1 }}</code>. The next item starts by itself when one ends; <kbd>Shift</kbd>+<kbd>N</kbd> and <kbd>Shift</kbd>+<kbd>P</kbd> skip.</p>
      }
    </web-demo>

    <web-demo title="Errors" [code]="errorCode" [ts]="errorTs">
      <tng-media-player src="/media/does-not-exist.mp3" type="audio" title="Missing file" (failed)="failure.set($event)" />
      <p class="muted">Failure reported: <code>{{ failure()?.code ?? 'none yet (press play)' }}</code></p>
    </web-demo>

    <h2>Keyboard</h2>
    <p>
      Shortcuts work while focus is inside the player, and also while the pointer rests on it (except the vertical arrows, which keep scrolling
      the page). They are ignored while you type in a field.
    </p>
    <ul>
      <li><kbd>Space</kbd> or <kbd>K</kbd>: play or pause</li>
      <li><kbd>Left</kbd> and <kbd>Right</kbd>: seek 5 seconds, with <kbd>Shift</kbd> 30 seconds; <kbd>J</kbd> and <kbd>L</kbd> seek 10 seconds</li>
      <li><kbd>Home</kbd> and <kbd>End</kbd>: start and end; <kbd>0</kbd> to <kbd>9</kbd>: jump to that tenth of the length</li>
      <li><kbd>Up</kbd> and <kbd>Down</kbd>: volume (when focused); <kbd>M</kbd>: mute</li>
      <li><kbd>F</kbd>: full screen (video); <kbd>C</kbd>: captions on or off</li>
      <li><kbd>&lt;</kbd> and <kbd>&gt;</kbd>: slower and faster; <kbd>Shift</kbd>+<kbd>N</kbd> and <kbd>Shift</kbd>+<kbd>P</kbd>: next and previous item</li>
      <li>In a menu: arrows, <kbd>Home</kbd>, <kbd>End</kbd>, <kbd>Enter</kbd>, <kbd>Esc</kbd> (focus returns to the button)</li>
    </ul>

    <h2>Notes</h2>
    <ul>
      <li><strong>Autoplay</strong> starts muted, because browsers block autoplay with sound; the mute button is the way out.</li>
      <li><strong>Video controls</strong> hide after a moment of stillness while playing and always show while a control has keyboard focus or a menu is open.</li>
      <li><strong>Captions</strong> are fetched when selected, parsed by <code>tngParseVtt</code> and drawn by the player, so the same overlay serves WebVTT files and inline <code>cues</code>.</li>
      <li><strong>Waveform</strong> downloads and decodes the whole file with Web Audio, so use it for short clips and pass <code>peaks</code> for long ones. A file over 40 MB, a missing CORS header or a failed decode quietly leaves the plain seek bar.</li>
      <li><strong>Full screen</strong> uses the Fullscreen API and falls back to filling the page (or the iOS native player) where it is missing.</li>
      <li><strong>Media Session</strong>: title, artist and artwork go to the system media controls while playing, when the browser has them.</li>
      <li>On a phone (390 px) the volume slider is hidden and the controls wrap; the mute button and the volume keys still work.</li>
    </ul>
  `,
})
export class MediaPlayerPage {
  protected readonly tone = signal<string | null>(null);
  protected readonly video = signal<string | null>(null);
  protected readonly videoFailed = signal(false);
  protected readonly tracks = signal<{ src: string; label: string; lang: string; default?: boolean }[]>([]);
  protected readonly items = signal<TngMediaItem[]>([]);
  protected readonly current = signal(0);
  protected readonly last = signal('none');
  protected readonly time = signal<TngMediaTime>({ currentTime: 0, duration: 0 });
  protected readonly failure = signal<TngMediaFailure | null>(null);

  protected readonly cues: TngCue[] = [{ start: 6, end: 9, text: 'Inline cues work too.\nNo file needed.' }];
  protected readonly chapters = [
    { time: 0, title: 'Start' },
    { time: 4, title: 'Captions' },
    { time: 7, title: 'Last part' },
  ];

  constructor() {
    afterNextRender(() => {
      this.tone.set(URL.createObjectURL(makeToneWav(9, 0)));
      this.tracks.set([
        { src: URL.createObjectURL(makeVtt('en')), label: 'English', lang: 'en', default: true },
        { src: URL.createObjectURL(makeVtt('es')), label: 'Espanol', lang: 'es' },
      ]);
      this.items.set(
        [0, 3, 7].map((shift, i) => ({
          src: URL.createObjectURL(makeToneWav(7 + i, shift)),
          title: ['Morning tone', 'Afternoon tone', 'Evening tone'][i],
          artist: 'Generated in your browser',
          duration: 7 + i,
        })),
      );
      makeVideo(10).then((b) => (b ? this.video.set(URL.createObjectURL(b)) : this.videoFailed.set(true)));
    });
  }

  protected log(name: string): void {
    this.last.set(name);
  }

  protected readonly audioCode = `<tng-media-player
  [src]="url"
  type="audio"
  title="Morning tone"
  artist="Generated in your browser"
  [waveform]="true"
  (played)="log('played')"
  (timeUpdate)="time.set($event)" />`;
  protected readonly audioTs = `import { Component, signal } from '@angular/core';
import { TngMediaPlayer, TngMediaTime } from 'tesserang/media';

@Component({ imports: [TngMediaPlayer], templateUrl: './demo.html' })
export class Demo {
  url = '/audio/morning.mp3';
  time = signal<TngMediaTime>({ currentTime: 0, duration: 0 });
  log(name: string) { console.log(name); }
}
// Instead of [waveform] you can pass precomputed peaks: [peaks]="peaks" (numbers from 0 to 1).`;

  protected readonly videoCode = `<tng-media-player
  src="/video/clip.webm"
  type="video"
  poster="/video/clip.jpg"
  [tracks]="[{ src: '/video/clip.en.vtt', label: 'English', lang: 'en', default: true }]"
  [cues]="cues"
  [chapters]="chapters"
  [captionStyle]="{ size: 'medium', background: 'box' }" />`;
  protected readonly videoTs = `import { TngCue, TngMediaPlayer, tngParseVtt } from 'tesserang/media';

cues: TngCue[] = [{ start: 6, end: 9, text: 'Inline cues work too.' }];
chapters = [{ time: 0, title: 'Start' }, { time: 4, title: 'Captions' }];

// the parser is public: const cues = tngParseVtt(await (await fetch(url)).text());`;

  protected readonly playlistCode = `<tng-media-player
  type="audio"
  [playlist]="items"
  [(index)]="current"
  [loopPlaylist]="true" />`;
  protected readonly playlistTs = `items: TngMediaItem[] = [
  { src: '/audio/one.mp3', title: 'One', artist: 'Band', duration: 183 },
  { src: '/audio/two.mp3', title: 'Two', artist: 'Band', duration: 201 },
];
current = signal(0);`;

  protected readonly errorCode = `<tng-media-player src="/media/does-not-exist.mp3" type="audio" (failed)="failure.set($event)" />`;
  protected readonly errorTs = `failure = signal<TngMediaFailure | null>(null);
// code: 'aborted' | 'network' | 'decode' | 'unsupported' (a 404 reports 'unsupported')
// every text is replaceable: [labels]="{ errorUnsupported: 'Este archivo no se puede reproducir.' }"`;
}
