import { ChangeDetectionStrategy, Component, computed, inject, input, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import {
  NgxChartKitComponent,
  provideChartKitThemeAttributes,
  type ChartKitAxes,
  type ChartKitAxisFormat,
  type ChartKitCategoryFormat,
  type ChartKitLegendPosition,
  type ChartKitSeriesStyle,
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
 *
 * @example
 * ```html
 * <tng-chart title="Revenue by month" [data]="revenue" height="280" />
 * ```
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
      [caption]="captionText()"
      [description]="description()"
      [height]="height()"
      [stacked]="stacked()"
      [legend]="legend()"
      [axes]="axes()"
      [dataTable]="dataTable()"
      [selectable]="selectable()"
      [valueFormat]="valueFormat()"
      [axisFormat]="axisFormat()"
      [categoryHeader]="categoryHeaderText()"
      [aspectRatio]="aspectRatio()"
      [legendPosition]="legendPosition()"
      [tooltips]="tooltips()"
      [animate]="animate()"
      [beginAtZero]="beginAtZero()"
      [axisMin]="axisMin()"
      [axisMax]="axisMax()"
      [axisStep]="axisStep()"
      [palette]="palette()"
      [locale]="locale()"
      [categoryFormat]="categoryFormat()"
      [seriesStyle]="seriesStyle()"
      [cutout]="cutout()"
      [showShare]="showShare()"
      [loading]="loading()"
      [loadingText]="loadingTextText()"
      [emptyText]="emptyTextText()"
      [errorText]="errorTextText()"
      [emptyValueText]="emptyValueTextText()"
      (pointSelect)="pointSelect.emit($event)"
      (chartCreate)="chartCreate.emit($event)"
      (renderError)="renderError.emit($event)"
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
  /** The series and categories to plot. */
  readonly data = input.required<ChartKitData>();
  /** Chart kind: bar, line, area, pie and so on. */
  readonly type = input<ChartKitType>('bar');
  /** The chart's accessible name and table caption. Defaults to the title. */
  readonly caption = input('');
  /** Heading shown above the chart. */
  readonly title = input('');
  /** Secondary line shown under the title. */
  readonly subtitle = input('');
  /** A longer description for screen readers. */
  readonly description = input('');
  /** Chart height in pixels, or any CSS length. */
  readonly height = input<number | string>(320);
  /** Stack series on top of each other instead of side by side. */
  readonly stacked = input(false);
  /** Show the series legend. */
  readonly legend = input(true);
  /** Which axes to draw. */
  readonly axes = input<ChartKitAxes>('both');
  /** Show the data table under the chart instead of hiding it visually. */
  readonly dataTable = input<ChartKitTableMode>('hidden');
  /** Makes the table cells buttons that emit `pointSelect`. */
  readonly selectable = input(false);
  /** Formats values in tooltips and the data table. */
  readonly valueFormat = input<ChartKitValueFormat | undefined>(undefined);
  /** Formats axis tick labels. */
  readonly axisFormat = input<ChartKitAxisFormat | undefined>(undefined);

  /** Column heading of the category column in the data table (default "Category"). */
  readonly categoryHeader = input('Category');
  /** Fixed width to height ratio (for example `16/9` or `1.6`). When set it replaces `height`. */
  readonly aspectRatio = input<string | number | undefined>(undefined);
  /** Where the legend sits: top, bottom, left or right (default bottom). */
  readonly legendPosition = input<ChartKitLegendPosition>('bottom');
  /** Shows tooltips on hover and focus (default true). */
  readonly tooltips = input(true);
  /** Animates drawing and updates; reduced-motion settings still win (default true). */
  readonly animate = input(true);
  /** Starts the value axis at zero (default true). */
  readonly beginAtZero = input(true);
  /** Fixed minimum of the value axis. */
  readonly axisMin = input<number | undefined>(undefined);
  /** Fixed maximum of the value axis. */
  readonly axisMax = input<number | undefined>(undefined);
  /** Distance between value axis ticks. */
  readonly axisStep = input<number | undefined>(undefined);
  /** Series colours from code; the `--chart-kit-series-*` custom properties are the better route because they follow dark mode. */
  readonly palette = input<readonly string[] | undefined>(undefined);
  /** BCP 47 locale used to format numbers and dates (default: the page language). */
  readonly locale = input<string | undefined>(undefined);
  /** Formats category labels, for example to shorten dates. */
  readonly categoryFormat = input<ChartKitCategoryFormat | undefined>(undefined);
  /** Bar radius and thickness, line width, point radius, tension and fill opacity for all series; a series can override it with its own `style`. */
  readonly seriesStyle = input<ChartKitSeriesStyle | undefined>(undefined);
  /** Hole size of a doughnut (for example `'70%'`) or pie. */
  readonly cutout = input<string | number | undefined>(undefined);
  /** Adds each value's share of the total to tooltips and the data table. */
  readonly showShare = input(false);
  /** Shows the loading state instead of the chart while data loads. */
  readonly loading = input(false);
  /** Text of the loading state (default "Loading chart…"). */
  readonly loadingText = input('Loading chart…');
  /** Text shown when there is no data (default "No data to display"). */
  readonly emptyText = input('No data to display');
  /** Text shown when the chart cannot be drawn (default "This chart could not be displayed"). */
  readonly errorText = input('This chart could not be displayed');
  /** Text for a cell without a value in the data table (default "No data"). */
  readonly emptyValueText = input('No data');

  private readonly i18n = inject(TngI18n);
  protected readonly categoryHeaderText = computed(() => tngText(this.i18n, 'tng.chart.categoryHeader', this.categoryHeader(), 'Category'));
  protected readonly loadingTextText = computed(() => tngText(this.i18n, 'tng.chart.loadingText', this.loadingText(), 'Loading chart…'));
  protected readonly emptyTextText = computed(() => tngText(this.i18n, 'tng.chart.emptyText', this.emptyText(), 'No data to display'));
  protected readonly errorTextText = computed(() => tngText(this.i18n, 'tng.chart.errorText', this.errorText(), 'This chart could not be displayed'));
  protected readonly emptyValueTextText = computed(() => tngText(this.i18n, 'tng.chart.emptyValueText', this.emptyValueText(), 'No data'));
  /** The accessible name: the caption, else the title, else the (translatable) word "Chart". */
  protected readonly captionText = computed(() => this.caption() || this.title() || tngText(this.i18n, 'tng.chart.caption', undefined, 'Chart'));

  /** Fires with the data point when a table cell button is activated. */
  readonly pointSelect = output<ChartKitPoint>();
  /** Fires with the chart.js instance after it is created, for plugins or direct tweaks. */
  readonly chartCreate = output<unknown>();
  /** Fires with the error when the chart could not be drawn. */
  readonly renderError = output<unknown>();
}
