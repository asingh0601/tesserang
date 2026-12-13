import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngMention, TngMentionSearch, TngMentionSelection } from './mention';

@Component({
  imports: [TngMention, FormsModule],
  template: `
    <tng-mention
      [(ngModel)]="text"
      [suggestions]="people()"
      [triggers]="triggers"
      field="name"
      [maxItems]="3"
      (searchChange)="searches.push($event)"
      (mentionSelected)="picked.push($event)"
    />
  `,
})
class Host {
  text = '';
  people = signal([{ name: 'Ada Lovelace' }, { name: 'Alan Turing' }, { name: 'Grace Hopper' }, { name: 'Linus Torvalds' }]);
  tags = ['angular', 'accessibility', 'testing'];
  triggers: (string | { char: string; suggestions?: unknown[] })[] = ['@', { char: '#', suggestions: this.tags }];
  searches: TngMentionSearch[] = [];
  picked: TngMentionSelection[] = [];
  mention = viewChild.required(TngMention);
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  const ta = (f.nativeElement as HTMLElement).querySelector('textarea') as HTMLTextAreaElement;
  const type = async (text: string) => {
    ta.value = text;
    ta.setSelectionRange(text.length, text.length);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const options = () => Array.from(document.querySelectorAll('.tng-mention__panel [role="option"]')).map((o) => o.textContent?.trim());
  const key = (k: string) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    ta.dispatchEvent(e);
    f.detectChanges();
    return e;
  };
  return { f, ta, type, options, key };
}

describe('tng-mention', () => {
  afterEach(() => document.querySelectorAll('.tng-overlay-pane').forEach((n) => n.remove()));

  it('opens at a word start, filters and caps the list', async () => {
    const { f, ta, type, options } = await setup();
    await type('Hello @');
    expect(options()).toEqual(['Ada Lovelace', 'Alan Turing', 'Grace Hopper']); // maxItems 3
    expect(ta.getAttribute('aria-expanded')).toBe('true');
    await type('Hello @al');
    expect(options()).toEqual(['Alan Turing', 'Linus Torvalds']); // starts-with first, then contains
    expect(f.componentInstance.searches.at(-1)).toEqual({ trigger: '@', query: 'al' });
  });

  it('does not open in the middle of a word (an e-mail address)', async () => {
    const { type, options, ta } = await setup();
    await type('mail me at ada@lov');
    expect(options()).toEqual([]);
    expect(ta.getAttribute('aria-expanded')).toBe('false');
  });

  it('uses the suggestions of the trigger typed', async () => {
    const { type, options } = await setup();
    await type('#a');
    expect(options()).toEqual(['angular', 'accessibility']);
  });

  it('ArrowDown then Enter inserts the choice with its trigger and a space', async () => {
    const { f, ta, type, key, options } = await setup();
    await type('Hi @al');
    expect(options()[0]).toBe('Alan Turing');
    key('ArrowDown');
    expect(ta.getAttribute('aria-activedescendant')).toBe(document.querySelectorAll('.tng-mention__panel [role="option"]')[1].id);
    key('ArrowUp');
    key('ArrowUp');
    expect(ta.getAttribute('aria-activedescendant')).toBe(document.querySelectorAll('.tng-mention__panel [role="option"]')[1].id); // wraps
    const e = key('Enter');
    expect(e.defaultPrevented).toBe(true);
    await f.whenStable();
    expect(ta.value).toBe('Hi @Linus Torvalds ');
    expect(f.componentInstance.text).toBe('Hi @Linus Torvalds ');
    expect(ta.selectionStart).toBe(ta.value.length);
    expect(f.componentInstance.picked.length).toBe(1);
    expect(f.componentInstance.picked[0].label).toBe('Linus Torvalds');
    expect(options()).toEqual([]);
  });

  it('Tab inserts, Escape closes without inserting and stays closed for that word', async () => {
    const { f, ta, type, key, options } = await setup();
    await type('@gr');
    key('Tab');
    expect(ta.value).toBe('@Grace Hopper ');
    await type('@li');
    expect(options()).toEqual(['Linus Torvalds']);
    key('Escape');
    expect(options()).toEqual([]);
    await type('@lin');
    expect(options()).toEqual([]);
    expect(f.componentInstance.text).toBe('@lin');
  });

  it('finds the mentions in the text', async () => {
    const { f, type, key } = await setup();
    await type('cc @gr');
    key('Enter');
    await type('cc @Grace Hopper and #ang');
    key('Enter');
    f.detectChanges();
    const list = f.componentInstance.mention().mentions();
    expect(list.map((m) => `${m.trigger}${m.label}`)).toEqual(['@Grace Hopper', '#angular']);
    expect(list[0].start).toBe(3);
    expect(list[0].end).toBe(16);
    // a partial name is not a mention
    await type('cc @Grace Hop');
    expect(f.componentInstance.mention().mentions()).toEqual([]);
  });

  it('async suggestions: opens once they arrive and keeps the typed query', async () => {
    const { f, type, options } = await setup();
    f.componentInstance.people.set([]);
    f.detectChanges();
    await type('@z');
    expect(options()).toEqual([]);
    f.componentInstance.people.set([{ name: 'Zed Shaw' }]);
    f.detectChanges();
    await f.whenStable();
    await Promise.resolve();
    f.detectChanges();
    expect(options()).toEqual(['Zed Shaw']);
  });

  it('is disabled through the forms API', async () => {
    const { f, ta } = await setup();
    f.componentInstance.mention().setDisabledState(true);
    f.detectChanges();
    expect(ta.disabled).toBe(true);
  });
});
