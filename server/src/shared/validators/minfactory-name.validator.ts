import { BadRequestException } from '@nestjs/common';

export class MinFactoryNameValidator {
  public static readonly pattern: RegExp = /^(?:\p{Script=Latin}\p{M}*|[0-9]| )+$/u;

  public static normalize(value: string): string {
    const name: string = value.trim();
    if (name.length < 1 || name.length > 64 || !MinFactoryNameValidator.pattern.test(name)) {
      throw new BadRequestException(
        'Name must be 1-64 characters and contain only Latin letters, digits, and spaces.',
      );
    }

    return name;
  }
}
