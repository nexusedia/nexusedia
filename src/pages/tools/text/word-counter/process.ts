export interface WordCounterResult {
  words: number;
  characters: number;
  charactersWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingTimeMinutes: number;
}

/**
 * Counts words, characters, sentences, paragraphs, and lines.
 * Unicode-aware: Urdu, Arabic, Hindi, and emoji text are handled.
 * Empty input returns zeros.
 */
export function countWords(text: string): WordCounterResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      characters: 0,
      charactersWithoutSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      lines: 0,
      readingTimeMinutes: 0,
    };
  }

  const words = trimmed.split(/\s+/u).filter(Boolean).length;
  const characters = [...text].length;
  const charactersWithoutSpaces = [...text.replace(/\s/gu, '')].length;
  const sentenceMatches = trimmed.match(/[^.!?۔؟]+[.!?۔؟]+/gu);
  const sentences = sentenceMatches ? sentenceMatches.length : 1;
  const paragraphs = trimmed.split(/\n\s*\n/u).filter((part) => part.trim()).length;
  const lines = text.split(/\r\n|\r|\n/u).length;
  const readingTimeMinutes = Math.max(1, Math.ceil(words / 200));

  return {
    words,
    characters,
    charactersWithoutSpaces,
    sentences,
    paragraphs,
    lines,
    readingTimeMinutes,
  };
}
