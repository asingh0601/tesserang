import { afterNextRender, Component, signal } from '@angular/core';
import { TngCue, TngMediaFailure, TngMediaItem, TngMediaPlayer, TngMediaTime } from 'tesserang/media';
import { DemoBlock } from '../shared/demo-block';
import { makeToneWav, makeVideo, makeVtt } from '../shared/demo-media';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './media-player-page.en.json';

registerEn('media-player', en);

@Component({
  imports: [TngMediaPlayer, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'media-player.title' | t }}</h1>
    <p class="lead">{{ 'media-player.lead' | t }}</p>

    <web-demo [title]="'media-player.demos.audio' | t" [code]="audioCode" [ts]="audioTs">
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
        <p class="muted">{{ 'media-player.audio.preparing' | t }}</p>
      }
      <p class="muted" [tHtml]="'media-player.audio.lastEvent'" [tHtmlParams]="{ event: last() || ('media-player.audio.none' | t), time: time().currentTime.toFixed(1), duration: time().duration.toFixed(1) }"></p>
    </web-demo>

    <web-demo [title]="'media-player.demos.video' | t" [code]="videoCode" [ts]="videoTs">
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
        <p class="muted">{{ 'media-player.video.unsupported' | t }}</p>
      } @else {
        <p class="muted">{{ 'media-player.video.recording' | t }}</p>
      }
      <p class="muted" [tHtml]="'media-player.video.hint'"></p>
    </web-demo>

    <web-demo [title]="'media-player.demos.playlist' | t" [code]="playlistCode" [ts]="playlistTs">
      @if (items().length) {
        <tng-media-player type="audio" [playlist]="items()" [(index)]="current" [loopPlaylist]="true" />
        <p class="muted" [tHtml]="'media-player.playlistNote'" [tHtmlParams]="{ item: current() + 1 }"></p>
      }
    </web-demo>

    <web-demo [title]="'media-player.demos.errors' | t" [code]="errorCode" [ts]="errorTs">
      <tng-media-player src="/media/does-not-exist.mp3" type="audio" title="Missing file" (failed)="failure.set($event)" />
      <p class="muted" [tHtml]="'media-player.failure.reported'" [tHtmlParams]="{ code: failure()?.code ?? ('media-player.failure.none' | t) }"></p>
    </web-demo>

    <h2>{{ 'media-player.keyboard.heading' | t }}</h2>
    <p>{{ 'media-player.keyboard.intro' | t }}</p>
    <ul>
      <li [tHtml]="'media-player.keyboard.playPause'"></li>
      <li [tHtml]="'media-player.keyboard.seek'"></li>
      <li [tHtml]="'media-player.keyboard.jump'"></li>
      <li [tHtml]="'media-player.keyboard.volume'"></li>
      <li [tHtml]="'media-player.keyboard.view'"></li>
      <li [tHtml]="'media-player.keyboard.speed'"></li>
      <li [tHtml]="'media-player.keyboard.menu'"></li>
    </ul>

    <h2>{{ 'media-player.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'media-player.notes.autoplay'"></li>
      <li [tHtml]="'media-player.notes.controls'"></li>
      <li [tHtml]="'media-player.notes.captions'"></li>
      <li [tHtml]="'media-player.notes.waveform'"></li>
      <li [tHtml]="'media-player.notes.fullscreen'"></li>
      <li [tHtml]="'media-player.notes.mediaSession'"></li>
      <li>{{ 'media-player.notes.phone' | t }}</li>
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
  protected readonly last = signal('');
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
