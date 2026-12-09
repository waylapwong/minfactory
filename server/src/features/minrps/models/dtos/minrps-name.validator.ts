import { ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { isValidName } from '../../../../shared/utils/name-utils.js';

@ValidatorConstraint({ name: 'minRpsName', async: false })
export class MinRpsNameValidator implements ValidatorConstraintInterface {
  public validate(value: unknown): boolean {
    return typeof value === 'string' && isValidName(value, 2, 64);
  }

  public defaultMessage(): string {
    return 'Name must contain 2–64 UTF-16 code units after trimming and use valid Unicode characters.';
  }
}
