import { Component, InputSignal, input, ChangeDetectionStrategy } from '@angular/core';
import { Color } from '../../enums/color.enum';

@Component({
  selector: 'min-card',
  templateUrl: './card.component.html',
  styleUrl: './card.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [],
})
export class CardComponent {
  public readonly Color = Color;
  public readonly backgroundColor: InputSignal<Color> = input<Color>(Color.White);
}
