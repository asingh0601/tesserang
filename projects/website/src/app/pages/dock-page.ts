import { Component, signal } from '@angular/core';
import { TngDock, TngDockItem, TngMenuItem, TngSpeedDial } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngDock, TngSpeedDial, DemoBlock],
  template: `
    <h1>Dock and speed dial</h1>
    <p class="lead">
      A dock magnifies icons near the pointer; a speed dial fans a few actions out of one round button. Both take
      <code>TngMenuItem</code>-style items (label, icon, disabled, command, url).
    </p>

    <h2>Dock</h2>
    <web-demo title="Dock" [code]="dockCode">
      <div class="stage stage--dock">
        <tng-dock [items]="apps" ariaLabel="Applications" (itemSelected)="last.set($event.label ?? '')" />
        <span class="muted">Last: {{ last() || 'none' }}</span>
      </div>
    </web-demo>
    <web-demo title="Dock on the left" [code]="dockLeftCode">
      <div class="stage stage--left"><tng-dock [items]="apps" position="left" [size]="40" [magnification]="1.5" /></div>
    </web-demo>

    <h2>Speed dial</h2>
    <web-demo title="Directions and types" [code]="dialCode">
      <div class="dials">
        <figure class="box box--up"><tng-speed-dial [items]="actions" direction="up" label="Up" /><figcaption>Linear, up</figcaption></figure>
        <figure class="box box--right"><tng-speed-dial [items]="actions" direction="right" label="Right" /><figcaption>Linear, right</figcaption></figure>
        <figure class="box box--up"><tng-speed-dial [items]="actions" type="semi-circle" direction="up" label="Semi circle" /><figcaption>Semi circle</figcaption></figure>
        <figure class="box box--corner"><tng-speed-dial [items]="actions" type="quarter-circle" direction="up-right" label="Quarter circle" /><figcaption>Quarter circle</figcaption></figure>
        <figure class="box box--mid"><tng-speed-dial [items]="actions" type="circle" label="Circle" /><figcaption>Circle</figcaption></figure>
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
