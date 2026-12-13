/** A starter for the playground: an HTML template and a plain JavaScript class body (signals, fields, methods). */
export interface PlaygroundStarter {
  id: string;
  label: string;
  template: string;
  /** The body of the component class. Plain JavaScript: no type annotations. */
  cls: string;
}

/** Starters taken from the docs demos. Every Tesserang component, FormsModule and the common pipes are in scope. */
export const PLAYGROUND_STARTERS: PlaygroundStarter[] = [
  {
    id: 'button',
    label: 'Button',
    template: `<div class="row">
  <button tng-button>Solid</button>
  <button tng-button variant="outline">Outline</button>
  <button tng-button variant="text">Text</button>
  <button tng-button variant="danger">Danger</button>
  <button tng-button [loading]="true">Saving</button>
</div>

<p>
  <button tng-button size="sm" (click)="count.set(count() + 1)">Clicked {{ count() }} times</button>
</p>`,
    cls: `count = signal(0);`,
  },
  {
    id: 'select',
    label: 'Select',
    template: `<tng-select
  [options]="cities"
  optionLabel="name"
  [(ngModel)]="city"
  placeholder="Pick a city"
  [showClear]="true" />

<p>Picked: {{ city()?.name ?? 'nothing yet' }}</p>

<tng-multi-select [options]="cities" optionLabel="name" [(ngModel)]="many" [filter]="true" [maxChips]="2" />`,
    cls: `cities = [
  { name: 'Mumbai', code: 'BOM' },
  { name: 'Berlin', code: 'BER' },
  { name: 'Lagos', code: 'LOS' },
  { name: 'Lima', code: 'LIM' },
  { name: 'Osaka', code: 'KIX' },
];
city = signal(null);
many = signal([]);`,
  },
  {
    id: 'choice',
    label: 'Checkbox, radio and switch',
    template: `<div class="col">
  <label><tng-checkbox [binary]="true" [(ngModel)]="agree" /> I agree to the terms</label>
  <label><tng-toggle-switch [(ngModel)]="notify" /> Email me updates</label>
  <div class="row">
    <label><tng-radio-button name="size" value="Small" [(ngModel)]="size" /> Small</label>
    <label><tng-radio-button name="size" value="Large" [(ngModel)]="size" /> Large</label>
  </div>
</div>
<p>agree={{ agree() }}, notify={{ notify() }}, size={{ size() }}</p>`,
    cls: `agree = signal(false);
notify = signal(true);
size = signal('Small');`,
  },
  {
    id: 'tabs',
    label: 'Tabs and accordion',
    template: `<tng-tabs [(value)]="tab">
  <tng-tab value="a" label="Overview"><p>Overview content.</p></tng-tab>
  <tng-tab value="b" label="Activity"><p>Activity content.</p></tng-tab>
  <tng-tab value="c" label="Disabled" [disabled]="true"><p>Not reachable.</p></tng-tab>
</tng-tabs>

<tng-accordion [(value)]="open">
  <tng-accordion-panel value="1" header="What is TesseraNG?">An Angular component library.</tng-accordion-panel>
  <tng-accordion-panel value="2" header="Is it themeable?">Yes, through --tng-* tokens.</tng-accordion-panel>
</tng-accordion>`,
    cls: `tab = signal('a');
open = signal(['1']);`,
  },
  {
    id: 'dialog',
    label: 'Dialog',
    template: `<button tng-button (click)="show.set(true)">Open dialog</button>

<tng-dialog [(visible)]="show" header="Edit profile" width="28rem">
  <p>Body content. Press Escape or use the buttons to close.</p>
  <div tngFooter>
    <button tng-button variant="outline" (click)="show.set(false)">Cancel</button>
    <button tng-button (click)="show.set(false)">Save</button>
  </div>
</tng-dialog>`,
    cls: `show = signal(false);`,
  },
  {
    id: 'toast',
    label: 'Toast',
    template: `<tng-toast />

<div class="row">
  <button tng-button (click)="ok()">Success</button>
  <button tng-button variant="danger" (click)="fail()">Error</button>
</div>`,
    cls: `toast = inject(TngToast);
ok() {
  this.toast.add({ severity: 'success', summary: 'Saved', detail: 'Your changes were stored.' });
}
fail() {
  this.toast.add({ severity: 'error', summary: 'Upload failed', life: 8000 });
}`,
  },
  {
    id: 'datepicker',
    label: 'Date picker',
    template: `<tng-datepicker [(ngModel)]="date" placeholder="mm/dd/yyyy" />
<p>{{ date() ? (date() | date: 'fullDate') : 'No date yet' }}</p>

<tng-datepicker selectionMode="range" [(ngModel)]="range" />`,
    cls: `date = signal(null);
range = signal(null);`,
  },
  {
    id: 'grid',
    label: 'Data grid',
    template: `<tng-data-grid
  [data]="people"
  [columns]="columns"
  dataKey="id"
  selectionMode="multiple"
  [(selection)]="selected"
  globalSearch
  striped />

<p>{{ selected().length }} selected</p>`,
    cls: `people = [
  { id: 1, name: 'Asha Rao', city: 'Pune', age: 31 },
  { id: 2, name: 'Jonas Weber', city: 'Berlin', age: 44 },
  { id: 3, name: 'Mei Tanaka', city: 'Osaka', age: 28 },
  { id: 4, name: 'Tunde Bello', city: 'Lagos', age: 37 },
];
columns = [
  { field: 'name', header: 'Name', filter: 'text' },
  { field: 'city', header: 'City' },
  { field: 'age', header: 'Age', type: 'number' },
];
selected = signal([]);`,
  },
  {
    id: 'blank',
    label: 'Blank',
    template: `<h3>Hello {{ name() }}</h3>
<input tngInputText [value]="name()" (input)="name.set($event.target.value)" aria-label="Your name" />`,
    cls: `name = signal('world');`,
  },
];
