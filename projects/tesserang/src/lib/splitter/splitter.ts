import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  inject,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

/**
 * Resizable panes separated by draggable gutters. Each `tng-splitter-panel` takes a `size` in percent
 * (those without share what is left) and an optional `minSize`. Gutters are focusable separators:
 * arrow keys resize by `keyStep` percent, Home and End push to the limits. Give the splitter a height.
 *
 *     <tng-splitter style="height: 240px"><tng-splitter-panel [size]="30">A</tng-splitter-panel><tng-splitter-panel>B</tng-splitter-panel></tng-splitter>
 *
 * @example
 * ```html
 * <tng-splitter layout="vertical" style="height: 100%">
 *   <tng-splitter-panel [size]="60">Editor</tng-splitter-panel>
 *   <tng-splitter-panel [minSize]="10">Terminal</tng-splitter-panel>
 * </tng-splitter>
 * ```
 */
@Component({
  selector: 'tng-splitter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './splitter.scss',
  host: {
    '[class]': '"tng-splitter tng-splitter--" + layout()',
  },
  template: '<ng-content />',
})
export class TngSplitter {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Direction the panels are split in: horizontal (default) or vertical. */
  readonly layout = input<'horizontal' | 'vertical'>('horizontal');
  /** Percent moved per arrow key press. */
  readonly keyStep = input(2);
  /** Label of the gutters, for screen readers. */
  readonly gutterLabel = input('Resize');
  /** Sizes in percent after a drag or key resize has finished. */
  readonly resized = output<number[]>();

  readonly panels = contentChildren(TngSplitterPanel);
  private readonly override = signal<number[] | null>(null);

  /** Current sizes in percent, one per panel. */
  readonly sizes = computed<number[]>(() => {
    const panels = this.panels();
    const o = this.override();
    if (o && o.length === panels.length) return o;
    const given = panels.map((p) => p.size());
    const set = given.filter((s): s is number => s !== undefined && s !== null);
    const free = given.length - set.length;
    const rest = Math.max(0, 100 - set.reduce((a, b) => a + b, 0));
    const raw = given.map((s) => (s !== undefined && s !== null ? s : free ? rest / free : 0));
    const total = raw.reduce((a, b) => a + b, 0) || 1;
    return raw.map((s) => (s / total) * 100);
  });

  /** Container length in px along the layout axis. */
  private length(): number {
    const r = this.host.nativeElement.getBoundingClientRect();
    return (this.layout() === 'horizontal' ? r.width : r.height) || 1;
  }

  private bounds(i: number, start: number[]): [number, number] {
    const min = this.panels().map((p) => p.minSize());
    return [min[i] - start[i], start[i + 1] - min[i + 1]];
  }

  /** @internal */
  moveBy(i: number, deltaPercent: number, start: number[]): void {
    const [lo, hi] = this.bounds(i, start);
    const d = Math.max(lo, Math.min(hi, deltaPercent));
    const next = [...start];
    next[i] = start[i] + d;
    next[i + 1] = start[i + 1] - d;
    this.override.set(next);
  }

  /** @internal */
  pxToPercent(px: number): number {
    return (px / this.length()) * 100;
  }

  /** @internal */
  finish(): void {
    this.resized.emit(this.sizes());
  }

  /** Sets the sizes in percent directly. */
  setSizes(sizes: number[]): void {
    this.override.set(sizes);
  }

  /** @internal */
  keyResize(i: number, key: string): boolean {
    const start = this.sizes();
    const step = this.keyStep();
    const horizontal = this.layout() === 'horizontal';
    const [lo, hi] = this.bounds(i, start);
    let d: number | null = null;
    if (key === (horizontal ? 'ArrowRight' : 'ArrowDown')) d = step;
    else if (key === (horizontal ? 'ArrowLeft' : 'ArrowUp')) d = -step;
    else if (key === 'Home') d = lo;
    else if (key === 'End') d = hi;
    if (d === null) return false;
    this.moveBy(i, d, start);
    this.finish();
    return true;
  }

  /** @internal */
  min(i: number): number {
    return this.panels()[i]?.minSize() ?? 0;
  }
  /** @internal */
  max(i: number): number {
    const s = this.sizes();
    return s[i] + s[i + 1] - this.min(i + 1);
  }
}

/**
 * One pane of a {@link TngSplitter}.
 *
 * @example
 * ```html
 * <tng-splitter-panel [size]="30" [minSize]="15">Navigation</tng-splitter-panel>
 * ```
 */
@Component({
  selector: 'tng-splitter-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-splitter-panel',
    '[style.flex-basis.%]': 'percent()',
  },
  template: `
    <div class="tng-splitter-panel__body"><ng-content /></div>
    @if (hasGutter()) {
      <div
        class="tng-splitter-panel__gutter"
        role="separator"
        tabindex="0"
        [attr.aria-orientation]="splitter.layout() === 'horizontal' ? 'vertical' : 'horizontal'"
        [attr.aria-label]="gutterText()"
        [attr.aria-valuenow]="valueNow()"
        [attr.aria-valuemin]="splitter.min(index())"
        [attr.aria-valuemax]="valueMax()"
        [class.tng-splitter-panel__gutter--active]="dragging()"
        (pointerdown)="onDown($event)"
        (pointermove)="onMove($event)"
        (pointerup)="onUp($event)"
        (pointercancel)="onUp($event)"
        (keydown)="onKey($event)"
      >
        <span class="tng-splitter-panel__handle"></span>
      </div>
    }
  `,
})
export class TngSplitterPanel {
  protected readonly splitter = inject(TngSplitter);
  private readonly i18n = inject(TngI18n);

  /** Size in percent. Leave out to share the remaining space. */
  readonly size = input<number | undefined>(undefined);
  /** Smallest size in percent. */
  readonly minSize = input(0);

  protected readonly dragging = signal(false);
  protected readonly gutterText = computed(() => tngText(this.i18n, 'tng.splitter.gutterLabel', this.splitter.gutterLabel(), 'Resize'));
  private startPos = 0;
  private startSizes: number[] = [];

  protected readonly index = computed(() => this.splitter.panels().indexOf(this));
  protected readonly percent = computed(() => this.splitter.sizes()[this.index()] ?? 0);
  protected readonly hasGutter = computed(() => this.index() >= 0 && this.index() < this.splitter.panels().length - 1);
  protected readonly valueNow = computed(() => Math.round(this.percent()));
  protected readonly valueMax = computed(() => Math.round(this.splitter.max(this.index())));

  private pos(e: PointerEvent): number {
    return this.splitter.layout() === 'horizontal' ? e.clientX : e.clientY;
  }

  protected onDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.startPos = this.pos(e);
    this.startSizes = this.splitter.sizes();
    this.dragging.set(true);
  }

  protected onMove(e: PointerEvent): void {
    if (!this.dragging()) return;
    this.splitter.moveBy(this.index(), this.splitter.pxToPercent(this.pos(e) - this.startPos), this.startSizes);
  }

  protected onUp(e: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    this.splitter.finish();
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.splitter.keyResize(this.index(), e.key)) e.preventDefault();
  }
}
