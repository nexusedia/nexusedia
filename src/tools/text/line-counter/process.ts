import { countWords } from '../word-counter/process';

/** Counts lines in text. Unicode-aware; empty input returns 0. */
export function countLines(text: string): number {
  return countWords(text).lines;
}
