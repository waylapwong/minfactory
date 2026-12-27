export function nameIncludes(name: string, searchTerm: string): boolean {
  return name.normalize('NFC').toLowerCase().includes(searchTerm.normalize('NFC').toLowerCase());
}
