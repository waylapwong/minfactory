import { Component, InputSignal, input } from '@angular/core';
import { Color } from '../../enums/color.enum';

@Component({
  selector: 'min-card',
  templateUrl: './card.component.html',
  styleUrl: './card.component.scss',
  imports: [],
})
export class CardComponent {
  public readonly Color = Color;
  public readonly backgroundColor: InputSignal<Color> = input<Color>(Color.White);
}
