import { Component, InputSignal, input, ChangeDetectionStrategy } from '@angular/core';
import { CardComponent } from '../card/card.component';
import { H2Component } from '../h2/h2.component';
import { Color } from '../../enums/color.enum';

type CollapsibleBackgroundColor = Exclude<Color, Color.Gray>;

@Component({
  selector: 'min-collapsible',
  templateUrl: './collapsible.component.html',
  imports: [CardComponent, H2Component],
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'block w-full' },
})
export class CollapsibleComponent {
  public readonly backgroundColor: InputSignal<CollapsibleBackgroundColor> = input<CollapsibleBackgroundColor>(
    Color.White,
  );
}
