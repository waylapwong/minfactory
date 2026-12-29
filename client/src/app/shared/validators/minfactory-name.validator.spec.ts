import { FormControl } from '@angular/forms';
import { MinFactoryNameValidator } from './minfactory-name.validator';

describe('MinFactoryNameValidator', () => {
  it('accepts trimmed Latin names up to 64 UTF-16 code units', () => {
    const control = new FormControl(` ${'É'.repeat(64)} `);

    expect(MinFactoryNameValidator.validator(control)).toBeNull();
  });

  it.each(['  ', '\u0301', 'a'.repeat(65), 'Name🙂', '東京', 'A\tB'])(
    'rejects invalid names: %s',
    (value: string) => {
    const control = new FormControl(value);

    expect(MinFactoryNameValidator.validator(control)).toEqual(
      value.trim().length === 0 ? { required: true } : { invalidName: true },
    );
    },
  );
});
