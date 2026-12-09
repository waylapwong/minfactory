import { isValidName, nameIncludes, normalizeNameForComparison, trimName } from './name-utils.js';
import {
  nameComparisonVectors,
  nameSearchVectors,
  nameValidationVectors,
} from '../../../../client/src/test-data/name-utils-test-vectors.js';

describe('trimName', () => {
  it('should remove leading and trailing whitespace without changing inner whitespace', () => {
    expect(trimName('  Ada  Lovelace  ')).toBe('Ada  Lovelace');
  });
});

describe('isValidName', () => {
  it.each(nameValidationVectors)('should return $valid for $name', ({ name, minLength, maxLength, valid }) => {
    expect(isValidName(name, minLength, maxLength)).toBe(valid);
  });

  it('should reject invalid length ranges', () => {
    expect(isValidName('Ada', 0, 3)).toBe(false);
    expect(isValidName('Ada', 4, 3)).toBe(false);
  });
});

describe('normalizeNameForComparison', () => {
  it.each(nameComparisonVectors)('should normalize $name to $expected', ({ name, expected }) => {
    expect(normalizeNameForComparison(name)).toBe(expected);
  });

  it('should preserve accent and inner whitespace distinctions', () => {
    expect(normalizeNameForComparison('e')).not.toBe(normalizeNameForComparison('é'));
    expect(normalizeNameForComparison('Ada Lovelace')).not.toBe(normalizeNameForComparison('Ada  Lovelace'));
  });
});

describe('nameIncludes', () => {
  it.each(nameSearchVectors)('should return $included for $searchTerm in $name', ({ name, searchTerm, included }) => {
    expect(nameIncludes(name, searchTerm)).toBe(included);
  });
});
