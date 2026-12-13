import { Component, signal } from '@angular/core';
import { TngFunnel, TngFunnelStage, TngHeatmap, TngHeatmapCell, TngHeatmapDay, TngSankey, TngSankeyLink, TngSankeyNode, TngTreemap, TngTreemapClick, TngTreemapNode } from 'tesserang/viz';
import { DemoBlock } from '../shared/demo-block';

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
  imports: [TngHeatmap, TngTreemap, TngFunnel, TngSankey, DemoBlock],
  template: `
    <h1>Heatmap, treemap, funnel and Sankey</h1>
    <p class="lead">
      Four more chart types drawn as plain SVG, with no chart library. They fit their container (check them at phone width),
      follow the theme and dark mode, show tooltips, and can be used with the keyboard.
    </p>

    <h2>Heatmap</h2>

    <web-demo title="Matrix" [code]="matrixCode" [ts]="matrixTs">
      <div class="full">
        <tng-heatmap [data]="traffic" [rowLabels]="days" [columnLabels]="hours" label="Support tickets by weekday and hour" [showValues]="true" [cellHeight]="32" (cellClick)="cell.set($event)" />
        <p class="muted">Arrow keys move between cells, Home and End jump along the row. Clicked: <code>{{ cellText() }}</code></p>
      </div>
    </web-demo>

    <web-demo title="Calendar (weeks like a contribution graph)" [code]="calCode" [ts]="calTs">
      <div class="full">
        <tng-heatmap type="calendar" [data]="activity" end="2026-12-12" label="Commits per day in the last year" />
      </div>
    </web-demo>

    <web-demo title="Custom colours, range and format" [code]="colorCode" [ts]="matrixTs">
      <div class="full">
        <tng-heatmap
          [data]="traffic"
          [rowLabels]="days"
          [columnLabels]="hours"
          [colors]="['#fef3c7', '#fcd34d', '#f59e0b', '#dc2626']"
          [min]="0"
          [max]="60"
          [format]="tickets"
          label="Ticket load"
        />
      </div>
    </web-demo>

    <h2>Treemap</h2>

    <web-demo title="Drill down with breadcrumb" [code]="treeCode" [ts]="treeTs">
      <div class="full">
        <tng-treemap [data]="spend" rootLabel="Company spend" [height]="340" [format]="money" label="Annual spend by department" (tileClick)="picked.set($event)" />
        <p class="muted">Click or press Enter on a tile to open it; Escape or the Back button leaves. Last tile: <code>{{ pickedText() }}</code></p>
      </div>
    </web-demo>

    <web-demo title="Colour by a field" [code]="fieldCode" [ts]="treeTs">
      <div class="full">
        <tng-treemap [data]="files" colorBy="kind" [height]="280" [format]="size" label="Disk usage by file type" />
      </div>
    </web-demo>

    <h2>Funnel</h2>

    <web-demo title="Funnel, vertical" [code]="funnelCode" [ts]="funnelTs">
      <div class="full"><tng-funnel [stages]="stages" label="Sign-up funnel" /></div>
    </web-demo>

    <web-demo title="Horizontal and as bars" [code]="funnelBarsCode" [ts]="funnelTs">
      <div class="full">
        <tng-funnel [stages]="stages" orientation="horizontal" [height]="260" label="Sign-up funnel, horizontal" />
        <tng-funnel class="gap" [stages]="stages" variant="bars" label="Sign-up funnel as bars" />
      </div>
    </web-demo>

    <h2>Sankey</h2>

    <web-demo title="Flow between nodes" [code]="sankeyCode" [ts]="sankeyTs">
      <div class="full"><tng-sankey [nodes]="skNodes" [links]="skLinks" [height]="340" label="Where visitors go" /></div>
    </web-demo>

    <web-demo title="Cycles are ignored" [code]="cycleCode" [ts]="sankeyTs">
      <div class="full">
        <p class="muted">The links from <code>Review</code> back to <code>Doing</code> and from <code>Done</code> back to <code>Todo</code> would close cycles, so they are dropped and the chart stays valid.</p>
        <tng-sankey [nodes]="[]" [links]="cyc" [height]="200" linkColor="source" label="Workflow with a loop" />
      </div>
    </web-demo>

    <h2>Dashboard combination</h2>

    <web-demo title="Four charts on one page" [code]="dashCode" [ts]="funnelTs">
      <div class="dash">
        <section><h3>Funnel</h3><tng-funnel [stages]="stages" [stageHeight]="40" [showConversion]="false" label="Funnel" /></section>
        <section><h3>Spend</h3><tng-treemap [data]="spend" rootLabel="Spend" [height]="230" [format]="money" label="Spend treemap" /></section>
        <section><h3>Activity</h3><tng-heatmap type="calendar" [data]="activity" end="2026-12-12" [showLegend]="false" label="Activity calendar" /></section>
        <section><h3>Traffic flow</h3><tng-sankey [nodes]="skNodes" [links]="skLinks" [height]="230" linkColor="source" label="Traffic sankey" /></section>
      </div>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul class="notes">
      <li><b>Heatmap</b>: an ARIA grid. One cell is in the tab order; arrows move between cells, Home and End jump along a row, Ctrl+Home and Ctrl+End go to the first and last cell, Enter or Space emits <code>cellClick</code>. Every cell has a name such as "Tue, 14: 42".</li>
      <li><b>Treemap</b>: tiles are buttons in one tab stop. Arrows, Home and End move, Enter or Space opens a tile or reports a click, Escape and Backspace go back. The breadcrumb is a real <code>nav</code>, and a status region announces the new path. Labels that do not fit are hidden, but the name stays available.</li>
      <li><b>Funnel</b>: the picture is hidden from assistive technology and replaced by a text list with value, share of the first stage and conversion from the previous stage.</li>
      <li><b>Sankey</b>: nodes are focusable (one tab stop); Up and Down move within a column, Left and Right follow the largest flow. Focus highlights connected links like hover does, and each node's name lists what flows in and out.</li>
      <li>Colour is never the only carrier of information: values are in tooltips, cell names and labels. Animation stops under <code>prefers-reduced-motion</code>. Every text (empty message, hints, words in the tooltips) is an input.</li>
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
    return c ? `${c.rowLabel} ${c.columnLabel} = ${c.value}` : 'none yet';
  }

  protected pickedText(): string {
    const p = this.picked();
    return p ? `${p.path.join(' / ')} = ${p.value}` : 'none yet';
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
