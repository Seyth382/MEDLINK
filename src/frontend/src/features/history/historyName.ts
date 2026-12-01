const whiteSpace = /^\p{White_Space}$/u;
const disallowed = /[\p{Cc}\p{Cs}]/u;

function isBoundarySpace(character: string) {
  const codePoint = character.charCodeAt(0);
  return whiteSpace.test(character) || (codePoint >= 0x1c && codePoint <= 0x1f);
}

// Coincide con str.strip() en la validación de nombres del backend.
export function trimHistoryName(name: string) {
  let start = 0;
  let end = name.length;
  while (start < end && isBoundarySpace(name[start])) start += 1;
  while (end > start && isBoundarySpace(name[end - 1])) end -= 1;
  return name.slice(start, end);
}

export function isHistoryName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value === trimHistoryName(value) &&
    [...value].length <= 100 &&
    !disallowed.test(value)
  );
}
