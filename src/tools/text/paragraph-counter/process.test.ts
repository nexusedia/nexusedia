import { countParagraphs } from './process';

function assertEqual(actual: number, expected: number, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(countParagraphs(''), 0, 'empty');
assertEqual(countParagraphs('First.\n\nSecond.'), 2, 'basic');

console.log('ParagraphCounter tests passed.');
