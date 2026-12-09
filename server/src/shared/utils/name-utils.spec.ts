import { nameIncludes } from './name-utils.js';
import { nameSearchVectors } from '../../../../client/src/test-data/name-utils-test-vectors.js';

describe('nameIncludes()', () => {
  it.each(nameSearchVectors)('should return $included for $searchTerm in $name', ({ name, searchTerm, included }) => {
    expect(nameIncludes(name, searchTerm)).toBe(included);
  });
});
