import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngActivityFeed } from '../activity-feed/activity-feed';
import { TngBreadcrumb } from '../breadcrumb/breadcrumb';
import { TngDiffViewer } from '../diff-viewer/diff-viewer';
import { TngEmptyState, TngResult } from '../empty-state/empty-state';
import { TngHighlightText } from '../highlight/highlight';
import { TngPricingTable } from '../pricing-table/pricing-table';
import { TngQrCode } from '../qr-code/qr-code';
import { TngGauge } from '../sparkline/gauge';
import { TngSparkline } from '../sparkline/sparkline';
import { TngStat } from '../stat/stat';
import { TngStatusBanner } from '../status-banner/status-banner';
import { TngTimeline } from '../timeline/timeline';
import { TngWhatsNew } from '../whats-new/whats-new';
import { TngCookieConsent } from '../cookie-consent/cookie-consent';

import { TngKanban } from '../kanban/kanban';
import { TngScheduler } from 'tesserang/planning';
import { TngCommandPalette } from '../command-palette/command-palette';
import { TngSplitButton } from '../split-button/split-button';
import { TngTimePicker } from '../time-picker/time-picker';
import { TngMention } from '../mention/mention';
import { TngSignaturePad } from '../signature-pad/signature-pad';
import { TngWindow } from '../window/window';
import { TngTour } from '../tour/tour';

const XSS = '<img src=x onerror=alert(1)>"><svg onload=alert(1)> {{7*7}} __proto__ javascript:alert(1)';
const LONG = 'x'.repeat(10000);

interface Case {
  name: string;
  cmp: Type<unknown>;
  base?: Record<string, unknown>;
  /** Each entry is a set of inputs applied one after the other to the same instance. */
  rounds: Record<string, unknown>[];
}

const cases: Case[] = [
  {
    name: 'pricing-table',
    cmp: TngPricingTable,
    rounds: [
      { plans: null },
      { plans: [{ id: 'a', name: XSS, price: { monthly: NaN, yearly: Infinity }, currency: 'ZZZ', features: [{ text: XSS, included: true }] }] },
      { plans: [{ id: 'a', name: LONG, price: { monthly: -1, yearly: 1e308 }, currency: '', features: null }] },
      { plans: [{ id: 'a' }, { id: 'a' }] },
      { plans: [] },
    ],
  },
  {
    name: 'activity-feed',
    cmp: TngActivityFeed,
    rounds: [
      { items: null },
      { items: [{ id: 1, actor: XSS, action: XSS, target: XSS, detail: XSS, time: 'not a date' }] },
      { items: [{ id: 1, actor: LONG, action: 'x', time: NaN }, { id: 1, actor: 'dup', action: 'x', time: new Date() }], limit: -5 },
      { items: [], limit: 'abc' },
    ],
  },
  {
    name: 'timeline',
    cmp: TngTimeline,
    rounds: [
      { value: null },
      { value: [{ title: XSS, date: XSS, description: XSS, color: 'red;} body{display:none', marker: XSS }] },
      { value: [null, {}, { title: LONG }] },
      { value: [], layout: 'horizontal', align: 'alternate' },
    ],
  },
  {
    name: 'status-banner',
    cmp: TngStatusBanner,
    rounds: [
      { title: XSS, severity: XSS, until: 'garbage' },
      { until: NaN, storageKey: '', id: '', version: null },
      { title: LONG, until: new Date(Date.now() + 5000), dismissible: true },
      { until: new Date(Date.now() - 5000), endedText: 'Over' },
    ],
  },
  {
    name: 'whats-new',
    cmp: TngWhatsNew,
    rounds: [
      { entries: null },
      { entries: [{ id: 'a', title: XSS, description: XSS, date: 'garbage', tag: XSS, image: 'javascript:alert(1)', link: 'javascript:alert(1)' }], open: true },
      { entries: [{ id: 'a', title: 'x', description: 'x', date: NaN, tag: 'new' }, { id: 'a', title: 'dup', description: 'x', date: new Date(), tag: 'new' }], open: true },
      { entries: [], open: false },
    ],
  },
  {
    name: 'breadcrumb',
    cmp: TngBreadcrumb,
    base: { items: [] },
    rounds: [
      { items: [{ label: XSS, link: 'javascript:alert(1)' }, { label: LONG }, { label: '' }], maxItems: 1 },
      { items: [{ label: 'a' }, { label: 'b' }, { label: 'c' }], maxItems: -3 },
      { items: [{ label: 'a' }, { label: 'b' }, { label: 'c' }], maxItems: NaN },
      { items: [{ label: 'a' }, { label: 'b' }, { label: 'c' }], maxItems: 0 },
    ],
  },
  {
    name: 'stat',
    cmp: TngStat,
    base: { label: 'L', value: 1 },
    rounds: [
      { label: XSS, value: XSS, change: XSS, sparkline: [1, NaN, null, undefined, Infinity, -1e308] },
      { value: NaN, delta: NaN, sparkline: null },
      { value: LONG, delta: 1e21, sparkline: [] },
      { sparkline: [5], delta: null, trend: XSS },
    ],
  },
  {
    name: 'sparkline',
    cmp: TngSparkline,
    rounds: [
      { data: null },
      { data: [1, NaN, null, undefined, Infinity, { x: 1, y: NaN }, 'a'] },
      { data: [3, 3, 3], type: 'bar', smooth: true, min: 5, max: 1 },
      { data: [1, 2, 3], width: 0, height: -10, strokeWidth: NaN, stroke: 'red;} *{display:none', tone: XSS },
      { data: Array.from({ length: 5000 }, (_, i) => Math.sin(i)), showMinMax: true },
    ],
  },
  {
    name: 'gauge',
    cmp: TngGauge,
    rounds: [
      { value: NaN },
      { value: 1e308, min: 10, max: 10 },
      { value: -5, thresholds: null },
      { value: 50, label: XSS, unit: XSS, size: 0, thickness: -4, showTicks: true, tickCount: -1 },
      { value: 50, tickCount: 100000, size: 'abc' },
    ],
  },
  {
    name: 'qr-code',
    cmp: TngQrCode,
    rounds: [
      { value: '' },
      { value: XSS },
      { value: LONG },
      { value: 'x'.repeat(100000) },
      { value: 'مرحبا \u{1F600}', size: 0, margin: -3, minVersion: 99, logo: 'javascript:alert(1)', foreground: 'red;}x{' },
      { value: null },
    ],
  },
  {
    name: 'diff-viewer',
    cmp: TngDiffViewer,
    rounds: [
      { original: null, modified: undefined },
      { original: XSS, modified: XSS + 'b' },
      { original: LONG, modified: LONG + 'y', mode: 'inline' },
      { original: Array.from({ length: 3000 }, (_, i) => 'line ' + i), modified: Array.from({ length: 3000 }, (_, i) => 'line ' + (i % 7 ? i : -i)), maxLines: 10, pageSize: 0 },
      { original: 42, modified: ['a', null, 3] },
    ],
  },
  {
    name: 'highlight-text',
    cmp: TngHighlightText,
    rounds: [
      { text: XSS, query: '<img' },
      { text: 'a.b*c(d', query: '.*(' },
      { text: null, query: null },
      { text: LONG, query: ['x', '', null, 'xx'] },
      { text: 'ünï', query: 'u', diacriticSensitive: false },
      { text: 'a', query: 5 },
    ],
  },
  {
    name: 'kanban',
    cmp: TngKanban,
    rounds: [
      { columns: null },
      { columns: [{ id: 'a', title: XSS, cards: null }, { id: 'a', title: LONG, cards: [null, undefined, 5, XSS, { id: 1, title: XSS }, { id: 1, title: 'dup' }] }] },
      { columns: [{ id: 'b', title: 'x', cards: Array.from({ length: 2000 }, (_, i) => ({ id: i, title: 'Card ' + i })), limit: -1 }] },
      { columns: [], disabled: true, showAdd: true },
    ],
  },
  {
    name: 'scheduler',
    cmp: TngScheduler,
    rounds: [
      { events: null },
      { events: [{ id: 1, title: XSS, start: 'garbage', end: NaN }, { id: 2, title: LONG, start: new Date(), end: new Date(Date.now() - 1e9) }, null] },
      { date: new Date('invalid'), view: 'week' },
      { date: new Date(), view: 'day', hourStart: 20, hourEnd: 3, slotMinutes: 0 },
      { view: 'agenda', events: Array.from({ length: 2000 }, (_, i) => ({ id: i, title: 'E' + i, start: new Date(2026, 0, 1 + (i % 28), 9), end: new Date(2026, 0, 1 + (i % 28), 10) })) },
      { view: XSS, firstDayOfWeek: 99, views: [] },
    ],
  },
  {
    name: 'command-palette',
    cmp: TngCommandPalette,
    rounds: [
      { commands: null, open: true },
      { commands: [{ id: 'a', label: XSS, group: XSS, keywords: null, shortcut: XSS }, { id: 'a', label: LONG }, null, {}], open: true },
      { commands: Array.from({ length: 3000 }, (_, i) => ({ id: 'c' + i, label: 'Command ' + i })), open: true, maxRecent: -1 },
      { shortcut: '', open: false },
    ],
  },
  { name: 'split-button', cmp: TngSplitButton, rounds: [{ label: XSS, items: null }, { items: [{ label: XSS }, null, {}, { label: 'x', command: 5 }] }] },
  { name: 'time-picker', cmp: TngTimePicker, rounds: [{ min: 'garbage', max: new Date('invalid'), stepMinute: 0 }, { hourFormat: 99, stepHour: -2, showSeconds: true, stepSecond: 1e9 }] },
  {
    name: 'mention',
    cmp: TngMention,
    rounds: [{ suggestions: null }, { suggestions: [XSS, null, 5, { name: XSS }, { name: 'a' }], triggers: [XSS, '', '@'] }, { suggestions: Array.from({ length: 5000 }, (_, i) => 'user' + i), maxItems: -1 }, { field: '__proto__', suggestions: [{ __proto__: null, name: 'x' }] }],
  },
  { name: 'signature-pad', cmp: TngSignaturePad, rounds: [{ width: 0, height: 0 }, { width: 'abc', height: NaN, penWidth: -1, backgroundColor: XSS }, { width: null, height: 1e6 }] },
  { name: 'window', cmp: TngWindow, rounds: [{ open: true, header: XSS, size: null, position: { x: NaN, y: Infinity } }, { size: { width: -5, height: 1e9 }, minWidth: 1e9 }, { open: false }] },
  {
    name: 'tour',
    cmp: TngTour,
    rounds: [
      { steps: null, open: true },
      { steps: [{ title: XSS, content: XSS, target: '<<<>>>' }, { title: 'x', target: 'a[href=' }, null, {}], open: true, step: 99 },
      { steps: [{ title: 'only' }], open: true, step: -4 },
      { steps: [], open: true },
    ],
  },
  { name: 'empty-state', cmp: TngEmptyState, rounds: [{ title: XSS, description: XSS, illustration: XSS }, { title: LONG, illustration: null }] },
  { name: 'result', cmp: TngResult, rounds: [{ status: XSS, title: XSS, subtitle: LONG }, { status: 'success' }] },
];

describe('hostile inputs', () => {
  for (const c of cases) {
    it(`${c.name} renders every round without throwing or creating script-like markup`, async () => {
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const f = TestBed.createComponent(c.cmp);
      for (const [k, v] of Object.entries(c.base ?? {})) f.componentRef.setInput(k, v);
      f.detectChanges();
      for (const round of c.rounds) {
        const t0 = performance.now();
        for (const [k, v] of Object.entries(round)) f.componentRef.setInput(k, v);
        f.detectChanges();
        await f.whenStable();
        f.detectChanges();
        const el = f.nativeElement as HTMLElement;
        if (performance.now() - t0 > 500) console.log('SLOW', c.name, Math.round(performance.now() - t0), JSON.stringify(round).slice(0, 60));
        expect(el.querySelector('script, img[onerror], [onload], [onerror]')).toBeNull();
        expect(el.querySelector('img[src="x"]')).toBeNull();
        for (const a of Array.from(el.querySelectorAll('a[href]'))) {
          expect(a.getAttribute('href')).not.toMatch(/^\s*javascript:/i);
        }
        for (const i of Array.from(el.querySelectorAll('img[src]'))) {
          expect(i.getAttribute('src')).not.toMatch(/^\s*javascript:/i);
        }
      }
      f.destroy();
      expect(document.body.querySelectorAll('[role=dialog], [class*=__mask], [class*=backdrop]').length).toBe(0);
      expect(document.body.style.overflow).toBe('');
      expect(document.querySelectorAll('[inert]').length).toBe(0);
    }, 30000);
  }

  for (const [name, cmp, inputs] of [
    ['status-banner', TngStatusBanner, { dismissible: true, title: 'Maintenance' }],
    ['whats-new', TngWhatsNew, { entries: [{ id: 'a', title: 'T', description: 'D', date: new Date(), tag: 'new' }], open: true }],
    ['cookie-consent', TngCookieConsent, {}],
  ] as [string, Type<unknown>, Record<string, unknown>][]) {
    it(`${name} works when storage throws or holds garbage`, async () => {
      const spies = [
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
          throw new Error('denied');
        }),
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
          throw new Error('quota');
        }),
      ];
      try {
        const f = TestBed.createComponent(cmp);
        for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
        f.detectChanges();
        await f.whenStable();
        f.detectChanges();
        f.nativeElement.querySelectorAll('button').forEach((b: HTMLButtonElement) => b.click());
        f.detectChanges();
        f.destroy();
      } finally {
        spies.forEach((s) => s.mockRestore());
      }
      for (const raw of ['{', 'null', '[1,2]', '"x"', '{"seen":5}', '{"__proto__":{"x":1}}']) {
        localStorage.setItem('tng-status-banner', raw);
        localStorage.setItem('tng-whats-new', raw);
        localStorage.setItem('tng-consent', raw);
        const f = TestBed.createComponent(cmp);
        for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
        f.detectChanges();
        await f.whenStable();
        f.destroy();
      }
      localStorage.clear();
    });
  }
});
