/**
 * Counts letters only (Unicode letters, any language).
 * Spaces, numbers, punctuation, and emoji are not counted.
 */
export function countLetters(text: string): number {
  return [...text].filter((char) => /\p{L}/u.test(char)).length;
}
