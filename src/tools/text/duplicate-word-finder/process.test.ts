import { duplicateWords } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const d = duplicateWords('the cat and the dog');
assertEqual(d[0].word, 'the', 'word');
if (d[0].count !== 2) throw new Error('count');

console.log('duplicate-word-finder tests passed.');
