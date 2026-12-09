const controlCharactersPattern = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u;
const formatCharactersPattern = /\p{Cf}/u;
const visibleCharacterPattern = /[^\p{Default_Ignorable_Code_Point}\p{White_Space}\p{M}]/u;
const scriptCharacterPattern = /[\p{L}\p{M}]/u;
const emojiCharacterPattern = /\p{Extended_Pictographic}/u;
const emojiModifierPattern = /[\uFE0F\p{Emoji_Modifier}]/u;
const emojiTagSequencePattern = /\u{1F3F4}(?:\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073}))\u{E007F}/gu;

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
  return (
    trimmedName.length >= minLength &&
    trimmedName.length <= maxLength &&
    visibleCharacterPattern.test(trimmedName)
  );
}

export function normalizeNameForComparison(name: string): string {
  // Fold both Greek sigma forms to the same context-independent comparison character.
  return trimName(name).normalize('NFC').toLowerCase().replace(/ς/g, 'σ').normalize('NFC');
}

export function nameIncludes(name: string, searchTerm: string): boolean {
  return normalizeNameForComparison(name).includes(normalizeNameForComparison(searchTerm));
}

function containsInvalidUnicode(value: string): boolean {
  // Ignore the tag characters of the three standardized subdivision flag emojis.
  const characters: string[] = Array.from(value.replace(emojiTagSequencePattern, '🏴'));
  for (let index = 0; index < characters.length; index++) {
    const character: string = characters[index];
    if (controlCharactersPattern.test(character)) {
      return true;
    }

    if (formatCharactersPattern.test(character) && !isAllowedJoiner(characters, index)) {
      return true;
    }
  }

  return false;
}

function isAllowedJoiner(characters: string[], index: number): boolean {
  const character: string = characters[index];
  if (character !== '\u200C' && character !== '\u200D') {
    return false;
  }

  const previous: string = characters[index - 1] ?? '';
  const next: string = characters[index + 1] ?? '';
  if (scriptCharacterPattern.test(previous) && scriptCharacterPattern.test(next)) {
    return true;
  }

  if (character === '\u200D' && emojiCharacterPattern.test(next)) {
    let previousIndex: number = index - 1;
    while (previousIndex >= 0 && emojiModifierPattern.test(characters[previousIndex])) {
      previousIndex--;
    }
    return emojiCharacterPattern.test(characters[previousIndex] ?? '');
  }

  return false;
}
