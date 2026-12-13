import { Component, signal } from '@angular/core';
import { TngFunnel, TngFunnelStage, TngHeatmap, TngHeatmapCell, TngHeatmapDay, TngSankey, TngSankeyLink, TngSankeyNode, TngTreemap, TngTreemapClick, TngTreemapNode } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './viz-page.en.json';

registerEn('viz', en);

function calendarDays(): TngHeatmapDay[] {
  // a deterministic pseudo-random year of activity ending on 2026-12-12
  const out: TngHeatmapDay[] = [];
  let seed = 7;
  const rnd = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 364; i++) {
    const d = new Date(2026, 11, 12 - i);
    const weekday = d.getDay();
    if (weekday === 0 || weekday === 6 ? rnd() < 0.7 : rnd() < 0.18) continue;
    out.push({ date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, value: Math.round(rnd() * rnd() * 14) });
  }
  return out;
}

@Component({
  imports: [TngHeatmap, TngTreemap, TngFunnel, TngSankey, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'viz.title' | t }}</h1>
    <p class="lead">{{ 'viz.lead' | t }}</p>

    <h2>{{ 'viz.heatmap.heading' | t }}</h2>

    <web-demo [title]="'viz.heatmap.matrix.title' | t" [code]="matrixCode" [ts]="matrixTs">
      <div class="full">
        <tng-heatmap [data]="traffic" [rowLabels]="days" [columnLabels]="hours" [label]="'viz.heatmap.matrix.label' | t" [showValues]="true" [cellHeight]="32" (cellClick)="cell.set($event)" />
        <p class="muted" [tHtml]="'viz.heatmap.matrix.hint'" [tHtmlParams]="{ value: cellText() || ('viz.noneYet' | t) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'viz.heatmap.calendar.title' | t" [code]="calCode" [ts]="calTs">
      <div class="full">
        <tng-heatmap type="calendar" [data]="activity" end="2026-12-12" [label]="'viz.heatmap.calendar.label' | t" />
      </div>
    </web-demo>

    <web-demo [title]="'viz.heatmap.colors.title' | t" [code]="colorCode" [ts]="matrixTs">
      <div class="full">
        <tng-heatmap
          [data]="traffic"
          [rowLabels]="days"
          [columnLabels]="hours"
          [colors]="['#fef3c7', '#fcd34d', '#f59e0b', '#dc2626']"
          [min]="0"
          [max]="60"
          [format]="tickets"
          [label]="'viz.heatmap.colors.label' | t"
        />
      </div>
    </web-demo>

    <h2>{{ 'viz.treemap.heading' | t }}</h2>

    <web-demo [title]="'viz.treemap.drill.title' | t" [code]="treeCode" [ts]="treeTs">
      <div class="full">
        <tng-treemap [data]="spend" [rootLabel]="'viz.treemap.drill.rootLabel' | t" [height]="340" [format]="money" [label]="'viz.treemap.drill.label' | t" (tileClick)="picked.set($event)" />
        <p class="muted" [tHtml]="'viz.treemap.drill.hint'" [tHtmlParams]="{ value: pickedText() || ('viz.noneYet' | t) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'viz.treemap.field.title' | t" [code]="fieldCode" [ts]="treeTs">
      <div class="full">
        <tng-treemap [data]="files" colorBy="kind" [height]="280" [format]="size" [label]="'viz.treemap.field.label' | t" />
      </div>
    </web-demo>

    <h2>{{ 'viz.funnel.heading' | t }}</h2>

    <web-demo [title]="'viz.funnel.vertical.title' | t" [code]="funnelCode" [ts]="funnelTs">
      <div class="full"><tng-funnel [stages]="stages" [label]="'viz.funnel.vertical.label' | t" /></div>
    </web-demo>

    <web-demo [title]="'viz.funnel.horizontal.title' | t" [code]="funnelBarsCode" [ts]="funnelTs">
      <div class="full">
        <tng-funnel [stages]="stages" orientation="horizontal" [height]="260" [label]="'viz.funnel.horizontal.label' | t" />
        <tng-funnel class="gap" [stages]="stages" variant="bars" [label]="'viz.funnel.horizontal.barsLabel' | t" />
      </div>
    </web-demo>

    <h2>{{ 'viz.sankey.heading' | t }}</h2>

    <web-demo [title]="'viz.sankey.flow.title' | t" [code]="sankeyCode" [ts]="sankeyTs">
      <div class="full"><tng-sankey [nodes]="skNodes" [links]="skLinks" [height]="340" [label]="'viz.sankey.flow.label' | t" /></div>
    </web-demo>

    <web-demo [title]="'viz.sankey.cycles.title' | t" [code]="cycleCode" [ts]="sankeyTs">
      <div class="full">
        <p class="muted" [tHtml]="'viz.sankey.cycles.text'"></p>
        <tng-sankey [nodes]="[]" [links]="cyc" [height]="200" linkColor="source" [label]="'viz.sankey.cycles.label' | t" />
      </div>
    </web-demo>

    <h2>{{ 'viz.dashboard.heading' | t }}</h2>

    <web-demo [title]="'viz.dashboard.title' | t" [code]="dashCode" [ts]="funnelTs">
      <div class="dash">
        <section><h3>{{ 'viz.dashboard.funnel' | t }}</h3><tng-funnel [stages]="stages" [stageHeight]="40" [showConversion]="false" [label]="'viz.dashboard.funnel' | t" /></section>
        <section><h3>{{ 'viz.dashboard.spend' | t }}</h3><tng-treemap [data]="spend" [rootLabel]="'viz.dashboard.spend' | t" [height]="230" [format]="money" [label]="'viz.dashboard.spendLabel' | t" /></section>
        <section><h3>{{ 'viz.dashboard.activity' | t }}</h3><tng-heatmap type="calendar" [data]="activity" end="2026-12-12" [showLegend]="false" [label]="'viz.dashboard.activityLabel' | t" /></section>
        <section><h3>{{ 'viz.dashboard.traffic' | t }}</h3><tng-sankey [nodes]="skNodes" [links]="skLinks" [height]="230" linkColor="source" [label]="'viz.dashboard.trafficLabel' | t" /></section>
      </div>
    </web-demo>

    <h2>{{ 'viz.a11y.heading' | t }}</h2>
    <ul class="notes">
      <li [tHtml]="'viz.a11y.heatmap'"></li>
      <li [tHtml]="'viz.a11y.treemap'"></li>
      <li [tHtml]="'viz.a11y.funnel'"></li>
      <li [tHtml]="'viz.a11y.sankey'"></li>
      <li [tHtml]="'viz.a11y.colour'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.25rem; }
    h3 { margin: 0 0 0.5rem; font-size: 0.95rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .full { width: 100%; min-width: 0; }
    .gap { margin-top: 1.5rem; }
    .muted { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .dash { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 1.25rem; width: 100%; }
    .dash section { min-width: 0; padding: 0.9rem; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface); }
    .notes { padding-left: 1.25rem; line-height: 1.6; }
    .notes li { margin-bottom: 0.4rem; }
  `,
})
export class VizPage {
  protected readonly cell = signal<TngHeatmapCell | null>(null);
  protected readonly picked = signal<TngTreemapClick | null>(null);

  protected cellText(): string {
    const c = this.cell();
    return c ? `${c.rowLabel} ${c.columnLabel} = ${c.value}` : '';
  }

  protected pickedText(): string {
    const p = this.picked();
    return p ? `${p.path.join(' / ')} = ${p.value}` : '';
  }

  protected readonly days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly hours = ['8', '9', '10', '11', '12', '13', '14', '15', '16', '17'];
  protected readonly traffic: (number | null)[][] = [
    [4, 12, 28, 41, 22, 19, 33, 38, 26, 9],
    [6, 15, 31, 44, 25, 21, 36, 42, 29, 11],
    [5, 14, 27, 39, 24, 18, 35, 40, 27, 10],
    [7, 16, 33, 47, 28, 22, 38, 45, 31, 12],
    [3, 11, 24, 35, 21, 16, 29, 32, 20, 6],
    [0, 2, 5, 9, 7, null, 4, 3, 2, 0],
    [0, 1, 3, 4, 2, 1, 2, null, 1, 0],
  ];
  protected readonly activity = calendarDays();
  protected readonly tickets = (v: number): string => `${v} tickets`;

  protected readonly spend: TngTreemapNode = {
    name: 'Company',
    children: [
      { name: 'Engineering', children: [{ name: 'Platform', value: 820000 }, { name: 'Mobile', value: 540000 }, { name: 'Data', value: 410000 }, { name: 'QA', value: 230000 }] },
      { name: 'Sales', children: [{ name: 'Enterprise', value: 610000 }, { name: 'SMB', value: 380000 }, { name: 'Partners', value: 150000 }] },
      { name: 'Marketing', children: [{ name: 'Events', value: 260000 }, { name: 'Content', value: 170000 }, { name: 'Paid', value: 330000 }] },
      { name: 'Support', value: 420000 },
      { name: 'People', children: [{ name: 'Recruiting', value: 190000 }, { name: 'Benefits', value: 240000 }] },
      { name: 'Facilities', value: 150000 },
      { name: 'Legal', value: 90000 },
    ],
  };
  protected readonly money = (v: number): string => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v / 1000)}k`);

  protected readonly files: TngTreemapNode[] = [
    { name: 'Videos', value: 182, kind: 'media' },
    { name: 'Photos', value: 96, kind: 'media' },
    { name: 'Source code', value: 41, kind: 'work' },
    { name: 'Documents', value: 58, kind: 'work' },
    { name: 'Backups', value: 120, kind: 'system' },
    { name: 'Apps', value: 77, kind: 'system' },
    { name: 'Music', value: 33, kind: 'media' },
    { name: 'Other', value: 19, kind: 'other' },
  ];
  protected readonly size = (v: number): string => `${v} GB`;

  protected readonly stages: TngFunnelStage[] = [
    { label: 'Visitors', value: 48200 },
    { label: 'Sign-ups', value: 12650 },
    { label: 'Activated', value: 7480 },
    { label: 'Trial started', value: 3120 },
    { label: 'Paid', value: 1140 },
  ];

  protected readonly skNodes: TngSankeyNode[] = [
    { id: 'search', label: 'Search' },
    { id: 'social', label: 'Social' },
    { id: 'direct', label: 'Direct' },
    { id: 'home', label: 'Home page' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'docs', label: 'Docs' },
    { id: 'signup', label: 'Sign-up' },
    { id: 'exit', label: 'Left' },
  ];
  protected readonly skLinks: TngSankeyLink[] = [
    { source: 'search', target: 'home', value: 5200 },
    { source: 'search', target: 'docs', value: 3100 },
    { source: 'social', target: 'home', value: 2400 },
    { source: 'social', target: 'pricing', value: 900 },
    { source: 'direct', target: 'home', value: 1800 },
    { source: 'direct', target: 'pricing', value: 1200 },
    { source: 'home', target: 'pricing', value: 3300 },
    { source: 'home', target: 'signup', value: 1900 },
    { source: 'home', target: 'exit', value: 4200 },
    { source: 'docs', target: 'signup', value: 1100 },
    { source: 'docs', target: 'exit', value: 2000 },
    { source: 'pricing', target: 'signup', value: 2300 },
    { source: 'pricing', target: 'exit', value: 3200 },
  ];
  protected readonly cyc: TngSankeyLink[] = [
    { source: 'Todo', target: 'Doing', value: 30 },
    { source: 'Doing', target: 'Review', value: 24 },
    { source: 'Review', target: 'Done', value: 20 },
    { source: 'Review', target: 'Doing', value: 4 },
    { source: 'Done', target: 'Todo', value: 3 },
  ];

  protected readonly matrixCode = `<tng-heatmap
  [data]="traffic"
  [rowLabels]="days"
  [columnLabels]="hours"
  [showValues]="true"
  label="Support tickets by weekday and hour"
  (cellClick)="cell.set($event)" />`;
  protected readonly matrixTs = `import { TngHeatmap, TngHeatmapCell } from 'tesserang/viz';

@Component({ imports: [TngHeatmap], /* ... */ })
export class Demo {
  days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  hours = ['8', '9', '10', '11', '12', '13', '14', '15', '16', '17'];
  // rows by columns; null or NaN leaves a cell empty
  traffic: (number | null)[][] = [
    [4, 12, 28, 41, 22, 19, 33, 38, 26, 9],
    /* ... */
  ];
  cell = signal<TngHeatmapCell | null>(null);
}`;
  protected readonly calCode = `<tng-heatmap type="calendar" [data]="activity" end="2026-12-12" label="Commits per day in the last year" />

<!-- data: [{ date: '2026-12-11', value: 5 }, ...]  weekStart="1" starts weeks on Monday -->`;
  protected readonly calTs = `import { TngHeatmap, TngHeatmapDay } from 'tesserang/viz';

export class Demo {
  activity: TngHeatmapDay[] = [
    { date: '2026-12-11', value: 5 },
    { date: '2026-12-10', value: 0 },
    /* days without an item are drawn as empty cells */
  ];
}`;
  protected readonly colorCode = `<tng-heatmap
  [data]="traffic" [rowLabels]="days" [columnLabels]="hours"
  [colors]="['#fef3c7', '#fcd34d', '#f59e0b', '#dc2626']"
  [min]="0" [max]="60"
  [format]="tickets" />`;
  protected readonly treeCode = `<tng-treemap [data]="spend" rootLabel="Company spend" [height]="340"
  [format]="money" label="Annual spend by department"
  (tileClick)="picked.set($event)" />`;
  protected readonly treeTs = `import { TngTreemap, TngTreemapNode } from 'tesserang/viz';

export class Demo {
  spend: TngTreemapNode = {
    name: 'Company',
    children: [
      { name: 'Engineering', children: [{ name: 'Platform', value: 820000 }, { name: 'Mobile', value: 540000 }] },
      { name: 'Support', value: 420000 },
      /* a parent's size is the sum of its children */
    ],
  };
  money = (v: number) => '$' + Math.round(v / 1000) + 'k';
}`;
  protected readonly fieldCode = `<!-- colorBy="branch" (default), "depth", or the name of a field on the nodes -->
<tng-treemap [data]="files" colorBy="kind" [format]="size" />`;
  protected readonly funnelCode = `<tng-funnel [stages]="stages" label="Sign-up funnel" />`;
  protected readonly funnelTs = `import { TngFunnel, TngFunnelStage } from 'tesserang/viz';

export class Demo {
  stages: TngFunnelStage[] = [
    { label: 'Visitors', value: 48200 },
    { label: 'Sign-ups', value: 12650 },
    { label: 'Paid', value: 1140 },
  ];
}`;
  protected readonly funnelBarsCode = `<tng-funnel [stages]="stages" orientation="horizontal" [height]="260" />
<tng-funnel [stages]="stages" variant="bars" />`;
  protected readonly sankeyCode = `<tng-sankey [nodes]="skNodes" [links]="skLinks" [height]="340" label="Where visitors go" />

<!-- linkColor="source" | "target" | "gradient" (default); nodeWidth and nodePadding tune the bars -->`;
  protected readonly sankeyTs = `import { TngSankey, TngSankeyLink, TngSankeyNode } from 'tesserang/viz';

export class Demo {
  skNodes: TngSankeyNode[] = [{ id: 'search', label: 'Search' }, { id: 'home', label: 'Home page' } /* ... */];
  skLinks: TngSankeyLink[] = [
    { source: 'search', target: 'home', value: 5200 },
    /* nodes that only appear in links are created from their id */
  ];
}`;
  protected readonly cycleCode = `<tng-sankey [nodes]="[]" [links]="cyc" linkColor="source" />`;
  protected readonly dashCode = `<section><tng-funnel [stages]="stages" [showConversion]="false" /></section>
<section><tng-treemap [data]="spend" [height]="230" /></section>
<section><tng-heatmap type="calendar" [data]="activity" [showLegend]="false" /></section>
<section><tng-sankey [nodes]="skNodes" [links]="skLinks" linkColor="source" /></section>`;
}
