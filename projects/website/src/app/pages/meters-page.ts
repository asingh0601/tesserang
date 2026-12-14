import { Component, signal } from '@angular/core';
import { TngGauge, TngGaugeThreshold, TngMeterGroup, TngMeterItem, TngProgressBar, TngProgressThreshold } from 'tesserang';
import { TngRankBars, TngRankItem } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './meters-page.en.json';

registerEn('meters', en);

@Component({
  imports: [TngRankBars, TngProgressBar, TngMeterGroup, TngGauge, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'meters.title' | t }}</h1>
    <p class="lead">{{ 'meters.lead' | t }}</p>
    <p class="muted" [tHtml]="'meters.when'"></p>

    <h2>{{ 'meters.rank.heading' | t }}</h2>
    <p class="muted">{{ 'meters.rank.intro' | t }}</p>

    <web-demo [title]="'meters.rank.basic' | t" [code]="rankCode" [ts]="rankTs">
      <div class="full"><tng-rank-bars [items]="sources" sort="desc" [limit]="5" [showRank]="true" [format]="money" label="Revenue by source" /></div>
    </web-demo>

    <web-demo [title]="'meters.rank.interactive' | t" [code]="rankClickCode" [ts]="rankTs">
      <div class="full">
        <tng-rank-bars [items]="sources" sort="desc" size="sm" [interactive]="true" [format]="money" color="info" (itemClick)="picked.set($event)" label="Revenue by source, clickable" />
        <p class="muted" [tHtml]="'meters.rank.picked'" [tHtmlParams]="{ value: picked()?.label ?? ('meters.none' | t) }"></p>
      </div>
    </web-demo>

    <h2>{{ 'meters.progress.heading' | t }}</h2>
    <p class="muted" [tHtml]="'meters.progress.intro'"></p>

    <web-demo [title]="'meters.progress.thresholds' | t" [code]="thresholdCode" [ts]="thresholdTs">
      <div class="stack">
        <tng-progress-bar [value]="35" [thresholds]="bands" [showValue]="true" height="1.25rem" ariaLabel="Disk usage, low" />
        <tng-progress-bar [value]="72" [thresholds]="bands" [showValue]="true" height="1.25rem" ariaLabel="Disk usage, medium" />
        <tng-progress-bar [value]="94" [thresholds]="bands" [showValue]="true" height="1.25rem" ariaLabel="Disk usage, high" />
      </div>
    </web-demo>

    <web-demo [title]="'meters.progress.sizes' | t" [code]="sizeCode">
      <div class="stack">
        <tng-progress-bar [value]="60" ariaLabel="Medium" />
        <tng-progress-bar [value]="60" size="sm" ariaLabel="Small" />
        <tng-progress-bar [value]="60" size="xs" [thresholds]="bands" ariaLabel="Extra small" />
      </div>
    </web-demo>

    <web-demo [title]="'meters.progress.label' | t" [code]="labelCode">
      <div class="stack">
        <tng-progress-bar [value]="4.1" [max]="10" height="1.4rem" valueText="4.1 of 10 GB" ariaLabel="Storage" />
        <tng-progress-bar [value]="3" [max]="5" height="1.4rem" ariaLabel="Steps done">
          <ng-template #label let-value let-max="max"><b>{{ value }}</b>/{{ max }} steps</ng-template>
        </tng-progress-bar>
      </div>
    </web-demo>

    <h2>{{ 'meters.group.heading' | t }}</h2>
    <web-demo [title]="'meters.group.demo' | t" [code]="groupCode">
      <div class="stack">
        <tng-meter-group [value]="storage" [showPercent]="true" ariaLabel="Storage by type" />
        <tng-meter-group [value]="storage" size="sm" ariaLabel="Storage by type, small" />
        <tng-meter-group [value]="storage" size="xs" [showLegend]="false" ariaLabel="Storage by type, hairline" />
      </div>
    </web-demo>

    <h2>{{ 'meters.gauge.heading' | t }}</h2>
    <p class="muted" [tHtml]="'meters.gauge.intro'"></p>

    <web-demo [title]="'meters.gauge.center' | t" [code]="centerCode">
      <div class="gauges">
        <tng-gauge [value]="73" type="circle" label="Storage" [thresholds]="gaugeBands">
          <ng-template #center let-text="text"><b class="big">{{ text }}</b><span class="unit">GB</span></ng-template>
        </tng-gauge>
        <tng-gauge [value]="42" type="circle" [arc]="360" label="Tasks" [thresholds]="gaugeBands" [thickness]="10">
          <ng-template #center let-value><b class="big">{{ value }}</b><span class="unit">of 60</span></ng-template>
        </tng-gauge>
      </div>
    </web-demo>

    <web-demo [title]="'meters.gauge.width' | t" [code]="widthCode">
      <div class="gauges">
        <tng-gauge [value]="64" label="Width input" unit="%" width="9rem" />
        <tng-gauge class="small" [value]="64" type="circle" label="CSS variable" unit="%" />
        <tng-gauge [value]="64" type="meter" label="Fills the box" unit="%" width="100%" />
      </div>
    </web-demo>

    <h2>{{ 'meters.a11y.heading' | t }}</h2>
    <ul class="notes">
      <li [tHtml]="'meters.a11y.rank'"></li>
      <li [tHtml]="'meters.a11y.progress'"></li>
      <li [tHtml]="'meters.a11y.group'"></li>
      <li [tHtml]="'meters.a11y.gauge'"></li>
      <li [tHtml]="'meters.a11y.colour'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.25rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 0.5rem; }
    .muted { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .full { width: 100%; min-width: 0; }
    .stack { display: flex; flex-direction: column; gap: 1rem; width: 100%; max-width: 28rem; min-width: 0; }
    .gauges { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 1.5rem; width: 100%; }
    .big { font-size: 1.5rem; font-weight: 700; color: var(--tng-text); }
    .unit { margin-left: 0.25rem; font-size: 0.8rem; color: var(--tng-text-muted); }
    .small { --tng-gauge-size: 96px; }
    @media (max-width: 480px) { .small { --tng-gauge-size: 72px; } }
    .notes { padding-left: 1.25rem; line-height: 1.6; }
    .notes li { margin-bottom: 0.4rem; }
  `,
})
export class MetersPage {
  protected readonly picked = signal<TngRankItem | null>(null);
  protected readonly money = (v: number): string => '$' + v.toLocaleString('en-US') + 'k';

  protected readonly sources: TngRankItem[] = [
    { label: 'Direct', value: 840 },
    { label: 'Search', value: 1260 },
    { label: 'Referrals', value: 410, color: 'success' },
    { label: 'Newsletter', value: 275 },
    { label: 'Social media', value: 190, color: 'warning' },
    { label: 'Partners', value: 520 },
  ];

  protected readonly bands: TngProgressThreshold[] = [
    { upTo: 60, color: 'var(--tng-success)' },
    { upTo: 85, color: 'var(--tng-warning)' },
    { upTo: 100, color: 'var(--tng-danger)' },
  ];
  protected readonly gaugeBands: TngGaugeThreshold[] = [
    { upTo: 60, color: 'var(--tng-success)' },
    { upTo: 85, color: 'var(--tng-warning)' },
    { upTo: 100, color: 'var(--tng-danger)' },
  ];
  protected readonly storage: TngMeterItem[] = [
    { label: 'Documents', value: 32 },
    { label: 'Photos', value: 24 },
    { label: 'Backups', value: 18 },
    { label: 'Other', value: 6 },
  ];

  protected readonly rankCode = `<tng-rank-bars [items]="sources" sort="desc" [limit]="5" [showRank]="true" [format]="money" label="Revenue by source" />`;
  protected readonly rankClickCode = `<!-- interactive rows are buttons; the value is always printed -->
<tng-rank-bars [items]="sources" sort="desc" size="sm" [interactive]="true" color="info" (itemClick)="picked.set($event)" />`;
  protected readonly rankTs = `import { TngRankBars, TngRankItem } from 'tesserang/viz';

export class Demo {
  readonly sources: TngRankItem[] = [
    { label: 'Direct', value: 840 },
    { label: 'Search', value: 1260 },
    { label: 'Referrals', value: 410, color: 'success' },   // tone name or any CSS colour
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}`;
  protected readonly thresholdCode = `<!-- the first band whose upTo is at or above the percentage colours the fill -->
<tng-progress-bar [value]="72" [thresholds]="bands" [showValue]="true" height="1.25rem" ariaLabel="Disk usage" />`;
  protected readonly thresholdTs = `import { TngProgressBar, TngProgressThreshold } from 'tesserang';

readonly bands: TngProgressThreshold[] = [
  { upTo: 60, color: 'var(--tng-success)' },
  { upTo: 85, color: 'var(--tng-warning)' },
  { upTo: 100, color: 'var(--tng-danger)' },
];`;
  protected readonly sizeCode = `<tng-progress-bar [value]="60" />
<tng-progress-bar [value]="60" size="sm" />
<tng-progress-bar [value]="60" size="xs" [thresholds]="bands" />   <!-- hairline, no inner label -->`;
  protected readonly labelCode = `<tng-progress-bar [value]="4.1" [max]="10" height="1.4rem" valueText="4.1 of 10 GB" />

<tng-progress-bar [value]="3" [max]="5" height="1.4rem">
  <ng-template #label let-value let-max="max"><b>{{ value }}</b>/{{ max }} steps</ng-template>
</tng-progress-bar>`;
  protected readonly groupCode = `<tng-meter-group [value]="storage" [showPercent]="true" />
<tng-meter-group [value]="storage" size="sm" />
<tng-meter-group [value]="storage" size="xs" [showLegend]="false" />   <!-- a bare share strip -->`;
  protected readonly centerCode = `<tng-gauge [value]="73" type="circle" label="Storage" [thresholds]="bands">
  <ng-template #center let-text="text"><b>{{ text }}</b> GB</ng-template>
</tng-gauge>`;
  protected readonly widthCode = `<tng-gauge [value]="64" label="Width input" width="9rem" />
<!-- without width, --tng-gauge-size sets it, so a media query can resize the dial -->
<tng-gauge class="small" [value]="64" type="circle" />
<tng-gauge [value]="64" type="meter" width="100%" />

<style>
  .small { --tng-gauge-size: 96px; }
  @media (max-width: 480px) { .small { --tng-gauge-size: 72px; } }
</style>`;
}
