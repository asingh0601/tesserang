# Media player

> Audio and video with captions, speed control and a waveform.

- Docs page: https://tesserang.dev/media-player
- Category: Media
- Selectors: `tng-media-player`
- Classes: `TngMediaPlayer`
- Import from: `tesserang/media`

## Overview

An audio and video player built on the native media element, with its own accessible controls: seek bar with buffered ranges, volume, speed, captions, chapters, a playlist, full screen, picture in picture and an optional waveform. Every demo below makes its own media in your browser, so the site ships no audio or video files.

## When to use

Use media player when you need this: audio and video with captions, speed control and a waveform.

## When not to use

If this is not quite what you need, look at: [File preview](https://tesserang.dev/components/file-preview.md) (preview images, PDFs, text and video from a URL or a File); [Lightbox](https://tesserang.dev/components/lightbox.md) (open images full screen with zoom, swipe, thumbnails and captions).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngMediaPlayer } from 'tesserang/media';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-media-player />
```

```ts
import { Component } from '@angular/core';
import { TngMediaPlayer } from 'tesserang/media';

@Component({
  selector: 'app-example',
  imports: [TngMediaPlayer],
  template: `
    <tng-media-player />
  `,
})
export class Example {}
```

## More examples

### Audio with a waveform

```html
<tng-media-player
  [src]="url"
  type="audio"
  title="Morning tone"
  artist="Generated in your browser"
  [waveform]="true"
  (played)="log('played')"
  (timeUpdate)="time.set($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngMediaPlayer, TngMediaTime } from 'tesserang/media';

@Component({ imports: [TngMediaPlayer], templateUrl: './demo.html' })
export class Demo {
  url = '/audio/morning.mp3';
  time = signal<TngMediaTime>({ currentTime: 0, duration: 0 });
  log(name: string) { console.log(name); }
}
// Instead of [waveform] you can pass precomputed peaks: [peaks]="peaks" (numbers from 0 to 1).
```

### Video with captions and chapters

```html
<tng-media-player
  src="/video/clip.webm"
  type="video"
  poster="/video/clip.jpg"
  [tracks]="[{ src: '/video/clip.en.vtt', label: 'English', lang: 'en', default: true }]"
  [cues]="cues"
  [chapters]="chapters"
  [captionStyle]="{ size: 'medium', background: 'box' }" />
```

```ts
import { TngCue, TngMediaPlayer, tngParseVtt } from 'tesserang/media';

cues: TngCue[] = [{ start: 6, end: 9, text: 'Inline cues work too.' }];
chapters = [{ time: 0, title: 'Start' }, { time: 4, title: 'Captions' }];

// the parser is public: const cues = tngParseVtt(await (await fetch(url)).text());
```

### Playlist

```html
<tng-media-player
  type="audio"
  [playlist]="items"
  [(index)]="current"
  [loopPlaylist]="true" />
```

```ts
items: TngMediaItem[] = [
  { src: '/audio/one.mp3', title: 'One', artist: 'Band', duration: 183 },
  { src: '/audio/two.mp3', title: 'Two', artist: 'Band', duration: 201 },
];
current = signal(0);
```

### Errors

```html
<tng-media-player src="/media/does-not-exist.mp3" type="audio" (failed)="failure.set($event)" />
```

```ts
failure = signal<TngMediaFailure | null>(null);
// code: 'aborted' | 'network' | 'decode' | 'unsupported' (a 404 reports 'unsupported')
// every text is replaceable: [labels]="{ errorUnsupported: 'Este archivo no se puede reproducir.' }"
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngMediaPlayer (`tng-media-player`)

Import: `import { TngMediaPlayer } from 'tesserang/media';`

A custom audio and video player around the native media element: seek bar with buffered ranges, volume, speed, captions (own WebVTT parser and overlay), chapters, loop, picture in picture, full screen, a playlist, the Media Session API and an optional waveform. Keyboard shortcuts work while focus is inside the player or the pointer rests on it: Space or K play and pause, arrows seek 5 s (Shift: 30 s), J and L seek 10 s, Home and End, digits 0 to 9 jump to tenths, Up and Down change the volume (focus only), M mute, F full screen, C captions, Shift+N and Shift+P next and previous, less-than and greater-than change the speed. `autoplay` starts muted so browsers allow it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string` | `''` | The file address (one file). Use `sources` for several formats of the same file, or `playlist` for several items. |
| `sources` | `TngMediaSource[]` | `[]` | Alternative formats of the same file; the browser plays the first it supports. |
| `type` | `'auto' \| 'audio' \| 'video'` | `'auto'` | `audio`, `video` or `auto` (decided from the MIME type or file extension; an unknown address is treated as video). |
| `title` | `string` | `''` | The title shown on the audio player, in the media session and as the name of the player. |
| `artist` | `string` | `''` | The artist or author shown on the audio player and in the media session. |
| `artwork` | `string` | `''` | A cover image address for audio. |
| `poster` | `string` | `''` | A poster image address shown before a video plays. |
| `preload` | `'none' \| 'metadata' \| 'auto'` | `'metadata'` | How much the browser loads before the user presses play. |
| `autoplay` | `boolean` | `false` | Starts playing as soon as possible; the player starts muted so browsers allow it (the user can unmute). |
| `loop` | `boolean` | `false` | Repeats the current item. The loop button changes it at run time. |
| `crossOrigin` | `'anonymous' \| 'use-credentials'` | `null` | The `crossorigin` attribute of the media element, for media from another origin that sends CORS headers. |
| `aspectRatio` | `string` | `'16 / 9'` | The width to height ratio of the video area, as a CSS ratio. |
| `tracks` | `TngMediaTrack[]` | `[]` | Captions files offered in the captions menu. |
| `cues` | `TngCue[]` | `[]` | Captions given inline as cue objects (shown as one more entry of the captions menu). |
| `captionStyle` | `TngCaptionStyle` | `{}` | Size and background of the captions text. |
| `chapters` | `TngMediaChapter[]` | `[]` | Chapters of the media; they appear as marks on the seek bar and in a menu. |
| `playlist` | `TngMediaItem[]` | `[]` | Several items played one after the other, with next and previous buttons and a list. |
| `showPlaylist` | `boolean` | `true` | Shows the playlist list under the player. |
| `loopPlaylist` | `boolean` | `false` | Starts again from the first item after the last one ends. |
| `waveform` | `boolean` | `false` | Decodes the audio file with Web Audio and shows a click-to-seek waveform (audio only; falls back to the plain bar on failure). |
| `peaks` | `number[]` | `[]` | Precomputed waveform peaks from 0 to 1; used instead of decoding the file. |
| `speeds` | `number[]` | `[0.5, 0.75, 1, 1.25, 1.5, 2]` | The playback speeds in the speed menu. |
| `mediaSession` | `boolean` | `true` | Publishes the title, artist and artwork to the system media controls (Media Session API) while playing. |
| `seekStep` | `number` | `5` | Seconds to seek with the arrow keys (Shift seeks six times as far). |
| `labels` | `Partial<TngMediaPlayerLabels>` | `{}` | Replaces any of the texts of the player (for translation). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(index)]` | `number` | `0` | The index of the current playlist item (two-way). |
| `[(volume)]` | `number` | `1` | The volume from 0 to 1 (two-way). |
| `[(muted)]` | `boolean` | `false` | Whether the sound is off (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(played)` | `void` | Emits when playback starts or resumes. |
| `(paused)` | `void` | Emits when playback is paused. |
| `(ended)` | `void` | Emits when the media has played to its end. |
| `(timeUpdate)` | `TngMediaTime` | Emits the position about every 250 ms while it changes. |
| `(failed)` | `TngMediaFailure` | Emits when the media cannot be loaded or played. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `play` | `(): void` | Starts or resumes playback. |
| `pause` | `(): void` | Pauses playback. |
| `toggle` | `(): void` | Plays when paused and pauses when playing. |
| `seek` | `(seconds: number): void` | Moves to a time in seconds (kept inside the media). |
| `next` | `(): void` | Goes to the next playlist item (and keeps playing). |
| `previous` | `(): void` | Restarts the item when it has played a few seconds, otherwise goes to the previous playlist item. |
| `toggleFullscreen` | `(): void` | Enters or leaves full screen (video); falls back to filling the page where the browser has no full screen API. |

## Accessibility and keyboard

- Shortcuts work while focus is inside the player, and also while the pointer rests on it (except the vertical arrows, which keep scrolling the page). They are ignored while you type in a field.
- `Space` or `K`: play or pause
- `Left` and `Right`: seek 5 seconds, with `Shift` 30 seconds; `J` and `L` seek 10 seconds
- `Home` and `End`: start and end; `0` to `9`: jump to that tenth of the length
- `Up` and `Down`: volume (when focused); `M`: mute
- `F`: full screen (video); `C`: captions on or off
- `<` and `>`: slower and faster; `Shift`+`N` and `Shift`+`P`: next and previous item
- In a menu: arrows, `Home`, `End`, `Enter`, `Esc` (focus returns to the button)
- **Video controls** hide after a moment of stillness while playing and always show while a control has keyboard focus or a menu is open.
- TngMediaPlayer: Keyboard shortcuts work while focus is inside the player or the pointer rests on it: Space or K play and pause, arrows seek 5 s (Shift: 30 s), J and L seek 10 s, Home and End, digits 0 to 9 jump to tenths, Up and Down change the volume (focus only), M mute, F full screen, C captions, Shift+N and Shift+P next and previous, less-than and greater-than change the speed.

## Related

- [File preview](https://tesserang.dev/components/file-preview.md): Preview images, PDFs, text and video from a URL or a File.
- [Lightbox](https://tesserang.dev/components/lightbox.md): Open images full screen with zoom, swipe, thumbnails and captions.

---

Source of truth: https://tesserang.dev/media-player (this file is generated by `tools/gen-llm.mjs`).
