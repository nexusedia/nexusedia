import { countWords } from '../word-counter/process';

/** Counts sentences in text. Unicode-aware; empty input returns 0. */
export function countSentences(text: string): number {
  return countWords(text).sentences;
}
