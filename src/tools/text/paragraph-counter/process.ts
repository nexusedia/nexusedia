import { countWords } from '../word-counter/process';

/** Counts paragraphs in text. Unicode-aware; empty input returns 0. */
export function countParagraphs(text: string): number {
  return countWords(text).paragraphs;
}
