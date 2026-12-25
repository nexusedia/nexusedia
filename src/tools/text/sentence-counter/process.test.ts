import { countSentences } from './process';

function assertEqual(actual: number, expected: number, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(countSentences(''), 0, 'empty');
assertEqual(countSentences('One. Two! Three?'), 3, 'basic');

console.log('SentenceCounter tests passed.');
