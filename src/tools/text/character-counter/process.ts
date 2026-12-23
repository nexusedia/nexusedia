import { countWords } from '../word-counter/process';

/** Counts characters in text. Unicode-aware; empty input returns 0. */
export function countCharacters(text: string): number {
  return countWords(text).characters;
}
