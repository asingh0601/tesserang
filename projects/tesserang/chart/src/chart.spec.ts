import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NgxChartKitComponent } from '@angx/ngx-chart-kit';
import { TngChart } from './chart';

@Component({
  imports: [TngChart],
  template: `
    <tng-chart
      [data]="data"
      [loading]="loading()"
      emptyText="Nothing here"
      [axisStep]="5"
      [axisMax]="20"
      [beginAtZero]="false"
      [animate]="false"
      [showShare]="true"
      legendPosition="top"
      locale="es"
      categoryHeader="Month"
      [seriesStyle]="{ barRadius: 4 }"
      [aspectRatio]="2"
    />
  `,
})
class Host {
  data = { labels: ['Jan', 'Feb'], series: [{ label: 'Sales', data: [10, 20] }] };
  loading = signal(false);
}

describe('TngChart input forwarding', () => {
  it('passes the extra inputs on to the chart kit', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const kit = f.debugElement.children[0].children.find((c) => c.componentInstance instanceof NgxChartKitComponent)!.componentInstance as NgxChartKitComponent;
    expect(kit.axisStep()).toBe(5);
    expect(kit.axisMax()).toBe(20);
    expect(kit.beginAtZero()).toBe(false);
    expect(kit.animate()).toBe(false);
    expect(kit.showShare()).toBe(true);
    expect(kit.legendPosition()).toBe('top');
    expect(kit.locale()).toBe('es');
    expect(kit.categoryHeader()).toBe('Month');
    expect(kit.emptyText()).toBe('Nothing here');
    expect(kit.seriesStyle()).toEqual({ barRadius: 4 });
    expect(kit.aspectRatio()).toBe(2);
    expect(kit.loading()).toBe(false);
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(kit.loading()).toBe(true);
  });

  it('keeps the kit English defaults when no text is given', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const kit = f.debugElement.children[0].children.find((c) => c.componentInstance instanceof NgxChartKitComponent)!.componentInstance as NgxChartKitComponent;
    expect(kit.loadingText()).toBe('Loading chart…');
    expect(kit.errorText()).toBe('This chart could not be displayed');
    expect(kit.emptyValueText()).toBe('No data');
  });
});
