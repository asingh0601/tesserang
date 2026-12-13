import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { TngAutosaveIndicator } from './autosave-indicator';
import { TngFormWizard, TngWizardStep } from './form-wizard';
import {
  TngWizardDraft,
  TngWizardStore,
  tngWizardCanGo,
  tngWizardFirstInvalid,
  tngWizardFormatTime,
  tngWizardIsSensitiveKey,
  tngWizardLocalStore,
  tngWizardReadDraft,
  tngWizardStatusOf,
  tngWizardStepValid,
  tngWizardStrip,
} from './form-wizard-logic';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('wizard logic', () => {
  it('strips sensitive and excluded keys at any depth', () => {
    const out = tngWizardStrip({ name: 'Ann', password: 'x', nested: { Token: 't', ok: 1, list: [{ cvv: '123', n: 2 }] }, note: 'keep', ssn: '1' }, ['note']);
    expect(out).toEqual({ name: 'Ann', nested: { ok: 1, list: [{ n: 2 }] } });
  });

  it('survives cycles, functions, dates and class instances', () => {
    const a: Record<string, unknown> = { n: 1, f: () => 1, d: new Date(0) };
    a['self'] = a;
    class Foo {
      x = 1;
    }
    const out = tngWizardStrip({ a, foo: new Foo() }) as Record<string, any>;
    expect(out['a'].n).toBe(1);
    expect(out['a'].self).toBeUndefined();
    expect(out['a'].f).toBeUndefined();
    expect(out['a'].d).toBe('1970-01-01T00:00:00.000Z');
    expect(out['foo']).toBeUndefined();
  });

  it('stops at a great depth instead of overflowing the stack', () => {
    let deep: any = { v: 1 };
    for (let i = 0; i < 5000; i++) deep = { child: deep };
    expect(() => tngWizardStrip(deep)).not.toThrow();
  });

  it('recognises sensitive key names', () => {
    for (const k of ['password', 'userPassword', 'confirm_password', 'apiToken', 'CVV', 'secretKey', 'pin', 'ssn']) expect(tngWizardIsSensitiveKey(k)).toBe(true);
    for (const k of ['name', 'email', 'pinned', 'city']) expect(tngWizardIsSensitiveKey(k)).toBe(false);
    expect(tngWizardIsSensitiveKey('Note', ['note'])).toBe(true);
  });

  it('judges step validity from booleans, functions and forms', () => {
    expect(tngWizardStepValid(true)).toBe(true);
    expect(tngWizardStepValid(false)).toBe(false);
    expect(tngWizardStepValid(undefined)).toBe(true);
    expect(tngWizardStepValid(() => false)).toBe(false);
    expect(
      tngWizardStepValid(() => {
        throw new Error('boom');
      }),
    ).toBe(false);
    const g = new FormGroup({ a: new FormControl('', Validators.required) });
    expect(tngWizardStepValid(g)).toBe(false);
    g.setValue({ a: 'x' });
    expect(tngWizardStepValid(g)).toBe(true);
    g.disable();
    expect(tngWizardStepValid(g)).toBe(true);
  });

  it('decides which steps can be reached and how they look', () => {
    const valid = [true, false, true, true];
    const optional = [false, false, false, false];
    expect(tngWizardFirstInvalid(valid, optional)).toBe(1);
    expect(tngWizardFirstInvalid(valid, [false, true, false, false])).toBe(-1);
    const visited = new Set([0, 1, 2]);
    expect(tngWizardCanGo(0, 2, visited, valid, optional, false)).toBe(true);
    expect(tngWizardCanGo(3, 1, visited, valid, optional, true)).toBe(false);
    expect(tngWizardCanGo(2, 0, visited, valid, optional, true)).toBe(false);
    expect(tngWizardCanGo(2, 0, visited, [true, true, true, true], optional, true)).toBe(true);
    expect(tngWizardCanGo(2, 0, visited, [true, true, true, true], optional, false)).toBe(false);
    expect(tngWizardCanGo(-1, 0, visited, valid, optional, true)).toBe(false);
    expect(tngWizardCanGo(1.5, 0, visited, valid, optional, true)).toBe(false);
    expect(tngWizardStatusOf(0, 1, visited, valid)).toBe('complete');
    expect(tngWizardStatusOf(1, 1, visited, valid)).toBe('current');
    expect(tngWizardStatusOf(2, 1, new Set([0, 1]), valid)).toBe('upcoming');
    expect(tngWizardStatusOf(1, 2, visited, valid)).toBe('invalid');
  });

  it('reads drafts defensively and migrates other versions', () => {
    const good: TngWizardDraft = { v: 2, savedAt: 5, step: 1, data: { a: 1 } };
    expect(tngWizardReadDraft(good, 2)).toEqual(good);
    for (const bad of [null, undefined, 'x', 5, [], {}, { v: 'a', data: 1 }, { v: 2 }, { v: NaN, data: 1 }]) expect(tngWizardReadDraft(bad, 2)).toBeNull();
    expect(tngWizardReadDraft({ ...good, v: 1 }, 2)).toBeNull();
    expect(tngWizardReadDraft({ ...good, v: 1 }, 2, (d, from) => ({ ...(d as object), from }))?.data).toEqual({ a: 1, from: 1 });
    expect(
      tngWizardReadDraft({ ...good, v: 1 }, 2, () => {
        throw new Error('x');
      }),
    ).toBeNull();
    expect(tngWizardReadDraft({ ...good, v: 1 }, 2, () => undefined)).toBeNull();
    expect(tngWizardReadDraft({ v: 2, data: 1, step: -3, savedAt: 'x' }, 2)).toEqual({ v: 2, savedAt: 0, step: 0, data: 1 });
  });

  it('formats the saved time and tolerates junk', () => {
    expect(tngWizardFormatTime(new Date(2024, 0, 1, 9, 5), 'en-GB')).toBe('09:05');
    expect(tngWizardFormatTime(null)).toBe('');
    expect(tngWizardFormatTime(NaN)).toBe('');
  });

  it('local store never throws on read and reports a blocked write', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    const s = tngWizardLocalStore(broken);
    expect(s.get('k')).toBeNull();
    expect(() => s.set('k', { v: 1, savedAt: 1, step: 0, data: 1 })).toThrow();
    expect(() => s.remove!('k')).not.toThrow();
    const mem = new Map<string, string>();
    const ok = tngWizardLocalStore({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) });
    expect(ok.get('k')).toBeNull();
    mem.set('k', '{not json');
    expect(ok.get('k')).toBeNull();
    ok.set('k', { v: 1, savedAt: 1, step: 0, data: 1 });
    expect((ok.get('k') as TngWizardDraft).data).toBe(1);
    ok.set('k', null);
    expect(mem.has('k')).toBe(false);
  });
});

class MemStore implements TngWizardStore {
  data = new Map<string, TngWizardDraft>();
  sets: (TngWizardDraft | null)[] = [];
  removed: string[] = [];
  failSet = false;
  failGet = false;
  get(key: string) {
    if (this.failGet) throw new Error('read failed');
    return this.data.get(key);
  }
  async set(key: string, d: TngWizardDraft | null) {
    if (this.failSet) throw new Error('disk full');
    this.sets.push(d);
    if (d) this.data.set(key, d);
  }
  remove(key: string) {
    this.removed.push(key);
    this.data.delete(key);
  }
}

@Component({
  imports: [TngFormWizard, TngWizardStep],
  template: `
    <tng-form-wizard
      [(value)]="val"
      [(step)]="step"
      [review]="review"
      [freeNavigation]="free"
      [autosave]="autosave"
      [store]="store"
      storageKey="t"
      [autosaveDelay]="10"
      [maxDraftSize]="maxSize"
      [draftVersion]="version"
      [migrate]="migrate"
      [restorePrompt]="prompt"
      [excludeKeys]="['nickname']"
      (finished)="done.push($event)"
      (stepBlocked)="blocked.push($event.index)"
      (draftRestored)="restored.push($event)"
    >
      <tng-wizard-step key="a" label="Account" [valid]="a()"><input class="in-a" /></tng-wizard-step>
      <tng-wizard-step key="b" label="Plan" [valid]="b" [optional]="false"><input class="in-b" /></tng-wizard-step>
      <tng-wizard-step key="c" label="Extras" [optional]="true" [valid]="false"><input class="in-c" /></tng-wizard-step>
    </tng-form-wizard>
  `,
})
class Host {
  val: any = { name: 'Ann' };
  step = 0;
  review = false;
  free = false;
  autosave = false;
  prompt = true;
  maxSize = 500000;
  version = 1;
  migrate: any = null;
  store: TngWizardStore = new MemStore();
  a = signal(false);
  b = new FormGroup({ plan: new FormControl('', Validators.required) });
  done: unknown[] = [];
  blocked: number[] = [];
  restored: TngWizardDraft[] = [];
}

async function render(setup: (h: Host) => void = () => undefined) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  setup(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;
const qa = (f: { nativeElement: any }, sel: string) => Array.from((f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(sel));
const tick = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }, ms = 50) => {
  await sleep(ms);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};

describe('TngFormWizard', () => {
  it('shows the first step, marks it current and names the progress', async () => {
    const f = await render();
    const items = f.nativeElement.querySelectorAll('.tng-wizard__step');
    expect(items.length).toBe(3);
    expect(items[0].getAttribute('aria-current')).toBe('step');
    expect(items[1].getAttribute('aria-current')).toBeNull();
    expect(q(f, '.tng-wizard__title').textContent).toContain('Account');
    expect(q(f, '[role=progressbar]').getAttribute('aria-valuetext')).toBe('Step 1 of 3');
    expect(q(f, '.in-a')).toBeTruthy();
    expect(q(f, '.in-b')).toBeFalsy();
    expect((q(f, '.tng-wizard__back') as HTMLButtonElement).disabled).toBe(true);
  });

  it('stays on an invalid step, announces it and moves on when valid', async () => {
    const f = await render();
    q(f, '.tng-wizard__next').click();
    f.detectChanges();
    expect(f.componentInstance.step).toBe(0);
    expect(f.componentInstance.blocked).toEqual([0]);
    expect(q(f, '.tng-wizard__alert')).toBeTruthy();
    expect(q(f, '[role=status].tng-wizard__sr').textContent).toContain('Step 1 needs attention');
    f.componentInstance.a.set(true);
    f.detectChanges();
    expect(q(f, '.tng-wizard__alert')).toBeFalsy();
    q(f, '.tng-wizard__next').click();
    await tick(f, 0);
    expect(f.componentInstance.step).toBe(1);
    expect(q(f, '.in-b')).toBeTruthy();
    expect(q(f, '[role=status].tng-wizard__sr').textContent).toContain('Step 2 of 3: Plan');
  });

  it('gates on an Angular FormGroup, marks it touched and follows its status', async () => {
    const f = await render((h) => {
      h.a.set(true);
      h.step = 1;
    });
    q(f, '.tng-wizard__next').click();
    f.detectChanges();
    expect(f.componentInstance.step).toBe(1);
    expect(f.componentInstance.b.controls.plan.touched).toBe(true);
    f.componentInstance.b.setValue({ plan: 'pro' });
    f.detectChanges();
    q(f, '.tng-wizard__next').click();
    await tick(f, 0);
    expect(f.componentInstance.step).toBe(2);
  });

  it('allows going back, and forward only to visited steps with free navigation', async () => {
    const f = await render((h) => {
      h.free = true;
      h.a.set(true);
      h.b.setValue({ plan: 'x' });
    });
    const btn = (i: number) => qa(f, '.tng-wizard__step')[i];
    expect(btn(1).disabled).toBe(true);
    q(f, '.tng-wizard__next').click();
    await tick(f, 0);
    expect(f.componentInstance.step).toBe(1);
    btn(0).click();
    await tick(f, 0);
    expect(f.componentInstance.step).toBe(0);
    expect(btn(1).disabled).toBe(false);
    expect(btn(2).disabled).toBe(true);
    btn(1).click();
    await tick(f, 0);
    expect(f.componentInstance.step).toBe(1);
  });

  it('without free navigation visited steps ahead stay locked', async () => {
    const f = await render((h) => {
      h.a.set(true);
      h.b.setValue({ plan: 'x' });
    });
    q(f, '.tng-wizard__next').click();
    await tick(f, 0);
    qa(f, '.tng-wizard__step')[0].click();
    await tick(f, 0);
    expect(qa(f, '.tng-wizard__step')[1].disabled).toBe(true);
  });

  it('moves focus between step buttons with the arrow keys', async () => {
    const f = await render((h) => {
      h.free = true;
      h.a.set(true);
      h.b.setValue({ plan: 'x' });
    });
    q(f, '.tng-wizard__next').click();
    await tick(f, 0);
    const btns = qa(f, '.tng-wizard__step');
    btns[0].focus();
    btns[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(btns[1]);
    btns[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(btns[0]);
  });

  it('finishes with the value, and an invalid earlier step sends the user back to it', async () => {
    const f = await render((h) => {
      h.step = 2;
      h.free = true;
    });
    q(f, '.tng-wizard__next').click();
    f.detectChanges();
    expect(f.componentInstance.done.length).toBe(0);
    expect(f.componentInstance.step).toBe(0);
    f.componentInstance.a.set(true);
    f.componentInstance.b.setValue({ plan: 'x' });
    f.componentInstance.step = 2;
    f.detectChanges();
    q(f, '.tng-wizard__next').click();
    expect(f.componentInstance.done).toEqual([{ name: 'Ann' }]);
  });

  it('emits finished once when the Finish button is double clicked', async () => {
    const f = await render((h) => {
      h.a.set(true);
      h.b.setValue({ plan: 'x' });
      h.step = 2;
    });
    const btn = q(f, '.tng-wizard__next');
    btn.click();
    btn.click();
    expect(f.componentInstance.done.length).toBe(1);
  });

  it('adds a review step that lists the steps and edits one', async () => {
    const f = await render((h) => {
      h.review = true;
      h.a.set(true);
      h.b.setValue({ plan: 'x' });
      h.step = 3;
    });
    const rows = f.nativeElement.querySelectorAll('.tng-wizard__review li');
    expect(rows.length).toBe(3);
    expect(q(f, '.tng-wizard__next').textContent).toContain('Finish');
    (rows[0].querySelector('button') as HTMLButtonElement).click();
    await tick(f, 0);
    expect(f.componentInstance.step).toBe(0);
  });

  describe('draft autosave', () => {
    it('saves a debounced draft without sensitive keys and shows saved', async () => {
      const f = await render((h) => (h.autosave = true));
      const store = f.componentInstance.store as MemStore;
      expect(store.sets.length).toBe(0);
      f.componentInstance.val = { name: 'Bo', password: 'secret', nickname: 'b', nested: { token: 'x', keep: 1 } };
      f.componentInstance.step = 0;
      f.debugElement.children[0].componentInstance.value.set(f.componentInstance.val);
      await tick(f, 80);
      expect(store.sets.length).toBe(1);
      expect(store.sets[0]!.data).toEqual({ name: 'Bo', nested: { keep: 1 } });
      expect(store.sets[0]!.v).toBe(1);
      expect(f.debugElement.children[0].componentInstance.saveStatus()).toBe('saved');
    });

    it('offers a found draft and restores it', async () => {
      const store = new MemStore();
      store.data.set('t', { v: 1, savedAt: Date.now(), step: 1, data: { name: 'Old' } });
      const f = await render((h) => {
        h.autosave = true;
        h.store = store;
      });
      await tick(f, 10);
      expect(q(f, '.tng-wizard__draft')).toBeTruthy();
      (q(f, '.tng-wizard__draft button') as HTMLButtonElement).click();
      await tick(f, 0);
      expect(f.componentInstance.val).toEqual({ name: 'Old' });
      expect(f.componentInstance.step).toBe(1);
      expect(f.componentInstance.restored.length).toBe(1);
      expect(q(f, '.tng-wizard__draft')).toBeFalsy();
    });

    it('discarding the prompt clears the stored draft and keeps the value', async () => {
      const store = new MemStore();
      store.data.set('t', { v: 1, savedAt: 1, step: 1, data: { name: 'Old' } });
      const f = await render((h) => {
        h.autosave = true;
        h.store = store;
      });
      await tick(f, 10);
      (f.nativeElement.querySelectorAll('.tng-wizard__draft button')[1] as HTMLButtonElement).click();
      await tick(f, 20);
      expect(store.removed).toEqual(['t']);
      expect(f.componentInstance.val).toEqual({ name: 'Ann' });
      expect(store.data.has('t')).toBe(false);
    });

    it('restores without a prompt when asked to', async () => {
      const store = new MemStore();
      store.data.set('t', { v: 1, savedAt: 1, step: 2, data: { name: 'Auto' } });
      const f = await render((h) => {
        h.autosave = true;
        h.store = store;
        h.prompt = false;
      });
      await tick(f, 10);
      expect(f.componentInstance.val).toEqual({ name: 'Auto' });
      expect(f.componentInstance.step).toBe(2);
      expect(q(f, '.tng-wizard__draft')).toBeFalsy();
    });

    it('migrates a draft of an older version, and drops one it cannot migrate', async () => {
      const store = new MemStore();
      store.data.set('t', { v: 1, savedAt: 1, step: 0, data: { fullName: 'Zed' } });
      const f = await render((h) => {
        h.autosave = true;
        h.store = store;
        h.version = 2;
        h.prompt = false;
        h.migrate = (d: any, from: number) => (from === 1 ? { name: d.fullName } : undefined);
      });
      await tick(f, 10);
      expect(f.componentInstance.val).toEqual({ name: 'Zed' });

      TestBed.resetTestingModule();
      const store2 = new MemStore();
      store2.data.set('t', { v: 1, savedAt: 1, step: 0, data: { fullName: 'Zed' } });
      const g = await render((h) => {
        h.autosave = true;
        h.store = store2;
        h.version = 2;
      });
      await tick(g, 10);
      expect(q(g, '.tng-wizard__draft')).toBeFalsy();
      expect(g.componentInstance.val).toEqual({ name: 'Ann' });
    });

    it('survives a store that throws on read and on write, then retries', async () => {
      const store = new MemStore();
      store.failGet = true;
      store.failSet = true;
      const f = await render((h) => {
        h.autosave = true;
        h.store = store;
      });
      await tick(f, 10);
      const wiz = f.debugElement.children[0].componentInstance;
      wiz.value.set({ name: 'Changed' });
      await tick(f, 80);
      expect(wiz.saveStatus()).toBe('error');
      expect(wiz.saveError()).toBe('disk full');
      expect(q(f, '.tng-autosave__retry')).toBeTruthy();
      store.failSet = false;
      (q(f, '.tng-autosave__retry') as HTMLButtonElement).click();
      await tick(f, 20);
      expect(wiz.saveStatus()).toBe('saved');
      expect(store.sets.length).toBe(1);
    });

    it('refuses to store a huge draft and says so', async () => {
      const f = await render((h) => {
        h.autosave = true;
        h.maxSize = 100;
      });
      const store = f.componentInstance.store as MemStore;
      const wiz = f.debugElement.children[0].componentInstance;
      wiz.value.set({ blob: 'x'.repeat(5000) });
      await tick(f, 80);
      expect(store.sets.length).toBe(0);
      expect(wiz.saveStatus()).toBe('error');
      expect(wiz.saveError()).toContain('too large');
    });

    it('clears the draft when finished', async () => {
      const f = await render((h) => {
        h.autosave = true;
        h.step = 2;
        h.a.set(true);
        h.b.setValue({ plan: 'x' });
      });
      const store = f.componentInstance.store as MemStore;
      await tick(f, 10);
      q(f, '.tng-wizard__next').click();
      await tick(f, 20);
      expect(f.componentInstance.done.length).toBe(1);
      expect(store.removed).toEqual(['t']);
    });

    it('does nothing without autosave', async () => {
      const f = await render();
      f.debugElement.children[0].componentInstance.value.set({ name: 'X' });
      await tick(f, 60);
      expect((f.componentInstance.store as MemStore).sets.length).toBe(0);
      expect(q(f, '.tng-autosave')).toBeFalsy();
    });
  });
});

describe('TngAutosaveIndicator', () => {
  @Component({ imports: [TngAutosaveIndicator], template: `<tng-autosave-indicator [status]="status()" [savedAt]="at" locale="en-GB" (retry)="retries = retries + 1" />` })
  class IndHost {
    status = signal<'idle' | 'saving' | 'saved' | 'error'>('idle');
    at = new Date(2024, 0, 1, 14, 5);
    retries = 0;
  }

  afterEach(() => vi.useRealTimers());

  async function setup() {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [IndHost] });
    const f = TestBed.createComponent(IndHost);
    f.detectChanges();
    return f;
  }
  const text = (f: { nativeElement: HTMLElement }) => (f.nativeElement.querySelector('.tng-autosave__text') as HTMLElement).textContent!.replace(/\s+/g, ' ').trim();
  const set = (f: any, s: 'idle' | 'saving' | 'saved' | 'error') => {
    f.componentInstance.status.set(s);
    f.detectChanges();
  };

  it('is a polite live region', async () => {
    const f = await setup();
    const el = f.nativeElement.querySelector('.tng-autosave__text') as HTMLElement;
    expect(el.getAttribute('role')).toBe('status');
    expect(el.getAttribute('aria-live')).toBe('polite');
  });

  it('never shows Saving for a save that finishes quickly', async () => {
    const f = await setup();
    set(f, 'saving');
    vi.advanceTimersByTime(100);
    f.detectChanges();
    expect(text(f)).toBe('');
    set(f, 'saved');
    expect(text(f)).toBe('Saved at 14:05');
  });

  it('shows Saving for a slow save and keeps it for a minimum time', async () => {
    const f = await setup();
    set(f, 'saving');
    vi.advanceTimersByTime(350);
    f.detectChanges();
    expect(text(f)).toContain('Saving');
    vi.advanceTimersByTime(100);
    set(f, 'saved');
    expect(text(f)).toContain('Saving');
    vi.advanceTimersByTime(600);
    f.detectChanges();
    expect(text(f)).toBe('Saved at 14:05');
  });

  it('shows the error with a Retry button that emits', async () => {
    const f = await setup();
    set(f, 'error');
    expect(text(f)).toContain('Could not save');
    (f.nativeElement.querySelector('.tng-autosave__retry') as HTMLButtonElement).click();
    expect(f.componentInstance.retries).toBe(1);
  });
});
