import { Component, signal } from '@angular/core';
import { TngAvatar, TngBreadcrumb, TngBreadcrumbItem, TngButton, TngCard, TngCodeBlock, TngSegmentOption, TngSegmented, TngStat, TngTag } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngTag, TngAvatar, TngCard, TngStat, TngSegmented, TngBreadcrumb, TngCodeBlock, TngButton, DemoBlock],
  template: `
    <h1>Tag, avatar, card, stat, segmented, breadcrumb, code block</h1>
    <p class="lead">Small display pieces for labels, people, summaries, choices, location and code.</p>

    <h2>Tag</h2>
    <p>A short status label such as Paid or Draft. The colour is a hint, so always keep the meaning in the text as well.</p>
    <web-demo title="Severities" [code]="tagCode">
      <div class="row">
        <tng-tag>Neutral</tng-tag>
        <tng-tag severity="primary">Primary</tng-tag>
        <tng-tag severity="success">Paid</tng-tag>
        <tng-tag severity="warn">Pending</tng-tag>
        <tng-tag severity="danger">Overdue</tng-tag>
      </div>
    </web-demo>
    <web-demo title="Square corners" [code]="tagSquareCode">
      <div class="row">
        <tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>
        <tng-tag [rounded]="false" severity="success">Stable</tng-tag>
        <tng-tag [rounded]="false" severity="danger">Deprecated</tng-tag>
      </div>
    </web-demo>
    <p class="note"><strong>Accessibility.</strong> A tag is plain text with no role. Do not rely on colour alone: write the state out ("Overdue", not just a red dot).</p>

    <h2>Avatar</h2>
    <p>A round picture, or the initials of the name when there is no picture (or it fails to load).</p>
    <web-demo title="Initials and sizes" [code]="avatarCode">
      <div class="row">
        <tng-avatar label="Asha Rao" size="sm" />
        <tng-avatar label="Asha Rao" />
        <tng-avatar label="Asha Rao" size="lg" />
        <tng-avatar label="Madonna" />
        <tng-avatar label="" />
      </div>
    </web-demo>
    <web-demo title="Picture with fallback" [code]="avatarImgCode">
      <div class="row">
        <tng-avatar label="Broken link" image="/does-not-exist.png" size="lg" />
        <tng-avatar label="Pixel" image="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'%3E%3Crect width='4' height='4' fill='%230f766e'/%3E%3Ccircle cx='2' cy='2' r='1.2' fill='white'/%3E%3C/svg%3E" size="lg" />
      </div>
    </web-demo>
    <p class="note"><strong>Accessibility.</strong> The avatar has <code>role="img"</code> and uses <code>label</code> as its accessible name, so give it the person's full name. An avatar without a label is exposed with no name.</p>

    <h2>Card</h2>
    <p>A bordered surface with an optional title, subtitle, actions slot and footer slot.</p>
    <web-demo title="Title, actions and footer" [code]="cardCode">
      <div class="cards">
        <tng-card title="Invoice 1042" subtitle="Due 30 June">
          <button actions tng-button variant="outline" size="sm">Edit</button>
          <p class="flat">Design retainer for June, including two review rounds.</p>
          <div footer class="row"><tng-tag severity="warn">Pending</tng-tag><span class="muted">3 days left</span></div>
        </tng-card>
        <tng-card>
          <p class="flat">A card without a title is just a padded surface for your own content.</p>
        </tng-card>
      </div>
    </web-demo>
    <p class="note"><strong>Accessibility.</strong> The title renders as an <code>h3</code>. Place cards under an <code>h2</code> so the heading order stays correct; a card is not a landmark.</p>

    <h2>Stat</h2>
    <p>A figure with a label and an optional change. The trend sets the colour and arrow of the change.</p>
    <web-demo title="Trends" [code]="statCode">
      <div class="cards">
        <tng-card><tng-stat label="Revenue" value="$48,200" change="+12.4% vs last month" trend="up" /></tng-card>
        <tng-card><tng-stat label="Refunds" value="23" change="-3.1%" trend="down" /></tng-card>
        <tng-card><tng-stat label="Active users" value="1,284" change="No change" trend="flat" /></tng-card>
      </div>
    </web-demo>
    <p class="note"><strong>Accessibility.</strong> The change text should say what it means ("+12.4% vs last month"); the arrow and colour only repeat it.</p>

    <web-demo title="Stat with a sparkline and a trend chip" [code]="statSparkCode" [ts]="statSparkTs">
      <div class="cards">
        <tng-card><tng-stat label="Revenue" value="$48,200" [delta]="12.4" [sparkline]="revenue" locale="en" /></tng-card>
        <tng-card><tng-stat label="Refunds" value="23" [delta]="-3.1" [sparkline]="refunds" sparklineType="bar" locale="en" /></tng-card>
        <tng-card><tng-stat label="Active users" value="1,284" change="vs last week" [delta]="0" [sparkline]="users" sparklineType="line" /></tng-card>
      </div>
    </web-demo>
    <p class="note"><strong>Sparkline and chip.</strong> <code>sparkline</code> takes a number array and draws a <code>tng-sparkline</code> under the value (its own text summary is the accessible name unless you set <code>sparklineLabel</code>); <code>delta</code> is a percentage that shows a chip with an arrow. The chip is announced as "Up 12.4%", so it does not rely on colour. Without these inputs the stat looks exactly as before; you can also project your own chart with the <code>tngStatSparkline</code> attribute.</p>

    <h2>Segmented</h2>
    <p>Pick one of a few options. It behaves like a radio group: one tab stop, arrow keys, Home and End move and select.</p>
    <web-demo title="Two way value" [code]="segCode">
      <div class="col">
        <tng-segmented [options]="views" [(value)]="view" label="View" />
        <span class="muted">Selected: {{ view() }}</span>
      </div>
    </web-demo>
    <web-demo title="With a disabled option" [code]="segDisabledCode">
      <tng-segmented [options]="plans" [(value)]="plan" label="Plan" />
    </web-demo>
    <p class="note"><strong>Accessibility.</strong> <code>role="radiogroup"</code> with <code>role="radio"</code> buttons; set <code>label</code> to name the group. Disabled options are skipped by the arrow keys.</p>

    <h2>Breadcrumb</h2>
    <p>The path to the current page. Items with a <code>link</code> navigate with the router; the last item is the current page.</p>
    <web-demo title="Trail" [code]="crumbCode">
      <tng-breadcrumb [items]="crumbs" />
    </web-demo>
    <web-demo title="Long trail wraps" [code]="crumbLongCode">
      <tng-breadcrumb [items]="longCrumbs" />
    </web-demo>
    <web-demo title="Collapse the middle with maxItems" [code]="crumbMaxCode">
      <div class="col">
        <tng-breadcrumb [items]="deepCrumbs" [maxItems]="3" />
        <tng-breadcrumb [items]="deepCrumbs" [maxItems]="2" moreLabel="Show the pages in between" />
      </div>
    </web-demo>
    <p>With <code>maxItems</code> the first and the last items stay and the ones in between collapse into an ellipsis button. It opens a menu of the hidden items; choose one to navigate. The default is unlimited, so existing trails look the same.</p>
    <p class="note"><strong>Accessibility.</strong> A <code>nav</code> landmark named Breadcrumb; the last item has <code>aria-current="page"</code>. The ellipsis is a button named by <code>moreLabel</code> with <code>aria-haspopup="menu"</code> and <code>aria-expanded</code>; <kbd>Enter</kbd> or <kbd>Space</kbd> opens the menu, <kbd>Arrow</kbd> keys move, <kbd>Escape</kbd> closes it and focus returns to the button.</p>

    <h2>Code block</h2>
    <p>A highlighted listing with a copy button. The text is always escaped, so HTML in the code is shown, never run.</p>
    <web-demo title="HTML and TypeScript" [code]="codeCode">
      <div class="col">
        <tng-code-block [code]="sampleHtml" language="html" />
        <tng-code-block [code]="sampleTs" language="ts" />
      </div>
    </web-demo>
    <web-demo title="Hostile markup is displayed as text" [code]="codeEscCode">
      <tng-code-block [code]="evil" />
    </web-demo>
    <p class="note"><strong>Accessibility.</strong> The copy button is a real button whose name switches to "Copied"; the listing scrolls sideways and can be reached by keyboard in browsers that make scrollers focusable.</p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2.2rem 0 0.4rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .col { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem; width: 100%; }
    .flat { margin: 0; }
    .muted { color: var(--tng-text-muted); }
    .note { color: var(--tng-text-muted); font-size: 0.9rem; }
  `,
})
export class DisplayPage {
  protected readonly revenue = [31, 34, 33, 38, 36, 41, 45, 44, 48];
  protected readonly refunds = [4, 3, 5, 2, 3, 4, 2, 3];
  protected readonly users = [12, 12, 13, 12, 12, 13, 12];

  protected readonly view = signal('list');
  protected readonly views: TngSegmentOption[] = [
    { label: 'List', value: 'list' },
    { label: 'Board', value: 'board' },
    { label: 'Calendar', value: 'calendar' },
  ];
  protected readonly plan = signal('team');
  protected readonly plans: TngSegmentOption[] = [
    { label: 'Solo', value: 'solo' },
    { label: 'Team', value: 'team' },
    { label: 'Enterprise', value: 'ent', disabled: true },
  ];
  protected readonly deepCrumbs: TngBreadcrumbItem[] = [
    { label: 'Home', link: '/' },
    { label: 'Components', link: '/components' },
    { label: 'Data', link: '/components' },
    { label: 'Grids', link: '/components' },
    { label: 'Data grid' },
  ];
  protected readonly crumbs: TngBreadcrumbItem[] = [{ label: 'Home', link: '/' }, { label: 'Components', link: '/components' }, { label: 'Display' }];
  protected readonly longCrumbs: TngBreadcrumbItem[] = [
    { label: 'Home', link: '/' },
    { label: 'Components', link: '/components' },
    { label: 'Data', link: '/components' },
    { label: 'A very long section title that keeps going', link: '/components' },
    { label: 'Current page with a long name' },
  ];

  protected readonly sampleHtml = `<tng-card title="Hello">
  <p>{{ message }}</p>
</tng-card>`;
  protected readonly sampleTs = `const total = items.reduce((sum, i) => sum + i.price, 0);
console.log('Total', total);`;
  protected readonly evil = `<img src=x onerror="alert(1)">
<script>alert('xss')</script>
<a href="javascript:alert(1)">click</a>`;

  protected readonly tagCode = `<tng-tag>Neutral</tng-tag>
<tng-tag severity="primary">Primary</tng-tag>
<tng-tag severity="success">Paid</tng-tag>
<tng-tag severity="warn">Pending</tng-tag>
<tng-tag severity="danger">Overdue</tng-tag>`;
  protected readonly tagSquareCode = `<tng-tag [rounded]="false" severity="primary">v1.4</tng-tag>`;
  protected readonly avatarCode = `<tng-avatar label="Asha Rao" size="sm" />
<tng-avatar label="Asha Rao" />
<tng-avatar label="Asha Rao" size="lg" />`;
  protected readonly avatarImgCode = `<tng-avatar label="Asha Rao" image="/assets/asha.jpg" size="lg" />`;
  protected readonly cardCode = `<tng-card title="Invoice 1042" subtitle="Due 30 June">
  <button actions tng-button variant="outline" size="sm">Edit</button>
  <p>Design retainer for June.</p>
  <div footer><tng-tag severity="warn">Pending</tng-tag></div>
</tng-card>`;
  protected readonly statCode = `<tng-stat label="Revenue" value="$48,200" change="+12.4% vs last month" trend="up" />
<tng-stat label="Refunds" value="23" change="-3.1%" trend="down" />
<tng-stat label="Active users" value="1,284" change="No change" trend="flat" />`;
  protected readonly statSparkCode = `<tng-stat label="Revenue" value="$48,200" [delta]="12.4" [sparkline]="revenue" />
<tng-stat label="Refunds" value="23" [delta]="-3.1" [sparkline]="refunds" sparklineType="bar" />
<tng-stat label="Active users" value="1,284" [delta]="0" [sparkline]="users" sparklineType="line" />`;
  protected readonly statSparkTs = `import { TngStat } from 'tesserang';

revenue = [31, 34, 33, 38, 36, 41, 45, 44, 48];   // oldest first
refunds = [4, 3, 5, 2, 3, 4, 2, 3];
users = [12, 12, 13, 12, 12, 13, 12];`;
  protected readonly segCode = `<tng-segmented [options]="views" [(value)]="view" label="View" />

views: TngSegmentOption[] = [
  { label: 'List', value: 'list' },
  { label: 'Board', value: 'board' },
  { label: 'Calendar', value: 'calendar' },
];`;
  protected readonly segDisabledCode = `<tng-segmented [options]="plans" [(value)]="plan" label="Plan" />

plans = [{ label: 'Solo', value: 'solo' }, { label: 'Enterprise', value: 'ent', disabled: true }];`;
  protected readonly crumbCode = `<tng-breadcrumb [items]="[
  { label: 'Home', link: '/' },
  { label: 'Components', link: '/components' },
  { label: 'Display' }
]" />`;
  protected readonly crumbMaxCode = `<tng-breadcrumb [items]="trail" [maxItems]="3" />
<tng-breadcrumb [items]="trail" [maxItems]="2" moreLabel="Show the pages in between" />`;
  protected readonly crumbLongCode = `<tng-breadcrumb [items]="trail" />`;
  protected readonly codeCode = `<tng-code-block [code]="source" language="html" />`;
  protected readonly codeEscCode = `<tng-code-block [code]="untrustedText" />`;
}
