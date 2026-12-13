import { Component, signal } from '@angular/core';
import { TngDock, TngDockItem, TngMenuItem, TngSpeedDial } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './dock-page.en.json';

registerEn('dock', en);

@Component({
  imports: [TngDock, TngSpeedDial, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'dock.title' | t }}</h1>
    <p class="lead" [tHtml]="'dock.lead'"></p>

    <h2>{{ 'dock.dock.heading' | t }}</h2>
    <web-demo [title]="'dock.dock.demo' | t" [code]="dockCode">
      <div class="stage stage--dock">
        <tng-dock [items]="apps" ariaLabel="Applications" (itemSelected)="last.set($event.label ?? '')" />
        <span class="muted">{{ 'dock.dock.last' | t: { value: last() || ('dock.dock.none' | t) } }}</span>
      </div>
    </web-demo>
    <web-demo [title]="'dock.dock.left' | t" [code]="dockLeftCode">
      <div class="stage stage--left"><tng-dock [items]="apps" position="left" [size]="40" [magnification]="1.5" /></div>
    </web-demo>

    <h2>{{ 'dock.dial.heading' | t }}</h2>
    <web-demo [title]="'dock.dial.demo' | t" [code]="dialCode">
      <div class="dials">
        <figure class="box box--up"><tng-speed-dial [items]="actions" direction="up" label="Up" /><figcaption>{{ 'dock.dial.linearUp' | t }}</figcaption></figure>
        <figure class="box box--right"><tng-speed-dial [items]="actions" direction="right" label="Right" /><figcaption>{{ 'dock.dial.linearRight' | t }}</figcaption></figure>
        <figure class="box box--up"><tng-speed-dial [items]="actions" type="semi-circle" direction="up" label="Semi circle" /><figcaption>{{ 'dock.dial.semiCircle' | t }}</figcaption></figure>
        <figure class="box box--corner"><tng-speed-dial [items]="actions" type="quarter-circle" direction="up-right" label="Quarter circle" /><figcaption>{{ 'dock.dial.quarterCircle' | t }}</figcaption></figure>
        <figure class="box box--mid"><tng-speed-dial [items]="actions" type="circle" label="Circle" /><figcaption>{{ 'dock.dial.circle' | t }}</figcaption></figure>
      </div>
    </web-demo>


  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .stage { width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 1rem; padding-top: 4.5rem; flex-wrap: wrap; }
    .stage--left { justify-content: flex-start; align-items: center; padding: 1rem 5rem 1rem 0; }
    .dials { width: 100%; display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 1rem; }
    .box { position: relative; height: 19rem; margin: 0; border: 1px dashed var(--tng-border-strong); border-radius: 14px; background: color-mix(in srgb, var(--tng-surface) 70%, transparent); }
    .box figcaption { position: absolute; top: 0.6rem; left: 0.8rem; color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 600; }
    .box tng-speed-dial { position: absolute; }
    .box--up tng-speed-dial { bottom: 1rem; left: 50%; margin-left: -1.75rem; }
    .box--right tng-speed-dial { left: 1rem; top: 50%; margin-top: -1.75rem; }
    .box--corner tng-speed-dial { bottom: 1rem; left: 1rem; }
    .box--mid tng-speed-dial { left: 50%; top: 50%; margin: -1.75rem 0 0 -1.75rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class DockPage {
  protected readonly last = signal('');

  protected readonly apps: TngDockItem[] = [
    { label: 'Home', icon: 'home' },
    { label: 'Files', icon: 'folder' },
    { label: 'Charts', icon: 'chart' },
    { label: 'Code', icon: 'code' },
    { separator: true },
    { label: 'Search', icon: 'search' },
    { label: 'Settings', icon: 'sliders' },
    { label: 'Trash (disabled)', icon: 'x', disabled: true },
  ];

  protected readonly actions: TngMenuItem[] = [
    { label: 'New file', icon: 'file' },
    { label: 'Copy', icon: 'copy' },
    { label: 'Download', icon: 'download' },
    { label: 'Search', icon: 'search' },
  ];

  protected readonly dockCode = `<tng-dock [items]="apps" ariaLabel="Applications" (itemSelected)="onOpen($event)" />

apps: TngDockItem[] = [
  { label: 'Home', icon: 'home' },
  { label: 'Files', icon: 'folder' },
  { label: 'Logo', image: '/assets/logo.svg', command: () => this.open() },
  { separator: true },
  { label: 'Settings', icon: 'sliders' },
];`;
  protected readonly dockLeftCode = `<tng-dock [items]="apps" position="left" [size]="40" [magnification]="1.5" />`;
  protected readonly dialCode = `<tng-speed-dial [items]="actions" direction="up" />
<tng-speed-dial [items]="actions" type="semi-circle" direction="up" />
<tng-speed-dial [items]="actions" type="quarter-circle" direction="up-right" />
<tng-speed-dial [items]="actions" type="circle" />

/* pin it to a corner */
tng-speed-dial { position: fixed; right: 1.5rem; bottom: 1.5rem; }`;
}
