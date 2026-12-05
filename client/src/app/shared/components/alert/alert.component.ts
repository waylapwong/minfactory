import { Component, InputSignal, input } from '@angular/core';

type AlertVariant = 'info' | 'success' | 'warning' | 'error';

@Component({
  selector: 'min-alert',
  templateUrl: './alert.component.html',
})
export class AlertComponent {
  public variant: InputSignal<AlertVariant> = input<AlertVariant>('info');
  public title: InputSignal<string | undefined> = input();
}
