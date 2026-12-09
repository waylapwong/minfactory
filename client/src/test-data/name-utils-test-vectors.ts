export const nameValidationVectors = [
  { name: '  Ada  ', minLength: 1, maxLength: 3, valid: true },
  { name: '😀', minLength: 2, maxLength: 2, valid: true },
  { name: '😀', minLength: 1, maxLength: 1, valid: false },
  { name: '   ', minLength: 1, maxLength: 64, valid: false },
  { name: 'A\tB', minLength: 1, maxLength: 64, valid: false },
  { name: 'A\nB', minLength: 1, maxLength: 64, valid: false },
  { name: 'A\u0000B', minLength: 1, maxLength: 64, valid: false },
  { name: 'A\u200BB', minLength: 1, maxLength: 64, valid: false },
  { name: 'A\u202EB', minLength: 1, maxLength: 64, valid: false },
  { name: '\uD800', minLength: 1, maxLength: 64, valid: false },
  { name: '👨‍👩‍👧‍👦', minLength: 1, maxLength: 11, valid: true },
  { name: 'می\u200Cروم', minLength: 1, maxLength: 64, valid: true },
  { name: '\u200D', minLength: 1, maxLength: 64, valid: false },
  { name: '\u200C \u200D', minLength: 1, maxLength: 64, valid: false },
  { name: '\u{E0061}', minLength: 1, maxLength: 64, valid: false },
  { name: 'Ada\u{E0061}', minLength: 1, maxLength: 64, valid: false },
  { name: 'Ada\u200D', minLength: 1, maxLength: 64, valid: false },
  { name: '\uFE0F', minLength: 1, maxLength: 64, valid: false },
  { name: '👩🏽‍💻', minLength: 1, maxLength: 64, valid: true },
  { name: '🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}', minLength: 1, maxLength: 64, valid: true },
];

export const nameComparisonVectors = [
  { name: '  Éloïse  ', expected: 'éloïse' },
  { name: 'e\u0301loi\u0308se', expected: 'éloïse' },
  { name: 'Ada  Lovelace', expected: 'ada  lovelace' },
  { name: 'ΟΣ', expected: 'οσ' },
  { name: 'ος', expected: 'οσ' },
  { name: 'οσ', expected: 'οσ' },
];

export const nameSearchVectors = [
  { name: 'Élodie', searchTerm: 'élo', included: true },
  { name: 'Élodie', searchTerm: 'elo', included: false },
  { name: 'Straße', searchTerm: 'STR', included: true },
  { name: 'ΟΣ', searchTerm: 'Σ', included: true },
  { name: 'ος', searchTerm: 'σ', included: true },
  { name: 'οσ', searchTerm: 'ς', included: true },
  { name: 'ΌΣ', searchTerm: 'ΟΣ', included: false },
  { name: 'Ada  Lovelace', searchTerm: 'Ada Lovelace', included: false },
];
