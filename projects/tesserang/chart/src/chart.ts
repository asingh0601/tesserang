import { ChangeDetectionStrategy, Component, input, output, ViewEncapsulation } from '@angular/core';
import {
  NgxChartKitComponent,
  provideChartKitThemeAttributes,
  type ChartKitAxes,
  type ChartKitAxisFormat,
  type ChartKitData,
  type ChartKitPoint,
  type ChartKitTableMode,
  type ChartKitType,
  type ChartKitValueFormat,
} from '@angx/ngx-chart-kit';

export type {
  ChartKitAxes as TngChartAxes,
  ChartKitData as TngChartData,
  ChartKitPoint as TngChartPoint,
  ChartKitSeries as TngChartSeries,
  ChartKitType as TngChartType,
} from '@angx/ngx-chart-kit';

/**
 * A themed chart. Wraps `@angx/ngx-chart-kit` (bar, horizontal bar, line, area, pie, doughnut and radar, each
 * with a hidden accessible data table) and paints it from the TesseraNG tokens, so the series colours, text,
 * grid and tooltip follow the brand colour and light or dark mode.
 *
 * Needs the optional peers `@angx/ngx-chart-kit` and `chart.js`. Import it from `tesserang/chart`.
 */
@Component({
  selector: 'tng-chart',
  imports: [NgxChartKitComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  // The chart watches these attributes for a theme change; ours is data-tng-mode.
  viewProviders: [provideChartKitThemeAttributes('data-tng-mode')],
  host: { class: 'tng-chart' },
  template: `
    @if (title() || subtitle()) {
      <header class="tng-chart__head">
        @if (title()) {
          <h3 class="tng-chart__title">{{ title() }}</h3>
        }
        @if (subtitle()) {
          <p class="tng-chart__sub">{{ subtitle() }}</p>
        }
      </header>
    }
    <chart-kit
      [data]="data()"
      [type]="type()"
      [caption]="caption() || title() || 'Chart'"
      [description]="description()"
      [height]="height()"
      [stacked]="stacked()"
      [legend]="legend()"
      [axes]="axes()"
      [dataTable]="dataTable()"
      [selectable]="selectable()"
      [valueFormat]="valueFormat()"
      [axisFormat]="axisFormat()"
      (pointSelect)="pointSelect.emit($event)"
    />
  `,
  styles: `
    .tng-chart {
      --chart-kit-series-1: var(--tng-primary);
      --chart-kit-series-2: #6366f1;
      --chart-kit-series-3: #0d9488;
      --chart-kit-series-4: #d97706;
      --chart-kit-series-5: #db2777;
      --chart-kit-series-6: #16a34a;
      --chart-kit-series-7: #7c3aed;
      --chart-kit-series-8: #64748b;
      --chart-kit-text: var(--tng-text);
      --chart-kit-muted: var(--tng-text-muted);
      --chart-kit-grid: var(--tng-border);
      --chart-kit-surface: var(--tng-surface);
      --chart-kit-tooltip-bg: #0f172a;
      --chart-kit-tooltip-text: #f1f5f9;
      --chart-kit-font: var(--tng-font);
      display: block;
      color: var(--tng-text);
    }
    .tng-chart__head { margin-bottom: 0.75rem; }
    .tng-chart__title { margin: 0; font-size: 1rem; font-weight: 700; letter-spacing: -0.01em; }
    .tng-chart__sub { margin: 0.1rem 0 0; color: var(--tng-text-muted); font-size: 0.8125rem; }
  `,
})
export class TngChart {
  readonly data = input.required<ChartKitData>();
  readonly type = input<ChartKitType>('bar');
  /** The chart's accessible name and table caption. Defaults to the title. */
  readonly caption = input('');
  readonly title = input('');
  readonly subtitle = input('');
  /** A longer description for screen readers. */
  readonly description = input('');
  readonly height = input<number | string>(320);
  readonly stacked = input(false);
  readonly legend = input(true);
  readonly axes = input<ChartKitAxes>('both');
  /** Show the data table under the chart instead of hiding it visually. */
  readonly dataTable = input<ChartKitTableMode>('hidden');
  /** Makes the table cells buttons that emit `pointSelect`. */
  readonly selectable = input(false);
  readonly valueFormat = input<ChartKitValueFormat | undefined>(undefined);
  readonly axisFormat = input<ChartKitAxisFormat | undefined>(undefined);

  readonly pointSelect = output<ChartKitPoint>();
}
