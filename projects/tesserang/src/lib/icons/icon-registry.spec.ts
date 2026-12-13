import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TngIcon } from '../shell/icon';
import { provideTngIcons, TngIconRegistry, TngIconSet, tngIconSetFromPaths, tngParseIconBody, TNG_ICON_SET } from './icon-registry';
import { TNG_CORE_ICON_PATHS } from './core-icons';

const lucideLike: TngIconSet = {
  prefix: 'demo',
  width: 24,
  height: 24,
  icons: {
    home: { body: '<g fill="none" stroke="currentColor"><path d="M3 11l9-8 9 8"/><circle cx="12" cy="14" r="2"/></g>' },
    wide: { body: '<path d="M0 0h10v4H0z"/>', width: 10, height: 4 },
  },
  aliases: { house: { parent: 'home' }, 'house-2': { parent: 'house' } },
};

describe('tngParseIconBody', () => {
  it('keeps drawing elements and their attributes, nested', () => {
    const n = tngParseIconBody('<g fill="none" stroke="currentColor"><path d="M1 1h2"/><circle cx="1" cy="2" r="3"></circle></g>');
    expect(n.length).toBe(1);
    expect(n[0].tag).toBe('g');
    expect(n[0].attrs['stroke']).toBe('currentColor');
    expect(n[0].children.map((c) => c.tag)).toEqual(['path', 'circle']);
    expect(n[0].children[0].attrs['d']).toBe('M1 1h2');
  });

  it('drops scripts, handlers, styles, foreign content and external references', () => {
    const n = tngParseIconBody(
      '<script>alert(1)</script><path d="M0 0" onclick="x()" style="fill:red"/><foreignObject><div>hi</div></foreignObject>' +
        '<use href="https://evil.test/x.svg#a"/><use href="#ok"/><path d="M1 1" fill="url(https://evil.test/a)"/><path d="M2 2" fill="url(#g)"/>' +
        '<image href="x.png"/>',
    );
    expect(n.map((x) => x.tag)).toEqual(['path', 'use', 'use', 'path', 'path']);
    expect(n[0].attrs).toEqual({ d: 'M0 0' });
    expect(n[1].attrs).toEqual({}); // the external link is removed, so it draws nothing
    expect(n[2].attrs).toEqual({ href: '#ok' });
    expect(n[3].attrs).toEqual({ d: 'M1 1' });
    expect(n[4].attrs['fill']).toBe('url(#g)');
    expect(JSON.stringify(n)).not.toContain('alert');
  });

  it('survives broken markup without throwing', () => {
    expect(() => tngParseIconBody('<g><path d="M0"')).not.toThrow();
    expect(tngParseIconBody('')).toEqual([]);
    expect(tngParseIconBody('</g></g><path d="M1"/>').length).toBe(1);
  });
});

describe('TngIconRegistry', () => {
  const make = () => TestBed.configureTestingModule({}).inject(TngIconRegistry);

  it('has the TesseraNG pack by default, with or without the prefix', () => {
    const r = make();
    expect(r.has('search')).toBe(true);
    expect(r.has('tng:search')).toBe(true);
    expect(r.resolve('search')!.viewBox).toBe('0 0 24 24');
    expect(r.has('nope')).toBe(false);
    expect(TNG_ICON_SET.icons['search'].body).toContain('<path');
  });

  it('registers a set, resolves aliases (also through another alias) and per-icon sizes', () => {
    const r = make();
    r.add(lucideLike);
    expect(r.resolve('demo:home')!.nodes[0].children.length).toBe(2);
    expect(r.resolve('demo:house')!.nodes[0].tag).toBe('g');
    expect(r.resolve('demo:house-2')).not.toBeNull();
    expect(r.resolve('demo:wide')!.viewBox).toBe('0 0 10 4');
    expect(r.resolve('demo:missing')).toBeNull();
    expect(r.names('demo').sort()).toEqual(['home', 'house', 'house-2', 'wide']);
  });

  it('loads a lazy set on first use, once, and reports its state', async () => {
    const r = make();
    let calls = 0;
    r.addLoader('lazy', async () => {
      calls++;
      return { default: { ...lucideLike, prefix: 'ignored' } };
    });
    expect(r.status('lazy')).toBe('loading');
    expect(r.resolve('lazy:home')).toBeNull();
    r.resolve('lazy:home');
    await r.load('lazy');
    expect(calls).toBe(1);
    expect(r.status('lazy')).toBe('ready');
    expect(r.resolve('lazy:home')).not.toBeNull();
  });

  it('reports a failed load and does not retry in a loop', async () => {
    const r = make();
    let calls = 0;
    r.addLoader('bad', () => {
      calls++;
      return Promise.reject(new Error('offline'));
    });
    r.resolve('bad:x');
    await r.load('bad');
    r.resolve('bad:x');
    expect(r.status('bad')).toBe('failed');
    expect(calls).toBe(1);
    expect(r.resolve('bad:x')).toBeNull();
  });

  it('never finds inherited Object properties as icons', () => {
    const r = make();
    r.add(lucideLike);
    for (const n of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(r.resolve(n), n).toBeNull();
      expect(r.resolve(`demo:${n}`), n).toBeNull();
    }
  });

  it('finds a bare name in another set through the name index, loading the index and the set on demand', async () => {
    const r = make();
    const loads: string[] = [];
    r.addLoader('demo', () => {
      loads.push('demo');
      return Promise.resolve(lucideLike);
    });
    r.setNameIndex(() => {
      loads.push('index');
      return Promise.resolve({ demo: ['wide'] });
    });
    expect(r.resolve('wide')).toBeNull(); // starts loading
    await new Promise((res) => setTimeout(res, 0));
    expect(r.resolve('wide')).toBeNull(); // index is in, the set starts loading
    await new Promise((res) => setTimeout(res, 0));
    expect(r.resolve('wide')).not.toBeNull();
    expect(loads).toEqual(['index', 'demo']);
    expect(r.resolve('no-such-icon-anywhere')).toBeNull();
  });

  it('an icon of the TesseraNG pack wins over the same bare name in another set', () => {
    const r = make();
    r.setNameIndex(() => Promise.resolve({ lucide: ['search'] }));
    expect(r.resolve('search')).not.toBeNull(); // from the pack, so the index is never needed
  });

  it('replacing a set drops what was cached from the old one', () => {
    const r = make();
    r.add(lucideLike);
    expect(r.resolve('demo:wide')!.viewBox).toBe('0 0 10 4');
    r.add({ ...lucideLike, icons: { wide: { body: '<path d="M0 0"/>', width: 5, height: 5 } } });
    expect(r.resolve('demo:wide')!.viewBox).toBe('0 0 5 5');
    expect(r.resolve('demo:home')).toBeNull();
  });
});

describe('the built-in icons', () => {
  it('are well-formed and have no duplicate names', () => {
    const names = Object.keys(TNG_CORE_ICON_PATHS);
    expect(names.length).toBeGreaterThanOrEqual(38);
    expect(new Set(names).size).toBe(names.length);
    for (const [name, d] of Object.entries(TNG_CORE_ICON_PATHS)) {
      expect(d, name).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/);
      expect(d.startsWith('M'), name).toBe(true);
    }
  });

  it('tngIconSetFromPaths builds a set under any prefix', () => {
    const set = tngIconSetFromPaths({ a: 'M0 0h4' }, undefined, 'mine');
    expect(set.prefix).toBe('mine');
    expect(set.icons['a'].body).toContain('d="M0 0h4"');
    expect(set.width).toBe(24);
  });
});

@Component({
  imports: [TngIcon],
  template: `<tng-icon [name]="name()" [size]="size()" [label]="label()" />`,
})
class Host {
  name = signal('search');
  size = signal<string | number | undefined>(undefined);
  label = signal<string | undefined>(undefined);
}

describe('TngIcon', () => {
  const render = () => {
    TestBed.configureTestingModule({ providers: [provideTngIcons({ sets: [lucideLike] })] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return f;
  };
  const icon = (f: { nativeElement: HTMLElement }) => f.nativeElement.querySelector('tng-icon') as HTMLElement;

  it('draws a built-in icon as SVG in the text colour', () => {
    const f = render();
    const svg = icon(f).querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.querySelector('path')!.getAttribute('d')).toContain('M4 11');
    expect(svg.querySelector('g')!.getAttribute('stroke')).toBe('currentColor');
    expect(icon(f).getAttribute('aria-hidden')).toBe('true');
  });

  it('draws an icon of a registered set by prefix and redraws when the name changes', () => {
    const f = render();
    f.componentInstance.name.set('demo:home');
    f.detectChanges();
    expect(icon(f).querySelectorAll('svg').length).toBe(1);
    expect(icon(f).querySelector('circle')).not.toBeNull();
    f.componentInstance.name.set('home');
    f.detectChanges();
    expect(icon(f).querySelector('circle')).toBeNull();
    expect(icon(f).querySelectorAll('svg').length).toBe(1);
  });

  it('falls back to an icon font class for an unknown name', () => {
    const f = render();
    f.componentInstance.name.set('bi bi-gear');
    f.detectChanges();
    expect(icon(f).querySelector('svg')).toBeNull();
    expect(icon(f).querySelector('i')!.className).toBe('bi bi-gear');
  });

  it('size and label', () => {
    const f = render();
    f.componentInstance.size.set(32);
    f.componentInstance.label.set('Search');
    f.detectChanges();
    expect(icon(f).style.width).toBe('32px');
    expect(icon(f).getAttribute('role')).toBe('img');
    expect(icon(f).getAttribute('aria-label')).toBe('Search');
    expect(icon(f).getAttribute('aria-hidden')).toBeNull();
    f.componentInstance.size.set('1.5rem');
    f.detectChanges();
    expect(icon(f).style.height).toBe('1.5rem');
  });
});
