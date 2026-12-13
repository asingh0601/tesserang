import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMediaPlayer } from './media-player';
import {
  tngActiveCues,
  tngChapterAt,
  tngDownsamplePeaks,
  tngFormatMediaTime,
  tngMediaKind,
  tngParseTimestamp,
  tngParseVtt,
  tngPlaylistStep,
  tngPreviousAction,
  tngSeekBy,
  tngSeekDigit,
  tngSeekForKey,
  tngTimeFromPointer,
} from './media-player-utils';

describe('tngParseVtt', () => {
  const vtt = `﻿WEBVTT - sample

NOTE this is a comment
spanning two lines

STYLE
::cue { color: red }

intro
00:00:01.000 --> 00:00:03.500 align:start position:10%
Hello <i>there</i> &amp; welcome
second line

2
01:02.250 --> 01:04.000
Short form

00:05.000 --> 00:04.000
Ends before it starts

00:09,000 --> 00:10,000
SRT comma
`;

  it('reads cues, ids, settings, markup and entities', () => {
    const cues = tngParseVtt(vtt);
    expect(cues.length).toBe(3);
    expect(cues[0]).toEqual({ start: 1, end: 3.5, text: 'Hello there & welcome\nsecond line', id: 'intro' });
    expect(cues[1].start).toBeCloseTo(9);
    expect(cues[2].start).toBeCloseTo(62.25);
    expect(cues[2].id).toBeUndefined();
  });

  it('handles CRLF line endings and empty input', () => {
    expect(tngParseVtt('WEBVTT\r\n\r\n00:01.000 --> 00:02.000\r\nHi\r\n').map((c) => c.text)).toEqual(['Hi']);
    expect(tngParseVtt('')).toEqual([]);
    expect(tngParseVtt('garbage without cues')).toEqual([]);
  });

  it('parses timestamps', () => {
    expect(tngParseTimestamp('01:02:03.5')).toBeCloseTo(3723.5);
    expect(tngParseTimestamp('02:03')).toBe(123);
    expect(Number.isNaN(tngParseTimestamp('nope'))).toBe(true);
  });

  it('finds the cues active at a time (end exclusive)', () => {
    const cues = tngParseVtt(vtt);
    expect(tngActiveCues(cues, 1).length).toBe(1);
    expect(tngActiveCues(cues, 3.5).length).toBe(0);
    expect(tngActiveCues(cues, 62.5).length).toBe(1);
  });
});

describe('time formatting and seek maths', () => {
  it('formats times', () => {
    expect(tngFormatMediaTime(0)).toBe('0:00');
    expect(tngFormatMediaTime(65.9)).toBe('1:05');
    expect(tngFormatMediaTime(3723)).toBe('1:02:03');
    expect(tngFormatMediaTime(59, true)).toBe('0:00:59');
    expect(tngFormatMediaTime(NaN)).toBe('0:00');
    expect(tngFormatMediaTime(-4)).toBe('0:00');
  });

  it('keeps seeks inside the media', () => {
    expect(tngSeekBy(10, 5, 100)).toBe(15);
    expect(tngSeekBy(2, -5, 100)).toBe(0);
    expect(tngSeekBy(98, 5, 100)).toBe(100);
    expect(tngSeekBy(10, 5, NaN)).toBe(15);
  });

  it('maps keys to times', () => {
    expect(tngSeekForKey('ArrowRight', false, 10, 100)).toBe(15);
    expect(tngSeekForKey('ArrowLeft', true, 40, 100)).toBe(10);
    expect(tngSeekForKey('Home', false, 40, 100)).toBe(0);
    expect(tngSeekForKey('End', false, 40, 100)).toBe(100);
    expect(tngSeekForKey('5', false, 0, 200)).toBe(100);
    expect(tngSeekForKey('x', false, 0, 200)).toBeNull();
    expect(tngSeekDigit(9, 100)).toBe(90);
    expect(tngSeekDigit(3, 0)).toBe(0);
  });

  it('turns a pointer position into a time', () => {
    expect(tngTimeFromPointer(150, 100, 200, 60)).toBe(15);
    expect(tngTimeFromPointer(50, 100, 200, 60)).toBe(0);
    expect(tngTimeFromPointer(900, 100, 200, 60)).toBe(60);
    expect(tngTimeFromPointer(150, 100, 200, 60, true)).toBe(45);
    expect(tngTimeFromPointer(150, 100, 0, 60)).toBe(0);
  });

  it('finds the chapter at a time', () => {
    const ch = [{ time: 0 }, { time: 30 }, { time: 90 }];
    expect(tngChapterAt(ch, 0)).toBe(0);
    expect(tngChapterAt(ch, 45)).toBe(1);
    expect(tngChapterAt(ch, 500)).toBe(2);
    expect(tngChapterAt([], 5)).toBe(-1);
  });
});

describe('playlist logic', () => {
  it('steps forwards and backwards with and without wrapping', () => {
    expect(tngPlaylistStep(0, 3, 1, false)).toBe(1);
    expect(tngPlaylistStep(2, 3, 1, false)).toBe(-1);
    expect(tngPlaylistStep(2, 3, 1, true)).toBe(0);
    expect(tngPlaylistStep(0, 3, -1, false)).toBe(-1);
    expect(tngPlaylistStep(0, 3, -1, true)).toBe(2);
    expect(tngPlaylistStep(0, 1, 1, true)).toBe(-1);
    expect(tngPlaylistStep(0, 0, 1, true)).toBe(-1);
  });

  it('restarts on Previous after a few seconds', () => {
    expect(tngPreviousAction(10, 2, 5, false)).toEqual({ restart: true, index: 2 });
    expect(tngPreviousAction(1, 2, 5, false)).toEqual({ restart: false, index: 1 });
    expect(tngPreviousAction(1, 0, 5, false)).toEqual({ restart: true, index: 0 });
    expect(tngPreviousAction(1, 0, 5, true)).toEqual({ restart: false, index: 4 });
  });
});

describe('waveform peaks and media kind', () => {
  it('downsamples to the requested number of normalised bars', () => {
    const samples = new Float32Array(1000).map((_, i) => (i === 500 ? -0.5 : i % 2 ? 0.1 : -0.1));
    const peaks = tngDownsamplePeaks(samples, 10);
    expect(peaks.length).toBe(10);
    expect(Math.max(...peaks)).toBe(1);
    expect(peaks[5]).toBe(1);
    expect(peaks[0]).toBeCloseTo(0.2);
    expect(tngDownsamplePeaks([], 4)).toEqual([0, 0, 0, 0]);
  });

  it('decides audio or video', () => {
    expect(tngMediaKind('auto', 'a/b/song.mp3')).toBe('audio');
    expect(tngMediaKind('auto', 'clip.webm?x=1')).toBe('video');
    expect(tngMediaKind('auto', undefined, [{ src: 'blob:x', type: 'audio/wav' }])).toBe('audio');
    expect(tngMediaKind('auto', 'data:audio/wav;base64,AAAA')).toBe('audio');
    expect(tngMediaKind('video', 'song.mp3')).toBe('video');
    expect(tngMediaKind('auto', 'blob:unknown')).toBe('video');
  });
});

@Component({
  imports: [TngMediaPlayer],
  template: `<tng-media-player type="audio" title="Morning tone" artist="Test" [src]="src" />
    <tng-media-player type="video" [src]="src" [playlist]="list" />`,
})
class Host {
  src = 'tone.wav';
  list = [
    { src: 'a.mp4', title: 'First', duration: 61 },
    { src: 'b.mp4', title: 'Second', duration: 125 },
  ];
}

describe('TngMediaPlayer', () => {
  it('renders an accessible audio player and a video playlist', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const players = root.querySelectorAll('tng-media-player');
    expect(players[0].querySelector('audio')).toBeTruthy();
    expect(players[0].querySelector('[role="slider"][aria-label="Seek"]')).toBeTruthy();
    expect(players[0].querySelector('button[aria-label="Play"]')).toBeTruthy();
    expect(players[0].querySelector('.tng-mp__title')?.textContent).toContain('Morning tone');
    expect(players[1].querySelector('video')).toBeTruthy();
    expect(players[1].querySelectorAll('.tng-mp__entry').length).toBe(2);
    expect(players[1].querySelector('.tng-mp__entry.is-current')?.textContent).toContain('First');
    expect(players[1].querySelector('button[aria-label="Next"]')).toBeTruthy();
  });
});
