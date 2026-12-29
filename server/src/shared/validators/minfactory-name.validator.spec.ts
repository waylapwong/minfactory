import { BadRequestException } from '@nestjs/common';
import { MinFactoryNameValidator } from './minfactory-name.validator.js';

describe('MinFactoryNameValidator', () => {
  describe('normalize()', () => {
    it.each(['Alice 123', 'Änne Émile', 'Cafe\u0301'])('accepts a valid Latin name: %s', (value: string) => {
      expect(MinFactoryNameValidator.normalize(value)).toBe(value.trim());
    });

    it('accepts 64 UTF-16 code units and trims outer whitespace', () => {
      const name = ` ${'a'.repeat(64)} `;

      expect(MinFactoryNameValidator.normalize(name)).toBe('a'.repeat(64));
    });

    it.each(['  ', '\u0301', 'a'.repeat(65), 'Name🙂', '東京', 'A\tB'])(
      'rejects invalid names: %s',
      (value: string) => {
        expect(() => MinFactoryNameValidator.normalize(value)).toThrow(BadRequestException);
      },
    );
  });
});
