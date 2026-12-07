import { Component, InputSignal, input, ChangeDetectionStrategy } from '@angular/core';

type AlertVariant = 'info' | 'success' | 'warning' | 'error';

@Component({
  selector: 'min-alert',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './alert.component.html',
})
export class AlertComponent {
  public variant: InputSignal<AlertVariant> = input<AlertVariant>('info');
  public title: InputSignal<string | undefined> = input();
}
