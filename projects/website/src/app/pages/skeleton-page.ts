import { Component, signal } from '@angular/core';
import { TngButton, TngProgressBar, TngSkeleton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngSkeleton, TngProgressBar, TngButton, DemoBlock],
  template: `
    <h1>Skeleton and progress bar</h1>
    <p class="lead">Placeholders and progress indicators for loading states.</p>

    <h2>Skeleton</h2>
    <web-demo title="Card placeholder" [code]="skeletonCode">
      <div class="card">
        <tng-skeleton shape="circle" size="3rem" />
        <div class="lines">
          <tng-skeleton width="60%" />
          <tng-skeleton width="90%" height="0.75rem" />
          <tng-skeleton width="40%" height="0.75rem" />
        </div>
      </div>
    </web-demo>

    <h2>Progress bar</h2>
    <web-demo title="Determinate" [code]="barCode">
      <div class="stack">
        <tng-progress-bar [value]="pct()" [showValue]="true" height="1.25rem" />
        <tng-progress-bar [value]="80" severity="success" />
        <tng-progress-bar [value]="45" severity="warning" />
        <tng-progress-bar [value]="20" severity="danger" />
        <button tng-button variant="outline" size="sm" (click)="bump()">Add 15%</button>
      </div>
    </web-demo>

    <web-demo title="Indeterminate" [code]="indetCode">
      <div class="stack"><tng-progress-bar [indeterminate]="true" /></div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Input</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>tng-skeleton</td><td>shape: 'rectangle' | 'circle'</td><td>'rectangle'</td></tr>
        <tr><td></td><td>animation: 'pulse' | 'none'</td><td>'pulse'</td></tr>
        <tr><td></td><td>width, height, size, borderRadius (CSS lengths)</td><td>100%, 1rem</td></tr>
        <tr><td>tng-progress-bar</td><td>value, max</td><td>0, 100</td></tr>
        <tr><td></td><td>indeterminate, showValue</td><td>false</td></tr>
        <tr><td></td><td>severity: 'primary' | 'success' | 'warning' | 'danger'</td><td>'primary'</td></tr>
        <tr><td></td><td>height (CSS length), ariaLabel</td><td>0.75rem</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .card { display: flex; gap: 1rem; align-items: center; width: 100%; max-width: 24rem; }
    .lines { display: flex; flex-direction: column; gap: 0.5rem; flex: 1; min-width: 0; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; max-width: 28rem; align-items: flex-start; }
    .stack tng-progress-bar { width: 100%; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class SkeletonPage {
  protected readonly pct = signal(35);
  protected bump(): void {
    this.pct.update((v) => (v >= 100 ? 0 : Math.min(100, v + 15)));
  }

  protected readonly skeletonCode = `<tng-skeleton shape="circle" size="3rem" />
<tng-skeleton width="60%" />
<tng-skeleton width="90%" height="0.75rem" />`;
  protected readonly barCode = `<tng-progress-bar [value]="35" [showValue]="true" height="1.25rem" />
<tng-progress-bar [value]="80" severity="success" />
<tng-progress-bar [value]="20" severity="danger" />`;
  protected readonly indetCode = `<tng-progress-bar [indeterminate]="true" />`;
}
