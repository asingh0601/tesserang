import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';

/** Built in line icons. Any other name is treated as an icon font class (for example `bi bi-gear`). */
const PATHS: Record<string, string> = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  search: 'M4 11a7 7 0 1014 0 7 7 0 10-14 0M20 20l-4-4',
  bell: 'M6 9a6 6 0 1112 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20a2 2 0 004 0',
  sun: 'M8 12a4 4 0 108 0 4 4 0 10-8 0M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  monitor: 'M5 4h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM8 20h8M12 16v4',
  globe: 'M3 12a9 9 0 1018 0 9 9 0 10-18 0M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  palette: 'M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2s0-2 1.4-2h2.2a3 3 0 003-3C20.2 7 16.5 3 12 3zM7.5 11h.01M9.5 7.5h.01M14 7.5h.01M17 10.5h.01',
  'text-size': 'M3 19l5-13 5 13M5 14h6M15 19l3.5-8 3.5 8M16.5 17h4',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-right': 'M9 6l6 6-6 6',
  x: 'M6 6l12 12M18 6L6 18',
  check: 'M5 13l4 4 10-10',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  user: 'M8 8a4 4 0 108 0 4 4 0 10-8 0M4 21a8 8 0 0116 0',
  file: 'M7 3h7l5 5v13H7zM14 3v5h5',
  folder: 'M3 6h6l2 2h10v11H3z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  dot: 'M12 12h.01',
  'chevron-left': 'M15 6l-6 6 6 6',
  'chevrons-left': 'M11 6l-6 6 6 6M19 6l-6 6 6 6',
  'chevrons-right': 'M13 6l6 6-6 6M5 6l6 6-6 6',
  'arrow-up': 'M12 19V5M5 12l7-7 7 7',
  'arrow-down': 'M12 5v14M19 12l-7 7-7-7',
  sort: 'M8 9l4-4 4 4M8 15l4 4 4-4',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  columns: 'M4 4h16v16H4zM10 4v16M16 4v16',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  copy: 'M9 9h11v11H9zM5 15V4h11',
  code: 'M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  zap: 'M13 2L4 14h7l-1 8 9-12h-7z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
};

@Component({
  selector: 'tng-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-icon', 'aria-hidden': 'true' },
  template: `
    @if (path(); as d) {
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path [attr.d]="d" />
      </svg>
    } @else if (name()) {
      <i [class]="name()"></i>
    }
  `,
  styles: `
    .tng-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.15rem;
      height: 1.15rem;
      flex: none;
    }
    .tng-icon svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class TngIcon {
  readonly name = input<string | undefined>();
  protected readonly path = computed(() => PATHS[this.name() ?? ''] ?? null);
}
