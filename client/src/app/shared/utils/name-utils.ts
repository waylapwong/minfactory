const controlCharactersPattern = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u;
const formatCharactersPattern = /\p{Cf}/u;

export function trimName(name: string): string {
  return name.trim();
}

export function isValidName(name: string, minLength: number, maxLength: number): boolean {
  if (
    !Number.isInteger(minLength) ||
    !Number.isInteger(maxLength) ||
    minLength < 1 ||
    maxLength < minLength ||
    containsInvalidUnicode(name)
  ) {
    return false;
  }

  const trimmedName: string = trimName(name);
  return trimmedName.length >= minLength && trimmedName.length <= maxLength;
}

export function normalizeNameForComparison(name: string): string {
  return trimName(name).normalize('NFC').toLowerCase();
}

export function nameIncludes(name: string, searchTerm: string): boolean {
  return normalizeNameForComparison(name).includes(normalizeNameForComparison(searchTerm));
}

function containsInvalidUnicode(value: string): boolean {
  for (const character of value) {
    const codePoint: number | undefined = character.codePointAt(0);
    if (codePoint === undefined || controlCharactersPattern.test(character)) {
      return true;
    }

    if (formatCharactersPattern.test(character) && !isAllowedFormatCharacter(codePoint)) {
      return true;
    }
  }

  return false;
}

function isAllowedFormatCharacter(codePoint: number): boolean {
  return codePoint === 0x200c || codePoint === 0x200d || (codePoint >= 0xe0020 && codePoint <= 0xe007f);
}
