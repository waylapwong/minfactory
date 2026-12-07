import { Component, InputSignal, OutputEmitterRef, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'min-card-button',
  templateUrl: './card-button.component.html',
  styleUrls: ['./card-button.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [],
})
export class CardButtonComponent {
  public ariaLabel: InputSignal<string> = input('');
  public ariaPressed: InputSignal<boolean | null> = input<boolean | null>(null);
  public clicked: OutputEmitterRef<void> = output();
  public disabled: InputSignal<boolean> = input(false);
}
