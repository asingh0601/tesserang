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
        <div class="cell cell--up"><tng-speed-dial [items]="actions" direction="up" label="Up" /></div>
        <div class="cell cell--right"><tng-speed-dial [items]="actions" direction="right" label="Right" /></div>
        <div class="cell cell--up"><tng-speed-dial [items]="actions" type="semi-circle" direction="up" label="Semi circle" /></div>
        <div class="cell cell--up"><tng-speed-dial [items]="actions" type="quarter-circle" direction="up-right" label="Quarter circle" /></div>
        <div class="cell cell--mid"><tng-speed-dial [items]="actions" type="circle" label="Circle" /></div>
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Inputs, outputs and methods</th></tr></thead>
      <tbody>
        <tr><td>tng-dock</td><td>items (TngDockItem[]: label, icon or image, url, command, disabled, separator), position 'bottom' | 'top' | 'left' | 'right', size (px, 48), magnification (1.6; 1 = off), distance (px, 110), ariaLabel; itemSelected. Leave room for the icons to grow into.</td></tr>
        <tr><td>tng-speed-dial</td><td>items, open (two-way), type 'linear' | 'circle' | 'semi-circle' | 'quarter-circle', direction 'up' | 'down' | 'left' | 'right' | 'up-left' | 'up-right' | 'down-left' | 'down-right', spacing (px), radius (px), icon, openIcon, label, disabled; itemSelected. Position the host yourself (for example fixed in a corner).</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); }
    .stage { width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 1rem; padding-top: 4.5rem; flex-wrap: wrap; }
    .stage--left { justify-content: flex-start; align-items: center; padding: 1rem 5rem 1rem 0; }
    .dials { width: 100%; display: flex; flex-wrap: wrap; gap: 1.5rem 3rem; align-items: flex-end; justify-content: space-around; }
    .cell { min-width: 5rem; display: flex; justify-content: center; }
    .cell--up { padding-top: 11rem; }
    .cell--right { padding-right: 9rem; }
    .cell--mid { padding: 6rem; }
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
