import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngRadioButton, TngRadioButtonChange } from './radio-button';

@Component({
  imports: [TngRadioButton, FormsModule],
  template: `
    <tng-radio-button name="g" value="a" [(ngModel)]="picked" (changed)="log.push($event)" />
    <tng-radio-button name="g" value="b" [(ngModel)]="picked" (changed)="log.push($event)" />
  `,
})
class Host {
  picked: unknown = 'a';
  log: TngRadioButtonChange[] = [];
}

describe('TngRadioButton changed output', () => {
  it('emits the value and the event only when the user picks the radio', async () => {
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    // the model write at start-up is not a user pick
    expect(fx.componentInstance.log.length).toBe(0);
    const inputs = fx.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    inputs[1].click();
    expect(fx.componentInstance.log.length).toBe(1);
    expect(fx.componentInstance.log[0].value).toBe('b');
    expect(fx.componentInstance.log[0].originalEvent.type).toBe('change');
  });
});
