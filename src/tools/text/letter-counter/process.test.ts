import { countLetters } from './process';

function assertEqual(actual: number, expected: number, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(countLetters(''), 0, 'empty');
assertEqual(countLetters('Hello, world! 123'), 10, 'english');

console.log('LetterCounter tests passed.');
