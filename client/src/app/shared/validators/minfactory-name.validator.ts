import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class MinFactoryNameValidator {
  private static readonly pattern: RegExp = /^(?:\p{Script=Latin}\p{M}*|[0-9]| )+$/u;

  public static readonly validator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'string') {
      return { invalidName: true };
    }

    const name: string = value.trim();
    if (name.length < 1) {
      return { required: true };
    }
    if (name.length > 64 || !MinFactoryNameValidator.pattern.test(name)) {
      return { invalidName: true };
    }

    return null;
  };

  public static normalize(value: string): string {
    return value.trim();
  }
}
