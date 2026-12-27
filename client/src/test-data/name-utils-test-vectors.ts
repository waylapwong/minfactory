export const nameSearchVectors = [
  { name: 'Élodie', searchTerm: 'élo', included: true },
  { name: 'Élodie', searchTerm: 'elo', included: false },
  { name: 'Élodie', searchTerm: 'E\u0301LO', included: true },
  { name: 'E\u0301lodie', searchTerm: 'élo', included: true },
  { name: 'Straße', searchTerm: 'STR', included: true },
  { name: 'Test Game', searchTerm: 'test', included: true },
  { name: 'Ada  Lovelace', searchTerm: 'Ada Lovelace', included: false },
];
