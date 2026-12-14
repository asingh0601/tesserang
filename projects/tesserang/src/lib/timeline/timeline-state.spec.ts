import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TngTimeline, TngTimelineEvent } from './timeline';

@Component({
  imports: [TngTimeline],
  template: `<tng-timeline [value]="events" />`,
})
class Host {
  events: TngTimelineEvent[] = [
    { title: 'Filed', state: 'done' },
    { title: 'Review', state: 'current' },
    { title: 'Decision', state: 'upcoming' },
    { title: 'Plain' },
  ];
}

describe('TngTimeline state', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return Array.from((f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.tng-timeline__event'));
  }

  it('done and upcoming add their classes', async () => {
    const li = await render();
    expect(li[0].classList.contains('tng-timeline__event--done')).toBe(true);
    expect(li[2].classList.contains('tng-timeline__event--upcoming')).toBe(true);
    expect(li[2].querySelector('.tng-timeline__marker--upcoming')).not.toBeNull();
  });

  it('state current behaves like current: true (class, marker, aria-current)', async () => {
    const li = await render();
    expect(li[1].classList.contains('tng-timeline__event--current')).toBe(true);
    expect(li[1].getAttribute('aria-current')).toBe('step');
    expect(li[1].querySelector('.tng-timeline__marker--current')).not.toBeNull();
  });

  it('an event without a state has none of the state classes and no aria-current', async () => {
    const li = await render();
    expect(li[3].className).toBe('tng-timeline__event');
    expect(li[3].getAttribute('aria-current')).toBeNull();
    expect(li[0].getAttribute('aria-current')).toBeNull();
  });
});
