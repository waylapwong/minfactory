import { Directive, InputSignal, TemplateRef, input } from '@angular/core';

@Directive({
  selector: 'ng-template[minTab]',
})
export class TabDirective {
  public readonly disabled: InputSignal<boolean> = input(false);
  public readonly icon: InputSignal<string> = input('');
  public readonly labelTemplate: InputSignal<TemplateRef<unknown> | undefined> = input<TemplateRef<unknown>>();
  public readonly label: InputSignal<string> = input.required<string>();

  constructor(public readonly templateRef: TemplateRef<unknown>) {}
}
